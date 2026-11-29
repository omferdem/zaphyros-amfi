-- 0057: İki mod (genel etkinlik / ders), "Kodla yoklama (yedek)", takım kilidi, etkinlik verisinin 24 saatte silinmesi
--
-- Kullanıcı kararı (29 Kasım 2026, v0.73):
-- * sessions.tur ('ders' | 'etkinlik') modun tek kaynağıdır; gizli __etkinlik_* şubelerinin oturumu kendiliğinden etkinlik olur.
--   Etkinlikte yoklama hiç yazılmaz; takma ad 2-16 karakterdir, küfür engellenir, aynı ada sayı eklenir.
-- * Derste yoklamayı karekod yazar. Ders kodu yalnızca hocanın süreli açtığı yedek modda (ve projeksiyonsuz derste yoklama
--   açıkken) yazar; bu kayıtlar yontem = 'kod' olarak ayrı tutulur, aynı öğrenci sonra karekod okutursa 'qr' olur.
-- * Yoklama penceresi her açılışta bir tur sayılır (sessions.yoklama_turu).
-- * Oyun başlamışken öğrenci takım değiştiremez.
-- * Etkinlik oturumunun takma ad, cevap, takım, atış ve sınıf olayı kayıtları bittikten 24 saat sonra silinir.

-- ---------------------------------------------------------------------------
-- Oturum türü, yedek yoklama, tur sayacı
alter table public.sessions add column tur text not null default 'ders' check (tur in ('ders', 'etkinlik'));
alter table public.sessions add column kod_yoklama_bitis timestamptz;
alter table public.sessions add column yoklama_turu integer not null default 0;

update public.sessions s set tur = 'etkinlik', yoklama_acik = false
from public.courses c where c.id = s.course_id and c.kod like '\_\_etkinlik\_%';
update public.sessions set yoklama_turu = 1 where tur = 'ders' and (yoklama_acik or exists (select 1 from public.attendance a where a.session_id = id));

create function ozel.oturum_turu_yaz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.tur := case when exists (select 1 from public.courses c where c.id = new.course_id and c.kod like '\_\_etkinlik\_%') then 'etkinlik' else 'ders' end;
  else
    new.tur := old.tur;
  end if;
  if new.tur = 'etkinlik' then
    new.yoklama_acik := false;
    new.kod_yoklama_bitis := null;
  elsif new.yoklama_acik and (tg_op = 'INSERT' or not old.yoklama_acik) then
    new.yoklama_turu := case when tg_op = 'INSERT' then 1 else old.yoklama_turu + 1 end;
  end if;
  if new.bitti is not null then
    new.kod_yoklama_bitis := null;
  end if;
  return new;
end;
$$;
create trigger oturum_turu before insert or update on public.sessions
  for each row execute function ozel.oturum_turu_yaz();

alter table public.attendance drop constraint if exists attendance_yontem_check;
alter table public.attendance add constraint attendance_yontem_check check (yontem in ('qr', 'elle', 'kod'));

-- Ders kodu şu an yoklama yazıyor mu?
create function ozel.kod_yoklama_acik(p_session uuid)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sessions s
    where s.id = p_session and s.bitti is null and s.tur = 'ders'
      and (s.kod_yoklama_bitis > clock_timestamp() or (s.telefon_modu and s.yoklama_acik))
  );
$$;

-- Hoca (anahtarsız) ya da kumanda (anahtarla): p_dk 0 kapatır, -1 elle kapatılana kadar, 1-30 dakika süreli açar.
create function public.kod_yoklama_ayarla(p_session uuid, p_dk integer, p_anahtar text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if p_dk is null or p_dk < -1 or p_dk > 30 then
    return jsonb_build_object('hata', 'sure_gecersiz');
  end if;
  update public.sessions
     set kod_yoklama_bitis = case when p_dk = 0 then null when p_dk = -1 then 'infinity'::timestamptz else clock_timestamp() + make_interval(mins => p_dk) end
   where id = p_session and bitti is null and tur = 'ders';
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Hoca ve kumanda için yoklama özeti
create function public.yoklama_ozeti(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  return (
    select jsonb_build_object(
      'tur', s.tur,
      'acik', s.yoklama_acik and s.bitti is null,
      'tur_no', s.yoklama_turu,
      'kod_acik', ozel.kod_yoklama_acik(s.id),
      -- Süresiz açıkken ve projeksiyonsuz derste kalan süre boştur
      'kod_kalan_sn', case when s.kod_yoklama_bitis > clock_timestamp() and s.kod_yoklama_bitis < 'infinity' then ceil(extract(epoch from s.kod_yoklama_bitis - clock_timestamp()))::integer end,
      'sayi', (select count(*) from public.attendance a where a.session_id = s.id),
      'kod_sayi', (select count(*) from public.attendance a where a.session_id = s.id and a.yontem = 'kod'),
      'mevcut', (select count(*) from public.students st where st.course_id = s.course_id)
    )
    from public.sessions s where s.id = p_session
  );
end;
$$;

-- Öğrenci sayfası: mod ve yoklamanın durumu (kişisel veri yoktur)
create function public.oturum_bilgisi(p_session uuid)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('tur', s.tur, 'bitti', s.bitti is not null, 'yoklama_acik', s.yoklama_acik and s.bitti is null, 'kod_yoklama', ozel.kod_yoklama_acik(s.id))
     from public.sessions s where s.id = p_session),
    jsonb_build_object('hata', 'oturum_yok'));
$$;

-- Derste görünen ad: ad + soyadın baş harfi ("Elif K."). 0018'deki "yalnız ilk ad" kararının yerini alır; aynı kısaltma iki
-- yoklamalı öğrencide çakışırsa soyadın iki harfi yazılır.
create or replace function ozel.ilk_ad(p_session uuid, p_student uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  with s as (
    select btrim(st.ad_soyad) as ad,
           case when btrim(st.ad_soyad) ~ '\s' then regexp_replace(btrim(st.ad_soyad), '\s+\S+$', '') else btrim(st.ad_soyad) end as ilk,
           case when btrim(st.ad_soyad) ~ '\s' then regexp_replace(btrim(st.ad_soyad), '^.*\s', '') else '' end as soyad
    from public.students st
    where st.id = p_student
  )
  select case
           when s.soyad = '' then s.ad
           when exists (
             select 1
             from public.attendance a
             join public.students o on o.id = a.student_id
             where a.session_id = p_session and o.id <> p_student
               and lower(regexp_replace(btrim(o.ad_soyad), '\s+\S+$', '')) = lower(s.ilk)
               and lower(left(regexp_replace(btrim(o.ad_soyad), '^.*\s', ''), 1)) = lower(left(s.soyad, 1))
           ) then s.ilk || ' ' || left(s.soyad, 2) || '.'
           else s.ilk || ' ' || left(s.soyad, 1) || '.'
         end
  from s;
$$;

-- ---------------------------------------------------------------------------
-- Kodla giriş: bilet yalnızca ders kodu yoklama yazarken verilir ve karekod biletinden ayrı imzalanır
create or replace function public.kodla_katil(p_kod text, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_kod     text := regexp_replace(coalesce(p_kod, ''), '[^0-9]', '', 'g');
  v_pencere bigint := ozel.pencere();
  v_dakika  bigint := floor(extract(epoch from clock_timestamp()) / 60)::bigint;
  r         record;
  v_sonuc   jsonb;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if length(v_kod) <> 6 then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  select s.id, s.tur, s.yoklama_acik, s.baslik, c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), '') as ders, g.anahtar
    into r
  from public.sessions s
  join ozel.session_secrets g on g.session_id = s.id
  join public.courses c on c.id = s.course_id
  where s.bitti is null
    and s.basladi > now() - interval '12 hours'
    and (
      (not s.telefon_modu and v_kod = ozel.ders_kodu(g.anahtar, 0))
      or (s.telefon_modu and v_kod in (ozel.ders_kodu(g.anahtar, v_dakika), ozel.ders_kodu(g.anahtar, v_dakika - 1), ozel.ders_kodu(g.anahtar, v_dakika - 2)))
    )
  order by s.basladi desc
  limit 1;

  if not found then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  v_sonuc := jsonb_build_object('oturum', r.id, 'tur', r.tur, 'ders', r.ders, 'baslik', r.baslik, 'yoklama', r.yoklama_acik, 'kod_yoklama', ozel.kod_yoklama_acik(r.id));
  if ozel.kod_yoklama_acik(r.id) then
    v_sonuc := v_sonuc || jsonb_build_object('bilet', v_pencere::text || '.' || ozel.kod(r.anahtar, v_pencere, 'kodbilet:' || p_cihaz));
  end if;
  return v_sonuc;
end;
$$;

create or replace function public.check_in(p_session uuid, p_bilet text, p_cihaz text, p_ogrenci_no text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_anahtar  text;
  v_course   uuid;
  v_acik     boolean;
  v_bitti    timestamptz;
  v_pencere  bigint;
  v_kaynak   text;
  v_no       text := upper(regexp_replace(coalesce(p_ogrenci_no, ''), '\s', '', 'g'));
  v_student  uuid;
  v_ad       text;
  v_mevcut   text;
  v_diger    uuid;
  v_kisa     text;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if p_bilet is null or p_bilet !~ '^[0-9]{1,15}\.[0-9a-f]{16}$' then
    return jsonb_build_object('hata', 'bilet_gecersiz');
  end if;
  if v_no !~ '^[0-9A-Z]{1,20}$' then
    return jsonb_build_object('hata', 'numara_gecersiz');
  end if;

  select g.anahtar, s.course_id, s.yoklama_acik, s.bitti
    into v_anahtar, v_course, v_acik, v_bitti
  from public.sessions s
  join ozel.session_secrets g on g.session_id = s.id
  where s.id = p_session;

  if v_anahtar is null then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  if v_bitti is not null then
    return jsonb_build_object('hata', 'yoklama_kapali');
  end if;

  v_pencere := split_part(p_bilet, '.', 1)::bigint;
  v_kaynak := case split_part(p_bilet, '.', 2)
    when ozel.kod(v_anahtar, v_pencere, 'bilet:' || p_cihaz) then 'qr'
    when ozel.kod(v_anahtar, v_pencere, 'kodbilet:' || p_cihaz) then 'kod'
  end;
  if v_kaynak is null or ozel.pencere() - v_pencere not between 0 and 18 then
    return jsonb_build_object('hata', 'bilet_gecersiz');
  end if;
  if (v_kaynak = 'qr' and not v_acik) or (v_kaynak = 'kod' and not ozel.kod_yoklama_acik(p_session)) then
    return jsonb_build_object('hata', 'yoklama_kapali');
  end if;

  select st.id, st.ad_soyad into v_student, v_ad
  from public.students st
  where st.course_id = v_course and upper(st.ogrenci_no) = v_no;

  if v_student is null then
    return jsonb_build_object('hata', 'liste_disi');
  end if;

  -- Ekranda tam ad yerine "Ad S." biçimi gösterilir.
  v_kisa := split_part(btrim(v_ad), ' ', 1);
  if btrim(v_ad) ~ '\s' then
    v_kisa := v_kisa || ' ' || left(regexp_replace(btrim(v_ad), '^.*\s', ''), 1) || '.';
  end if;

  -- Bu numara bu oturumda zaten yoklamaya girdi mi?
  select a.cihaz_id into v_mevcut
  from public.attendance a
  where a.session_id = p_session and a.student_id = v_student;

  if found then
    if v_mevcut = p_cihaz then
      -- İkinci okutma kaydı çoğaltmaz; karekod, kodla yazılmış kaydın kaynağını yükseltir (ilk saat korunur)
      if v_kaynak = 'qr' then
        update public.attendance set yontem = 'qr' where session_id = p_session and student_id = v_student and yontem = 'kod';
      end if;
      return jsonb_build_object('durum', 'tamam', 'ad', v_kisa, 'zaten', true, 'kaynak', v_kaynak);
    end if;
    return jsonb_build_object('hata', 'numara_kullanildi');
  end if;

  -- Bu cihazdan bu oturumda başka bir numara girildi mi?
  select a.student_id into v_diger
  from public.attendance a
  where a.session_id = p_session and a.cihaz_id = p_cihaz;

  if found then
    return jsonb_build_object('hata', 'cihaz_kullanildi');
  end if;

  begin
    insert into public.attendance (session_id, student_id, cihaz_id, yontem)
    values (p_session, v_student, p_cihaz, v_kaynak);
  exception when unique_violation then
    return jsonb_build_object('hata', 'tekrar_dene');
  end;

  return jsonb_build_object('durum', 'tamam', 'ad', v_kisa, 'zaten', false, 'kaynak', v_kaynak);
end;
$$;

-- Derste numarayla kimlik: yedek mod açıksa yoklama da yazılır ('kod'); aynı cihaz-numara kuralı korunur
create or replace function public.numarayla_katil(p_session uuid, p_cihaz text, p_numara text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_no      text := btrim(coalesce(p_numara, ''));
  v_ders    uuid;
  v_ogr     public.students;
  v_ilk     text;
  v_soyad   text;
  v_ad      text;
  v_yazildi boolean := false;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if v_no !~ '^[0-9A-Za-z]{1,20}$' then
    return jsonb_build_object('hata', 'numara_gecersiz');
  end if;
  select s.course_id into v_ders from public.sessions s where s.id = p_session and s.bitti is null and s.tur = 'ders';
  if v_ders is null then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  select * into v_ogr from public.students st where st.course_id = v_ders and lower(st.ogrenci_no) = lower(v_no);
  if not found then
    return jsonb_build_object('hata', 'numara_gecersiz');
  end if;
  -- Aynı numara bu oturumda başka cihazdan alınmış mı?
  if exists (select 1 from public.session_players p where p.session_id = p_session and p.cihaz_id <> p_cihaz and p.ogrenci_id = v_ogr.id) then
    return jsonb_build_object('hata', 'numara_kullanildi');
  end if;
  v_ilk := case when btrim(v_ogr.ad_soyad) ~ '\s' then regexp_replace(btrim(v_ogr.ad_soyad), '\s+\S+$', '') else btrim(v_ogr.ad_soyad) end;
  v_soyad := case when btrim(v_ogr.ad_soyad) ~ '\s' then regexp_replace(btrim(v_ogr.ad_soyad), '^.*\s', '') else '' end;
  -- Derste görünen ad "ad + soyadın baş harfi"dir
  v_ad := left(btrim(v_ilk || coalesce(' ' || nullif(left(v_soyad, 1), '') || '.', '')), 24);
  begin
    insert into public.session_players (session_id, cihaz_id, takma_ad, ogrenci_id) values (p_session, p_cihaz, v_ad, v_ogr.id)
    on conflict (session_id, cihaz_id) do update set takma_ad = excluded.takma_ad, ogrenci_id = excluded.ogrenci_id;
  exception when unique_violation then
    v_ad := left(v_ilk || ' ' || left(v_soyad, 2) || '.', 24);
    begin
      insert into public.session_players (session_id, cihaz_id, takma_ad, ogrenci_id) values (p_session, p_cihaz, v_ad, v_ogr.id)
      on conflict (session_id, cihaz_id) do update set takma_ad = excluded.takma_ad, ogrenci_id = excluded.ogrenci_id;
    exception when unique_violation then
      return jsonb_build_object('hata', 'numara_kullanildi');
    end;
  end;
  if ozel.kod_yoklama_acik(p_session)
     and not exists (select 1 from public.attendance a where a.session_id = p_session and a.cihaz_id = p_cihaz and a.student_id <> v_ogr.id) then
    insert into public.attendance (session_id, student_id, cihaz_id, yontem) values (p_session, v_ogr.id, p_cihaz, 'kod')
    on conflict do nothing;
  end if;
  v_yazildi := exists (select 1 from public.attendance a where a.session_id = p_session and a.student_id = v_ogr.id and a.cihaz_id = p_cihaz);
  return jsonb_build_object('durum', 'tamam', 'ad', v_ad, 'yoklama', v_yazildi);
end;
$$;

-- ---------------------------------------------------------------------------
-- Takma ad: etkinlikte 2-16 karakter, küfürsüz, aynı ada sayı eklenir
create function ozel.ad_uygunsuz(p_ad text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  with t as (select translate(lower(replace(replace(p_ad, 'İ', 'i'), 'I', 'ı')), 'çğıöşü013457@$', 'cgiosuoieastas') as s)
  select
    -- Kısa sözcükler yalnızca tek başına (klasik, müzik gibi adlar engellenmesin)
    exists (select 1 from t, regexp_split_to_table(t.s, '[^a-z]+') w where w in ('aq', 'mk', 'amk', 'amq', 'sik', 'got', 'pic', 'oc', 'ibne', 'yarak', 'meme', 'sex', 'seks'))
    or exists (select 1 from t where regexp_replace(t.s, '[^a-z]', '', 'g') ~ '(orospu|orosbu|yarrak|pezevenk|kahpe|siktir|sikeyim|sikerim|amina|aminakoy|amcik|gotveren|serefsiz|fuck|bitch|nigger|porno)');
$$;

create or replace function public.takma_ad_al(p_session uuid, p_cihaz text, p_ad text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ad    text := left(regexp_replace(btrim(coalesce(p_ad, '')), '\s+', ' ', 'g'), 24);
  v_tur   text;
  v_aday  text;
  i       integer;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if length(v_ad) < 2 then
    return jsonb_build_object('hata', 'ad_kisa');
  end if;
  select s.tur into v_tur from public.sessions s where s.id = p_session and s.bitti is null;
  if v_tur is null then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  if v_tur = 'etkinlik' then
    if length(v_ad) > 16 then
      return jsonb_build_object('hata', 'ad_uzun');
    end if;
    if ozel.ad_uygunsuz(v_ad) then
      return jsonb_build_object('hata', 'ad_uygunsuz');
    end if;
    perform pg_advisory_xact_lock(hashtext('ad:' || p_session::text));
    for i in 1..300 loop
      v_aday := case when i = 1 then v_ad else btrim(left(v_ad, 16 - length(i::text))) || i::text end;
      exit when not exists (select 1 from public.session_players p where p.session_id = p_session and p.cihaz_id <> p_cihaz and lower(p.takma_ad) = lower(v_aday));
    end loop;
    v_ad := v_aday;
  end if;
  begin
    insert into public.session_players (session_id, cihaz_id, takma_ad) values (p_session, p_cihaz, v_ad)
    on conflict (session_id, cihaz_id) do update set takma_ad = excluded.takma_ad;
  exception when unique_violation then
    return jsonb_build_object('hata', 'ad_kullaniliyor');
  end;
  return jsonb_build_object('durum', 'tamam', 'ad', v_ad);
end;
$$;

-- ---------------------------------------------------------------------------
-- Takım kilidi: cevap verdiyse ya da oyunun sorusu açıldıysa takım değiştirilemez (yeni gelen yine seçebilir)
create or replace function public.takim_sec(p_session uuid, p_cihaz text, p_takim integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sayi   integer;
  v_mevcut smallint;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if not exists (select 1 from public.sessions s where s.id = p_session and s.bitti is null) then
    return jsonb_build_object('hata', 'ders_yok');
  end if;
  select a.sayi into v_sayi from public.takim_ayar a where a.session_id = p_session;
  if coalesce(v_sayi, 0) = 0 then
    return jsonb_build_object('hata', 'takim_modu_kapali');
  end if;
  if p_takim is null or p_takim < 1 or p_takim > v_sayi then
    return jsonb_build_object('hata', 'takim_gecersiz');
  end if;
  if ozel.sinif_adi(p_session, p_cihaz) is null then
    return jsonb_build_object('hata', 'katilmadin');
  end if;
  perform pg_advisory_xact_lock(hashtext('takim:' || p_session::text || p_cihaz));
  select u.takim into v_mevcut from public.takim_uyeleri u where u.session_id = p_session and u.cihaz_id = p_cihaz;
  if v_mevcut is not null and v_mevcut <> p_takim
     and (exists (select 1 from public.responses r where r.session_id = p_session and r.cihaz_id = p_cihaz)
          or exists (select 1 from public.sessions s where s.id = p_session and s.aktif_tur is not null and s.aktif_adim is not null)) then
    return jsonb_build_object('hata', 'kilitli');
  end if;
  insert into public.takim_uyeleri (session_id, cihaz_id, takim) values (p_session, p_cihaz, p_takim)
  on conflict (session_id, cihaz_id) do update set takim = excluded.takim;
  return jsonb_build_object('durum', 'tamam', 'takim', p_takim);
end;
$$;

-- ---------------------------------------------------------------------------
-- Etkinlik verisinin silinmesi: bittikten 24 saat sonra (hiç bitirilmeyen oturum başladıktan 36 saat sonra)
create function ozel.etkinlik_temizle()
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

revoke all on function ozel.oturum_turu_yaz()                       from public;
revoke all on function ozel.kod_yoklama_acik(uuid)                  from public;
revoke all on function ozel.ad_uygunsuz(text)                       from public;
revoke all on function ozel.etkinlik_temizle()                      from public;
revoke all on function public.kod_yoklama_ayarla(uuid, integer, text) from public;
revoke all on function public.yoklama_ozeti(uuid, text)             from public;
revoke all on function public.oturum_bilgisi(uuid)                  from public;
grant execute on function public.kod_yoklama_ayarla(uuid, integer, text) to anon, authenticated;
grant execute on function public.yoklama_ozeti(uuid, text)          to anon, authenticated;
grant execute on function public.oturum_bilgisi(uuid)               to anon, authenticated;

-- Saat başı temizlik (pg_cron Supabase'de vardır; yerel testte yoktur)
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('etkinlik-temizligi', '17 * * * *', 'select ozel.etkinlik_temizle()');
  end if;
end $$;
