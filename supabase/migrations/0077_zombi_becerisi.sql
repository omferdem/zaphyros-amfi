-- 0077: Zombi Kaçışı becerisi (v0.94): barikat ve kurtarma
-- Doğru cevaptan sonra 12 saniyelik beceri aşaması açılır (ejderha ve roketle aynı beceri_baslat / beceri_at / beceri_goster
-- deseni). Beceriyi oyuncu seçmez, sunucu soru sırasına göre dönüşümlü verir: tek sorular barikat, çift sorular kurtarma.
-- Sunucu atış anını (ms) ve başarıyı kendisi hesaplar (ozel.zombi_barikat_tuttu / ozel.zombi_kurtarma_tuttu,
-- src/lib/zombiBeceri.ts ile aynı formül); başarı guc = 100, başarısızlık ve otomatik atış guc = 0.
-- Etkisi zombi_goster sonuçlarından TS tarafında (src/lib/zombi.ts) hesaplanır; veritabanında ek tablo ve ek istek yoktur.
-- Hoca beceriyi oyun turu başına kapatabilir (oyun_turlari.beceri_kapali); kapalıyken zombi eskisi gibi çalışır.

alter table public.oyun_turlari add column if not exists beceri_kapali boolean not null default false;
alter table public.beceri_atislari add column if not exists beceri text;

do $$
begin
  if exists (select 1 from pg_constraint where conrelid = 'public.beceri_atislari'::regclass and conname = 'beceri_atislari_oyun_check') then
    alter table public.beceri_atislari drop constraint beceri_atislari_oyun_check;
  end if;
  alter table public.beceri_atislari add constraint beceri_atislari_oyun_check check (oyun in ('ejderha', 'roket', 'zombi'));
  if not exists (select 1 from pg_constraint where conrelid = 'public.beceri_atislari'::regclass and conname = 'beceri_atislari_beceri_check') then
    alter table public.beceri_atislari add constraint beceri_atislari_beceri_check check (beceri is null or beceri in ('barikat', 'kurtarma'));
  end if;
end $$;

-- Barikat: tahta çıtası 1400 ms'lik turda açılıp kapanır; orta 336 ms açıktır (merkezden +-168 ms)
create or replace function ozel.zombi_barikat_tuttu(p_ms integer)
returns boolean
language sql
immutable
set search_path = ''
as $$ select abs((p_ms % 1400) - 700) <= 168 $$;

-- Kurtarma: tempo 900 ms'de bir vurur; vuruşa +-150 ms içinde dokunmak tutar (ilk vuruş 900. ms'de, erken dokunuş tutmaz)
create or replace function ozel.zombi_kurtarma_tuttu(p_ms integer)
returns boolean
language sql
immutable
set search_path = ''
as $$ select p_ms >= 900 and least(p_ms % 900, 900 - (p_ms % 900)) <= 150 $$;

revoke all on function ozel.zombi_barikat_tuttu(integer) from public;
revoke all on function ozel.zombi_kurtarma_tuttu(integer) from public;

create or replace function public.beceri_baslat(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r         record;
  v_dogru   boolean;
  v_bitis   jsonb;
  v_a       public.beceri_atislari;
  v_n       integer;
  v_beceri  text;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select st.id as adim, st.sira as sira, t.mod, t.beceri_kapali, s.soru_durum, s.lesson_id, s.aktif_tur into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.oyun_turlari t on t.id = s.aktif_tur
  where s.id = p_session and s.bitti is null;
  if not found or r.mod is null or r.mod not in ('ejderha', 'roket', 'zombi') or (r.mod = 'zombi' and r.beceri_kapali) then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  if r.soru_durum is distinct from 'sonuc' then
    return jsonb_build_object('hata', 'sonuc_bekleniyor');
  end if;
  if r.mod = 'roket' then
    v_bitis := ozel.roket_bitis_kontrol(p_session, p_cihaz, r.adim);
    if (v_bitis ->> 'bitirdi')::boolean then
      return jsonb_build_object('hata', 'bitirdi', 'sira', v_bitis -> 'sira');
    end if;
  end if;
  select * into v_a from public.beceri_atislari a where a.session_id = p_session and a.step_id = r.adim and a.cihaz_id = p_cihaz;
  if not found then
    select c.dogru into v_dogru from public.responses c where c.session_id = p_session and c.step_id = r.adim and c.cihaz_id = p_cihaz;
    if v_dogru is null then
      return jsonb_build_object('hata', 'cevap_yok');
    end if;
    if not v_dogru then
      return jsonb_build_object('hata', 'hak_yok');
    end if;
    if r.mod = 'zombi' then
      -- Soru sırası (beceri_goster ile aynı sıralama): tek soru barikat, çift soru kurtarma
      select count(*)::integer into v_n
      from public.lesson_steps x
      where x.lesson_id = r.lesson_id and x.tur = 'soru' and x.tur_id is not distinct from r.aktif_tur and (x.sira, x.id) <= (r.sira, r.adim);
      v_beceri := case when v_n % 2 = 1 then 'barikat' else 'kurtarma' end;
    end if;
    insert into public.beceri_atislari (session_id, step_id, cihaz_id, oyun, beceri)
    values (p_session, r.adim, p_cihaz, r.mod, v_beceri)
    on conflict (session_id, step_id, cihaz_id) do nothing;
    select * into v_a from public.beceri_atislari a where a.session_id = p_session and a.step_id = r.adim and a.cihaz_id = p_cihaz;
  end if;
  return jsonb_build_object(
    'adim', v_a.step_id, 'oyun', v_a.oyun, 'beceri', v_a.beceri,
    'gecen_ms', least(12000, floor(extract(epoch from clock_timestamp() - v_a.basladi) * 1000))::integer,
    'atildi', v_a.atildi is not null, 'bolge', coalesce(v_a.bolge, v_a.beceri), 'guc', v_a.guc, 'otomatik', v_a.otomatik, 'x', v_a.x, 'y', v_a.y
  );
end;
$$;

create or replace function public.beceri_at(p_session uuid, p_adim uuid, p_cihaz text, p_ms integer, p_otomatik boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_a     public.beceri_atislari;
  v_bolge text;
  v_guc   integer;
  v_gecen integer;
  v_ms    integer;
  v_oto   boolean;
  v_x     double precision;
  v_y     double precision;
  v_b     jsonb;
begin
  select a.* into v_a
  from public.beceri_atislari a
  join public.sessions s on s.id = a.session_id and s.aktif_adim = a.step_id and s.bitti is null
  where a.session_id = p_session and a.step_id = p_adim and a.cihaz_id = p_cihaz
  for update of a;
  if not found then
    return jsonb_build_object('hata', 'atis_yok');
  end if;
  if v_a.atildi is not null then
    return jsonb_build_object('hata', 'zaten_atildi', 'bolge', coalesce(v_a.bolge, v_a.beceri), 'guc', v_a.guc, 'x', v_a.x, 'y', v_a.y, 'otomatik', v_a.otomatik);
  end if;
  v_gecen := floor(extract(epoch from clock_timestamp() - v_a.basladi) * 1000)::integer;
  if v_gecen > 16000 then
    return jsonb_build_object('hata', 'sure_doldu');
  end if;
  v_oto := coalesce(p_otomatik, false) or v_gecen > 13500;
  -- İstemcinin ms'si yalnız sunucu ölçümüne 400 ms yakınsa kabul edilir; otomatik atış süre sonundadır
  v_ms := case when v_oto then least(v_gecen, 12000)
               when p_ms is null or abs(p_ms - v_gecen) > 400 then least(v_gecen, 12000)
               else least(greatest(p_ms, 0), 12000) end;
  if v_a.oyun = 'ejderha' then
    select n.x, n.y into v_x, v_y from ozel.ejderha_nisani(v_ms) n;
    v_bolge := ozel.ejderha_bolge(v_x, v_y);
    v_guc := least(100, round(ozel.ejderha_carpan(v_bolge) * 33))::integer;
  elsif v_a.oyun = 'zombi' then
    v_bolge := null;
    v_guc := case
               when v_oto then 0
               when v_a.beceri = 'barikat' and ozel.zombi_barikat_tuttu(v_ms) then 100
               when v_a.beceri = 'kurtarma' and ozel.zombi_kurtarma_tuttu(v_ms) then 100
               else 0 end;
  else
    v_bolge := null;
    v_guc := ozel.turbo_gucu(ozel.turbo_konumu(v_ms));
  end if;
  update public.beceri_atislari a
     set bolge = v_bolge, guc = v_guc, atildi = clock_timestamp(), otomatik = v_oto, x = v_x, y = v_y, ms = v_ms
   where a.session_id = p_session and a.step_id = v_a.step_id and a.cihaz_id = p_cihaz
  returning a.* into v_a;
  if v_a.oyun = 'roket' then
    v_b := ozel.roket_bitis_kontrol(p_session, p_cihaz, null);
  end if;
  return jsonb_build_object('durum', 'tamam', 'bolge', coalesce(v_a.bolge, v_a.beceri), 'guc', v_a.guc, 'otomatik', v_a.otomatik, 'x', v_a.x, 'y', v_a.y, 'ms', v_a.ms)
         || case when coalesce((v_b ->> 'bitirdi')::boolean, false) then jsonb_build_object('bitirdi', true, 'sira', v_b -> 'sira') else '{}'::jsonb end;
end;
$$;

revoke all on function public.beceri_baslat(uuid, text) from public;
revoke all on function public.beceri_at(uuid, uuid, text, integer, boolean) from public;
grant execute on function public.beceri_baslat(uuid, text) to anon, authenticated;
grant execute on function public.beceri_at(uuid, uuid, text, integer, boolean) to anon, authenticated;

-- beceri_goster: atışta bölge yoksa beceri adı ('barikat' ya da 'kurtarma') b alanında döner
create or replace function pg_temp.yama(p_fn text, p_eski text, p_yeni text)
returns void
language plpgsql
as $$
declare
  v_tanim text;
begin
  v_tanim := pg_get_functiondef(p_fn::regprocedure);
  if position(p_yeni in v_tanim) > 0 then
    return;
  end if;
  if position(p_eski in v_tanim) = 0 then
    raise exception 'yama: eski metin % icinde bulunamadi: %', p_fn, left(p_eski, 80);
  end if;
  execute replace(v_tanim, p_eski, p_yeni);
end;
$$;
select pg_temp.yama('public.beceri_goster(uuid,text)', '''b'', a.bolge, ', '''b'', coalesce(a.bolge, a.beceri), ');

-- oyun_kurali: zombi turunda beceri açıksa telefon bunu 'zb' alanından öğrenir (mod alanı değişmez, ısınma ve atış şeridi çıkmaz)
create or replace function public.oyun_kurali(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('mod', t.mod)
       || case when t.atis_durdurulan = s.aktif_adim then jsonb_build_object('dur', true) else '{}'::jsonb end
       || case when t.mod = 'zombi' and not t.beceri_kapali then jsonb_build_object('zb', true) else '{}'::jsonb end
     from public.sessions s
     join public.oyun_turlari t on t.id = s.aktif_tur
     where s.id = p_session and s.bitti is null and t.mod is not null),
    '{}'::jsonb);
$$;
