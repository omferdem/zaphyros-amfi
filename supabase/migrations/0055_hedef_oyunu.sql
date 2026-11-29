-- 0055: "Hedefi Vur" oyunu (okçuluk ve dart): doğru cevap bir atış hakkı verir, isabet sunucuda hesaplanır
--
-- Akış: sorunun sonucu açılınca doğru bilen öğrenci hedef_baslat() ile 8 saniyelik nişan aşamasını açar; sunucu bir tohum
-- ve başlangıç saati tutar. Nişan noktası zamana bağlı, tohumdan üretilen salınım yapar (istemci ve sunucu aynı formülü
-- kullanır). Öğrenci dokununca yalnızca geçen süreyi (ms) gönderir; halka ve puan sunucuda hesaplanır, istemciden puan
-- ya da konum alınmaz. Süre dolarsa atış kendiliğinden yapılır ve puanı yarıdır.
-- * Oyun biçimi turdan okunur (oyun_turlari.mod = 'okculuk' ya da 'dart'); okçulukta tohumdan gelen rüzgâr nişanı kaydırır.
-- * Teselli hakkı (oyun_turlari.teselli, varsayılan kapalı): yanlış cevaplayan da atar, puanı dörtte birdir.
-- * Puan = halka (0-11) x 10 x zorluk çarpanı (soru ek.easiness 'zor' ise 1,5) x (otomatik 0,5) x (teselli 0,25).
-- Sınır: nişan yolu istemcide de bilindiği için çok iyi hazırlanmış bir betik iyi anı seçebilir; puan ve konum yine
-- sunucuda, sunucu saatine göre sınırlanarak hesaplanır.

alter table public.oyun_turlari add column teselli boolean not null default false;

create table public.hedef_atislari (
  session_id uuid not null references public.sessions (id) on delete cascade,
  step_id    uuid not null references public.lesson_steps (id) on delete cascade,
  cihaz_id   text not null check (length(cihaz_id) between 8 and 64),
  bicim      text not null check (bicim in ('okculuk', 'dart')),
  tohum      integer not null check (tohum between 0 and 999999),
  basladi    timestamptz not null default clock_timestamp(),
  teselli    boolean not null default false,
  zor        boolean not null default false,
  atildi     timestamptz,
  ms         integer,
  otomatik   boolean not null default false,
  x          real,
  y          real,
  halka      smallint check (halka between 0 and 11),
  puan       integer check (puan between 0 and 200),
  primary key (session_id, step_id, cihaz_id)
);
alter table public.hedef_atislari enable row level security;
create policy "hoca hedef atislarini gorur" on public.hedef_atislari
  for select to authenticated
  using (public.oturum_benim(session_id));
grant select on public.hedef_atislari to authenticated;

-- Nişan noktasının t anındaki konumu (hedefin yarıçapı 1). src/lib/hedef.ts ile birebir aynıdır.
create function ozel.hedef_konumu(p_bicim text, p_tohum integer, p_ms integer, out x double precision, out y double precision)
language sql
immutable
set search_path = ''
as $$
  select
    0.85 * sin(2 * pi() * p_ms / case when p_bicim = 'dart' then 1700 else 2300 end + 2 * pi() * (p_tohum % 997) / 997.0)
      + case when p_bicim = 'dart' then 0 else ((p_tohum % 61) - 30) / 100.0 end,
    0.70 * sin(2 * pi() * p_ms / case when p_bicim = 'dart' then 1300 else 1700 end + 2 * pi() * (p_tohum % 991) / 991.0)
      + case when p_bicim = 'dart' then 0 else ((p_tohum % 37) - 18) / 200.0 end
$$;

-- Merkeze uzaklıktan halka: dışarısı 0, her onda birlik kuşak 1..10, en içteki altın nokta 11.
create function ozel.hedef_halkasi(p_x double precision, p_y double precision)
returns smallint
language sql
immutable
set search_path = ''
as $$
  select case
    when sqrt(p_x * p_x + p_y * p_y) > 1 then 0
    when sqrt(p_x * p_x + p_y * p_y) <= 0.035 then 11
    else greatest(1, 10 - floor(sqrt(p_x * p_x + p_y * p_y) * 10))::integer
  end::smallint
$$;

create function ozel.hedef_isle(p_session uuid, p_step uuid, p_cihaz text, p_ms integer, p_otomatik boolean)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.hedef_atislari a
     set atildi = clock_timestamp(), ms = p_ms, otomatik = p_otomatik, x = k.x, y = k.y, halka = h.halka,
         puan = round(h.halka * 10 * (case when a.zor then 1.5 else 1 end) * (case when p_otomatik then 0.5 else 1 end) * (case when a.teselli then 0.25 else 1 end))::integer
    from public.hedef_atislari b
    cross join lateral ozel.hedef_konumu(b.bicim, b.tohum, p_ms) k
    cross join lateral (select ozel.hedef_halkasi(k.x, k.y) as halka) h
   where b.session_id = p_session and b.step_id = p_step and b.cihaz_id = p_cihaz
     and a.session_id = b.session_id and a.step_id = b.step_id and a.cihaz_id = b.cihaz_id
     and a.atildi is null
$$;

create function public.hedef_baslat(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r        record;
  v_dogru  boolean;
  v_atis   public.hedef_atislari;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select st.id as adim, t.mod, t.teselli, coalesce(lower(q.ek ->> 'easiness') in ('zor', 'hard'), false) as zor, s.soru_durum
    into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.questions q on q.id = st.question_id
  join public.oyun_turlari t on t.id = s.aktif_tur
  where s.id = p_session and s.bitti is null;
  if not found or r.mod not in ('okculuk', 'dart') then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  if r.soru_durum is distinct from 'sonuc' then
    return jsonb_build_object('hata', 'sonuc_bekleniyor');
  end if;
  select c.dogru into v_dogru from public.responses c where c.session_id = p_session and c.step_id = r.adim and c.cihaz_id = p_cihaz;
  if v_dogru is null then
    return jsonb_build_object('hata', 'cevap_yok');
  end if;
  if not v_dogru and not r.teselli then
    return jsonb_build_object('hata', 'hak_yok');
  end if;
  insert into public.hedef_atislari (session_id, step_id, cihaz_id, bicim, tohum, teselli, zor)
  values (p_session, r.adim, p_cihaz, r.mod, floor(random() * 1000000)::integer, not v_dogru, r.zor)
  on conflict (session_id, step_id, cihaz_id) do nothing;
  select * into v_atis from public.hedef_atislari a where a.session_id = p_session and a.step_id = r.adim and a.cihaz_id = p_cihaz;
  return jsonb_build_object(
    'adim', v_atis.step_id, 'bicim', v_atis.bicim, 'tohum', v_atis.tohum, 'teselli', v_atis.teselli,
    'gecen_ms', least(8000, floor(extract(epoch from clock_timestamp() - v_atis.basladi) * 1000))::integer,
    'atildi', v_atis.atildi is not null, 'halka', v_atis.halka, 'puan', v_atis.puan, 'x', v_atis.x, 'y', v_atis.y
  );
end;
$$;

-- p_ms: nişan açıldığından dokunuşa kadar geçen süre (istemci saati). Sunucu saatinden ileri olamaz; ağ gecikmesi payı
-- dışında geride de olamaz. Süre dolduysa atış otomatik sayılır.
create function public.hedef_at(p_session uuid, p_cihaz text, p_ms integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_atis  public.hedef_atislari;
  v_gecen integer;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select a.* into v_atis
  from public.hedef_atislari a
  join public.sessions s on s.id = a.session_id and s.aktif_adim = a.step_id and s.bitti is null
  where a.session_id = p_session and a.cihaz_id = p_cihaz
  for update of a;
  if not found then
    return jsonb_build_object('hata', 'atis_yok');
  end if;
  if v_atis.atildi is not null then
    return jsonb_build_object('hata', 'zaten_atildi', 'halka', v_atis.halka, 'puan', v_atis.puan, 'x', v_atis.x, 'y', v_atis.y);
  end if;
  v_gecen := floor(extract(epoch from clock_timestamp() - v_atis.basladi) * 1000)::integer;
  if v_gecen > 10500 then
    perform ozel.hedef_isle(p_session, v_atis.step_id, p_cihaz, 8000, true);
  elsif p_ms is null or p_ms < 0 or p_ms > 8000 or p_ms > v_gecen + 700 or p_ms < v_gecen - 3000 then
    return jsonb_build_object('hata', 'zaman_gecersiz');
  else
    perform ozel.hedef_isle(p_session, v_atis.step_id, p_cihaz, p_ms, false);
  end if;
  select * into v_atis from public.hedef_atislari a where a.session_id = p_session and a.step_id = v_atis.step_id and a.cihaz_id = p_cihaz;
  return jsonb_build_object('durum', 'tamam', 'halka', v_atis.halka, 'puan', v_atis.puan, 'x', v_atis.x, 'y', v_atis.y, 'otomatik', v_atis.otomatik);
end;
$$;

-- Perde ve kumanda: etkin turun atışları ve kişi/takım toplamları. Süresi dolan atışlar otomatik tamamlanır.
create function public.hedef_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_tur    public.oyun_turlari;
  r        record;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select t.* into v_tur from public.sessions s join public.oyun_turlari t on t.id = s.aktif_tur where s.id = p_session;
  if not found or v_tur.mod not in ('okculuk', 'dart') then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  for r in
    select a.step_id, a.cihaz_id from public.hedef_atislari a
    where a.session_id = p_session and a.atildi is null and a.basladi < clock_timestamp() - interval '10.5 seconds'
  loop
    perform ozel.hedef_isle(p_session, r.step_id, r.cihaz_id, 8000, true);
  end loop;
  return (
    with atis as (
      select a.*, coalesce(ozel.oyuncu_adi(p_session, a.cihaz_id), 'Öğrenci') as ad, u.takim
      from public.hedef_atislari a
      join public.lesson_steps st on st.id = a.step_id and st.tur_id = v_tur.id
      left join public.takim_uyeleri u on u.session_id = a.session_id and u.cihaz_id = a.cihaz_id
      where a.session_id = p_session and a.atildi is not null
    )
    select jsonb_build_object(
      'bicim', v_tur.mod,
      'bekleyen', (select count(*) from public.hedef_atislari a join public.lesson_steps st on st.id = a.step_id and st.tur_id = v_tur.id where a.session_id = p_session and a.atildi is null),
      'atislar', coalesce((select jsonb_agg(jsonb_build_object('ad', s.ad, 'takim', s.takim, 'halka', s.halka, 'puan', s.puan, 'x', s.x, 'y', s.y, 'otomatik', s.otomatik, 'adim', s.step_id) order by s.atildi)
                          from (select * from atis order by atildi desc limit 40) s), '[]'::jsonb),
      'oyuncular', coalesce((select jsonb_agg(jsonb_build_object('ad', g.ad, 'takim', g.takim, 'puan', g.puan, 'atis', g.n, 'onluk', g.onluk) order by g.puan desc, g.onluk desc, g.ad)
                          from (select cihaz_id, max(ad) as ad, max(takim) as takim, sum(puan)::integer as puan, count(*)::integer as n, count(*) filter (where halka >= 10)::integer as onluk from atis group by cihaz_id) g), '[]'::jsonb),
      'takimlar', coalesce((select jsonb_agg(jsonb_build_object('takim', g.takim, 'puan', g.puan, 'atis', g.n) order by g.puan desc, g.takim)
                          from (select takim, sum(puan)::integer as puan, count(*)::integer as n from atis where takim is not null group by takim) g), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function ozel.hedef_konumu(text, integer, integer)                 from public;
revoke all on function ozel.hedef_halkasi(double precision, double precision)    from public;
revoke all on function ozel.hedef_isle(uuid, uuid, text, integer, boolean)       from public;
revoke all on function public.hedef_baslat(uuid, text)                           from public;
revoke all on function public.hedef_at(uuid, text, integer)                      from public;
revoke all on function public.hedef_goster(uuid, text)                           from public;
grant execute on function public.hedef_baslat(uuid, text)         to anon, authenticated;
grant execute on function public.hedef_at(uuid, text, integer)    to anon, authenticated;
grant execute on function public.hedef_goster(uuid, text)         to anon, authenticated;

-- Telefon kumandasından da bu iki oyun başlatılabilir (0050 tanımının aynısı; yalnız oyun listesi genişledi).
create or replace function public.kumanda_istek(p_session uuid, p_anahtar text, p_istek jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_tur   text := p_istek ->> 'tur';
  v_paket text := left(btrim(coalesce(p_istek ->> 'paket', '')), 200);
  v_mod   text := coalesce(p_istek ->> 'mod', 'oneri');
  v_sure  integer;
  v_adet  integer;
  v_zorluk text := coalesce(p_istek ->> 'zorluk', 'orta');
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if v_tur is null or v_tur not in ('kahoot', 'quiz', 'quiz_bitir', 'derse_don') then
    return jsonb_build_object('hata', 'istek_gecersiz');
  end if;
  if v_tur in ('kahoot', 'quiz') and v_paket = '' then
    return jsonb_build_object('hata', 'paket_yok');
  end if;
  if v_mod not in ('oneri', '', 'takim', 'halat', 'hoca', 'zombi', 'roket', 'ejderha', 'arena', 'kule', 'kale', 'merdiven', 'orman', 'okculuk', 'dart') then
    return jsonb_build_object('hata', 'istek_gecersiz');
  end if;
  if v_zorluk not in ('kolay', 'orta', 'zor') then
    return jsonb_build_object('hata', 'istek_gecersiz');
  end if;
  v_sure := least(240, greatest(1, coalesce((p_istek ->> 'sure')::integer, 10)));
  v_adet := least(100, greatest(5, coalesce((p_istek ->> 'adet')::integer, 20)));

  update public.sessions
     set kumanda_istek = jsonb_build_object('tur', v_tur, 'paket', v_paket, 'mod', v_mod, 'sure', v_sure, 'adet', v_adet, 'zorluk', v_zorluk,
                                            't', floor(extract(epoch from clock_timestamp()) * 1000)::bigint)
   where id = p_session and bitti is null;
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;
