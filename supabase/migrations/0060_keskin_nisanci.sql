-- 0060: "Keskin Nişancı" oyunu (dürbünle balon, teneke ve oyuncak drone avı)
--
-- Akış: sorunun sonucu açılınca mermisi olan öğrenci nisan_baslat() ile 8 saniyelik atış aşamasını açar. Her doğru cevap
-- bir mermidir, en çok 3 birikir. Öğrenci atışlarını tek mesajda (nisan_gonder) yollar: her atış için geçen süre ve nişan
-- noktası. Hedeflerin yeri sahne tohumundan ve süreden sunucuda yeniden hesaplanır (istemci ve sunucu aynı formülü
-- kullanır); isabet ve puan istemciden alınmaz. Aynı hedefi birden çok öğrenci vurursa sunucu saatine göre ilk gelen tam,
-- sonrakiler yarım puan alır. Bir öğrenci aynı soruda aynı hedefi ikinci kez vuramaz.
-- Puan = hedef puanı x 1,5 (zor soru) x 0,5 (süre dolunca otomatik atış) x 0,25 (teselli mermisi).
-- Sınır: nişan noktası öğrencinin parmağından geldiği için istemciden alınır; hedef yolunu bilen hazırlanmış bir betik
-- kusursuz nişan alabilir. Atış sayısı, zaman ve puan sunucuda sınırlanır.
-- Dünya ölçüsü 160 x 90 birimdir (geniş perde).

create table public.nisan_haklari (
  session_id uuid not null references public.sessions (id) on delete cascade,
  step_id    uuid not null references public.lesson_steps (id) on delete cascade,
  cihaz_id   text not null check (length(cihaz_id) between 8 and 64),
  basladi    timestamptz not null default clock_timestamp(),
  mermi      smallint not null check (mermi between 1 and 3),
  harcanan   smallint not null default 0 check (harcanan between 0 and 3),
  teselli    boolean not null default false,
  zor        boolean not null default false,
  bitti      timestamptz,
  primary key (session_id, step_id, cihaz_id)
);
create table public.nisan_atislari (
  session_id uuid not null,
  step_id    uuid not null,
  cihaz_id   text not null,
  no         smallint not null check (no between 1 and 3),
  an         timestamptz not null,
  ms         integer not null check (ms between 0 and 8000),
  x          real not null,
  y          real not null,
  hedef      smallint check (hedef between 0 and 6),
  puan       integer not null default 0 check (puan between 0 and 225),
  otomatik   boolean not null default false,
  primary key (session_id, step_id, cihaz_id, no),
  foreign key (session_id, step_id, cihaz_id) references public.nisan_haklari (session_id, step_id, cihaz_id) on delete cascade
);
alter table public.nisan_haklari enable row level security;
alter table public.nisan_atislari enable row level security;
create policy "hoca nisan haklarini gorur" on public.nisan_haklari for select to authenticated using (public.oturum_benim(session_id));
create policy "hoca nisan atislarini gorur" on public.nisan_atislari for select to authenticated using (public.oturum_benim(session_id));
grant select on public.nisan_haklari, public.nisan_atislari to authenticated;

-- Sorunun sahne tohumu: herkes (perde ve telefonlar) aynı hedefleri görür
create function ozel.nisan_tohumu(p_step uuid)
returns integer
language sql
immutable
set search_path = ''
as $$ select (pg_catalog.hashtext(p_step::text)::bigint & 2147483647)::integer % 1000000 $$;

-- Hedefler ve t anındaki yerleri. src/lib/nisan.ts ile birebir aynıdır. Altın hedef (6) yalnız dört sahnenin birinde çıkar.
create function ozel.nisan_hedefleri(p_tohum integer, p_ms integer)
returns table (no integer, puan integer, r double precision, x double precision, y double precision)
language sql
immutable
set search_path = ''
as $$
  select h.no, h.puan, h.r::double precision,
         (m.ham - 180 * floor(m.ham / 180)) - 10,
         h.taban + 6 * sin(2 * pi() * p_ms / (1500 + h.no * 170) + 2 * pi() * (p_tohum % (97 + h.no)) / (97 + h.no)::double precision)
  from (values (0, 30, 9.0, 14, 18), (1, 30, 9.0, 14, 34), (2, 40, 7.0, 8, 74), (3, 60, 5.5, 26, 52),
               (4, 70, 6.5, 34, 14), (5, 40, 7.0, 8, 76), (6, 150, 4.5, 42, 58)) as h(no, puan, r, hiz, taban)
  cross join lateral (
    select ((p_tohum * (h.no + 3) * 37) % 1000) / 1000.0::double precision * 180
           + (case when h.no % 2 = 1 then -1 else 1 end) * h.hiz * p_ms / 1000.0::double precision as ham
  ) m
  where h.no < 6 or p_tohum % 4 = 0
$$;

-- Turdaki atışların kesin puanı: aynı sorudaki aynı hedefe ilk atış tam, sonrakiler yarım
create function ozel.nisan_sonuclari(p_session uuid, p_tur uuid)
returns table (cihaz_id text, step_id uuid, an timestamptz, x real, y real, hedef smallint, puan integer, otomatik boolean, ilk boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select s.cihaz_id, s.step_id, s.an, s.x, s.y, s.hedef,
         case when s.hedef is null then 0 when s.s = 1 then s.puan else round(s.puan / 2.0)::integer end,
         s.otomatik, s.hedef is not null and s.s = 1
  from (
    select a.*, row_number() over (partition by a.step_id, a.hedef order by a.an, a.cihaz_id, a.no) as s
    from public.nisan_atislari a
    join public.lesson_steps st on st.id = a.step_id and st.tur_id = p_tur
    where a.session_id = p_session
  ) s
$$;

create function ozel.nisan_hak_json(p_hak public.nisan_haklari)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'adim', p_hak.step_id, 'tohum', ozel.nisan_tohumu(p_hak.step_id), 'mermi', p_hak.mermi, 'teselli', p_hak.teselli,
    'gecen_ms', least(8000, floor(extract(epoch from clock_timestamp() - p_hak.basladi) * 1000))::integer,
    'bitti', p_hak.bitti is not null,
    'atislar', coalesce((select jsonb_agg(jsonb_build_object('x', a.x, 'y', a.y, 'hedef', a.hedef, 'puan', a.puan) order by a.no)
                         from public.nisan_atislari a where a.session_id = p_hak.session_id and a.step_id = p_hak.step_id and a.cihaz_id = p_hak.cihaz_id), '[]'::jsonb)
  )
$$;

create function public.nisan_baslat(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r        record;
  v_hak    public.nisan_haklari;
  v_son    record;
  v_dogru  boolean;
  v_kalan  integer := 0;
  v_yeni   integer;
  v_mermi  integer;
  v_tes    boolean := false;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select st.id as adim, st.sira, t.id as tur, t.mod, t.teselli, coalesce(lower(q.ek ->> 'zorluk') = 'zor', false) as zor, s.soru_durum
    into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.questions q on q.id = st.question_id
  join public.oyun_turlari t on t.id = s.aktif_tur
  where s.id = p_session and s.bitti is null;
  if not found or r.mod is distinct from 'nisan' then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  if r.soru_durum is distinct from 'sonuc' then
    return jsonb_build_object('hata', 'sonuc_bekleniyor');
  end if;
  -- Aynı cihazın eşzamanlı iki isteği mermiyi iki kez saymasın
  perform pg_advisory_xact_lock(hashtext('nisan:' || p_session::text || p_cihaz));
  select * into v_hak from public.nisan_haklari h where h.session_id = p_session and h.step_id = r.adim and h.cihaz_id = p_cihaz;
  if found then
    return ozel.nisan_hak_json(v_hak);
  end if;
  -- Önceki atış aşamasından artan mermi ve ondan sonraki doğru cevaplar
  select h.mermi, h.harcanan, h.teselli, st.sira, st.id as adim into v_son
  from public.nisan_haklari h
  join public.lesson_steps st on st.id = h.step_id and st.tur_id = r.tur
  where h.session_id = p_session and h.cihaz_id = p_cihaz
  order by st.sira desc, st.id desc limit 1;
  if found and not v_son.teselli then
    v_kalan := v_son.mermi - v_son.harcanan;
  end if;
  select count(*)::integer into v_yeni
  from public.responses c
  join public.lesson_steps st on st.id = c.step_id and st.tur_id = r.tur
  where c.session_id = p_session and c.cihaz_id = p_cihaz and c.dogru
    and (st.sira, st.id) <= (r.sira, r.adim)
    and (v_son.adim is null or (st.sira, st.id) > (v_son.sira, v_son.adim));
  v_mermi := least(3, v_kalan + v_yeni);
  if v_mermi = 0 then
    select c.dogru into v_dogru from public.responses c where c.session_id = p_session and c.step_id = r.adim and c.cihaz_id = p_cihaz;
    if v_dogru is null then
      return jsonb_build_object('hata', 'cevap_yok');
    end if;
    if not r.teselli then
      return jsonb_build_object('hata', 'hak_yok');
    end if;
    v_mermi := 1;
    v_tes := true;
  end if;
  insert into public.nisan_haklari (session_id, step_id, cihaz_id, mermi, teselli, zor)
  values (p_session, r.adim, p_cihaz, v_mermi, v_tes, r.zor)
  returning * into v_hak;
  return ozel.nisan_hak_json(v_hak);
end;
$$;

-- p_atislar: [{"ms": 0..8000, "x": 0..160, "y": 0..90, "otomatik": false}, ...] en çok mermi kadar, zamana göre sıralı.
create function public.nisan_gonder(p_session uuid, p_cihaz text, p_atislar jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_hak    public.nisan_haklari;
  v_gecen  integer;
  v_atis   jsonb;
  v_no     integer := 0;
  v_ms     integer;
  v_onceki integer := 0;
  v_x      double precision;
  v_y      double precision;
  v_oto    boolean;
  v_hedef  record;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select h.* into v_hak
  from public.nisan_haklari h
  join public.sessions s on s.id = h.session_id and s.aktif_adim = h.step_id and s.bitti is null
  where h.session_id = p_session and h.cihaz_id = p_cihaz
  for update of h;
  if not found then
    return jsonb_build_object('hata', 'atis_yok');
  end if;
  if v_hak.bitti is not null then
    return jsonb_build_object('hata', 'zaten_atildi') || ozel.nisan_hak_json(v_hak);
  end if;
  v_gecen := floor(extract(epoch from clock_timestamp() - v_hak.basladi) * 1000)::integer;
  -- Çok geç gelen gönderi sayılmaz; mermiler öğrencide kalır
  if v_gecen > 14000 then
    update public.nisan_haklari h set bitti = clock_timestamp()
     where h.session_id = p_session and h.step_id = v_hak.step_id and h.cihaz_id = p_cihaz;
    return jsonb_build_object('hata', 'sure_doldu');
  end if;
  if p_atislar is null or jsonb_typeof(p_atislar) <> 'array' or jsonb_array_length(p_atislar) > v_hak.mermi then
    return jsonb_build_object('hata', 'atis_gecersiz');
  end if;
  -- Önce hepsi denetlenir; biri bozuksa hiçbiri yazılmaz
  for v_atis in select e from jsonb_array_elements(p_atislar) e loop
    if jsonb_typeof(v_atis -> 'ms') is distinct from 'number' or jsonb_typeof(v_atis -> 'x') is distinct from 'number' or jsonb_typeof(v_atis -> 'y') is distinct from 'number' then
      return jsonb_build_object('hata', 'atis_gecersiz');
    end if;
    v_x := (v_atis ->> 'x')::double precision;
    v_y := (v_atis ->> 'y')::double precision;
    if (v_atis ->> 'ms')::numeric < v_onceki or (v_atis ->> 'ms')::numeric > 8000 or (v_atis ->> 'ms')::numeric > v_gecen + 700
       or v_x < 0 or v_x > 160 or v_y < 0 or v_y > 90 then
      return jsonb_build_object('hata', 'zaman_gecersiz');
    end if;
    v_onceki := floor((v_atis ->> 'ms')::numeric)::integer;
  end loop;
  for v_atis in select e from jsonb_array_elements(p_atislar) e loop
    v_no := v_no + 1;
    v_ms := floor((v_atis ->> 'ms')::numeric)::integer;
    v_x := (v_atis ->> 'x')::double precision;
    v_y := (v_atis ->> 'y')::double precision;
    v_oto := coalesce(v_atis -> 'otomatik' = 'true'::jsonb, false);
    select h.no, h.puan into v_hedef
    from ozel.nisan_hedefleri(ozel.nisan_tohumu(v_hak.step_id), v_ms) h
    where sqrt((h.x - v_x) ^ 2 + (h.y - v_y) ^ 2) <= h.r
      and not exists (select 1 from public.nisan_atislari a
                      where a.session_id = p_session and a.step_id = v_hak.step_id and a.cihaz_id = p_cihaz and a.hedef = h.no)
    order by h.puan desc, h.no limit 1;
    insert into public.nisan_atislari (session_id, step_id, cihaz_id, no, an, ms, x, y, hedef, puan, otomatik)
    values (p_session, v_hak.step_id, p_cihaz, v_no, v_hak.basladi + make_interval(secs => v_ms / 1000.0), v_ms, v_x, v_y, v_hedef.no,
            case when v_hedef.no is null then 0 else round(v_hedef.puan * (case when v_hak.zor then 1.5 else 1 end) * (case when v_oto then 0.5 else 1 end) * (case when v_hak.teselli then 0.25 else 1 end))::integer end,
            v_oto);
  end loop;
  update public.nisan_haklari h set harcanan = v_no, bitti = clock_timestamp()
   where h.session_id = p_session and h.step_id = v_hak.step_id and h.cihaz_id = p_cihaz
  returning h.* into v_hak;
  return jsonb_build_object('durum', 'tamam') || ozel.nisan_hak_json(v_hak);
end;
$$;

-- Perde ve kumanda: etkin turun atışları ve kişi/takım toplamları
create function public.nisan_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tur  public.oyun_turlari;
  v_adim uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.aktif_adim into v_adim from public.sessions s where s.id = p_session;
  select t.* into v_tur from public.sessions s join public.oyun_turlari t on t.id = s.aktif_tur where s.id = p_session;
  if not found or v_tur.mod is distinct from 'nisan' then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  return (
    with atis as (
      select a.*, coalesce(ozel.oyuncu_adi(p_session, a.cihaz_id), 'Öğrenci') as ad, u.takim
      from ozel.nisan_sonuclari(p_session, v_tur.id) a
      left join public.takim_uyeleri u on u.session_id = p_session and u.cihaz_id = a.cihaz_id
    )
    select jsonb_build_object(
      'adim', v_adim, 'tohum', case when v_adim is null then null else ozel.nisan_tohumu(v_adim) end,
      'bekleyen', (select count(*) from public.nisan_haklari h where h.session_id = p_session and h.step_id = v_adim and h.bitti is null and h.basladi > clock_timestamp() - interval '14 seconds'),
      'atislar', coalesce((select jsonb_agg(jsonb_build_object('ad', s.ad, 'takim', s.takim, 'puan', s.puan, 'x', s.x, 'y', s.y, 'hedef', s.hedef, 'ilk', s.ilk, 'otomatik', s.otomatik, 'adim', s.step_id) order by s.an)
                          from (select * from atis order by an desc limit 40) s), '[]'::jsonb),
      'oyuncular', coalesce((select jsonb_agg(jsonb_build_object('ad', g.ad, 'takim', g.takim, 'puan', g.puan, 'atis', g.n, 'isabet', g.isabet) order by g.puan desc, g.isabet desc, g.ad)
                          from (select cihaz_id, max(ad) as ad, max(takim) as takim, sum(puan)::integer as puan, count(*)::integer as n, count(hedef)::integer as isabet from atis group by cihaz_id) g), '[]'::jsonb),
      'takimlar', coalesce((select jsonb_agg(jsonb_build_object('takim', g.takim, 'puan', g.puan, 'atis', g.n) order by g.puan desc, g.takim)
                          from (select takim, sum(puan)::integer as puan, count(*)::integer as n from atis where takim is not null group by takim) g), '[]'::jsonb)
    )
  );
end;
$$;

-- Telefon: kendi toplamı, sırası ve elindeki mermi
create function public.nisan_benim(p_session uuid, p_cihaz text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with tur as (
    select t.id from public.sessions s join public.oyun_turlari t on t.id = s.aktif_tur
    where s.id = p_session and t.mod = 'nisan'
  ), g as (
    select a.cihaz_id, sum(a.puan)::integer as puan, count(*)::integer as atis, count(a.hedef)::integer as isabet
    from tur cross join lateral ozel.nisan_sonuclari(p_session, tur.id) a
    group by a.cihaz_id
  ), s as (
    select g.*, rank() over (order by puan desc, isabet desc) as sira, count(*) over () as oyuncu from g
  )
  select case when not exists (select 1 from tur) then jsonb_build_object('hata', 'oyun_degil')
    else coalesce((select jsonb_build_object('puan', puan, 'atis', atis, 'isabet', isabet, 'sira', sira, 'oyuncu', oyuncu) from s where cihaz_id = p_cihaz),
                  jsonb_build_object('puan', 0, 'atis', 0, 'isabet', 0, 'sira', null, 'oyuncu', (select count(*) from g))) end
$$;

revoke all on function ozel.nisan_tohumu(uuid)                           from public;
revoke all on function ozel.nisan_hedefleri(integer, integer)            from public;
revoke all on function ozel.nisan_sonuclari(uuid, uuid)                  from public;
revoke all on function ozel.nisan_hak_json(public.nisan_haklari)         from public;
revoke all on function public.nisan_baslat(uuid, text)                   from public;
revoke all on function public.nisan_gonder(uuid, text, jsonb)            from public;
revoke all on function public.nisan_goster(uuid, text)                   from public;
revoke all on function public.nisan_benim(uuid, text)                    from public;
grant execute on function public.nisan_baslat(uuid, text)        to anon, authenticated;
grant execute on function public.nisan_gonder(uuid, text, jsonb) to anon, authenticated;
grant execute on function public.nisan_goster(uuid, text)        to anon, authenticated;
grant execute on function public.nisan_benim(uuid, text)         to anon, authenticated;

-- Telefon kumandasından da başlatılabilir (0055 tanımının aynısı; yalnız oyun listesi genişledi)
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
  if v_mod not in ('oneri', '', 'takim', 'halat', 'hoca', 'zombi', 'roket', 'ejderha', 'arena', 'kule', 'kale', 'merdiven', 'orman', 'okculuk', 'dart', 'nisan') then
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

-- Etkinlik temizliği nişan kayıtlarını da siler (0057 tanımı, iki satır eklendi)
create or replace function ozel.etkinlik_temizle()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_oturumlar uuid[];
  v_silinen   integer := 0;
  v_n         integer;
begin
  select coalesce(array_agg(s.id), '{}') into v_oturumlar
  from public.sessions s
  where s.tur = 'etkinlik'
    and (s.bitti < now() - interval '24 hours' or (s.bitti is null and s.basladi < now() - interval '36 hours'));
  delete from public.hedef_atislari where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.nisan_haklari where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.responses where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.takim_uyeleri where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.sinif_olaylari where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.session_players where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  return v_silinen;
end;
$$;
