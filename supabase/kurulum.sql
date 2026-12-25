-- ZAPEDU kurulum SQL'i (bu dosya otomatik üretilir, elle düzenleme; kaynağı supabase/migrations)
-- Yeni bir Supabase projesinde SQL Editor'e bu dosyanın tamamını yapıştırıp bir kez çalıştır.
-- İçerdiği migration'lar: 0001_saglik.sql, 0002_yoklama.sql, 0003_ders_akisi.sql, 0004_ders_icerigi.sql, 0005_bilgi_yarismasi.sql, 0006_telefon_modu.sql, 0007_donem_sube_plan.sql, 0008_sube_gorunur.sql, 0009_uyandir.sql, 0010_tartisma.sql, 0011_kumanda_dersi_bitir.sql, 0012_quiz.sql, 0013_misafir_ogrenci.sql, 0014_sinif_etkilesimi.sql, 0015_takim_yarismasi.sql, 0016_hocayla_yaris.sql, 0017_bilgi_merdiveni.sql, 0018_ilk_ad.sql, 0019_oyun_adimi.sql, 0020_yoklama_haftalari.sql, 0021_pencere_6sn.sql, 0022_oturum_quizi.sql, 0023_acik_uclu_zombi.sql, 0024_kumanda_notu.sql, 0025_acik_uclu_sure.sql, 0026_devam_serisi.sql, 0027_hoca_davetleri.sql, 0028_etkinlik_fotograflari.sql, 0029_kod_yoklama_vermez.sql, 0030_sabit_ders_kodu.sql, 0031_kumanda_istegi.sql, 0032_slayt_gorseli_herkese.sql, 0033_slayt_gorseli_telefon_modu.sql, 0034_not_defteri.sql, 0035_kumanda_kale.sql, 0036_oyun_turlari.sql, 0037_katki_sil_hoca_yaris.sql, 0038_puan_turu_lobi.sql, 0039_takim_soru_ozeti.sql, 0040_kumanda_soru_sayisi.sql, 0041_takim_oyuncu_sonuclari.sql, 0042_soru_jokerleri.sql, 0043_kumanda_orman.sql, 0044_hizli_cevap.sql, 0045_ekran_goruntusu_kumanda_notu.sql, 0046_takim_on.sql, 0047_test_botu.sql, 0048_tur_sirasi.sql, 0049_final_turu.sql, 0050_kumanda_zorluk.sql, 0051_etkinlikler.sql, 0052_etkinlik_arsiv_akis.sql, 0053_numarayla_katil.sql, 0054_buradayim.sql, 0055_hedef_oyunu.sql, 0056_hedef_duzeltme.sql, 0057_iki_mod.sql, 0058_ogrenci_enerjisi.sql, 0059_gec_gelen_ve_kayip.sql, 0060_keskin_nisanci.sql, 0061_mahalle_kapismasi.sql, 0062_bitis_nedeni.sql, 0063_rozetler.sql, 0064_beceri_gunlugu.sql, 0065_oyuncu_anahtari_prova.sql, 0066_oyun_kurali.sql, 0067_puan_anahtari_prova_adimi.sql, 0068_durum_onbellek.sql, 0069_sure_ayari.sql, 0070_sure_ezme.sql, 0071_nisan_zorluk.sql, 0072_kale_kusatma.sql, 0073_beceri_atislari.sql, 0074_beceri_sunucu_hesabi.sql, 0075_yayin_temizligi.sql, 0076_yabanci_anahtar_indeksleri.sql, 0077_zombi_becerisi.sql, 0078_ejderha_zorluk.sql, 0079_otomatik_atis_dagilimi.sql, 0080_ejderha_rotalari.sql, 0081_roket_zorlugu.sql, 0082_roket_sprint_hiz.sql, 0083_oyuna_donus.sql, 0084_duraklatma.sql, 0085_duraklatma_atis_penceresi.sql, 0086_dart_farki.sql, 0087_sube_sirasi.sql, 0088_gorselli_anket.sql, 0089_sahne_notu.sql, 0090_anket_on_secenek.sql, 0091_slayt_gorseli_varsayilan.sql, 0092_eski_oturum_ve_icerik_silme.sql, 0093_ders_saatleri.sql, 0094_yoklama_var.sql, 0095_girisi_serbest_birak.sql, 0096_metin_karti.sql, 0097_kumanda_sessizlik.sql, 0098_ara_ekranda_biten_ders.sql, 0099_deneme_kaldigi_yeri_belirlemez.sql, 0100_oyunda_biten_ders.sql, 0101_bulmaca_sonucu.sql, 0102_ders_bitis_saati.sql

-- ===========================================================================
-- 0001_saglik.sql
-- ===========================================================================

-- 0001: Sağlık kontrolü
-- Panelin "sunucu bağlantısı" göstergesi ve keepalive iş akışı bu fonksiyonu çağırır.
-- Her çağrı veritabanında gerçek bir sorgu çalıştırır; böylece Supabase Free
-- projesi "hareketsiz" sayılıp duraklatılmaz.

create or replace function public.saglik()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select true;
$$;

revoke all on function public.saglik() from public;
grant execute on function public.saglik() to anon, authenticated;

-- ===========================================================================
-- 0002_yoklama.sql
-- ===========================================================================

-- 0002: Faz 1, QR yoklama
--
-- Tablolar: teachers, courses, students, sessions, attendance
-- Gizli şema: ozel (Data API'ye kapalı; oturum anahtarları burada)
-- RPC: hoca_mi, kurulum_sahipsiz, kurulumu_sahiplen, qr_token, katilim_bileti, check_in
--
-- Yoklama güvenliği kısaca:
-- * Her oturumun rastgele bir gizli anahtarı var (ozel.session_secrets). Bu anahtar
--   hiçbir rol tarafından doğrudan okunamaz, yalnızca aşağıdaki fonksiyonlar kullanır.
-- * QR içindeki kod, anahtar ve 10 saniyelik zaman penceresinden türetilir. Veritabanına
--   her 10 saniyede yazma yapılmaz; sahne ekranı qr_token() ile güncel kodu sorar.
-- * Öğrenci QR'ı okutunca katilim_bileti() kodu hemen doğrular (son 3 pencere, en fazla
--   30 sn) ve cihaza bağlı, 3 dakika geçerli bir bilet verir. Numara bu biletle girilir.
--   Böylece numarayı yazmak için acele etmek gerekmez ama eski bir QR fotoğrafı da işe yaramaz.
-- * check_in() bileti, öğrenci listesini ve tek cihaz / tek numara kuralını denetler.

-- ---------------------------------------------------------------------------
-- Gizli şema
-- ---------------------------------------------------------------------------
create schema if not exists ozel;
revoke all on schema ozel from public;
revoke all on schema ozel from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Hocalar: izin listesi. Burada e-postası olmayan biri giriş yapsa bile ders açamaz.
-- Data API'ye açılmaz (grant yok); kontrol hoca_mi() ile yapılır.
-- ---------------------------------------------------------------------------
create table public.teachers (
  eposta    text primary key check (eposta = lower(eposta)),
  ad_soyad  text,
  unvan     text,
  eklendi   timestamptz not null default now()
);
alter table public.teachers enable row level security;

create function public.hoca_mi()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.teachers t
    where t.eposta = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------------------------------------------------------------------------
-- Dersler
-- ---------------------------------------------------------------------------
create table public.courses (
  id           uuid primary key default gen_random_uuid(),
  teacher_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ad           text not null check (length(btrim(ad)) between 1 and 200),
  kod          text check (length(kod) <= 40),
  donem        text check (length(donem) <= 40),
  olusturuldu  timestamptz not null default now()
);
create index courses_teacher_idx on public.courses (teacher_id);
alter table public.courses enable row level security;

create policy "hoca kendi derslerini yonetir" on public.courses
  for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()) and (select public.hoca_mi()));

-- Yardımcı: bu ders oturum açmış hocanın mı?
create function public.ders_benim(p_course uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.courses c
    where c.id = p_course and c.teacher_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Öğrenciler (dersin sınıf listesi)
-- ---------------------------------------------------------------------------
create table public.students (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references public.courses (id) on delete cascade,
  ogrenci_no  text not null check (ogrenci_no ~ '^[0-9A-Za-z]{1,20}$'),
  ad_soyad    text not null check (length(btrim(ad_soyad)) between 1 and 120),
  eklendi     timestamptz not null default now(),
  unique (course_id, ogrenci_no)
);
alter table public.students enable row level security;

create policy "hoca kendi ogrencilerini yonetir" on public.students
  for all to authenticated
  using (public.ders_benim(course_id))
  with check (public.ders_benim(course_id));

-- ---------------------------------------------------------------------------
-- Oturumlar (canlı ders)
-- ---------------------------------------------------------------------------
create table public.sessions (
  id            uuid primary key default gen_random_uuid(),
  course_id     uuid not null references public.courses (id) on delete cascade,
  baslik        text check (length(baslik) <= 200),
  yoklama_acik  boolean not null default true,
  basladi       timestamptz not null default now(),
  bitti         timestamptz
);
create index sessions_course_idx on public.sessions (course_id);
alter table public.sessions enable row level security;

create policy "hoca kendi oturumlarini yonetir" on public.sessions
  for all to authenticated
  using (public.ders_benim(course_id))
  with check (public.ders_benim(course_id));

create function public.oturum_benim(p_session uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sessions s
    join public.courses c on c.id = s.course_id
    where s.id = p_session and c.teacher_id = auth.uid()
  );
$$;

-- Oturumun gizli anahtarı. RLS açık, politika yok, grant yok: kimse doğrudan okuyamaz.
create table ozel.session_secrets (
  session_id  uuid primary key references public.sessions (id) on delete cascade,
  anahtar     text not null default (
    replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
  )
);
alter table ozel.session_secrets enable row level security;

create function ozel.oturum_anahtari_olustur()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into ozel.session_secrets (session_id) values (new.id);
  return new;
end;
$$;

create trigger sessions_anahtar
  after insert on public.sessions
  for each row execute function ozel.oturum_anahtari_olustur();

-- Anahtar + pencere + amaçtan 16 haneli kod türetir.
create function ozel.kod(p_anahtar text, p_pencere bigint, p_amac text)
returns text
language sql
immutable
set search_path = ''
as $$
  select substr(encode(sha256(convert_to(p_amac || ':' || p_pencere::text || ':' || p_anahtar, 'UTF8')), 'hex'), 1, 16);
$$;

-- Şu anki 10 saniyelik pencerenin numarası.
create function ozel.pencere()
returns bigint
language sql
volatile
set search_path = ''
as $$
  select floor(extract(epoch from clock_timestamp()) / 10)::bigint;
$$;

-- ---------------------------------------------------------------------------
-- Yoklama kayıtları
-- ---------------------------------------------------------------------------
create table public.attendance (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  student_id  uuid not null references public.students (id) on delete cascade,
  cihaz_id    text check (length(cihaz_id) between 8 and 64),
  yontem      text not null default 'qr' check (yontem in ('qr', 'elle')),
  zaman       timestamptz not null default now(),
  primary key (session_id, student_id)
);
create unique index attendance_cihaz_tekil on public.attendance (session_id, cihaz_id)
  where cihaz_id is not null;
create index attendance_student_idx on public.attendance (student_id);
alter table public.attendance enable row level security;

-- Elle eklenen kaydın öğrencisi, oturumla aynı dersten olmalı.
create function public.yoklama_yazilabilir(p_session uuid, p_student uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sessions s
    join public.courses c on c.id = s.course_id
    join public.students st on st.course_id = s.course_id
    where s.id = p_session and st.id = p_student and c.teacher_id = auth.uid()
  );
$$;

create policy "hoca yoklamayi gorur" on public.attendance
  for select to authenticated
  using (public.oturum_benim(session_id));

create policy "hoca elle yoklama ekler" on public.attendance
  for insert to authenticated
  with check (
    yontem = 'elle' and cihaz_id is null
    and public.yoklama_yazilabilir(session_id, student_id)
  );

create policy "hoca yoklama siler" on public.attendance
  for delete to authenticated
  using (public.oturum_benim(session_id));

-- ---------------------------------------------------------------------------
-- RPC: sahne ekranı için güncel QR kodu (yalnızca oturumun sahibi hoca)
-- ---------------------------------------------------------------------------
create function public.qr_token(p_session uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_anahtar text;
  v_simdi   double precision := extract(epoch from clock_timestamp());
  v_pencere bigint := floor(v_simdi / 10)::bigint;
begin
  select g.anahtar into v_anahtar
  from ozel.session_secrets g
  join public.sessions s on s.id = g.session_id
  join public.courses c on c.id = s.course_id
  where g.session_id = p_session and c.teacher_id = auth.uid();

  if v_anahtar is null then
    raise exception 'oturum bulunamadi' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'token', ozel.kod(v_anahtar, v_pencere, 'qr'),
    'kalan_ms', ceil(((v_pencere + 1) * 10 - v_simdi) * 1000)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: öğrenci QR'ı okuttuğunda (girişsiz)
-- Dönen değer: { bilet, ders, baslik } ya da { hata }
-- ---------------------------------------------------------------------------
create function public.katilim_bileti(p_session uuid, p_token text, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_anahtar text;
  v_acik    boolean;
  v_bitti   timestamptz;
  v_ders    text;
  v_baslik  text;
  v_pencere bigint := ozel.pencere();
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;

  select g.anahtar, s.yoklama_acik, s.bitti, c.ad, s.baslik
    into v_anahtar, v_acik, v_bitti, v_ders, v_baslik
  from public.sessions s
  join ozel.session_secrets g on g.session_id = s.id
  join public.courses c on c.id = s.course_id
  where s.id = p_session;

  if v_anahtar is null then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  if not v_acik or v_bitti is not null then
    return jsonb_build_object('hata', 'yoklama_kapali');
  end if;

  if p_token is null or p_token not in (
    ozel.kod(v_anahtar, v_pencere, 'qr'),
    ozel.kod(v_anahtar, v_pencere - 1, 'qr'),
    ozel.kod(v_anahtar, v_pencere - 2, 'qr')
  ) then
    return jsonb_build_object('hata', 'kod_eski');
  end if;

  return jsonb_build_object(
    'bilet', v_pencere::text || '.' || ozel.kod(v_anahtar, v_pencere, 'bilet:' || p_cihaz),
    'ders', v_ders,
    'baslik', v_baslik
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: öğrenci numarasını girer (girişsiz)
-- Dönen değer: { durum: 'tamam', ad, zaten } ya da { hata }
-- ---------------------------------------------------------------------------
create function public.check_in(p_session uuid, p_bilet text, p_cihaz text, p_ogrenci_no text)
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
  if not v_acik or v_bitti is not null then
    return jsonb_build_object('hata', 'yoklama_kapali');
  end if;

  v_pencere := split_part(p_bilet, '.', 1)::bigint;
  if ozel.pencere() - v_pencere not between 0 and 18
     or split_part(p_bilet, '.', 2) <> ozel.kod(v_anahtar, v_pencere, 'bilet:' || p_cihaz) then
    return jsonb_build_object('hata', 'bilet_gecersiz');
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
      return jsonb_build_object('durum', 'tamam', 'ad', v_kisa, 'zaten', true);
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
    values (p_session, v_student, p_cihaz, 'qr');
  exception when unique_violation then
    return jsonb_build_object('hata', 'tekrar_dene');
  end;

  return jsonb_build_object('durum', 'tamam', 'ad', v_kisa, 'zaten', false);
end;
$$;

-- ---------------------------------------------------------------------------
-- Yetkiler (yeni tablolar Data API'ye kendiliğinden açılmaz)
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.courses  to authenticated;
grant select, insert, update, delete on public.students to authenticated;
grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, delete         on public.attendance to authenticated;

revoke all on function public.hoca_mi()                         from public;
revoke all on function public.ders_benim(uuid)                  from public;
revoke all on function public.oturum_benim(uuid)                from public;
revoke all on function public.yoklama_yazilabilir(uuid, uuid)   from public;
revoke all on function public.qr_token(uuid)                    from public;
revoke all on function public.katilim_bileti(uuid, text, text)  from public;
revoke all on function public.check_in(uuid, text, text, text)  from public;
revoke all on function ozel.oturum_anahtari_olustur()           from public;
revoke all on function ozel.kod(text, bigint, text)             from public;
revoke all on function ozel.pencere()                           from public;

grant execute on function public.hoca_mi()                       to authenticated;
grant execute on function public.ders_benim(uuid)                to authenticated;
grant execute on function public.oturum_benim(uuid)              to authenticated;
grant execute on function public.yoklama_yazilabilir(uuid, uuid) to authenticated;
grant execute on function public.qr_token(uuid)                  to authenticated;
grant execute on function public.katilim_bileti(uuid, text, text) to anon, authenticated;
grant execute on function public.check_in(uuid, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Realtime: sahne ekranı yeni yoklama kayıtlarını ve oturum durumunu dinler.
-- (RLS geçerli: her hoca yalnızca kendi oturumunun olaylarını alır.)
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.attendance;
alter publication supabase_realtime add table public.sessions;

-- ---------------------------------------------------------------------------
-- Kurulumun sahibi
-- Her hoca kendi kopyasını kendi Supabase projesinde çalıştırır. Yeni kurulumda
-- teachers tablosu boştur; siteye ilk giriş yapan hoca "kurulumu sahiplen" der ve
-- listeye kendisi eklenir. Sonra kimse bu yolla hoca olamaz.
-- ---------------------------------------------------------------------------
create function public.kurulum_sahipsiz()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.teachers);
$$;

create function public.kurulumu_sahiplen()
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_eposta text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if auth.uid() is null or v_eposta = '' then
    return false;
  end if;
  -- Aynı anda iki kişi denerse yalnızca biri kazansın.
  lock table public.teachers in exclusive mode;
  if exists (select 1 from public.teachers) then
    return false;
  end if;
  insert into public.teachers (eposta) values (v_eposta);
  return true;
end;
$$;

revoke all on function public.kurulum_sahipsiz()  from public;
revoke all on function public.kurulumu_sahiplen() from public;
grant execute on function public.kurulum_sahipsiz()  to authenticated;
grant execute on function public.kurulumu_sahiplen() to authenticated;

-- ===========================================================================
-- 0003_ders_akisi.sql
-- ===========================================================================

-- 0003: Faz 2a, ders akışı ve slayt
--
-- Tablolar: presentations (sunumlar), lessons (ders akışları), lesson_steps (akış adımları)
-- sessions'a eklenen alanlar: lesson_id (oturumda izlenen akış), aktif_adim (perdedeki adım)
-- Depo: "sunumlar" kovası (özel). Dosya yolu: <ders id>/<sunum id>.pdf
-- RPC: ders_durumu, kodla_katil (girişsiz); ders_kodu, kumanda_anahtari, akis_sirala (hoca);
--      kumanda_durumu, kumanda_komut (kumanda anahtarıyla, girişsiz)
--
-- Kısaca:
-- * Akış, sıralı adımlardan oluşur. Faz 2a'da adım türleri: yoklama, slayt. Sonraki fazlarda
--   video, beyin fırtınası, quiz gibi türler aynı tabloya eklenir.
-- * Sunum yüklenirken her sayfanın metni tarayıcıda çıkarılıp presentations.metinler
--   dizisine yazılır. Öğrenci telefonu perdedeki slaytın metnini buradan alır.
-- * Ders kodu: 6 haneli, dakikada bir değişir, oturumun gizli anahtarından türetilir.
--   Geç gelen öğrenci bu kodla katılır; yoklama açıksa kodla katılan da yoklamaya yazılır.
-- * Kumanda: her oturumun ayrı bir kumanda anahtarı var. Sahnedeki kumanda QR'ı bu anahtarı
--   içerir; hoca telefonunda giriş yapmadan akışı yönetir.
-- * Öğrenci (anon) hiçbir tabloyu okuyamaz. Perdedeki adım değişince veritabanı
--   "oturum:<id>" Realtime kanalına güncel durumu yayınlar; öğrenci ayrıca ders_durumu()
--   ile sorabilir.

-- ---------------------------------------------------------------------------
-- Sunumlar
-- ---------------------------------------------------------------------------
create table public.presentations (
  id            uuid primary key default gen_random_uuid(),
  course_id     uuid not null references public.courses (id) on delete cascade,
  ad            text not null check (length(btrim(ad)) between 1 and 200),
  -- Faz 2c'de PPTX/PPT çevirisi için: yüklenen dosyanın türü ve çeviri durumu
  kaynak        text not null default 'pdf' check (kaynak in ('pdf', 'pptx', 'ppt')),
  durum         text not null default 'hazir' check (durum in ('hazir', 'cevriliyor', 'hata')),
  sayfa_sayisi  integer not null default 0 check (sayfa_sayisi between 0 and 1000),
  metinler      jsonb not null default '[]' check (jsonb_typeof(metinler) = 'array'),
  olusturuldu   timestamptz not null default now()
);
create index presentations_course_idx on public.presentations (course_id);
alter table public.presentations enable row level security;

create policy "hoca kendi sunumlarini yonetir" on public.presentations
  for all to authenticated
  using (public.ders_benim(course_id))
  with check (public.ders_benim(course_id));

-- ---------------------------------------------------------------------------
-- Ders akışları ve adımları
-- ---------------------------------------------------------------------------
create table public.lessons (
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid not null references public.courses (id) on delete cascade,
  ad           text not null check (length(btrim(ad)) between 1 and 200),
  olusturuldu  timestamptz not null default now()
);
create index lessons_course_idx on public.lessons (course_id);
alter table public.lessons enable row level security;

create policy "hoca kendi akislarini yonetir" on public.lessons
  for all to authenticated
  using (public.ders_benim(course_id))
  with check (public.ders_benim(course_id));

create table public.lesson_steps (
  id               uuid primary key default gen_random_uuid(),
  lesson_id        uuid not null references public.lessons (id) on delete cascade,
  sira             integer not null default 0,
  tur              text not null check (tur in ('yoklama', 'slayt')),
  presentation_id  uuid references public.presentations (id) on delete cascade,
  sayfa_no         integer check (sayfa_no between 1 and 1000),
  ayar             jsonb not null default '{}' check (jsonb_typeof(ayar) = 'object'),
  check ((tur = 'slayt') = (presentation_id is not null and sayfa_no is not null))
);
create index lesson_steps_lesson_idx on public.lesson_steps (lesson_id, sira);
create index lesson_steps_presentation_idx on public.lesson_steps (presentation_id);
alter table public.lesson_steps enable row level security;

create function public.akis_benim(p_lesson uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.lessons l
    join public.courses c on c.id = l.course_id
    where l.id = p_lesson and c.teacher_id = auth.uid()
  );
$$;

-- Akışa eklenen sunum, akışla aynı dersten olmalı.
create function public.sunum_akisla_uyumlu(p_lesson uuid, p_sunum uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_sunum is null or exists (
    select 1 from public.lessons l
    join public.presentations p on p.course_id = l.course_id
    where l.id = p_lesson and p.id = p_sunum
  );
$$;

create policy "hoca kendi akis adimlarini yonetir" on public.lesson_steps
  for all to authenticated
  using (public.akis_benim(lesson_id))
  with check (public.akis_benim(lesson_id) and public.sunum_akisla_uyumlu(lesson_id, presentation_id));

-- Adımların yeni sırası tek seferde yazılır (sürükle bırak ya da yukarı/aşağı).
create function public.akis_sirala(p_lesson uuid, p_adimlar uuid[])
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  update public.lesson_steps st
     set sira = u.n
    from unnest(p_adimlar) with ordinality as u(id, n)
   where st.id = u.id and st.lesson_id = p_lesson;
$$;

-- ---------------------------------------------------------------------------
-- Oturum: izlenen akış ve perdedeki adım
-- ---------------------------------------------------------------------------
alter table public.sessions
  add column lesson_id  uuid references public.lessons (id) on delete set null,
  add column aktif_adim uuid references public.lesson_steps (id) on delete set null;

-- Oturuma başka dersin akışı ya da akışta olmayan bir adım yazılamaz.
-- (Yalnızca değişen ve boş olmayan değerler denetlenir; akış ya da adım silinince
-- veritabanının kendiliğinden yaptığı "boşalt" güncellemeleri engellenmez.)
create function ozel.oturum_akisi_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.lesson_id is not null
     and (tg_op = 'INSERT' or new.lesson_id is distinct from old.lesson_id)
     and not exists (select 1 from public.lessons l where l.id = new.lesson_id and l.course_id = new.course_id) then
    raise exception 'akis bu derse ait degil' using errcode = '23514';
  end if;
  if new.aktif_adim is not null
     and (tg_op = 'INSERT' or new.aktif_adim is distinct from old.aktif_adim or new.lesson_id is distinct from old.lesson_id)
     and not exists (select 1 from public.lesson_steps st where st.id = new.aktif_adim and st.lesson_id = new.lesson_id) then
    raise exception 'adim bu akista yok' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger sessions_akis_denetimi
  before insert or update on public.sessions
  for each row execute function ozel.oturum_akisi_denetle();

-- Oturumun kumanda anahtarı (mevcut oturumlara da ayrı ayrı rastgele değer verilir).
alter table ozel.session_secrets
  add column kumanda text not null default (
    replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
  );

create function ozel.kumanda_dogru(p_session uuid, p_anahtar text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_anahtar ~ '^[0-9a-f]{64}$' and exists (
    select 1 from ozel.session_secrets g
    where g.session_id = p_session and g.kumanda = p_anahtar
  );
$$;

-- ---------------------------------------------------------------------------
-- Ders kodu: 6 hane, dakikada bir değişir
-- ---------------------------------------------------------------------------
create function ozel.ders_kodu(p_anahtar text, p_dakika bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select lpad(
    ((('x' || substr(encode(sha256(convert_to('ders_kodu:' || p_dakika::text || ':' || p_anahtar, 'UTF8')), 'hex'), 1, 7))::bit(28)::integer) % 1000000)::text,
    6, '0');
$$;

create function ozel.kod_bilgisi(p_session uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_simdi  double precision := extract(epoch from clock_timestamp());
  v_dakika bigint := floor(v_simdi / 60)::bigint;
  v_anahtar text;
begin
  select g.anahtar into v_anahtar from ozel.session_secrets g where g.session_id = p_session;
  if v_anahtar is null then
    return null;
  end if;
  return jsonb_build_object(
    'kod', ozel.ders_kodu(v_anahtar, v_dakika),
    'kalan_ms', ceil(((v_dakika + 1) * 60 - v_simdi) * 1000)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Ders durumu: öğrencinin ve kumandanın gördüğü özet
-- ---------------------------------------------------------------------------
create function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad,
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end
      )
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

-- Perdedeki adım, yoklama ya da oturum durumu değişince öğrencilere yayınlanır.
create function ozel.durum_yayinla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.aktif_adim is distinct from old.aktif_adim
     or new.lesson_id is distinct from old.lesson_id
     or new.yoklama_acik is distinct from old.yoklama_acik
     or new.bitti is distinct from old.bitti then
    begin
      perform realtime.send(ozel.durum(new.id), 'durum', 'oturum:' || new.id::text, false);
    exception when others then
      -- Yayın başarısız olsa da ders akmaya devam etsin; öğrenci sayfası yedek sorguyla yetişir.
      null;
    end;
  end if;
  return new;
end;
$$;

create trigger sessions_durum_yayini
  after update on public.sessions
  for each row execute function ozel.durum_yayinla();

-- ---------------------------------------------------------------------------
-- RPC: öğrenci (girişsiz)
-- ---------------------------------------------------------------------------
create function public.ders_durumu(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(ozel.durum(p_session), jsonb_build_object('hata', 'oturum_yok'));
$$;

-- Geç gelen öğrenci perdedeki 6 haneli kodla katılır.
-- Dönen değer: { oturum, ders, baslik, yoklama, bilet? } ya da { hata }
-- Yoklama açıksa bilet de döner; öğrenci numarasını check_in() ile her zamanki gibi girer.
create function public.kodla_katil(p_kod text, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_kod     text := regexp_replace(coalesce(p_kod, ''), '[^0-9]', '', 'g');
  v_dakika  bigint := floor(extract(epoch from clock_timestamp()) / 60)::bigint;
  v_pencere bigint := ozel.pencere();
  r         record;
  v_sonuc   jsonb;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if length(v_kod) <> 6 then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  -- Kod içinde bulunulan ya da bir önceki dakikanınki olabilir (yazarken dakika dönerse).
  select s.id, s.yoklama_acik, s.baslik, c.ad as ders, g.anahtar
    into r
  from public.sessions s
  join ozel.session_secrets g on g.session_id = s.id
  join public.courses c on c.id = s.course_id
  where s.bitti is null
    and s.basladi > now() - interval '12 hours'
    and v_kod in (ozel.ders_kodu(g.anahtar, v_dakika), ozel.ders_kodu(g.anahtar, v_dakika - 1))
  order by s.basladi desc
  limit 1;

  if not found then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  v_sonuc := jsonb_build_object('oturum', r.id, 'ders', r.ders, 'baslik', r.baslik, 'yoklama', r.yoklama_acik);
  if r.yoklama_acik then
    v_sonuc := v_sonuc || jsonb_build_object(
      'bilet', v_pencere::text || '.' || ozel.kod(r.anahtar, v_pencere, 'bilet:' || p_cihaz)
    );
  end if;
  return v_sonuc;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: hoca (giriş yapmış)
-- ---------------------------------------------------------------------------
create function public.ders_kodu(p_session uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.oturum_benim(p_session) then
    raise exception 'oturum bulunamadi' using errcode = 'P0002';
  end if;
  return ozel.kod_bilgisi(p_session);
end;
$$;

create function public.kumanda_anahtari(p_session uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_anahtar text;
begin
  if not public.oturum_benim(p_session) then
    raise exception 'oturum bulunamadi' using errcode = 'P0002';
  end if;
  select g.kumanda into v_anahtar from ozel.session_secrets g where g.session_id = p_session;
  return v_anahtar;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: kumanda (hocanın telefonu, kumanda anahtarıyla, girişsiz)
-- ---------------------------------------------------------------------------
-- Dönen değer: ders durumu + adım listesi + katılım sayısı + ders kodu, ya da { hata }
create function public.kumanda_durumu(p_session uuid, p_anahtar text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_course uuid;
  v_lesson uuid;
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;
  select s.course_id, s.lesson_id into v_course, v_lesson from public.sessions s where s.id = p_session;

  return ozel.durum(p_session) || jsonb_build_object(
    'katilan', (select count(*) from public.attendance a where a.session_id = p_session),
    'mevcut', (select count(*) from public.students st where st.course_id = v_course),
    'kod', ozel.kod_bilgisi(p_session),
    'adimlar', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', st.id,
        'tur', st.tur,
        'sunum', p.ad,
        'sayfa_no', st.sayfa_no,
        'ozet', left(case when st.tur = 'slayt' then p.metinler ->> (st.sayfa_no - 1) end, 140)
      ) order by st.sira, st.id)
      from public.lesson_steps st
      left join public.presentations p on p.id = st.presentation_id
      where st.lesson_id = v_lesson
    ), '[]'::jsonb)
  );
end;
$$;

-- Komutlar: 'git' (p_adim adımına geç), 'yoklama_ac', 'yoklama_kapat'
create function public.kumanda_komut(p_session uuid, p_anahtar text, p_komut text, p_adim uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;

  if p_komut = 'git' then
    if not exists (
      select 1 from public.lesson_steps st
      join public.sessions s on s.lesson_id = st.lesson_id
      where s.id = p_session and st.id = p_adim
    ) then
      return jsonb_build_object('hata', 'adim_yok');
    end if;
    update public.sessions set aktif_adim = p_adim where id = p_session;
  elsif p_komut = 'yoklama_ac' then
    update public.sessions set yoklama_acik = true, bitti = null where id = p_session;
  elsif p_komut = 'yoklama_kapat' then
    update public.sessions set yoklama_acik = false where id = p_session;
  else
    return jsonb_build_object('hata', 'komut_gecersiz');
  end if;

  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ---------------------------------------------------------------------------
-- Depo: sunum dosyaları (özel kova; yalnızca dersin hocası okur ve yazar)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sunumlar', 'sunumlar', false, 52428800, array['application/pdf'])
on conflict (id) do nothing;

-- Dosya yolunun ilk klasörü ders kimliğidir: <ders id>/<sunum id>.pdf
create function public.depo_dersi_benim(p_yol text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when split_part(p_yol, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.ders_benim(split_part(p_yol, '/', 1)::uuid)
    else false
  end;
$$;

create policy "hoca kendi sunum dosyalarini okur" on storage.objects
  for select to authenticated
  using (bucket_id = 'sunumlar' and public.depo_dersi_benim(name));

create policy "hoca kendi sunum dosyalarini yukler" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'sunumlar' and public.depo_dersi_benim(name));

create policy "hoca kendi sunum dosyalarini gunceller" on storage.objects
  for update to authenticated
  using (bucket_id = 'sunumlar' and public.depo_dersi_benim(name))
  with check (bucket_id = 'sunumlar' and public.depo_dersi_benim(name));

create policy "hoca kendi sunum dosyalarini siler" on storage.objects
  for delete to authenticated
  using (bucket_id = 'sunumlar' and public.depo_dersi_benim(name));

-- ---------------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.presentations to authenticated;
grant select, insert, update, delete on public.lessons       to authenticated;
grant select, insert, update, delete on public.lesson_steps  to authenticated;

revoke all on function public.akis_benim(uuid)                      from public;
revoke all on function public.sunum_akisla_uyumlu(uuid, uuid)       from public;
revoke all on function public.akis_sirala(uuid, uuid[])             from public;
revoke all on function public.ders_durumu(uuid)                     from public;
revoke all on function public.kodla_katil(text, text)               from public;
revoke all on function public.ders_kodu(uuid)                       from public;
revoke all on function public.kumanda_anahtari(uuid)                from public;
revoke all on function public.kumanda_durumu(uuid, text)            from public;
revoke all on function public.kumanda_komut(uuid, text, text, uuid) from public;
revoke all on function public.depo_dersi_benim(text)                from public;
revoke all on function ozel.oturum_akisi_denetle()                  from public;
revoke all on function ozel.kumanda_dogru(uuid, text)               from public;
revoke all on function ozel.ders_kodu(text, bigint)                 from public;
revoke all on function ozel.kod_bilgisi(uuid)                       from public;
revoke all on function ozel.durum(uuid)                             from public;
revoke all on function ozel.durum_yayinla()                         from public;

grant execute on function public.akis_benim(uuid)                      to authenticated;
grant execute on function public.sunum_akisla_uyumlu(uuid, uuid)       to authenticated;
grant execute on function public.akis_sirala(uuid, uuid[])             to authenticated;
grant execute on function public.ders_kodu(uuid)                       to authenticated;
grant execute on function public.kumanda_anahtari(uuid)                to authenticated;
grant execute on function public.depo_dersi_benim(text)                to authenticated;
grant execute on function public.ders_durumu(uuid)                     to anon, authenticated;
grant execute on function public.kodla_katil(text, text)               to anon, authenticated;
grant execute on function public.kumanda_durumu(uuid, text)            to anon, authenticated;
grant execute on function public.kumanda_komut(uuid, text, text, uuid) to anon, authenticated;

-- ===========================================================================
-- 0004_ders_icerigi.sql
-- ===========================================================================

-- 0004: Dönemler arası ortak ders içeriği
--
-- Kullanıcı kararı (19 Ekim 2026): hoca hazırladığı akışları ve sunumları her yıl yeniden
-- kullanır ve düzenler. Bu yüzden içerik dönemden ayrılır:
-- * subjects (ders içeriği): akışlar ve sunumlar buna bağlıdır, dönemden bağımsızdır.
-- * courses (dönemin dersi): öğrenci listesi, oturumlar ve yoklamalar; bir içeriğe bağlanır.
--   Aynı içerik birden fazla döneme bağlanabilir; içerikte yapılan değişiklik hepsinde görünür.
-- * Yeni ders içeriği seçilmeden açılırsa, dersin adıyla yeni bir içerik kendiliğinden oluşur.
-- * Var olan her ders için bir içerik açılır; dersin akışları ve sunumları oraya taşınır.
-- * Depo yolu: <içerik id>/<sunum id>.pdf (0003 döneminde yüklenmiş <ders id>/... yolları da okunur).

-- ---------------------------------------------------------------------------
-- Ders içerikleri
-- ---------------------------------------------------------------------------
create table public.subjects (
  id           uuid primary key default gen_random_uuid(),
  teacher_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ad           text not null check (length(btrim(ad)) between 1 and 200),
  olusturuldu  timestamptz not null default now()
);
create index subjects_teacher_idx on public.subjects (teacher_id);
alter table public.subjects enable row level security;

create policy "hoca kendi ders iceriklerini yonetir" on public.subjects
  for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()) and (select public.hoca_mi()));

create function public.icerik_benim(p_subject uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.subjects s
    where s.id = p_subject and s.teacher_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Dönemin dersi bir içeriğe bağlanır
-- ---------------------------------------------------------------------------
alter table public.courses add column subject_id uuid references public.subjects (id) on delete restrict;
create index courses_subject_idx on public.courses (subject_id);

-- Var olan her derse kendi adıyla bir içerik
do $$
declare
  r record;
  v_id uuid;
begin
  for r in select id, teacher_id, ad from public.courses where subject_id is null loop
    insert into public.subjects (teacher_id, ad) values (r.teacher_id, r.ad) returning id into v_id;
    update public.courses set subject_id = v_id where id = r.id;
  end loop;
end $$;

-- Ders içerik seçilmeden açılırsa içerik kendiliğinden oluşur; başka hocanın içeriğine bağlanamaz.
create function ozel.ders_icerigi_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.subject_id is null then
    insert into public.subjects (teacher_id, ad) values (new.teacher_id, new.ad) returning id into new.subject_id;
  elsif not exists (select 1 from public.subjects s where s.id = new.subject_id and s.teacher_id = new.teacher_id) then
    raise exception 'icerik bu hocaya ait degil' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger courses_icerik
  before insert or update of subject_id on public.courses
  for each row execute function ozel.ders_icerigi_denetle();

alter table public.courses alter column subject_id set not null;

-- ---------------------------------------------------------------------------
-- Sunumlar ve akışlar içeriğe taşınır
-- ---------------------------------------------------------------------------
drop policy "hoca kendi sunumlarini yonetir" on public.presentations;
drop policy "hoca kendi akislarini yonetir" on public.lessons;

alter table public.presentations add column subject_id uuid references public.subjects (id) on delete cascade;
alter table public.lessons       add column subject_id uuid references public.subjects (id) on delete cascade;

update public.presentations p set subject_id = c.subject_id from public.courses c where c.id = p.course_id;
update public.lessons l       set subject_id = c.subject_id from public.courses c where c.id = l.course_id;

alter table public.presentations alter column subject_id set not null;
alter table public.lessons       alter column subject_id set not null;

drop index public.presentations_course_idx;
drop index public.lessons_course_idx;
alter table public.presentations drop column course_id;
alter table public.lessons       drop column course_id;
create index presentations_subject_idx on public.presentations (subject_id);
create index lessons_subject_idx on public.lessons (subject_id);

create policy "hoca kendi sunumlarini yonetir" on public.presentations
  for all to authenticated
  using (public.icerik_benim(subject_id))
  with check (public.icerik_benim(subject_id));

create policy "hoca kendi akislarini yonetir" on public.lessons
  for all to authenticated
  using (public.icerik_benim(subject_id))
  with check (public.icerik_benim(subject_id));

-- Yardımcılar yeni bağa göre
create or replace function public.akis_benim(p_lesson uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.lessons l
    join public.subjects s on s.id = l.subject_id
    where l.id = p_lesson and s.teacher_id = auth.uid()
  );
$$;

create or replace function public.sunum_akisla_uyumlu(p_lesson uuid, p_sunum uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_sunum is null or exists (
    select 1 from public.lessons l
    join public.presentations p on p.subject_id = l.subject_id
    where l.id = p_lesson and p.id = p_sunum
  );
$$;

-- Oturumda izlenen akış, dersin bağlı olduğu içerikten olmalı.
create or replace function ozel.oturum_akisi_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.lesson_id is not null
     and (tg_op = 'INSERT' or new.lesson_id is distinct from old.lesson_id)
     and not exists (
       select 1 from public.lessons l
       join public.courses c on c.subject_id = l.subject_id
       where l.id = new.lesson_id and c.id = new.course_id
     ) then
    raise exception 'akis bu derse ait degil' using errcode = '23514';
  end if;
  if new.aktif_adim is not null
     and (tg_op = 'INSERT' or new.aktif_adim is distinct from old.aktif_adim or new.lesson_id is distinct from old.lesson_id)
     and not exists (select 1 from public.lesson_steps st where st.id = new.aktif_adim and st.lesson_id = new.lesson_id) then
    raise exception 'adim bu akista yok' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- Depo: yolun ilk klasörü içerik (ya da 0003 döneminden kalma ders) kimliğidir.
create or replace function public.depo_dersi_benim(p_yol text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when split_part(p_yol, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.icerik_benim(split_part(p_yol, '/', 1)::uuid)
        or public.ders_benim(split_part(p_yol, '/', 1)::uuid)
    else false
  end;
$$;

-- ---------------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.subjects to authenticated;

revoke all on function public.icerik_benim(uuid)          from public;
revoke all on function ozel.ders_icerigi_denetle()        from public;
grant execute on function public.icerik_benim(uuid)       to authenticated;

-- ===========================================================================
-- 0005_bilgi_yarismasi.sql
-- ===========================================================================

-- 0005: Faz 3, soru bankası ve bilgi yarışması
--
-- Kullanıcı kararları (19 Ekim 2026):
-- * Sorular ders içeriğine bağlıdır (yıllarca kullanılır); ZOMR biçiminden içe aktarılır.
-- * Soru adımı akışta slaytların arasına eklenir; yalnızca sorulardan oluşan akış da olur.
-- * Puan Kahoot gibi hıza göre: doğru cevap 500 ile 1000 arası (erken cevap daha çok), yanlış 0.
-- * Yoklaması alınmış öğrenci adıyla ("Ali Y."), yoklamasız derste takma adla yarışır.
--
-- Tablolar: questions (soru bankası), session_players (takma adlar), responses (cevaplar)
-- sessions'a eklenenler: soru_durum ('acik' = cevap alınıyor, 'sonuc' = doğru cevap açıklandı), soru_basladi
-- RPC: cevap_ver, takma_ad_al, benim_sonucum (girişsiz); puan_tablosu (hoca)
--
-- Şıkların sırası her oturumda karışıktır ama herkes için aynıdır (oturum ve soru kimliğinden türetilir).
-- Öğrenci şıkkın sırasını gönderir; sunucu aynı sırayı yeniden hesaplayıp doğruyu kendisi denetler.

-- ---------------------------------------------------------------------------
-- Soru bankası
-- ---------------------------------------------------------------------------
create table public.questions (
  id           uuid primary key default gen_random_uuid(),
  subject_id   uuid not null references public.subjects (id) on delete cascade,
  soru         text not null check (length(btrim(soru)) between 1 and 1000),
  dogru        text not null check (length(btrim(dogru)) between 1 and 300),
  yanlislar    text[] not null check (cardinality(yanlislar) between 1 and 5),
  sure_sn      integer not null default 20 check (sure_sn between 5 and 300),
  -- ZOMR'daki #EASINESS, #BLOOM, #OUTCOME gibi ek bilgiler
  ek           jsonb not null default '{}' check (jsonb_typeof(ek) = 'object'),
  olusturuldu  timestamptz not null default now(),
  check (not (dogru = any (yanlislar)))
);
create index questions_subject_idx on public.questions (subject_id);
alter table public.questions enable row level security;

create policy "hoca kendi sorularini yonetir" on public.questions
  for all to authenticated
  using (public.icerik_benim(subject_id))
  with check (public.icerik_benim(subject_id));

-- ---------------------------------------------------------------------------
-- Akışta soru adımı
-- ---------------------------------------------------------------------------
alter table public.lesson_steps add column question_id uuid references public.questions (id) on delete cascade;
create index lesson_steps_question_idx on public.lesson_steps (question_id);

alter table public.lesson_steps drop constraint lesson_steps_tur_check;
alter table public.lesson_steps drop constraint lesson_steps_check;
alter table public.lesson_steps
  add constraint lesson_steps_tur_check check (tur in ('yoklama', 'slayt', 'soru')),
  add constraint lesson_steps_slayt_check check ((tur = 'slayt') = (presentation_id is not null and sayfa_no is not null)),
  add constraint lesson_steps_soru_check check ((tur = 'soru') = (question_id is not null));

-- Akışa eklenen soru, akışla aynı içerikten olmalı.
create function public.soru_akisla_uyumlu(p_lesson uuid, p_soru uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_soru is null or exists (
    select 1 from public.lessons l
    join public.questions q on q.subject_id = l.subject_id
    where l.id = p_lesson and q.id = p_soru
  );
$$;

drop policy "hoca kendi akis adimlarini yonetir" on public.lesson_steps;
create policy "hoca kendi akis adimlarini yonetir" on public.lesson_steps
  for all to authenticated
  using (public.akis_benim(lesson_id))
  with check (
    public.akis_benim(lesson_id)
    and public.sunum_akisla_uyumlu(lesson_id, presentation_id)
    and public.soru_akisla_uyumlu(lesson_id, question_id)
  );

-- ---------------------------------------------------------------------------
-- Oturumda sorunun durumu
-- ---------------------------------------------------------------------------
alter table public.sessions
  add column soru_durum   text check (soru_durum in ('acik', 'sonuc')),
  add column soru_basladi timestamptz;

-- Perdeye soru adımı gelince cevap alma başlar (sahneden de kumandadan da aynı kural).
create function ozel.soru_durumu_ayarla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.aktif_adim is distinct from old.aktif_adim then
    if exists (select 1 from public.lesson_steps st where st.id = new.aktif_adim and st.tur = 'soru') then
      new.soru_durum := 'acik';
      new.soru_basladi := clock_timestamp();
    else
      new.soru_durum := null;
      new.soru_basladi := null;
    end if;
  end if;
  return new;
end;
$$;

create trigger sessions_soru_durumu
  before insert or update on public.sessions
  for each row execute function ozel.soru_durumu_ayarla();

-- Şıklar: doğru + yanlışlar, oturuma ve soruya göre karıştırılmış sırayla
create function ozel.secenekler(p_session uuid, p_soru uuid)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select array_agg(x order by md5(p_session::text || ':' || p_soru::text || ':' || x))
  from public.questions q, unnest(array[q.dogru] || q.yanlislar) as x
  where q.id = p_soru;
$$;

-- ---------------------------------------------------------------------------
-- Takma adlar ve cevaplar
-- ---------------------------------------------------------------------------
create table public.session_players (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  cihaz_id    text not null check (length(cihaz_id) between 8 and 64),
  takma_ad    text not null check (length(btrim(takma_ad)) between 1 and 24),
  primary key (session_id, cihaz_id)
);
create unique index session_players_ad_tekil on public.session_players (session_id, lower(takma_ad));
alter table public.session_players enable row level security;

create policy "hoca takma adlari gorur" on public.session_players
  for select to authenticated
  using (public.oturum_benim(session_id));

create table public.responses (
  session_id   uuid not null references public.sessions (id) on delete cascade,
  step_id      uuid not null references public.lesson_steps (id) on delete cascade,
  question_id  uuid not null references public.questions (id) on delete cascade,
  cihaz_id     text not null check (length(cihaz_id) between 8 and 64),
  secim        integer not null,
  dogru        boolean not null,
  puan         integer not null check (puan between 0 and 1000),
  sure_ms      integer not null,
  zaman        timestamptz not null default now(),
  primary key (session_id, step_id, cihaz_id)
);
create index responses_session_idx on public.responses (session_id, cihaz_id);
alter table public.responses enable row level security;

create policy "hoca cevaplari gorur" on public.responses
  for select to authenticated
  using (public.oturum_benim(session_id));

create policy "hoca cevaplari siler" on public.responses
  for delete to authenticated
  using (public.oturum_benim(session_id));

-- "Ali Veli Yılmaz" -> "Ali Y."
create function ozel.kisa_ad(p_ad text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when btrim(p_ad) ~ '\s'
      then split_part(btrim(p_ad), ' ', 1) || ' ' || left(regexp_replace(btrim(p_ad), '^.*\s', ''), 1) || '.'
    else btrim(p_ad)
  end;
$$;

-- Yarışmada görünen ad: yoklaması alındıysa listedeki adı, değilse takma adı
create function ozel.oyuncu_adi(p_session uuid, p_cihaz text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select ozel.kisa_ad(st.ad_soyad) from public.attendance a
       join public.students st on st.id = a.student_id
      where a.session_id = p_session and a.cihaz_id = p_cihaz),
    (select p.takma_ad from public.session_players p where p.session_id = p_session and p.cihaz_id = p_cihaz)
  );
$$;

-- Puan tablosu: her oyuncunun toplamı, doğru sayısı ve sırası
create function ozel.puanlar(p_session uuid, p_limit integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('ad', t.ad, 'puan', t.puan, 'dogru', t.dogru, 'sira', t.sira) order by t.sira, t.ad), '[]'::jsonb)
  from (
    select coalesce(ozel.oyuncu_adi(p_session, r.cihaz_id), 'İsimsiz') as ad,
           sum(r.puan)::integer as puan,
           count(*) filter (where r.dogru)::integer as dogru,
           rank() over (order by sum(r.puan) desc)::integer as sira
    from public.responses r
    where r.session_id = p_session
    group by r.cihaz_id
    order by sum(r.puan) desc
    limit greatest(1, least(p_limit, 1000))
  ) t;
$$;

-- ---------------------------------------------------------------------------
-- Ders durumu: soru adımında soru, şıklar, kalan süre; sonuçta doğru şık ve dağılım
-- ---------------------------------------------------------------------------
create or replace function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad,
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      ) else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

-- Soru açılınca ya da sonuç açıklanınca da öğrencilere yayınlanır.
create or replace function ozel.durum_yayinla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.aktif_adim is distinct from old.aktif_adim
     or new.lesson_id is distinct from old.lesson_id
     or new.yoklama_acik is distinct from old.yoklama_acik
     or new.bitti is distinct from old.bitti
     or new.soru_durum is distinct from old.soru_durum then
    begin
      perform realtime.send(ozel.durum(new.id), 'durum', 'oturum:' || new.id::text, false);
    exception when others then
      null;
    end;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: öğrenci (girişsiz)
-- ---------------------------------------------------------------------------
-- Yoklamasız derste yarışmak için takma ad. Dönen değer: { durum: 'tamam', ad } ya da { hata }
create function public.takma_ad_al(p_session uuid, p_cihaz text, p_ad text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ad text := left(regexp_replace(btrim(coalesce(p_ad, '')), '\s+', ' ', 'g'), 24);
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if length(v_ad) < 2 then
    return jsonb_build_object('hata', 'ad_kisa');
  end if;
  if not exists (select 1 from public.sessions s where s.id = p_session and s.bitti is null) then
    return jsonb_build_object('hata', 'oturum_yok');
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

-- Dönen değer: { durum: 'tamam' } ya da { hata }. Doğru mu, sonuç açıklanınca benim_sonucum() söyler.
create function public.cevap_ver(p_session uuid, p_cihaz text, p_secim integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r          record;
  v_ms       integer;
  v_secenek  text[];
  v_dogru    boolean;
  v_puan     integer;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;

  select s.aktif_adim, s.soru_durum, s.soru_basladi, s.bitti, q.id as soru, q.dogru, q.sure_sn
    into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.questions q on q.id = st.question_id
  where s.id = p_session;

  if not found then
    return jsonb_build_object('hata', 'soru_yok');
  end if;
  v_ms := floor(extract(epoch from (clock_timestamp() - r.soru_basladi)) * 1000)::integer;
  -- Ağ gecikmesi için 1,5 saniye pay
  if r.bitti is not null or r.soru_durum is distinct from 'acik' or v_ms > r.sure_sn * 1000 + 1500 then
    return jsonb_build_object('hata', 'sure_bitti');
  end if;
  if ozel.oyuncu_adi(p_session, p_cihaz) is null then
    return jsonb_build_object('hata', 'kimlik_yok');
  end if;

  v_secenek := ozel.secenekler(p_session, r.soru);
  if p_secim is null or p_secim < 0 or p_secim >= cardinality(v_secenek) then
    return jsonb_build_object('hata', 'secim_gecersiz');
  end if;

  v_dogru := v_secenek[p_secim + 1] = r.dogru;
  v_puan := case when v_dogru
    then 1000 - round(500.0 * least(greatest(v_ms, 0), r.sure_sn * 1000) / (r.sure_sn * 1000))::integer
    else 0 end;

  insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
  values (p_session, r.aktif_adim, r.soru, p_cihaz, p_secim, v_dogru, v_puan, greatest(v_ms, 0))
  on conflict do nothing;
  if not found then
    return jsonb_build_object('hata', 'zaten_cevapladin');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Öğrencinin kendi durumu: bu sorudaki cevabı (sonuç açıklandıysa doğru mu, kaç puan), toplamı ve sırası
create function public.benim_sonucum(p_session uuid, p_cihaz text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ad', ozel.oyuncu_adi(p_session, p_cihaz),
    'cevapladi', r.cihaz_id is not null,
    'secim', r.secim,
    'dogru', case when s.soru_durum = 'sonuc' then r.dogru end,
    'puan', case when s.soru_durum = 'sonuc' then r.puan end,
    'toplam', (select coalesce(sum(x.puan), 0) from public.responses x where x.session_id = p_session and x.cihaz_id = p_cihaz),
    'sira', (
      select t.sira from (
        select x.cihaz_id, rank() over (order by sum(x.puan) desc) as sira
        from public.responses x where x.session_id = p_session group by x.cihaz_id
      ) t where t.cihaz_id = p_cihaz
    ),
    'oyuncu', (select count(distinct x.cihaz_id) from public.responses x where x.session_id = p_session)
  )
  from public.sessions s
  left join public.responses r on r.session_id = s.id and r.step_id = s.aktif_adim and r.cihaz_id = p_cihaz
  where s.id = p_session;
$$;

-- ---------------------------------------------------------------------------
-- RPC: hoca ve kumanda
-- ---------------------------------------------------------------------------
create function public.puan_tablosu(p_session uuid, p_limit integer default 10)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.oturum_benim(p_session) then
    raise exception 'oturum bulunamadi' using errcode = 'P0002';
  end if;
  return ozel.puanlar(p_session, p_limit);
end;
$$;

create or replace function public.kumanda_durumu(p_session uuid, p_anahtar text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_course uuid;
  v_lesson uuid;
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;
  select s.course_id, s.lesson_id into v_course, v_lesson from public.sessions s where s.id = p_session;

  return ozel.durum(p_session) || jsonb_build_object(
    'katilan', (select count(*) from public.attendance a where a.session_id = p_session),
    'mevcut', (select count(*) from public.students st where st.course_id = v_course),
    'kod', ozel.kod_bilgisi(p_session),
    'puanlar', ozel.puanlar(p_session, 5),
    'adimlar', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', st.id,
        'tur', st.tur,
        'sunum', p.ad,
        'sayfa_no', st.sayfa_no,
        'ozet', left(case
          when st.tur = 'slayt' then p.metinler ->> (st.sayfa_no - 1)
          when st.tur = 'soru' then q.soru
        end, 140)
      ) order by st.sira, st.id)
      from public.lesson_steps st
      left join public.presentations p on p.id = st.presentation_id
      left join public.questions q on q.id = st.question_id
      where st.lesson_id = v_lesson
    ), '[]'::jsonb)
  );
end;
$$;

-- Yeni komut: 'sonuc_goster' (sorunun doğru cevabını açıklar)
create or replace function public.kumanda_komut(p_session uuid, p_anahtar text, p_komut text, p_adim uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;

  if p_komut = 'git' then
    if not exists (
      select 1 from public.lesson_steps st
      join public.sessions s on s.lesson_id = st.lesson_id
      where s.id = p_session and st.id = p_adim
    ) then
      return jsonb_build_object('hata', 'adim_yok');
    end if;
    update public.sessions set aktif_adim = p_adim where id = p_session;
  elsif p_komut = 'yoklama_ac' then
    update public.sessions set yoklama_acik = true, bitti = null where id = p_session;
  elsif p_komut = 'yoklama_kapat' then
    update public.sessions set yoklama_acik = false where id = p_session;
  elsif p_komut = 'sonuc_goster' then
    update public.sessions set soru_durum = 'sonuc' where id = p_session and soru_durum = 'acik';
  else
    return jsonb_build_object('hata', 'komut_gecersiz');
  end if;

  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ---------------------------------------------------------------------------
-- Yetkiler ve Realtime
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.questions to authenticated;
grant select                         on public.session_players to authenticated;
grant select, delete                 on public.responses to authenticated;

revoke all on function public.soru_akisla_uyumlu(uuid, uuid)        from public;
revoke all on function public.takma_ad_al(uuid, text, text)         from public;
revoke all on function public.cevap_ver(uuid, text, integer)        from public;
revoke all on function public.benim_sonucum(uuid, text)             from public;
revoke all on function public.puan_tablosu(uuid, integer)           from public;
revoke all on function ozel.soru_durumu_ayarla()                    from public;
revoke all on function ozel.secenekler(uuid, uuid)                  from public;
revoke all on function ozel.kisa_ad(text)                           from public;
revoke all on function ozel.oyuncu_adi(uuid, text)                  from public;
revoke all on function ozel.puanlar(uuid, integer)                  from public;

grant execute on function public.soru_akisla_uyumlu(uuid, uuid)  to authenticated;
grant execute on function public.puan_tablosu(uuid, integer)     to authenticated;
grant execute on function public.takma_ad_al(uuid, text, text)   to anon, authenticated;
grant execute on function public.cevap_ver(uuid, text, integer)  to anon, authenticated;
grant execute on function public.benim_sonucum(uuid, text)       to anon, authenticated;

-- Sahne gelen cevap sayısını canlı izler.
alter publication supabase_realtime add table public.responses;

-- ===========================================================================
-- 0006_telefon_modu.sql
-- ===========================================================================

-- 0006: Faz 2b, yalnız telefon modu
--
-- Kullanıcı kararı (19 Ekim 2026): bilgisayar ya da projeksiyon yoksa hoca dersi telefonundan yönetir;
-- perdede görünecek ekran öğrencilerin telefonunda görünür.
--
-- * sessions.telefon_modu: oturum projeksiyonsuz yürütülür.
-- * presentations.gorseller_hazir: sunumun sayfa görselleri yüklendi (tarayıcıda küçültülüp yüklenir).
-- * Depo: "slayt-gorselleri" kovası (özel). Dosya yolu: <içerik id>/<sunum id>/<sayfa no>
-- * Öğrenci (girişsiz) bir görseli yalnızca telefon modundaki açık bir dersin PERDEDEKİ slaytı için okuyabilir.
--   Sonraki slaytları önceden indiremez; ders bitince hiçbir görsele erişemez.
-- * Telefon modunda öğrenci telefonuna: slayt görseli (ders_durumu), soru sonucunda ilk 5 (benim_sonucum).
-- * Kumandadan telefon modu açılıp kapatılabilir.

-- ---------------------------------------------------------------------------
-- Sütunlar
-- ---------------------------------------------------------------------------
alter table public.sessions      add column telefon_modu boolean not null default false;
alter table public.presentations add column gorseller_hazir boolean not null default false;

-- ---------------------------------------------------------------------------
-- Depo: slayt görselleri
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('slayt-gorselleri', 'slayt-gorselleri', false, 614400, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- Perdedeki slaytın görseli: telefon modundaki açık bir oturumda, o an aktif adımın sunumu ve sayfası
create function public.gorsel_gorunur(p_yol text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.sessions s
    join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'slayt'
    join public.presentations p on p.id = st.presentation_id
    where s.telefon_modu
      and s.bitti is null
      and p.gorseller_hazir
      and split_part(p_yol, '/', 1) = p.subject_id::text
      and split_part(p_yol, '/', 2) = p.id::text
      and split_part(p_yol, '/', 3) = st.sayfa_no::text
  );
$$;

create policy "hoca kendi slayt gorsellerini okur" on storage.objects
  for select to authenticated
  using (bucket_id = 'slayt-gorselleri' and public.depo_dersi_benim(name));

create policy "hoca kendi slayt gorsellerini yukler" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'slayt-gorselleri' and public.depo_dersi_benim(name));

create policy "hoca kendi slayt gorsellerini gunceller" on storage.objects
  for update to authenticated
  using (bucket_id = 'slayt-gorselleri' and public.depo_dersi_benim(name))
  with check (bucket_id = 'slayt-gorselleri' and public.depo_dersi_benim(name));

create policy "hoca kendi slayt gorsellerini siler" on storage.objects
  for delete to authenticated
  using (bucket_id = 'slayt-gorselleri' and public.depo_dersi_benim(name));

create policy "ogrenci perdedeki slaytin gorselini okur" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'slayt-gorselleri' and public.gorsel_gorunur(name));

-- ---------------------------------------------------------------------------
-- Ders durumu: telefon modu ve slayt görselinin yolu
-- ---------------------------------------------------------------------------
create or replace function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad,
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
        'gorsel', case when s.telefon_modu and a.tur = 'slayt' and p.gorseller_hazir
          then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      ) else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

-- Telefon modu değişince de öğrencilere yayınlanır.
create or replace function ozel.durum_yayinla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.aktif_adim is distinct from old.aktif_adim
     or new.lesson_id is distinct from old.lesson_id
     or new.yoklama_acik is distinct from old.yoklama_acik
     or new.bitti is distinct from old.bitti
     or new.soru_durum is distinct from old.soru_durum
     or new.telefon_modu is distinct from old.telefon_modu then
    begin
      perform realtime.send(ozel.durum(new.id), 'durum', 'oturum:' || new.id::text, false);
    exception when others then
      null;
    end;
  end if;
  return new;
end;
$$;

-- Telefon modunda soru sonucunda öğrencinin telefonuna ilk 5 de gelir (perde yok).
create or replace function public.benim_sonucum(p_session uuid, p_cihaz text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ad', ozel.oyuncu_adi(p_session, p_cihaz),
    'cevapladi', r.cihaz_id is not null,
    'secim', r.secim,
    'dogru', case when s.soru_durum = 'sonuc' then r.dogru end,
    'puan', case when s.soru_durum = 'sonuc' then r.puan end,
    'toplam', (select coalesce(sum(x.puan), 0) from public.responses x where x.session_id = p_session and x.cihaz_id = p_cihaz),
    'sira', (
      select t.sira from (
        select x.cihaz_id, rank() over (order by sum(x.puan) desc) as sira
        from public.responses x where x.session_id = p_session group by x.cihaz_id
      ) t where t.cihaz_id = p_cihaz
    ),
    'oyuncu', (select count(distinct x.cihaz_id) from public.responses x where x.session_id = p_session),
    'puanlar', case when s.telefon_modu and s.soru_durum = 'sonuc' then ozel.puanlar(p_session, 5) end
  )
  from public.sessions s
  left join public.responses r on r.session_id = s.id and r.step_id = s.aktif_adim and r.cihaz_id = p_cihaz
  where s.id = p_session;
$$;

-- Yeni komutlar: 'telefon_ac', 'telefon_kapat'
create or replace function public.kumanda_komut(p_session uuid, p_anahtar text, p_komut text, p_adim uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;

  if p_komut = 'git' then
    if not exists (
      select 1 from public.lesson_steps st
      join public.sessions s on s.lesson_id = st.lesson_id
      where s.id = p_session and st.id = p_adim
    ) then
      return jsonb_build_object('hata', 'adim_yok');
    end if;
    update public.sessions set aktif_adim = p_adim where id = p_session;
  elsif p_komut = 'yoklama_ac' then
    update public.sessions set yoklama_acik = true, bitti = null where id = p_session;
  elsif p_komut = 'yoklama_kapat' then
    update public.sessions set yoklama_acik = false where id = p_session;
  elsif p_komut = 'sonuc_goster' then
    update public.sessions set soru_durum = 'sonuc' where id = p_session and soru_durum = 'acik';
  elsif p_komut = 'telefon_ac' then
    update public.sessions set telefon_modu = true where id = p_session;
  elsif p_komut = 'telefon_kapat' then
    update public.sessions set telefon_modu = false where id = p_session;
  else
    return jsonb_build_object('hata', 'komut_gecersiz');
  end if;

  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ---------------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------------
revoke all on function public.gorsel_gorunur(text) from public;
grant execute on function public.gorsel_gorunur(text) to anon, authenticated;

-- ===========================================================================
-- 0007_donem_sube_plan.sql
-- ===========================================================================

-- 0007: Dönemler, şubeler ve hafta planı
--
-- Kullanıcının düzeni (26 Ekim 2026): yılda 2 dönem, dönemde 3 4 ders, bazı derslerde 6 7 şube.
-- Her şubenin ayrı sınıf listesi ve ayrı yoklaması vardır; içerik (akışlar, sunumlar, sorular) her yıl
-- kullanılır ve geliştirilir; gelecek dönemler önceden planlanabilir.
--
-- * terms (dönem): "2026-2027 Güz" gibi; başlangıç tarihiyle sıralanır, önceden açılabilir.
-- * courses.term_id: dersin (şubenin) bağlı olduğu dönem. courses.sube: şube adı ("A", "1. Şube"...).
--   Bir dönemde aynı içeriğin aynı adlı iki şubesi olamaz. courses.donem metni dönem adından kendiliğinden doldurulur.
-- * lessons.sira: içerikteki akışların hafta sırası (1. akış = 1. hafta).
-- * RPC: hafta_plani (şube x hafta özeti), donemi_planla (önceki dönemin ders ve şube yapısını boş listelerle kopyalar),
--   akislari_sirala (hafta sırası).

-- ---------------------------------------------------------------------------
-- Dönemler
-- ---------------------------------------------------------------------------
create table public.terms (
  id           uuid primary key default gen_random_uuid(),
  teacher_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ad           text not null check (length(btrim(ad)) between 1 and 40),
  baslangic    date not null default current_date,
  olusturuldu  timestamptz not null default now()
);
create unique index terms_ad_tekil on public.terms (teacher_id, lower(btrim(ad)));
alter table public.terms enable row level security;

create policy "hoca kendi donemlerini yonetir" on public.terms
  for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()) and (select public.hoca_mi()));

-- ---------------------------------------------------------------------------
-- Ders (şube) bir döneme bağlanır
-- ---------------------------------------------------------------------------
alter table public.courses
  add column term_id uuid references public.terms (id) on delete restrict,
  add column sube    text check (sube is null or length(btrim(sube)) between 1 and 40);

-- Var olan dersler: dönem metninden dönem kayıtları açılır (metni olmayanlar "Dönemsiz" olur)
insert into public.terms (teacher_id, ad, baslangic)
select c.teacher_id, left(btrim(c.donem), 40), min(c.olusturuldu)::date
from public.courses c
where c.donem is not null and btrim(c.donem) <> ''
group by c.teacher_id, left(btrim(c.donem), 40)
on conflict do nothing;

insert into public.terms (teacher_id, ad, baslangic)
select c.teacher_id, 'Dönemsiz', min(c.olusturuldu)::date
from public.courses c
where c.donem is null or btrim(c.donem) = ''
group by c.teacher_id
on conflict do nothing;

update public.courses c
   set term_id = (
     select t.id from public.terms t
     where t.teacher_id = c.teacher_id
       and lower(btrim(t.ad)) = lower(left(coalesce(nullif(btrim(c.donem), ''), 'Dönemsiz'), 40))
   );

-- Dönem verilmeden (eski istemci ya da dönem metniyle) açılan derse dönem bulunur ya da açılır;
-- başka hocanın dönemine bağlanamaz; donem metni dönem adıyla eşitlenir.
create function ozel.ders_donemi_ayarla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ad text;
begin
  if new.term_id is null then
    v_ad := left(coalesce(nullif(btrim(coalesce(new.donem, '')), ''), 'Dönemsiz'), 40);
    select t.id into new.term_id
    from public.terms t
    where t.teacher_id = new.teacher_id and lower(btrim(t.ad)) = lower(v_ad);
    if new.term_id is null then
      insert into public.terms (teacher_id, ad) values (new.teacher_id, v_ad) returning id into new.term_id;
    end if;
  elsif not exists (select 1 from public.terms t where t.id = new.term_id and t.teacher_id = new.teacher_id) then
    raise exception 'donem bu hocaya ait degil' using errcode = '23514';
  end if;
  select t.ad into new.donem from public.terms t where t.id = new.term_id;
  return new;
end;
$$;

create trigger courses_donem
  before insert or update of term_id, donem on public.courses
  for each row execute function ozel.ders_donemi_ayarla();

-- Dönem adı değişince dersler de değişir.
create function ozel.donem_adi_esitle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.courses set donem = new.ad where term_id = new.id;
  return new;
end;
$$;

create trigger terms_ad_degisti
  after update of ad on public.terms
  for each row execute function ozel.donem_adi_esitle();

alter table public.courses alter column term_id set not null;
create index courses_term_idx on public.courses (term_id);

-- Bir dönemde aynı içeriğin aynı adlı iki şubesi olamaz.
create unique index courses_sube_tekil on public.courses (term_id, subject_id, lower(btrim(coalesce(sube, ''))));

-- ---------------------------------------------------------------------------
-- Akışların hafta sırası
-- ---------------------------------------------------------------------------
alter table public.lessons add column sira integer not null default 0;

update public.lessons l
   set sira = r.n
  from (select id, row_number() over (partition by subject_id order by olusturuldu, id)::integer as n from public.lessons) r
 where r.id = l.id;

create function ozel.akis_sirasi_ver()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.sira = 0 then
    select coalesce(max(l.sira), 0) + 1 into new.sira from public.lessons l where l.subject_id = new.subject_id;
  end if;
  return new;
end;
$$;

create trigger lessons_sira
  before insert on public.lessons
  for each row execute function ozel.akis_sirasi_ver();

-- Akışların yeni hafta sırası tek seferde yazılır (RLS geçerli: yalnızca kendi içeriği).
create function public.akislari_sirala(p_subject uuid, p_akislar uuid[])
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  update public.lessons l
     set sira = u.n
    from unnest(p_akislar) with ordinality as u(id, n)
   where l.id = u.id and l.subject_id = p_subject;
$$;

-- ---------------------------------------------------------------------------
-- RPC: hafta planı özeti ve dönem planlama (RLS geçerli: yalnızca kendi verisi)
-- ---------------------------------------------------------------------------
-- Dönemdeki bir içeriğin şubelerinde akışla başlatılmış oturumlar; yoklamaya katılan ve sınıf mevcudu sayılarıyla.
create function public.hafta_plani(p_term uuid, p_subject uuid)
returns table (course_id uuid, lesson_id uuid, oturum_id uuid, basladi timestamptz, katilan bigint, mevcut bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select s.course_id,
         s.lesson_id,
         s.id,
         s.basladi,
         (select count(*) from public.attendance a where a.session_id = s.id),
         (select count(*) from public.students st where st.course_id = s.course_id)
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where c.term_id = p_term and c.subject_id = p_subject and s.lesson_id is not null
  order by s.basladi desc;
$$;

-- Yeni dönem açar. Kaynak dönem verilirse onun ders ve şube yapısı kopyalanır; sınıf listeleri,
-- oturumlar ve yoklamalar kopyalanmaz (içerik zaten ortaktır).
create function public.donemi_planla(p_ad text, p_baslangic date, p_kaynak uuid default null)
returns uuid
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.terms (ad, baslangic)
  values (btrim(p_ad), coalesce(p_baslangic, current_date))
  returning id into v_id;

  if p_kaynak is not null then
    insert into public.courses (ad, kod, subject_id, sube, term_id)
    select c.ad, c.kod, c.subject_id, c.sube, v_id
    from public.courses c
    where c.term_id = p_kaynak;
  end if;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.terms to authenticated;

revoke all on function public.akislari_sirala(uuid, uuid[])          from public;
revoke all on function public.hafta_plani(uuid, uuid)                from public;
revoke all on function public.donemi_planla(text, date, uuid)        from public;
revoke all on function ozel.ders_donemi_ayarla()                     from public;
revoke all on function ozel.donem_adi_esitle()                       from public;
revoke all on function ozel.akis_sirasi_ver()                        from public;

grant execute on function public.akislari_sirala(uuid, uuid[])       to authenticated;
grant execute on function public.hafta_plani(uuid, uuid)             to authenticated;
grant execute on function public.donemi_planla(text, date, uuid)     to authenticated;

-- ===========================================================================
-- 0008_sube_gorunur.sql
-- ===========================================================================

-- 0008: Şube adı ekranlarda görünür
--
-- Bir dersin 6 7 şubesi olduğunda perdede, kumandada ve öğrenci telefonunda hangi şubenin açık olduğu
-- görünmelidir ("Din Felsefesi I · B"). Öğrenciye giden ders adı (katilim_bileti, kodla_katil, ders_durumu
-- ve kumanda_durumu) şube adını da taşır; şubesiz derslerde değişen bir şey olmaz.
-- Yalnızca ders adı metni değişir; fonksiyonların diğer davranışı aynıdır.

-- 0002'deki katilim_bileti
create or replace function public.katilim_bileti(p_session uuid, p_token text, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_anahtar text;
  v_acik    boolean;
  v_bitti   timestamptz;
  v_ders    text;
  v_baslik  text;
  v_pencere bigint := ozel.pencere();
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;

  select g.anahtar, s.yoklama_acik, s.bitti, c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''), s.baslik
    into v_anahtar, v_acik, v_bitti, v_ders, v_baslik
  from public.sessions s
  join ozel.session_secrets g on g.session_id = s.id
  join public.courses c on c.id = s.course_id
  where s.id = p_session;

  if v_anahtar is null then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  if not v_acik or v_bitti is not null then
    return jsonb_build_object('hata', 'yoklama_kapali');
  end if;

  if p_token is null or p_token not in (
    ozel.kod(v_anahtar, v_pencere, 'qr'),
    ozel.kod(v_anahtar, v_pencere - 1, 'qr'),
    ozel.kod(v_anahtar, v_pencere - 2, 'qr')
  ) then
    return jsonb_build_object('hata', 'kod_eski');
  end if;

  return jsonb_build_object(
    'bilet', v_pencere::text || '.' || ozel.kod(v_anahtar, v_pencere, 'bilet:' || p_cihaz),
    'ders', v_ders,
    'baslik', v_baslik
  );
end;
$$;

-- 0003'teki kodla_katil
create or replace function public.kodla_katil(p_kod text, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_kod     text := regexp_replace(coalesce(p_kod, ''), '[^0-9]', '', 'g');
  v_dakika  bigint := floor(extract(epoch from clock_timestamp()) / 60)::bigint;
  v_pencere bigint := ozel.pencere();
  r         record;
  v_sonuc   jsonb;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if length(v_kod) <> 6 then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  -- Kod içinde bulunulan ya da bir önceki dakikanınki olabilir (yazarken dakika dönerse).
  select s.id, s.yoklama_acik, s.baslik, c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), '') as ders, g.anahtar
    into r
  from public.sessions s
  join ozel.session_secrets g on g.session_id = s.id
  join public.courses c on c.id = s.course_id
  where s.bitti is null
    and s.basladi > now() - interval '12 hours'
    and v_kod in (ozel.ders_kodu(g.anahtar, v_dakika), ozel.ders_kodu(g.anahtar, v_dakika - 1))
  order by s.basladi desc
  limit 1;

  if not found then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  v_sonuc := jsonb_build_object('oturum', r.id, 'ders', r.ders, 'baslik', r.baslik, 'yoklama', r.yoklama_acik);
  if r.yoklama_acik then
    v_sonuc := v_sonuc || jsonb_build_object(
      'bilet', v_pencere::text || '.' || ozel.kod(r.anahtar, v_pencere, 'bilet:' || p_cihaz)
    );
  end if;
  return v_sonuc;
end;
$$;

-- 0006'daki ozel.durum (ders_durumu ve kumanda_durumu bunu kullanır)
create or replace function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''),
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
        'gorsel', case when s.telefon_modu and a.tur = 'slayt' and p.gorseller_hazir
          then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      ) else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

-- ===========================================================================
-- 0009_uyandir.sql
-- ===========================================================================

-- 0009: Gerçek veritabanı hareketi (Supabase Free duraklatmasını önlemek için)
--
-- Sorun (9 Kasım 2026): Supabase Free projesi, her iki günde bir başarıyla çalışan keepalive iş akışına
-- rağmen "7 günden uzun süredir yeterli hareket görmedi" uyarısı verdi. Eski iş akışı saglik() çağırıyordu;
-- bu fonksiyon yalnızca "select true" döndürür, hiçbir tabloya dokunmaz. Supabase'in "hareket"i neyle
-- ölçtüğü belgelenmemiş; bu yüzden gerçek bir tabloya yazma ve gerçek tablolardan okuma yapılır.
--
-- * ozel.nabiz: tek satırlık küçük tablo (son uyandırma zamanı ve sayaç). API'ye kapalı (ozel şeması).
-- * public.uyandir(): satırı günceller ve dersler ile öğrenciler tablolarını okur. Girişsiz çağrılabilir
--   ama en fazla saatte bir yazar; art arda çağrı spam'i veritabanını yormaz. Veri döndürmez.
-- * saglik() panelin bağlantı göstergesi için olduğu gibi kalır.

create table ozel.nabiz (
  id     integer primary key check (id = 1),
  zaman  timestamptz not null default now(),
  sayac  bigint not null default 0
);
alter table ozel.nabiz enable row level security;
insert into ozel.nabiz (id, zaman, sayac) values (1, now() - interval '1 day', 0);

create function public.uyandir()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_yazildi  boolean;
  v_dersler  bigint;
  v_ogr      bigint;
begin
  update ozel.nabiz
     set zaman = now(), sayac = sayac + 1
   where id = 1 and zaman < now() - interval '1 hour';
  v_yazildi := found;

  -- Gerçek tablolardan okuma (sonuç dışarı verilmez)
  select count(*) into v_dersler from public.courses;
  select count(*) into v_ogr from public.students;

  return jsonb_build_object('tamam', true, 'yazildi', v_yazildi);
end;
$$;

revoke all on function public.uyandir() from public;
grant execute on function public.uyandir() to anon, authenticated;

-- ===========================================================================
-- 0010_tartisma.sql
-- ===========================================================================

-- 0010: Faz 4, tartışma araçları
--
-- Üç yeni adım türü (ayarları lesson_steps.ayar içinde durur):
-- * fikir  (beyin fırtınası): ayar.soru. Öğrenci en çok 3 kısa fikir yazar (2-40 harf); perdede kelime bulutu.
-- * oylama (şeytanın avukatı): ayar.soru (önerme), isteğe bağlı ayar.etiketler [sol, sağ]. Öğrenci bir taraf
--   seçer, isterse gerekçe yazar (en çok 200 harf); açıkken fikrini değiştirebilir.
-- * video: ayar.url (https), isteğe bağlı ayar.baslik. Perdede oynatılır.
--
-- Açık/kapalı durumu bilgi yarışmasıyla aynı alanı kullanır: sessions.soru_durum.
--   'acik'  = katkı alınıyor (oylamada sayılar gizli)
--   'sonuc' = katkı kapandı; oylamada sayılar ve gerekçeler açıklanır
--
-- KVKK: görüşler öğrencinin kimliğine bağlanmaz. Katkı satırı cihaz kimliğini değil, oturumun gizli
-- anahtarıyla karılmış bir özetini (kisi) taşır; bu özet yoklama kaydıyla Data API üzerinden eşlenemez.
-- Yalnızca "aynı kişi mi" sorusuna (3 fikir sınırı, tek oy) cevap verir.

-- ---------------------------------------------------------------------------
-- Adım türleri
-- ---------------------------------------------------------------------------
alter table public.lesson_steps drop constraint lesson_steps_tur_check;
alter table public.lesson_steps
  add constraint lesson_steps_tur_check check (tur in ('yoklama', 'slayt', 'soru', 'fikir', 'oylama', 'video')),
  add constraint lesson_steps_etkinlik_check check (
    case
      when tur in ('fikir', 'oylama') then length(btrim(coalesce(ayar ->> 'soru', ''))) between 1 and 300
      when tur = 'video' then coalesce(ayar ->> 'url', '') ~ '^https://[^\s]{4,255}$'
      else true
    end
  );

-- Perdeye soru, beyin fırtınası ya da oylama gelince katkı alma başlar.
create or replace function ozel.soru_durumu_ayarla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.aktif_adim is distinct from old.aktif_adim then
    if exists (select 1 from public.lesson_steps st where st.id = new.aktif_adim and st.tur in ('soru', 'fikir', 'oylama')) then
      new.soru_durum := 'acik';
      new.soru_basladi := clock_timestamp();
    else
      new.soru_durum := null;
      new.soru_basladi := null;
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Katkılar
-- ---------------------------------------------------------------------------
create table public.contributions (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  step_id     uuid not null references public.lesson_steps (id) on delete cascade,
  kisi        text not null check (length(kisi) = 32),
  -- Oylamada seçilen taraf (0 = sol, 1 = sağ); beyin fırtınasında boş
  taraf       smallint check (taraf in (0, 1)),
  -- Beyin fırtınasında fikir, oylamada gerekçe (boş olabilir)
  metin       text not null default '' check (length(metin) <= 200),
  -- Hoca uygunsuz bir katkıyı perdeden kaldırabilir
  gizli       boolean not null default false,
  zaman       timestamptz not null default now()
);
create index contributions_adim_idx on public.contributions (session_id, step_id);
-- Oylamada kişi başına tek oy
create unique index contributions_oy_tekil on public.contributions (session_id, step_id, kisi) where taraf is not null;
alter table public.contributions enable row level security;

create policy "hoca katkilari gorur" on public.contributions
  for select to authenticated
  using (public.oturum_benim(session_id));

create policy "hoca katkiyi gizler" on public.contributions
  for update to authenticated
  using (public.oturum_benim(session_id))
  with check (public.oturum_benim(session_id));

create policy "hoca katkiyi siler" on public.contributions
  for delete to authenticated
  using (public.oturum_benim(session_id));

create function ozel.katki_kisi(p_session uuid, p_cihaz text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select md5('katki:' || g.anahtar || ':' || p_cihaz)
  from ozel.session_secrets g
  where g.session_id = p_session;
$$;

-- Bir tartışma ya da video adımının öğrenciye ve kumandaya giden özeti.
-- p_hepsi: oylamanın sayıları ve gerekçeleri sonuç açıklanmadan da verilir (yalnızca kumanda için).
create function ozel.etkinlik(p_session uuid, p_adim uuid, p_hepsi boolean default false)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when st.tur = 'video' then jsonb_build_object('video', st.ayar ->> 'url', 'soru', st.ayar ->> 'baslik')
    else jsonb_build_object(
      'soru', st.ayar ->> 'soru',
      'soru_durum', s.soru_durum,
      'cevap_sayisi', (select count(distinct k.kisi) from public.contributions k where k.session_id = s.id and k.step_id = st.id)
    ) || case
      when st.tur = 'fikir' then jsonb_build_object(
        'fikirler', coalesce((
          select jsonb_agg(jsonb_build_object('m', f.metin, 'n', f.sayi) order by f.sayi desc, f.ilk)
          from (
            select min(k.metin) as metin, count(*) as sayi, min(k.zaman) as ilk
            from public.contributions k
            where k.session_id = s.id and k.step_id = st.id and not k.gizli
            group by lower(k.metin)
            order by count(*) desc, min(k.zaman)
            limit 60
          ) f
        ), '[]'::jsonb)
      )
      else jsonb_build_object(
        'etiketler', case
          when jsonb_typeof(st.ayar -> 'etiketler') = 'array' and jsonb_array_length(st.ayar -> 'etiketler') = 2
            then st.ayar -> 'etiketler'
          else '["Katılıyorum", "Katılmıyorum"]'::jsonb
        end,
        'sayilar', case when p_hepsi or s.soru_durum = 'sonuc' then (
          select jsonb_build_array(count(*) filter (where k.taraf = 0), count(*) filter (where k.taraf = 1))
          from public.contributions k where k.session_id = s.id and k.step_id = st.id
        ) end,
        'gerekceler', case when p_hepsi or s.soru_durum = 'sonuc' then coalesce((
          select jsonb_agg(jsonb_build_object('t', g.taraf, 'm', g.metin) order by g.zaman desc)
          from (
            select k.taraf, k.metin, k.zaman
            from public.contributions k
            where k.session_id = s.id and k.step_id = st.id and not k.gizli and k.metin <> ''
            order by k.zaman desc
            limit 40
          ) g
        ), '[]'::jsonb) end
      )
    end
  end
  from public.sessions s
  join public.lesson_steps st on st.id = p_adim
  where s.id = p_session;
$$;

-- 0008'deki ozel.durum: tartışma ve video adımlarının özeti eklendi
create or replace function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''),
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
        'gorsel', case when s.telefon_modu and a.tur = 'slayt' and p.gorseller_hazir
          then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      )
      when a.tur in ('fikir', 'oylama', 'video') then ozel.etkinlik(s.id, a.id)
      else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

-- ---------------------------------------------------------------------------
-- RPC: öğrenci (girişsiz)
-- ---------------------------------------------------------------------------
-- Dönen değer: { durum: 'tamam', kalan } ya da { hata }. kalan: beyin fırtınasında yazabileceği fikir sayısı.
create function public.katki_gonder(p_session uuid, p_cihaz text, p_metin text, p_taraf integer default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r        record;
  v_kisi   text;
  v_metin  text := regexp_replace(btrim(coalesce(p_metin, '')), '\s+', ' ', 'g');
  v_sayi   integer;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;

  select s.aktif_adim, s.soru_durum, s.bitti, st.tur
    into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur in ('fikir', 'oylama')
  where s.id = p_session;

  if not found then
    return jsonb_build_object('hata', 'etkinlik_yok');
  end if;
  if r.bitti is not null or r.soru_durum is distinct from 'acik' then
    return jsonb_build_object('hata', 'kapali');
  end if;

  v_kisi := ozel.katki_kisi(p_session, p_cihaz);
  -- Aynı kişinin eşzamanlı istekleri sıraya girer (3 fikir sınırı aşılmasın).
  perform pg_advisory_xact_lock(hashtext(v_kisi));

  -- Uydurma cihaz kimlikleriyle yığma yapılmasın diye adım başına üst sınır
  if (select count(*) from public.contributions k where k.session_id = p_session and k.step_id = r.aktif_adim) >= 2000 then
    return jsonb_build_object('hata', 'dolu');
  end if;

  if r.tur = 'fikir' then
    if length(v_metin) < 2 then
      return jsonb_build_object('hata', 'metin_kisa');
    end if;
    if length(v_metin) > 40 then
      return jsonb_build_object('hata', 'metin_uzun');
    end if;
    select count(*) into v_sayi from public.contributions k
    where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi;
    if v_sayi >= 3 then
      return jsonb_build_object('hata', 'sinir');
    end if;
    if exists (
      select 1 from public.contributions k
      where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi and lower(k.metin) = lower(v_metin)
    ) then
      return jsonb_build_object('hata', 'ayni');
    end if;
    insert into public.contributions (session_id, step_id, kisi, metin) values (p_session, r.aktif_adim, v_kisi, v_metin);
    return jsonb_build_object('durum', 'tamam', 'kalan', 2 - v_sayi);
  end if;

  if p_taraf is null or p_taraf not in (0, 1) then
    return jsonb_build_object('hata', 'taraf_gecersiz');
  end if;
  if length(v_metin) > 200 then
    return jsonb_build_object('hata', 'metin_uzun');
  end if;
  insert into public.contributions as k (session_id, step_id, kisi, taraf, metin)
  values (p_session, r.aktif_adim, v_kisi, p_taraf, v_metin)
  on conflict (session_id, step_id, kisi) where taraf is not null
  do update set taraf = excluded.taraf,
                -- Gizlenen gerekçe aynı metinle yeniden gönderilirse gizli kalır
                gizli = k.gizli and k.metin = excluded.metin,
                metin = excluded.metin,
                zaman = now();
  return jsonb_build_object('durum', 'tamam', 'kalan', 0);
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: kumanda
-- ---------------------------------------------------------------------------
-- 0005'teki kumanda_durumu: tartışma adımında sayılar ve gerekçeler hocaya her zaman görünür; adım
-- listesinde yeni türlerin özeti.
create or replace function public.kumanda_durumu(p_session uuid, p_anahtar text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_course uuid;
  v_lesson uuid;
  v_adim   uuid;
  v_durum  jsonb;
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;
  select s.course_id, s.lesson_id, s.aktif_adim into v_course, v_lesson, v_adim from public.sessions s where s.id = p_session;

  v_durum := ozel.durum(p_session);
  if v_durum -> 'adim' ->> 'tur' in ('fikir', 'oylama') then
    v_durum := jsonb_set(v_durum, '{adim}', (v_durum -> 'adim') || ozel.etkinlik(p_session, v_adim, true));
  end if;

  return v_durum || jsonb_build_object(
    'katilan', (select count(*) from public.attendance a where a.session_id = p_session),
    'mevcut', (select count(*) from public.students st where st.course_id = v_course),
    'kod', ozel.kod_bilgisi(p_session),
    'puanlar', ozel.puanlar(p_session, 5),
    'adimlar', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', st.id,
        'tur', st.tur,
        'sunum', p.ad,
        'sayfa_no', st.sayfa_no,
        'ozet', left(case
          when st.tur = 'slayt' then p.metinler ->> (st.sayfa_no - 1)
          when st.tur = 'soru' then q.soru
          when st.tur in ('fikir', 'oylama') then st.ayar ->> 'soru'
          when st.tur = 'video' then coalesce(nullif(st.ayar ->> 'baslik', ''), st.ayar ->> 'url')
        end, 140)
      ) order by st.sira, st.id)
      from public.lesson_steps st
      left join public.presentations p on p.id = st.presentation_id
      left join public.questions q on q.id = st.question_id
      where st.lesson_id = v_lesson
    ), '[]'::jsonb)
  );
end;
$$;

-- Yeni komut: 'yeniden_ac' (kapatılan beyin fırtınası ya da oylama yeniden katkı alır)
create or replace function public.kumanda_komut(p_session uuid, p_anahtar text, p_komut text, p_adim uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;

  if p_komut = 'git' then
    if not exists (
      select 1 from public.lesson_steps st
      join public.sessions s on s.lesson_id = st.lesson_id
      where s.id = p_session and st.id = p_adim
    ) then
      return jsonb_build_object('hata', 'adim_yok');
    end if;
    update public.sessions set aktif_adim = p_adim where id = p_session;
  elsif p_komut = 'yoklama_ac' then
    update public.sessions set yoklama_acik = true, bitti = null where id = p_session;
  elsif p_komut = 'yoklama_kapat' then
    update public.sessions set yoklama_acik = false where id = p_session;
  elsif p_komut = 'sonuc_goster' then
    update public.sessions set soru_durum = 'sonuc' where id = p_session and soru_durum = 'acik';
  elsif p_komut = 'yeniden_ac' then
    update public.sessions s set soru_durum = 'acik'
    where s.id = p_session and s.soru_durum = 'sonuc'
      and exists (select 1 from public.lesson_steps st where st.id = s.aktif_adim and st.tur in ('fikir', 'oylama'));
  elsif p_komut = 'telefon_ac' then
    update public.sessions set telefon_modu = true where id = p_session;
  elsif p_komut = 'telefon_kapat' then
    update public.sessions set telefon_modu = false where id = p_session;
  else
    return jsonb_build_object('hata', 'komut_gecersiz');
  end if;

  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Kumandadan uygunsuz katkıyı kaldırma (projeksiyonsuz derste sahne yoktur): perdedeki adımda bu metni
-- taşıyan bütün katkılar gizlenir ya da geri açılır.
create function public.kumanda_gizle(p_session uuid, p_anahtar text, p_metin text, p_gizli boolean default true)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;
  update public.contributions k set gizli = coalesce(p_gizli, true)
  from public.sessions s
  where s.id = p_session and k.session_id = s.id and k.step_id = s.aktif_adim
    and lower(k.metin) = lower(btrim(coalesce(p_metin, ''))) and k.metin <> '';
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ---------------------------------------------------------------------------
-- Yetkiler ve Realtime
-- ---------------------------------------------------------------------------
grant select, delete on public.contributions to authenticated;
grant update (gizli) on public.contributions to authenticated;

revoke all on function ozel.katki_kisi(uuid, text)                         from public;
revoke all on function ozel.etkinlik(uuid, uuid, boolean)                  from public;
revoke all on function public.katki_gonder(uuid, text, text, integer)      from public;
revoke all on function public.kumanda_gizle(uuid, text, text, boolean)     from public;

grant execute on function public.katki_gonder(uuid, text, text, integer)   to anon, authenticated;
grant execute on function public.kumanda_gizle(uuid, text, text, boolean)  to anon, authenticated;

-- Sahne gelen katkıları canlı izler.
alter publication supabase_realtime add table public.contributions;

-- Supabase'in "Automatic RLS" özelliğinin olay tetikleyicisi fonksiyonu Data API'den çağrılabilir
-- görünüyordu (güvenlik danışmanı uyarısı). Çağrılınca zaten hata verir; yetkisi yine de kaldırılır.
-- Yalnızca bu fonksiyonun bulunduğu kurulumlarda çalışır.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

-- ===========================================================================
-- 0011_kumanda_dersi_bitir.sql
-- ===========================================================================

-- 0011: Kumandadan dersi bitirme ve yeniden açma
--
-- Hoca telefonundaki kumandadan dersi bitirebilir (ders_bitir) ve bitmiş dersi yeniden açabilir (ders_ac).
-- Bitirince yoklama kapanır ve öğrencilerin telefonunda "Ders bitti" görünür (sessions tetikleyicisi
-- bunu zaten yayınlar). Yalnızca kumanda_komut'a iki komut eklenir; geri kalanı 0010'daki gibidir.

create or replace function public.kumanda_komut(p_session uuid, p_anahtar text, p_komut text, p_adim uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;

  if p_komut = 'git' then
    if not exists (
      select 1 from public.lesson_steps st
      join public.sessions s on s.lesson_id = st.lesson_id
      where s.id = p_session and st.id = p_adim
    ) then
      return jsonb_build_object('hata', 'adim_yok');
    end if;
    update public.sessions set aktif_adim = p_adim where id = p_session;
  elsif p_komut = 'yoklama_ac' then
    update public.sessions set yoklama_acik = true, bitti = null where id = p_session;
  elsif p_komut = 'yoklama_kapat' then
    update public.sessions set yoklama_acik = false where id = p_session;
  elsif p_komut = 'sonuc_goster' then
    update public.sessions set soru_durum = 'sonuc' where id = p_session and soru_durum = 'acik';
  elsif p_komut = 'yeniden_ac' then
    update public.sessions s set soru_durum = 'acik'
    where s.id = p_session and s.soru_durum = 'sonuc'
      and exists (select 1 from public.lesson_steps st where st.id = s.aktif_adim and st.tur in ('fikir', 'oylama'));
  elsif p_komut = 'telefon_ac' then
    update public.sessions set telefon_modu = true where id = p_session;
  elsif p_komut = 'telefon_kapat' then
    update public.sessions set telefon_modu = false where id = p_session;
  elsif p_komut = 'ders_bitir' then
    update public.sessions set yoklama_acik = false, bitti = coalesce(bitti, now()) where id = p_session;
  elsif p_komut = 'ders_ac' then
    update public.sessions set bitti = null where id = p_session;
  else
    return jsonb_build_object('hata', 'komut_gecersiz');
  end if;

  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ===========================================================================
-- 0012_quiz.sql
-- ===========================================================================

-- 0012: Habersiz quiz
--
-- Kahoot tarzı canlı yarışmadan ayrı bir mod. Hoca (şube için) bir soru kümesinden quiz açar ve 6 haneli bir
-- kod alır. Öğrenci kodu ve öğrenci numarasını girer, soruları kendi hızında, kendi sırasıyla çözer. Sonuçlar
-- öğrenciye bağlı kaydedilir (gelişim raporuna girer); canlı sıralama yoktur.
--
-- * Numara şubenin listesinde olmalı (yoklamadaki kural). Bir numara tek cihazdan, bir cihaz tek numarayla girer.
-- * Soru sırası ve şıkların sırası her öğrenci için ayrıca karışır; doğru cevap öğrenciye hiç gönderilmez.
-- * Süre öğrenciye göre başladığı andan işler (sure_dk); süre dolunca ya da hoca kapatınca cevap alınmaz.
-- * Öğrenci kendi puanını yalnızca hoca "sonucu öğrenciye göster" dediyse görür.
-- * Hoca yalnızca kendi şubelerinin quizlerini okur; quiz oluşturma ve kapatma RPC ile yapılır.

-- ---------------------------------------------------------------------------
-- Tablolar
-- ---------------------------------------------------------------------------
create table public.quizzes (
  id               uuid primary key default gen_random_uuid(),
  course_id        uuid not null references public.courses (id) on delete cascade,
  baslik           text not null check (length(btrim(baslik)) between 1 and 200),
  kod              text not null check (kod ~ '^[0-9]{6}$'),
  sure_dk          integer not null check (sure_dk between 1 and 240),
  sonuc_ogrenciye  boolean not null default false,
  durum            text not null default 'acik' check (durum in ('acik', 'kapali')),
  basladi          timestamptz not null default now(),
  kapandi          timestamptz
);
-- Açık quizler arasında kod tekil
create unique index quizzes_acik_kod on public.quizzes (kod) where durum = 'acik';
create index quizzes_course_idx on public.quizzes (course_id);
alter table public.quizzes enable row level security;

create table public.quiz_questions (
  quiz_id      uuid not null references public.quizzes (id) on delete cascade,
  question_id  uuid not null references public.questions (id) on delete cascade,
  sira         integer not null,
  primary key (quiz_id, question_id)
);
alter table public.quiz_questions enable row level security;

create table public.quiz_attempts (
  id          uuid primary key default gen_random_uuid(),
  quiz_id     uuid not null references public.quizzes (id) on delete cascade,
  student_id  uuid not null references public.students (id) on delete cascade,
  cihaz_id    text not null check (length(cihaz_id) between 8 and 64),
  basladi     timestamptz not null default now(),
  bitti       timestamptz,
  unique (quiz_id, student_id),
  unique (quiz_id, cihaz_id)
);
create index quiz_attempts_student_idx on public.quiz_attempts (student_id);
alter table public.quiz_attempts enable row level security;

create table public.quiz_answers (
  attempt_id   uuid not null references public.quiz_attempts (id) on delete cascade,
  question_id  uuid not null references public.questions (id) on delete cascade,
  -- Sorgu kolaylığı için denormalize: hangi quiz ve hangi öğrenci
  quiz_id      uuid not null references public.quizzes (id) on delete cascade,
  student_id   uuid not null references public.students (id) on delete cascade,
  secim        integer not null,
  dogru        boolean not null,
  zaman        timestamptz not null default now(),
  primary key (attempt_id, question_id)
);
create index quiz_answers_quiz_idx on public.quiz_answers (quiz_id);
alter table public.quiz_answers enable row level security;

-- Hoca yalnızca kendi şubesinin quizlerini görür.
create function public.quiz_benim(p_quiz uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.quizzes z
    join public.courses c on c.id = z.course_id
    where z.id = p_quiz and c.teacher_id = auth.uid()
  );
$$;

create policy "hoca quizlerini gorur" on public.quizzes
  for select to authenticated using (public.ders_benim(course_id));
create policy "hoca quizlerini siler" on public.quizzes
  for delete to authenticated using (public.ders_benim(course_id));
create policy "hoca quiz sorularini gorur" on public.quiz_questions
  for select to authenticated using (public.quiz_benim(quiz_id));
create policy "hoca denemeleri gorur" on public.quiz_attempts
  for select to authenticated using (public.quiz_benim(quiz_id));
-- Hoca bir öğrencinin denemesini silebilir (öğrenci quizi yeniden çözebilir).
create policy "hoca denemeyi siler" on public.quiz_attempts
  for delete to authenticated using (public.quiz_benim(quiz_id));
create policy "hoca quiz cevaplarini gorur" on public.quiz_answers
  for select to authenticated using (public.quiz_benim(quiz_id));

-- ---------------------------------------------------------------------------
-- Yardımcılar
-- ---------------------------------------------------------------------------
-- Şıklar: doğru + yanlışlar, denemeye ve soruya göre karıştırılmış sırayla (her öğrencide farklı)
create function ozel.quiz_secenekler(p_attempt uuid, p_soru uuid)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select array_agg(x order by md5(p_attempt::text || ':' || p_soru::text || ':' || x))
  from public.questions q, unnest(array[q.dogru] || q.yanlislar) as x
  where q.id = p_soru;
$$;

-- Öğrenciye giden quiz içeriği: sorular karışık sırada, doğru cevap yok
create function ozel.quiz_paket(p_attempt uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'attempt', a.id,
    'baslik', z.baslik,
    'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''),
    'sure_dk', z.sure_dk,
    'kalan_ms', greatest(0, z.sure_dk * 60000 - floor(extract(epoch from (clock_timestamp() - a.basladi)) * 1000))::integer,
    'bitti', a.bitti is not null,
    'sorular', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id,
        'soru', q.soru,
        'secenekler', to_jsonb(ozel.quiz_secenekler(a.id, q.id)),
        'secim', ans.secim
      ) order by md5(a.id::text || q.id::text))
      from public.quiz_questions qq
      join public.questions q on q.id = qq.question_id
      left join public.quiz_answers ans on ans.attempt_id = a.id and ans.question_id = q.id
      where qq.quiz_id = z.id
    ), '[]'::jsonb)
  )
  from public.quiz_attempts a
  join public.quizzes z on z.id = a.quiz_id
  join public.courses c on c.id = z.course_id
  where a.id = p_attempt;
$$;

-- ---------------------------------------------------------------------------
-- RPC: hoca
-- ---------------------------------------------------------------------------
-- Dönen değer: { id, kod }
create function public.quiz_olustur(p_course uuid, p_baslik text, p_sure_dk integer, p_sorular uuid[], p_sonuc_ogrenciye boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sorular uuid[] := array(select distinct x from unnest(coalesce(p_sorular, '{}')) as x);
  v_say     integer;
  v_kod     text;
  v_id      uuid;
begin
  if not public.ders_benim(p_course) then
    raise exception 'ders bulunamadi' using errcode = 'P0002';
  end if;
  if cardinality(v_sorular) = 0 or cardinality(v_sorular) > 100 then
    raise exception 'soru sayisi 1 ile 100 arasinda olmali' using errcode = '22023';
  end if;
  -- Sorular dersin içeriğine ait olmalı
  select count(*) into v_say
  from public.questions q
  join public.courses c on c.subject_id = q.subject_id
  where c.id = p_course and q.id = any (v_sorular);
  if v_say <> cardinality(v_sorular) then
    raise exception 'sorular bu dersin icerigine ait degil' using errcode = '22023';
  end if;

  for i in 1..30 loop
    v_kod := lpad((floor(random() * 900000) + 100000)::integer::text, 6, '0');
    exit when not exists (select 1 from public.quizzes z where z.kod = v_kod and z.durum = 'acik');
    v_kod := null;
  end loop;
  if v_kod is null then
    raise exception 'kod uretilemedi' using errcode = '55000';
  end if;

  insert into public.quizzes (course_id, baslik, kod, sure_dk, sonuc_ogrenciye)
  values (p_course, btrim(p_baslik), v_kod, p_sure_dk, coalesce(p_sonuc_ogrenciye, false))
  returning id into v_id;

  insert into public.quiz_questions (quiz_id, question_id, sira)
  select v_id, x, o from unnest(p_sorular) with ordinality as t(x, o)
  where x = any (v_sorular)
  on conflict do nothing;

  return jsonb_build_object('id', v_id, 'kod', v_kod);
end;
$$;

-- Quizi kapatır; bitirmemiş öğrencilerin denemeleri de o ana kadarki cevaplarla biter.
create function public.quiz_kapat(p_quiz uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.quiz_benim(p_quiz) then
    raise exception 'quiz bulunamadi' using errcode = 'P0002';
  end if;
  update public.quizzes set durum = 'kapali', kapandi = coalesce(kapandi, now()) where id = p_quiz;
  update public.quiz_attempts set bitti = coalesce(bitti, now()) where quiz_id = p_quiz;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: öğrenci (girişsiz)
-- ---------------------------------------------------------------------------
-- Kod bir quize ait mi? { baslik, ders } ya da { hata: 'kod_yanlis' }
create function public.quiz_bul(p_kod text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('baslik', z.baslik, 'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''))
     from public.quizzes z join public.courses c on c.id = z.course_id
     where z.kod = regexp_replace(coalesce(p_kod, ''), '\D', '', 'g') and z.durum = 'acik'),
    jsonb_build_object('hata', 'kod_yanlis')
  );
$$;

-- Quize başlar ya da yarıda kalan denemeye devam eder. Dönen değer: quiz içeriği ya da { hata }
create function public.quiz_baslat(p_kod text, p_ogrenci_no text, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  z         record;
  a         record;
  v_no      text := upper(regexp_replace(coalesce(p_ogrenci_no, ''), '\s', '', 'g'));
  v_student uuid;
  v_id      uuid;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if v_no !~ '^[0-9A-Z]{1,20}$' then
    return jsonb_build_object('hata', 'numara_gecersiz');
  end if;

  select id, course_id into z
  from public.quizzes
  where kod = regexp_replace(coalesce(p_kod, ''), '\D', '', 'g') and durum = 'acik';
  if not found then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  select st.id into v_student
  from public.students st
  where st.course_id = z.course_id and upper(st.ogrenci_no) = v_no;
  if v_student is null then
    return jsonb_build_object('hata', 'liste_disi');
  end if;

  select id, cihaz_id, bitti into a from public.quiz_attempts where quiz_id = z.id and student_id = v_student;
  if found then
    if a.cihaz_id <> p_cihaz then
      return jsonb_build_object('hata', 'numara_kullanildi');
    end if;
    if a.bitti is not null then
      return jsonb_build_object('hata', 'zaten_bitti');
    end if;
    return ozel.quiz_paket(a.id);
  end if;

  if exists (select 1 from public.quiz_attempts where quiz_id = z.id and cihaz_id = p_cihaz) then
    return jsonb_build_object('hata', 'cihaz_kullanildi');
  end if;

  begin
    insert into public.quiz_attempts (quiz_id, student_id, cihaz_id) values (z.id, v_student, p_cihaz) returning id into v_id;
  exception when unique_violation then
    return jsonb_build_object('hata', 'tekrar_dene');
  end;
  return ozel.quiz_paket(v_id);
end;
$$;

-- Bir soruya cevap yazar (süre içinde değiştirilebilir). Dönen değer: { durum: 'tamam' } ya da { hata }
create function public.quiz_cevapla(p_attempt uuid, p_cihaz text, p_soru uuid, p_secim integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r         record;
  v_secenek text[];
  v_dogru   text;
begin
  select a.id, a.cihaz_id, a.bitti, a.basladi, a.student_id, z.id as quiz_id, z.durum, z.sure_dk
    into r
  from public.quiz_attempts a
  join public.quizzes z on z.id = a.quiz_id
  where a.id = p_attempt;

  if not found or p_cihaz is null or r.cihaz_id <> p_cihaz then
    return jsonb_build_object('hata', 'kimlik_yok');
  end if;
  if r.bitti is not null then
    return jsonb_build_object('hata', 'bitti');
  end if;
  if r.durum <> 'acik' then
    return jsonb_build_object('hata', 'kapali');
  end if;
  -- Ağ gecikmesi için 10 saniye pay
  if extract(epoch from (clock_timestamp() - r.basladi)) > r.sure_dk * 60 + 10 then
    return jsonb_build_object('hata', 'sure_bitti');
  end if;
  if not exists (select 1 from public.quiz_questions where quiz_id = r.quiz_id and question_id = p_soru) then
    return jsonb_build_object('hata', 'soru_yok');
  end if;

  v_secenek := ozel.quiz_secenekler(p_attempt, p_soru);
  if p_secim is null or p_secim < 0 or p_secim >= cardinality(v_secenek) then
    return jsonb_build_object('hata', 'secim_gecersiz');
  end if;
  select q.dogru into v_dogru from public.questions q where q.id = p_soru;

  insert into public.quiz_answers (attempt_id, question_id, quiz_id, student_id, secim, dogru)
  values (p_attempt, p_soru, r.quiz_id, r.student_id, p_secim, v_secenek[p_secim + 1] = v_dogru)
  on conflict (attempt_id, question_id)
  do update set secim = excluded.secim, dogru = excluded.dogru, zaman = now();

  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Denemeyi bitirir. Hoca izin verdiyse { dogru, toplam } da döner.
create function public.quiz_bitir(p_attempt uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r record;
begin
  select a.id, a.cihaz_id, z.id as quiz_id, z.sonuc_ogrenciye
    into r
  from public.quiz_attempts a
  join public.quizzes z on z.id = a.quiz_id
  where a.id = p_attempt;

  if not found or p_cihaz is null or r.cihaz_id <> p_cihaz then
    return jsonb_build_object('hata', 'kimlik_yok');
  end if;

  update public.quiz_attempts set bitti = coalesce(bitti, now()) where id = p_attempt;

  return jsonb_build_object('durum', 'tamam') || case when r.sonuc_ogrenciye then jsonb_build_object(
    'dogru', (select count(*) from public.quiz_answers x where x.attempt_id = p_attempt and x.dogru),
    'toplam', (select count(*) from public.quiz_questions x where x.quiz_id = r.quiz_id)
  ) else '{}'::jsonb end;
end;
$$;

-- ---------------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------------
grant select, delete on public.quizzes       to authenticated;
grant select         on public.quiz_questions to authenticated;
grant select, delete on public.quiz_attempts to authenticated;
grant select         on public.quiz_answers  to authenticated;

revoke all on function public.quiz_benim(uuid)                              from public;
revoke all on function ozel.quiz_secenekler(uuid, uuid)                     from public;
revoke all on function ozel.quiz_paket(uuid)                                from public;
revoke all on function public.quiz_olustur(uuid, text, integer, uuid[], boolean) from public;
revoke all on function public.quiz_kapat(uuid)                              from public;
revoke all on function public.quiz_bul(text)                                from public;
revoke all on function public.quiz_baslat(text, text, text)                 from public;
revoke all on function public.quiz_cevapla(uuid, text, uuid, integer)       from public;
revoke all on function public.quiz_bitir(uuid, text)                        from public;

grant execute on function public.quiz_benim(uuid)                           to authenticated;
grant execute on function public.quiz_olustur(uuid, text, integer, uuid[], boolean) to authenticated;
grant execute on function public.quiz_kapat(uuid)                           to authenticated;
grant execute on function public.quiz_bul(text)                             to anon, authenticated;
grant execute on function public.quiz_baslat(text, text, text)              to anon, authenticated;
grant execute on function public.quiz_cevapla(uuid, text, uuid, integer)    to anon, authenticated;
grant execute on function public.quiz_bitir(uuid, text)                     to anon, authenticated;

-- ===========================================================================
-- 0013_misafir_ogrenci.sql
-- ===========================================================================

-- 0013: Misafir öğrenci (başka şubede derse giren öğrenci)
--
-- Ahmet A şubesinde kayıtlıdır ama B şubesinde derse girer. Hoca Ahmet'i B'nin listesine misafir olarak ekler;
-- misafir satır asıl öğrenciye (A'daki kayıt) bağlanır. Böylece Ahmet B'de yoklamaya ve etkinliklere katılır,
-- B'nin listesinde görünür; A'nın yoklama raporu ise onun B'deki katılımını kendi listesine yazar.
-- * students.asil_id: misafir satırın asıl kaydı (başka şubede, aynı hocanın, kendisi misafir olmayan bir öğrenci).
-- * Asıl öğrenci silinirse misafir satırlar da silinir.

alter table public.students add column asil_id uuid references public.students (id) on delete cascade;
create index students_asil_idx on public.students (asil_id) where asil_id is not null;

create function ozel.misafir_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_asil public.students;
begin
  if new.asil_id is null then
    return new;
  end if;
  select * into v_asil from public.students where id = new.asil_id;
  if not found then
    raise exception 'asil ogrenci bulunamadi' using errcode = '23514';
  end if;
  if v_asil.course_id = new.course_id then
    raise exception 'asil ogrenci baska subede olmali' using errcode = '23514';
  end if;
  if v_asil.asil_id is not null then
    raise exception 'asil ogrenci kendisi misafir olamaz' using errcode = '23514';
  end if;
  if not exists (
    select 1 from public.courses a join public.courses b on b.teacher_id = a.teacher_id
    where a.id = v_asil.course_id and b.id = new.course_id
  ) then
    raise exception 'sube baska hocaya ait' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger students_misafir
  before insert or update of asil_id, course_id on public.students
  for each row execute function ozel.misafir_denetle();

-- Misafirleri olan bir kayıt misafir yapılamaz (zincir oluşmasın).
create function ozel.misafirli_kayit_misafir_olmasin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.asil_id is not null and exists (select 1 from public.students m where m.asil_id = new.id) then
    raise exception 'misafirleri olan kayit misafir olamaz' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger students_misafirli_kayit
  before update of asil_id on public.students
  for each row execute function ozel.misafirli_kayit_misafir_olmasin();

-- ===========================================================================
-- 0014_sinif_etkilesimi.sql
-- ===========================================================================

-- 0014: Sınıf etkileşimi: parmak kaldır, soru sor, "sıkıldım" ve çekiliş
--
-- Öğrenci telefonundaki üç düğme:
-- * el      (parmak kaldır): öğrencinin adı perdenin kenarında sıraya girer; hoca söz verince indirir.
-- * soru    (soru sor): yazılı soru (3-280 harf) perdede soran kişinin adıyla zarf olarak görünür; hoca uygun
--           olunca açıp cevaplar ve "cevaplandı" der.
-- * sikildim: sınıfın yüzde 25'i basınca perdede uyarı çıkar; hoca dersi durdurur (mola), sıkıldım diyenler
--           arasından çekiliş çeker (en fazla 3), seçilen fıkra anlatır, sonra derse dönülür.
-- Öğrenci (anon) hiçbir tabloyu okuyamaz; yalnızca RPC'lerle çalışır. Kişi, oturumun gizli anahtarı ve cihaz
-- kimliğinden türetilen bir özetle tanınır (katkılardaki gibi). Görünen ad, yoklamadaki öğrencinin kısa adı
-- ("Ahmet Y.") ya da takma addır; yoklaması ya da takma adı olmayan cihaz düğmeleri kullanamaz.
-- Hoca tarafı: sahne (giriş yapmış hoca) anahtarsız, kumanda (girişsiz) kumanda anahtarıyla aynı RPC'leri çağırır.

create table public.sinif_olaylari (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  kisi        text not null check (length(kisi) = 32),
  ad          text not null check (length(ad) between 1 and 40),
  tur         text not null check (tur in ('el', 'soru', 'sikildim')),
  metin       text not null default '' check (length(metin) <= 280),
  -- bekliyor: sırada; cekildi: sıkıldım çekilişinde seçildi; tamam: bitti (söz verildi, cevaplandı, derse dönüldü)
  durum       text not null default 'bekliyor' check (durum in ('bekliyor', 'cekildi', 'tamam')),
  zaman       timestamptz not null default now()
);
create index sinif_olaylari_oturum_idx on public.sinif_olaylari (session_id, tur, durum);
create unique index sinif_el_tekil on public.sinif_olaylari (session_id, kisi) where tur = 'el' and durum = 'bekliyor';
create unique index sinif_sikildim_tekil on public.sinif_olaylari (session_id, kisi) where tur = 'sikildim' and durum in ('bekliyor', 'cekildi');
alter table public.sinif_olaylari enable row level security;

create policy "hoca sinif olaylarini gorur" on public.sinif_olaylari
  for select to authenticated
  using (public.oturum_benim(session_id));

-- Oturumun mola ve çekiliş durumu
create table public.sinif_durum (
  session_id  uuid primary key references public.sessions (id) on delete cascade,
  mola        boolean not null default false,
  cekilis     integer not null default 0 check (cekilis between 0 and 3)
);
alter table public.sinif_durum enable row level security;

create policy "hoca sinif durumunu gorur" on public.sinif_durum
  for select to authenticated
  using (public.oturum_benim(session_id));

-- ---------------------------------------------------------------------------
-- Yardımcılar
-- ---------------------------------------------------------------------------
-- Cihazın bu oturumdaki görünen adı: yoklamadaki öğrencinin kısa adı ya da takma ad. Yoksa null.
create function ozel.sinif_adi(p_session uuid, p_cihaz text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select left(regexp_replace(btrim(x.ad), '^(\S+)(?:\s+\S+)*\s+(\S)\S*$', '\1 \2.'), 40)
  from (
    select coalesce(
      (select st.ad_soyad from public.attendance a join public.students st on st.id = a.student_id
        where a.session_id = p_session and a.cihaz_id = p_cihaz),
      (select p.takma_ad from public.session_players p where p.session_id = p_session and p.cihaz_id = p_cihaz)
    ) as ad
  ) x
  where x.ad is not null;
$$;

-- Hoca yetkisi: kumanda anahtarı ya da oturumun sahibi olarak giriş yapmış hoca
create function ozel.sinif_yetki(p_session uuid, p_anahtar text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_anahtar is not null then ozel.kumanda_dogru(p_session, p_anahtar)
    else auth.uid() is not null and public.oturum_benim(p_session)
  end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: öğrenci (girişsiz)
-- ---------------------------------------------------------------------------
-- p_tur: 'el' | 'el_indir' | 'soru' | 'sikildim' | 'sikildim_geri'. Dönen: { durum: 'tamam' } ya da { hata }.
create function public.sinif_gonder(p_session uuid, p_cihaz text, p_tur text, p_metin text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_kisi  text;
  v_ad    text;
  v_metin text := regexp_replace(btrim(coalesce(p_metin, '')), '\s+', ' ', 'g');
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if p_tur not in ('el', 'el_indir', 'soru', 'sikildim', 'sikildim_geri') then
    return jsonb_build_object('hata', 'tur_gecersiz');
  end if;
  if not exists (select 1 from public.sessions s where s.id = p_session and s.bitti is null) then
    return jsonb_build_object('hata', 'ders_yok');
  end if;
  v_ad := ozel.sinif_adi(p_session, p_cihaz);
  if v_ad is null then
    return jsonb_build_object('hata', 'katilmadin');
  end if;
  v_kisi := ozel.katki_kisi(p_session, p_cihaz);
  perform pg_advisory_xact_lock(hashtext('sinif:' || v_kisi));

  if p_tur = 'el_indir' then
    update public.sinif_olaylari set durum = 'tamam' where session_id = p_session and kisi = v_kisi and tur = 'el' and durum = 'bekliyor';
    return jsonb_build_object('durum', 'tamam');
  end if;
  if p_tur = 'sikildim_geri' then
    update public.sinif_olaylari set durum = 'tamam' where session_id = p_session and kisi = v_kisi and tur = 'sikildim' and durum = 'bekliyor';
    return jsonb_build_object('durum', 'tamam');
  end if;

  -- Uydurma cihaz kimlikleriyle yığma yapılmasın diye oturum başına üst sınır
  if (select count(*) from public.sinif_olaylari o where o.session_id = p_session) >= 3000 then
    return jsonb_build_object('hata', 'dolu');
  end if;

  if p_tur = 'soru' then
    if length(v_metin) < 3 then
      return jsonb_build_object('hata', 'metin_kisa');
    end if;
    if length(v_metin) > 280 then
      return jsonb_build_object('hata', 'metin_uzun');
    end if;
    if (select count(*) from public.sinif_olaylari o where o.session_id = p_session and o.kisi = v_kisi and o.tur = 'soru' and o.durum = 'bekliyor') >= 3 then
      return jsonb_build_object('hata', 'sinir');
    end if;
    insert into public.sinif_olaylari (session_id, kisi, ad, tur, metin) values (p_session, v_kisi, v_ad, 'soru', v_metin);
  elsif p_tur = 'el' then
    insert into public.sinif_olaylari (session_id, kisi, ad, tur) values (p_session, v_kisi, v_ad, 'el') on conflict do nothing;
  else
    insert into public.sinif_olaylari (session_id, kisi, ad, tur) values (p_session, v_kisi, v_ad, 'sikildim') on conflict do nothing;
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Öğrencinin kendi düğmelerinin durumu ve molada seçilip seçilmediği
create function public.sinif_durumum(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_kisi text;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  v_kisi := ozel.katki_kisi(p_session, p_cihaz);
  return jsonb_build_object(
    'el', exists (select 1 from public.sinif_olaylari o where o.session_id = p_session and o.kisi = v_kisi and o.tur = 'el' and o.durum = 'bekliyor'),
    'sikildim', exists (select 1 from public.sinif_olaylari o where o.session_id = p_session and o.kisi = v_kisi and o.tur = 'sikildim' and o.durum in ('bekliyor', 'cekildi')),
    'secildim', exists (select 1 from public.sinif_olaylari o where o.session_id = p_session and o.kisi = v_kisi and o.tur = 'sikildim' and o.durum = 'cekildi'),
    'mola', coalesce((select d.mola from public.sinif_durum d where d.session_id = p_session), false),
    'sorular', coalesce((
      select jsonb_agg(jsonb_build_object('metin', q.metin, 'durum', q.durum) order by q.zaman desc)
      from (select o.metin, o.durum, o.zaman from public.sinif_olaylari o
            where o.session_id = p_session and o.kisi = v_kisi and o.tur = 'soru' order by o.zaman desc limit 5) q
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: hoca (sahne anahtarsız, kumanda anahtarla)
-- ---------------------------------------------------------------------------
create function public.sinif_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  return jsonb_build_object(
    'olaylar', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'tur', o.tur, 'ad', o.ad, 'metin', o.metin, 'durum', o.durum, 'zaman', o.zaman) order by o.zaman, o.id)
      from public.sinif_olaylari o
      where o.session_id = p_session and o.durum <> 'tamam'
    ), '[]'::jsonb),
    'mola', coalesce((select d.mola from public.sinif_durum d where d.session_id = p_session), false),
    'cekilis', coalesce((select d.cekilis from public.sinif_durum d where d.session_id = p_session), 0),
    'katilan', (select count(*) from public.attendance a where a.session_id = p_session)
               + (select count(*) from public.session_players p where p.session_id = p_session
                  and not exists (select 1 from public.attendance a where a.session_id = p_session and a.cihaz_id = p.cihaz_id))
  );
end;
$$;

-- Komutlar: soru_tamam, el_indir (p_id), eller_indir, mola_ac, cekilis, cekilis_anlatti, derse_don
create function public.sinif_komut(p_session uuid, p_anahtar text, p_komut text, p_id uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_cekilis integer;
  v_secilen record;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  insert into public.sinif_durum (session_id) values (p_session) on conflict do nothing;

  if p_komut = 'soru_tamam' then
    update public.sinif_olaylari set durum = 'tamam' where id = p_id and session_id = p_session and tur = 'soru';
  elsif p_komut = 'el_indir' then
    update public.sinif_olaylari set durum = 'tamam' where id = p_id and session_id = p_session and tur = 'el';
  elsif p_komut = 'eller_indir' then
    update public.sinif_olaylari set durum = 'tamam' where session_id = p_session and tur = 'el' and durum = 'bekliyor';
  elsif p_komut = 'mola_ac' then
    update public.sinif_durum set mola = true where session_id = p_session;
  elsif p_komut = 'cekilis' then
    select cekilis into v_cekilis from public.sinif_durum where session_id = p_session for update;
    if v_cekilis >= 3 then
      return jsonb_build_object('hata', 'sinir');
    end if;
    -- Önceki seçilen kabul etmediyse bir daha çekilmez
    update public.sinif_olaylari set durum = 'tamam' where session_id = p_session and tur = 'sikildim' and durum = 'cekildi';
    select o.id, o.ad into v_secilen from public.sinif_olaylari o
      where o.session_id = p_session and o.tur = 'sikildim' and o.durum = 'bekliyor'
      order by random() limit 1;
    if not found then
      return jsonb_build_object('hata', 'kimse_yok');
    end if;
    update public.sinif_olaylari set durum = 'cekildi' where id = v_secilen.id;
    update public.sinif_durum set mola = true, cekilis = cekilis + 1 where session_id = p_session;
    return jsonb_build_object('durum', 'tamam', 'secilen', v_secilen.ad);
  elsif p_komut in ('derse_don', 'cekilis_anlatti') then
    update public.sinif_olaylari set durum = 'tamam' where session_id = p_session and tur = 'sikildim' and durum <> 'tamam';
    update public.sinif_durum set mola = false, cekilis = 0 where session_id = p_session;
  else
    return jsonb_build_object('hata', 'komut_gecersiz');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ---------------------------------------------------------------------------
-- Yetkiler ve Realtime
-- ---------------------------------------------------------------------------
grant select on public.sinif_olaylari to authenticated;
grant select on public.sinif_durum to authenticated;

revoke all on function ozel.sinif_adi(uuid, text)    from public;
revoke all on function ozel.sinif_yetki(uuid, text)  from public;
revoke all on function public.sinif_gonder(uuid, text, text, text) from public;
revoke all on function public.sinif_durumum(uuid, text)             from public;
revoke all on function public.sinif_goster(uuid, text)              from public;
revoke all on function public.sinif_komut(uuid, text, text, uuid)   from public;

grant execute on function public.sinif_gonder(uuid, text, text, text) to anon, authenticated;
grant execute on function public.sinif_durumum(uuid, text)             to anon, authenticated;
grant execute on function public.sinif_goster(uuid, text)              to anon, authenticated;
grant execute on function public.sinif_komut(uuid, text, text, uuid)   to anon, authenticated;

alter publication supabase_realtime add table public.sinif_olaylari;
alter publication supabase_realtime add table public.sinif_durum;

-- ===========================================================================
-- 0015_takim_yarismasi.sql
-- ===========================================================================

-- 0015: Takım yarışması
--
-- Hoca bir oturumda takım modunu açar (2-6 takım). Öğrenci telefonunda bir takım seçer; bilgi yarışmasındaki
-- puanlar takım bazında toplanır ve takımlar arası sıralama perdede görünür.
-- * takim_ayar: oturumun takım sayısı (0 = takım modu kapalı).
-- * takim_uyeleri: hangi cihaz hangi takımda. Öğrenci ilk cevabını verdikten sonra takım değiştiremez
--   (kazanan takıma geçerek puan toplanamasın).
-- * Takım sırası, üye başına ortalama puana göredir (takımların üye sayısı eşit olmayabilir); toplam puan da gösterilir.
-- Öğrenci (anon) tabloları okuyamaz; hoca sahnede anahtarsız, kumandada anahtarla aynı RPC'leri çağırır
-- (ozel.sinif_yetki, 0014).

create table public.takim_ayar (
  session_id  uuid primary key references public.sessions (id) on delete cascade,
  sayi        smallint not null default 0 check (sayi = 0 or sayi between 2 and 6)
);
alter table public.takim_ayar enable row level security;
create policy "hoca takim ayarini gorur" on public.takim_ayar
  for select to authenticated
  using (public.oturum_benim(session_id));

create table public.takim_uyeleri (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  cihaz_id    text not null check (length(cihaz_id) between 8 and 64),
  takim       smallint not null check (takim between 1 and 6),
  primary key (session_id, cihaz_id)
);
alter table public.takim_uyeleri enable row level security;
create policy "hoca takim uyelerini gorur" on public.takim_uyeleri
  for select to authenticated
  using (public.oturum_benim(session_id));

-- ---------------------------------------------------------------------------
-- RPC: öğrenci (girişsiz)
-- ---------------------------------------------------------------------------
-- Dönen: { sayi, takim } (takim: seçilmemişse null)
create function public.takim_durumum(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  return jsonb_build_object(
    'sayi', coalesce((select a.sayi from public.takim_ayar a where a.session_id = p_session), 0),
    'takim', (select u.takim from public.takim_uyeleri u where u.session_id = p_session and u.cihaz_id = p_cihaz)
  );
end;
$$;

create function public.takim_sec(p_session uuid, p_cihaz text, p_takim integer)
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
     and exists (select 1 from public.responses r where r.session_id = p_session and r.cihaz_id = p_cihaz) then
    return jsonb_build_object('hata', 'kilitli');
  end if;
  insert into public.takim_uyeleri (session_id, cihaz_id, takim) values (p_session, p_cihaz, p_takim)
  on conflict (session_id, cihaz_id) do update set takim = excluded.takim;
  return jsonb_build_object('durum', 'tamam', 'takim', p_takim);
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: hoca (sahne anahtarsız, kumanda anahtarla)
-- ---------------------------------------------------------------------------
-- Takım sayısı ve takım sıralaması. Üyesi olmayan takım da listelenir.
create function public.takim_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sayi integer;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select coalesce((select a.sayi from public.takim_ayar a where a.session_id = p_session), 0) into v_sayi;
  return jsonb_build_object(
    'sayi', v_sayi,
    'takimlar', coalesce((
      select jsonb_agg(jsonb_build_object(
               'takim', s.takim, 'uye', s.uye, 'puan', s.puan, 'dogru', s.dogru, 'ortalama', s.ortalama, 'sira', s.sira
             ) order by s.sira, s.takim)
      from (
        select t.*, rank() over (order by t.ortalama desc, t.puan desc)::integer as sira
        from (
          select g.takim,
                 (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = g.takim)::integer as uye,
                 coalesce(sum(r.puan), 0)::integer as puan,
                 (count(*) filter (where r.dogru))::integer as dogru,
                 case when (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = g.takim) = 0 then 0
                      else round(coalesce(sum(r.puan), 0)::numeric
                                 / (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = g.takim))::integer
                 end as ortalama
          from generate_series(1, v_sayi) as g(takim)
          left join public.takim_uyeleri m on m.session_id = p_session and m.takim = g.takim
          left join public.responses r on r.session_id = p_session and r.cihaz_id = m.cihaz_id
          group by g.takim
        ) t
      ) s
    ), '[]'::jsonb)
  );
end;
$$;

-- Takım sayısını ayarlar (0: kapat). Sayı azalırsa dışarıda kalan takımların üyeleri yeniden seçer.
create function public.takim_ayarla(p_session uuid, p_anahtar text, p_sayi integer)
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
  if p_sayi is null or not (p_sayi = 0 or p_sayi between 2 and 6) then
    return jsonb_build_object('hata', 'sayi_gecersiz');
  end if;
  insert into public.takim_ayar (session_id, sayi) values (p_session, p_sayi)
  on conflict (session_id) do update set sayi = excluded.sayi;
  delete from public.takim_uyeleri where session_id = p_session and (p_sayi = 0 or takim > p_sayi);
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ---------------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------------
grant select on public.takim_ayar to authenticated;
grant select on public.takim_uyeleri to authenticated;

revoke all on function public.takim_durumum(uuid, text)        from public;
revoke all on function public.takim_sec(uuid, text, integer)   from public;
revoke all on function public.takim_goster(uuid, text)         from public;
revoke all on function public.takim_ayarla(uuid, text, integer) from public;

grant execute on function public.takim_durumum(uuid, text)         to anon, authenticated;
grant execute on function public.takim_sec(uuid, text, integer)    to anon, authenticated;
grant execute on function public.takim_goster(uuid, text)          to anon, authenticated;
grant execute on function public.takim_ayarla(uuid, text, integer) to anon, authenticated;

-- ===========================================================================
-- 0016_hocayla_yaris.sql
-- ===========================================================================

-- 0016: Hocayla yarış
--
-- Bilgi yarışmasında sınıf hocaya karşı oynar. Hoca her soruda kendi cevabını gizlice verir (sahnede harf
-- düğmeleriyle ya da kumandadan); soru sonucu açılınca hocanın doğru bilip bilmediği ve sınıfın başarısı
-- skora yazılır:
-- * Hoca soruyu doğru bilirse hoca 1 puan alır.
-- * Sınıfta cevap verenlerin en az yarısı doğru bilirse sınıf 1 puan alır.
-- (İkisi birden puan alabilir.) Hocanın cevabı metin olarak saklanır; şık sırası oturuma göre karıştığı için
-- sıra numarası yerine metin kullanılır. Skor yalnızca sonucu açılmış ya da geçilmiş soruları sayar, böylece
-- perdedeki skor hocanın gizli cevabını önceden belli etmez.
-- Hoca yetkisi (ozel.sinif_yetki, 0014): sahne giriş yapmış hoca olarak anahtarsız, kumanda anahtarla çağırır.

create table public.hoca_yaris (
  session_id  uuid primary key references public.sessions (id) on delete cascade,
  acik        boolean not null default false
);
alter table public.hoca_yaris enable row level security;
create policy "hoca yaris ayarini gorur" on public.hoca_yaris
  for select to authenticated
  using (public.oturum_benim(session_id));

create table public.hoca_cevaplari (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  step_id     uuid not null references public.lesson_steps (id) on delete cascade,
  secim       text not null check (length(secim) between 1 and 300),
  primary key (session_id, step_id)
);
alter table public.hoca_cevaplari enable row level security;
create policy "hoca kendi cevaplarini gorur" on public.hoca_cevaplari
  for select to authenticated
  using (public.oturum_benim(session_id));

create function public.hoca_yaris_ayarla(p_session uuid, p_anahtar text, p_acik boolean)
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
  insert into public.hoca_yaris (session_id, acik) values (p_session, coalesce(p_acik, false))
  on conflict (session_id) do update set acik = excluded.acik;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Perdedeki soru için hocanın cevabı. Sonuç açıldıktan sonra değiştirilemez.
create function public.hoca_cevapla(p_session uuid, p_anahtar text, p_adim uuid, p_secim text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_s record;
  v_q record;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.aktif_adim, s.soru_durum into v_s from public.sessions s where s.id = p_session;
  if not found or v_s.aktif_adim is distinct from p_adim then
    return jsonb_build_object('hata', 'adim_aktif_degil');
  end if;
  if v_s.soru_durum is distinct from 'acik' then
    return jsonb_build_object('hata', 'kapali');
  end if;
  select q.dogru, q.yanlislar into v_q
  from public.lesson_steps st join public.questions q on q.id = st.question_id
  where st.id = p_adim and st.tur = 'soru';
  if not found then
    return jsonb_build_object('hata', 'soru_yok');
  end if;
  if p_secim is null or not (p_secim = v_q.dogru or p_secim = any (v_q.yanlislar)) then
    return jsonb_build_object('hata', 'secim_gecersiz');
  end if;
  insert into public.hoca_cevaplari (session_id, step_id, secim) values (p_session, p_adim, p_secim)
  on conflict (session_id, step_id) do update set secim = excluded.secim;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Skor ve perdedeki soru için hocanın cevap verip vermediği (cevabın kendisi sonuç açılana kadar dönmez).
create function public.hoca_yaris_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_aktif uuid;
  v_durum text;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.aktif_adim, s.soru_durum into v_aktif, v_durum from public.sessions s where s.id = p_session;
  return (
    select jsonb_build_object(
      'acik', coalesce((select y.acik from public.hoca_yaris y where y.session_id = p_session), false),
      'hoca', coalesce(sum(case when t.hoca_dogru then 1 else 0 end), 0),
      'sinif', coalesce(sum(case when t.sinif_orani >= 50 then 1 else 0 end), 0),
      'soru', count(*),
      'cevapladi', exists (select 1 from public.hoca_cevaplari c where c.session_id = p_session and c.step_id = v_aktif),
      'son', (
        select jsonb_build_object('hoca_dogru', x.hoca_dogru, 'sinif_orani', x.sinif_orani)
        from (
          select (c.secim = q.dogru) as hoca_dogru,
                 (select round(100.0 * count(*) filter (where r.dogru) / nullif(count(*), 0))::integer
                    from public.responses r where r.session_id = p_session and r.step_id = c.step_id) as sinif_orani
          from public.hoca_cevaplari c
          join public.lesson_steps st on st.id = c.step_id
          join public.questions q on q.id = st.question_id
          where c.session_id = p_session and c.step_id = v_aktif and v_durum = 'sonuc'
        ) x
      )
    )
    from (
      select (c.secim = q.dogru) as hoca_dogru,
             (select round(100.0 * count(*) filter (where r.dogru) / nullif(count(*), 0))::integer
                from public.responses r where r.session_id = p_session and r.step_id = c.step_id) as sinif_orani
      from public.hoca_cevaplari c
      join public.lesson_steps st on st.id = c.step_id
      join public.questions q on q.id = st.question_id
      where c.session_id = p_session
        -- Yalnızca sonucu açılmış ya da geçilmiş sorular; en az bir sınıf cevabı olmalı
        and (c.step_id is distinct from v_aktif or v_durum = 'sonuc')
        and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = c.step_id)
    ) t
  );
end;
$$;

grant select on public.hoca_yaris to authenticated;
grant select on public.hoca_cevaplari to authenticated;

revoke all on function public.hoca_yaris_ayarla(uuid, text, boolean)  from public;
revoke all on function public.hoca_cevapla(uuid, text, uuid, text)    from public;
revoke all on function public.hoca_yaris_goster(uuid, text)           from public;

grant execute on function public.hoca_yaris_ayarla(uuid, text, boolean) to anon, authenticated;
grant execute on function public.hoca_cevapla(uuid, text, uuid, text)   to anon, authenticated;
grant execute on function public.hoca_yaris_goster(uuid, text)          to anon, authenticated;

-- ===========================================================================
-- 0017_bilgi_merdiveni.sql
-- ===========================================================================

-- 0017: Bilgi merdiveni
--
-- Sınıfın tek bir yarışmacı gibi basamak basamak çıktığı oyun. Her soruda sınıfın çoğunluğu (cevap verenlerin
-- en az yarısı) doğru bilirse sınıf bir basamak çıkar; bilemezse son güvenli basamağa iner. Joker ve güvenli
-- basamak kuralları tarayıcıda uygulanır; veritabanı yalnızca akıştaki soruların sonuç özetini verir.
-- Bu fonksiyon yalnızca okur: perdedeki hoca (anahtarsız) ya da kumanda (anahtarla) çağırır (ozel.sinif_yetki, 0014).
-- "acildi": sonucu açılmış ya da geçilmiş soru (çözülmekte olan soru merdiveni önceden belli etmesin).

create function public.merdiven_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_adim, s.soru_durum into v_lesson, v_aktif, v_durum from public.sessions s where s.id = p_session;
  return jsonb_build_object(
    'sorular', coalesce((
      select jsonb_agg(jsonb_build_object('adim', x.id, 'sira', x.n, 'cevap', x.cevap, 'oran', x.oran, 'acildi', x.acildi) order by x.n)
      from (
        select st.id,
               row_number() over (order by st.sira, st.id)::integer as n,
               (select count(*) from public.responses r where r.session_id = p_session and r.step_id = st.id)::integer as cevap,
               (select round(100.0 * count(*) filter (where r.dogru) / nullif(count(*), 0))::integer
                  from public.responses r where r.session_id = p_session and r.step_id = st.id) as oran,
               (st.id is distinct from v_aktif or v_durum = 'sonuc') as acildi
        from public.lesson_steps st
        where st.lesson_id = v_lesson and st.tur = 'soru'
      ) x
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.merdiven_goster(uuid, text) from public;
grant execute on function public.merdiven_goster(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0018_ilk_ad.sql
-- ===========================================================================

-- 0018: Oyunlarda ve sınıf düğmelerinde öğrencinin ilk adı görünür
--
-- Kullanıcı kararı (13 Kasım 2026): derse herkes kayıtlı numarasıyla girdiği için oyunlarda takma ad yerine
-- öğrencinin ilk adı görünsün.
-- * İlk ad: ad soyaddaki soyad hariç kısım ("Ahmet Can Yılmaz" -> "Ahmet Can", "Ayşe Kaya" -> "Ayşe").
-- * Aynı oturumda aynı ilk adı taşıyan başka bir yoklamalı öğrenci varsa soyadın baş harfi eklenir ("Ali V.").
-- * Yoklaması olmayan, takma ad almış cihazın görünen adı takma adın kendisidir (kısaltılmaz).
-- Değişen: ozel.oyuncu_adi (puan tablosu, podyum, sonuçlar) ve ozel.sinif_adi (parmak, soru, sıkıldım, takım).

create function ozel.ilk_ad(p_session uuid, p_student uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
           when s.ad !~ '\s' then s.ad
           when exists (
             select 1
             from public.attendance a
             join public.students o on o.id = a.student_id
             where a.session_id = p_session
               and o.id <> p_student
               and lower(regexp_replace(btrim(o.ad_soyad), '\s+\S+$', '')) = lower(s.ilk)
           ) then s.ilk || ' ' || left(regexp_replace(s.ad, '^.*\s', ''), 1) || '.'
           else s.ilk
         end
  from (
    select btrim(st.ad_soyad) as ad,
           case when btrim(st.ad_soyad) ~ '\s' then regexp_replace(btrim(st.ad_soyad), '\s+\S+$', '') else btrim(st.ad_soyad) end as ilk
    from public.students st
    where st.id = p_student
  ) s;
$$;

create or replace function ozel.oyuncu_adi(p_session uuid, p_cihaz text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select ozel.ilk_ad(p_session, a.student_id) from public.attendance a
      where a.session_id = p_session and a.cihaz_id = p_cihaz),
    (select p.takma_ad from public.session_players p where p.session_id = p_session and p.cihaz_id = p_cihaz)
  );
$$;

create or replace function ozel.sinif_adi(p_session uuid, p_cihaz text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select left(ozel.oyuncu_adi(p_session, p_cihaz), 40);
$$;

revoke all on function ozel.ilk_ad(uuid, uuid) from public;

-- ===========================================================================
-- 0019_oyun_adimi.sql
-- ===========================================================================

-- 0019: Akışta "oyun" adımı
--
-- Hocanın haftalık akışına "bugünün oyunu" kartı koymasını sağlar. Adım perdede oyunun adını, nasıl oynandığını ve bir
-- "Oyunu başlat" düğmesini gösterir; düğme ilgili modu açar (takım yarışması, halat çekme, hocayla yarış, bilgi merdiveni).
-- * lesson_steps.tur'a 'oyun' eklenir.
-- * ayar.oyun: 'takim' | 'halat' | 'hoca' | 'merdiven' (zorunlu); ayar.baslik ve ayar.aciklama isteğe bağlıdır (en fazla 300 harf).
-- Öğrenci telefonunda bu adım "hocanın ekranını izle" olarak görünür (başka bir değişiklik gerekmez).

alter table public.lesson_steps drop constraint lesson_steps_tur_check;
alter table public.lesson_steps drop constraint lesson_steps_etkinlik_check;
alter table public.lesson_steps
  add constraint lesson_steps_tur_check check (tur in ('yoklama', 'slayt', 'soru', 'fikir', 'oylama', 'video', 'oyun')),
  add constraint lesson_steps_etkinlik_check check (
    case
      when tur in ('fikir', 'oylama') then length(btrim(coalesce(ayar ->> 'soru', ''))) between 1 and 300
      when tur = 'video' then coalesce(ayar ->> 'url', '') ~ '^https://[^\s]{4,255}$'
      when tur = 'oyun' then coalesce(ayar ->> 'oyun', '') in ('takim', 'halat', 'hoca', 'merdiven')
        and length(coalesce(ayar ->> 'baslik', '')) <= 120
        and length(coalesce(ayar ->> 'aciklama', '')) <= 300
      else true
    end
  );

-- ===========================================================================
-- 0020_yoklama_haftalari.sql
-- ===========================================================================

-- 0020: Yoklama haftaları (yoklama şubeye bağlı, akıştan bağımsız)
--
-- Kullanıcı isteği (13 Kasım 2026): yoklama haftalık akışların içinde değil, sınıfın (şubenin) içinde olsun. Hoca şubede kaç
-- yoklama alacağını (ör. 15 hafta ya da 30 ders) belirler; hangi hafta derse girerse o haftanın yoklamasını açar, öğrenciler
-- karekodu okutur, sonra hoca akışa geçer. Bir akış iki hafta sürebilir, bir haftanın yoklaması hangi akıştan verilirse
-- verilsin aynıdır. Aynı gün o haftanın yoklaması yeniden açılırsa yeni gelenler aynı yoklamaya yazılır.
-- * courses.yoklama_sayisi: şubenin yoklama sayısı (1-60, varsayılan 15); courses.yoklama_birimi: 'hafta' ya da 'ders'.
-- * sessions.hafta_no: oturumun hangi yoklama haftasına ait olduğu (boşsa ek ders ya da yoklamasız oturum).
--   Bir şubede bir hafta numarası yalnızca bir oturumda bulunabilir; haftanın yoklaması yeniden açılırsa o oturum kullanılır.

alter table public.courses
  add column yoklama_sayisi smallint not null default 15 check (yoklama_sayisi between 1 and 60),
  add column yoklama_birimi text not null default 'hafta' check (yoklama_birimi in ('hafta', 'ders'));

alter table public.sessions
  add column hafta_no smallint check (hafta_no between 1 and 60);

create unique index sessions_hafta_tekil on public.sessions (course_id, hafta_no) where hafta_no is not null;

-- ===========================================================================
-- 0021_pencere_6sn.sql
-- ===========================================================================

-- 0021: Karekod ve ders kodu 6 saniyede bir değişir
--
-- Kullanıcı isteği (13 Kasım 2026): karekod ve yoklama (ders) kodu süresi uzun bulundu; ikisi de 6 saniyede bir değişsin ki
-- kod ya da karekod dışarıdaki birine iletilip derse girilemesin. Tek bir pencere süresi (6 sn) hepsini yönetir:
-- * ozel.pencere(): içinde bulunulan 6 saniyelik pencerenin numarası (karekod, ders kodu ve bilet bunu kullanır).
-- * public.qr_token: sahnedeki karekodun içeriği 6 saniyelik pencereden türetilir.
-- * ozel.kod_bilgisi: ders kodu 6 saniyelik pencereden türetilir; kalan süre pencerenin bitişine göredir.
-- * katilim_bileti ve kodla_katil: içinde bulunulan ve önceki iki pencerenin (en fazla 18 sn) karekodu ya da kodu kabul edilir,
--   yavaş okutan ya da yazan öğrenci de girebilir. Öğrenciye verilen bilet, numarayı yazması için yaklaşık 108 sn geçerlidir.

create or replace function ozel.pencere()
returns bigint
language sql
volatile
set search_path = ''
as $$
  select floor(extract(epoch from clock_timestamp()) / 6)::bigint;
$$;

create or replace function public.qr_token(p_session uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_anahtar text;
  v_simdi   double precision := extract(epoch from clock_timestamp());
  v_pencere bigint := floor(v_simdi / 6)::bigint;
begin
  select g.anahtar into v_anahtar
  from ozel.session_secrets g
  join public.sessions s on s.id = g.session_id
  join public.courses c on c.id = s.course_id
  where g.session_id = p_session and c.teacher_id = auth.uid();

  if v_anahtar is null then
    raise exception 'oturum bulunamadi' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'token', ozel.kod(v_anahtar, v_pencere, 'qr'),
    'kalan_ms', ceil(((v_pencere + 1) * 6 - v_simdi) * 1000)
  );
end;
$$;

create or replace function ozel.kod_bilgisi(p_session uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_simdi   double precision := extract(epoch from clock_timestamp());
  v_pencere bigint := floor(v_simdi / 6)::bigint;
  v_anahtar text;
begin
  select g.anahtar into v_anahtar from ozel.session_secrets g where g.session_id = p_session;
  if v_anahtar is null then
    return null;
  end if;
  return jsonb_build_object(
    'kod', ozel.ders_kodu(v_anahtar, v_pencere),
    'kalan_ms', ceil(((v_pencere + 1) * 6 - v_simdi) * 1000)
  );
end;
$$;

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
  r         record;
  v_sonuc   jsonb;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if length(v_kod) <> 6 then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  -- Kod içinde bulunulan ya da önceki iki pencerenin (6 sn) kodu olabilir (yazarken pencere dönebilir).
  select s.id, s.yoklama_acik, s.baslik, c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), '') as ders, g.anahtar
    into r
  from public.sessions s
  join ozel.session_secrets g on g.session_id = s.id
  join public.courses c on c.id = s.course_id
  where s.bitti is null
    and s.basladi > now() - interval '12 hours'
    and v_kod in (ozel.ders_kodu(g.anahtar, v_pencere), ozel.ders_kodu(g.anahtar, v_pencere - 1), ozel.ders_kodu(g.anahtar, v_pencere - 2))
  order by s.basladi desc
  limit 1;

  if not found then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  v_sonuc := jsonb_build_object('oturum', r.id, 'ders', r.ders, 'baslik', r.baslik, 'yoklama', r.yoklama_acik);
  if r.yoklama_acik then
    v_sonuc := v_sonuc || jsonb_build_object(
      'bilet', v_pencere::text || '.' || ozel.kod(r.anahtar, v_pencere, 'bilet:' || p_cihaz)
    );
  end if;
  return v_sonuc;
end;
$$;

-- ===========================================================================
-- 0022_oturum_quizi.sql
-- ===========================================================================

-- 0022: Derse girmiş öğrenci quize kod girmeden katılır
--
-- Kullanıcı sorusu (14 Kasım 2026): öğrenci zaten derse (yoklamaya) girmişken quiz için ayrıca kod ve numara girmesi gereksiz.
-- Hoca şubede bir quiz açtığında, o şubenin açık oturumunda yoklaması alınmış öğrencinin telefonunda "Quiz başladı" çıkar;
-- öğrenci tek dokunuşla başlar. Kimlik, derse girişteki yoklama kaydından alınır (numara yeniden girilmez).
-- * oturum_quizi(p_session, p_cihaz): şubenin açık quizi varsa özetini döndürür (başlık, süre, bu cihazın kimliği var mı,
--   bu öğrenci quizi bitirmiş mi). Yoklaması olmayan cihaz kimliksiz görünür ve eski yolla (kod + numara) girer.
-- * oturum_quizi_baslat(p_session, p_cihaz): yoklama kaydındaki öğrenciyle quizi başlatır ya da kaldığı yerden devam ettirir;
--   mevcut quiz_baslat'ı çağırır, böylece bütün kurallar (tek cihaz, süre, karıştırma) aynen geçerlidir.
-- Kod ve numara ile girme yolu değişmeden durur (yoklamasız ya da başka sınıfta çözdürülen quizler için).

create function public.oturum_quizi(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_course  uuid;
  z         record;
  v_student uuid;
  v_bitti   boolean := false;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select s.course_id into v_course from public.sessions s where s.id = p_session and s.bitti is null;
  if v_course is null then
    return jsonb_build_object('quiz', null);
  end if;
  select q.id, q.baslik, q.sure_dk into z
  from public.quizzes q
  where q.course_id = v_course and q.durum = 'acik'
  order by q.basladi desc
  limit 1;
  if not found then
    return jsonb_build_object('quiz', null);
  end if;
  select a.student_id into v_student
  from public.attendance a
  where a.session_id = p_session and a.cihaz_id = p_cihaz;
  if v_student is not null then
    select (qa.bitti is not null) into v_bitti from public.quiz_attempts qa where qa.quiz_id = z.id and qa.student_id = v_student;
  end if;
  return jsonb_build_object('quiz', jsonb_build_object(
    'baslik', z.baslik,
    'sure_dk', z.sure_dk,
    'kimlik', v_student is not null,
    'bitti', coalesce(v_bitti, false)
  ));
end;
$$;

create function public.oturum_quizi_baslat(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_course  uuid;
  z         record;
  v_no      text;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select s.course_id into v_course from public.sessions s where s.id = p_session and s.bitti is null;
  if v_course is null then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  select q.id, q.kod into z
  from public.quizzes q
  where q.course_id = v_course and q.durum = 'acik'
  order by q.basladi desc
  limit 1;
  if not found then
    return jsonb_build_object('hata', 'quiz_yok');
  end if;
  select st.ogrenci_no into v_no
  from public.attendance a
  join public.students st on st.id = a.student_id
  where a.session_id = p_session and a.cihaz_id = p_cihaz;
  if v_no is null then
    return jsonb_build_object('hata', 'yoklama_yok');
  end if;
  return public.quiz_baslat(z.kod, v_no, p_cihaz);
end;
$$;

revoke all on function public.oturum_quizi(uuid, text)        from public;
revoke all on function public.oturum_quizi_baslat(uuid, text) from public;
grant execute on function public.oturum_quizi(uuid, text)        to anon, authenticated;
grant execute on function public.oturum_quizi_baslat(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0023_acik_uclu_zombi.sql
-- ===========================================================================

-- 0023: açık uçlu soru modları ve Zombi Kaçışı
--
-- 1) Akıştaki "fikir" adımı üç kipte çalışır (lesson_steps.ayar.mod):
--      (yok)    kelime bulutu: en çok 3 kısa fikir (2-40 harf), perdede bulut
--      'firtina' beyin fırtınası: en çok 3 kısa cümle (2-120 harf), perdede kartlar
--      'acik'   açık uçlu soru: 1 cevap (2-300 harf), perdede bütün cevaplar kart olarak
--    katki_gonder kipe göre sınırı uygular; ozel.etkinlik açık uçlu kiplerde 200 cevaba kadar döndürür.
-- 2) zombi_goster: Zombi Kaçışı oyununun veri kaynağı. Oturumdaki her oyuncunun (yoklamaya giren ya da cevap veren
--    cihaz) açılmış sorulardaki sonucunu verir: 1 doğru, 0 yanlış, -1 cevapsız. Kurallar (basamak, zombi hızı, %70)
--    tarayıcıda hesaplanır. Çözülmekte olan soru "acildi" olmadığı için sonucu gönderilmez (cevap önceden sızmasın).

-- Açık uçlu cevaplar 300 harfe kadar çıkabildiği için katkı metni sınırı genişler (oylama gerekçesi yine 200 ile sınırlı kalır).
alter table public.contributions drop constraint contributions_metin_check;
alter table public.contributions add constraint contributions_metin_check check (length(metin) <= 300);

create or replace function ozel.etkinlik(p_session uuid, p_adim uuid, p_hepsi boolean default false)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when st.tur = 'video' then jsonb_build_object('video', st.ayar ->> 'url', 'soru', st.ayar ->> 'baslik')
    else jsonb_build_object(
      'soru', st.ayar ->> 'soru',
      'soru_durum', s.soru_durum,
      'cevap_sayisi', (select count(distinct k.kisi) from public.contributions k where k.session_id = s.id and k.step_id = st.id)
    ) || case
      when st.tur = 'fikir' then jsonb_build_object(
        'fikirler', coalesce((
          select jsonb_agg(jsonb_build_object('m', f.metin, 'n', f.sayi) order by f.sayi desc, f.ilk)
          from (
            select min(k.metin) as metin, count(*) as sayi, min(k.zaman) as ilk
            from public.contributions k
            where k.session_id = s.id and k.step_id = st.id and not k.gizli
            group by lower(k.metin)
            order by count(*) desc, min(k.zaman)
            limit case when st.ayar ->> 'mod' in ('acik', 'firtina') then 200 else 60 end
          ) f
        ), '[]'::jsonb),
        'mod', coalesce(st.ayar ->> 'mod', 'bulut')
      )
      else jsonb_build_object(
        'etiketler', case
          when jsonb_typeof(st.ayar -> 'etiketler') = 'array' and jsonb_array_length(st.ayar -> 'etiketler') = 2
            then st.ayar -> 'etiketler'
          else '["Katılıyorum", "Katılmıyorum"]'::jsonb
        end,
        'sayilar', case when p_hepsi or s.soru_durum = 'sonuc' then (
          select jsonb_build_array(count(*) filter (where k.taraf = 0), count(*) filter (where k.taraf = 1))
          from public.contributions k where k.session_id = s.id and k.step_id = st.id
        ) end,
        'gerekceler', case when p_hepsi or s.soru_durum = 'sonuc' then coalesce((
          select jsonb_agg(jsonb_build_object('t', g.taraf, 'm', g.metin) order by g.zaman desc)
          from (
            select k.taraf, k.metin, k.zaman
            from public.contributions k
            where k.session_id = s.id and k.step_id = st.id and not k.gizli and k.metin <> ''
            order by k.zaman desc
            limit 40
          ) g
        ), '[]'::jsonb) end
      )
    end
  end
  from public.sessions s
  join public.lesson_steps st on st.id = p_adim
  where s.id = p_session;
$$;

create or replace function public.katki_gonder(p_session uuid, p_cihaz text, p_metin text, p_taraf integer default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r        record;
  v_kisi   text;
  v_metin  text := regexp_replace(btrim(coalesce(p_metin, '')), '\s+', ' ', 'g');
  v_sayi   integer;
  v_en     integer;
  v_hak    integer;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;

  select s.aktif_adim, s.soru_durum, s.bitti, st.tur, st.ayar ->> 'mod' as mod
    into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur in ('fikir', 'oylama')
  where s.id = p_session;

  if not found then
    return jsonb_build_object('hata', 'etkinlik_yok');
  end if;
  if r.bitti is not null or r.soru_durum is distinct from 'acik' then
    return jsonb_build_object('hata', 'kapali');
  end if;

  v_kisi := ozel.katki_kisi(p_session, p_cihaz);
  -- Aynı kişinin eşzamanlı istekleri sıraya girer (hak sınırı aşılmasın).
  perform pg_advisory_xact_lock(hashtext(v_kisi));

  -- Uydurma cihaz kimlikleriyle yığma yapılmasın diye adım başına üst sınır
  if (select count(*) from public.contributions k where k.session_id = p_session and k.step_id = r.aktif_adim) >= 2000 then
    return jsonb_build_object('hata', 'dolu');
  end if;

  if r.tur = 'fikir' then
    v_en := case r.mod when 'acik' then 300 when 'firtina' then 120 else 40 end;
    v_hak := case r.mod when 'acik' then 1 else 3 end;
    if length(v_metin) < 2 then
      return jsonb_build_object('hata', 'metin_kisa');
    end if;
    if length(v_metin) > v_en then
      return jsonb_build_object('hata', 'metin_uzun');
    end if;
    select count(*) into v_sayi from public.contributions k
    where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi;
    if v_sayi >= v_hak then
      return jsonb_build_object('hata', 'sinir');
    end if;
    if exists (
      select 1 from public.contributions k
      where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi and lower(k.metin) = lower(v_metin)
    ) then
      return jsonb_build_object('hata', 'ayni');
    end if;
    insert into public.contributions (session_id, step_id, kisi, metin) values (p_session, r.aktif_adim, v_kisi, v_metin);
    return jsonb_build_object('durum', 'tamam', 'kalan', v_hak - 1 - v_sayi);
  end if;

  if p_taraf is null or p_taraf not in (0, 1) then
    return jsonb_build_object('hata', 'taraf_gecersiz');
  end if;
  if length(v_metin) > 200 then
    return jsonb_build_object('hata', 'metin_uzun');
  end if;
  insert into public.contributions as k (session_id, step_id, kisi, taraf, metin)
  values (p_session, r.aktif_adim, v_kisi, p_taraf, v_metin)
  on conflict (session_id, step_id, kisi) where taraf is not null
  do update set taraf = excluded.taraf,
                gizli = k.gizli and k.metin = excluded.metin,
                metin = excluded.metin,
                zaman = now();
  return jsonb_build_object('durum', 'tamam', 'kalan', 0);
end;
$$;

-- ---------------------------------------------------------------------------
-- Zombi Kaçışı (acildi: sonucu açılmış ya da geçilmiş ve en az bir cevap almış soru; oynanmamış sorular sayılmaz)
-- ---------------------------------------------------------------------------
create function public.zombi_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_adim, s.soru_durum into v_lesson, v_aktif, v_durum from public.sessions s where s.id = p_session;
  return (
    with sorular as (
      select st.id,
             row_number() over (order by st.sira, st.id)::integer as n,
             ((st.id is distinct from v_aktif or v_durum = 'sonuc')
              and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)) as acildi
      from public.lesson_steps st
      where st.lesson_id = v_lesson and st.tur = 'soru'
    ),
    cihazlar as (
      select a.cihaz_id as cihaz from public.attendance a where a.session_id = p_session and a.cihaz_id is not null
      union
      select r.cihaz_id from public.responses r where r.session_id = p_session
    ),
    oyuncular as (
      select c.cihaz from cihazlar c order by c.cihaz limit 250
    )
    select jsonb_build_object(
      'sorular', coalesce((select jsonb_agg(jsonb_build_object('adim', x.id, 'sira', x.n, 'acildi', x.acildi) order by x.n) from sorular x), '[]'::jsonb),
      'oyuncular', coalesce((
        select jsonb_agg(jsonb_build_object(
          'ad', coalesce(ozel.oyuncu_adi(p_session, o.cihaz), 'Öğrenci'),
          'sonuc', (
            select jsonb_agg(
              case when not x.acildi then null
                   when r.dogru is null then -1
                   when r.dogru then 1
                   else 0 end
              order by x.n)
            from sorular x
            left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = o.cihaz
          )
        ))
        from oyuncular o
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.zombi_goster(uuid, text) from public;
grant execute on function public.zombi_goster(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0024_kumanda_notu.sql
-- ===========================================================================

-- 0024: Hoca notu kumandada
--
-- Akış düzenlemede bir slayda yazılan hoca notu (lesson_steps.ayar.not) yalnızca düzenleme ekranında görünüyordu.
-- Kumanda (telefon) artık adımların listesinde notu da alır; sahne ve öğrenci telefonu bu notu görmez
-- (ozel.durum notu içermez). Not 600 harfe kadar kesilir. Başka hiçbir davranış değişmez: 0010'daki kumanda_durumu
-- aynen korunur, yalnızca adım özetine "not" alanı eklenir.

create or replace function public.kumanda_durumu(p_session uuid, p_anahtar text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_course uuid;
  v_lesson uuid;
  v_adim   uuid;
  v_durum  jsonb;
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;
  select s.course_id, s.lesson_id, s.aktif_adim into v_course, v_lesson, v_adim from public.sessions s where s.id = p_session;

  v_durum := ozel.durum(p_session);
  if v_durum -> 'adim' ->> 'tur' in ('fikir', 'oylama') then
    v_durum := jsonb_set(v_durum, '{adim}', (v_durum -> 'adim') || ozel.etkinlik(p_session, v_adim, true));
  end if;

  return v_durum || jsonb_build_object(
    'katilan', (select count(*) from public.attendance a where a.session_id = p_session),
    'mevcut', (select count(*) from public.students st where st.course_id = v_course),
    'kod', ozel.kod_bilgisi(p_session),
    'puanlar', ozel.puanlar(p_session, 5),
    'adimlar', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', st.id,
        'tur', st.tur,
        'sunum', p.ad,
        'sayfa_no', st.sayfa_no,
        'ozet', left(case
          when st.tur = 'slayt' then p.metinler ->> (st.sayfa_no - 1)
          when st.tur = 'soru' then q.soru
          when st.tur in ('fikir', 'oylama') then st.ayar ->> 'soru'
          when st.tur = 'video' then coalesce(nullif(st.ayar ->> 'baslik', ''), st.ayar ->> 'url')
        end, 140),
        'not', left(nullif(btrim(coalesce(st.ayar ->> 'not', '')), ''), 600)
      ) order by st.sira, st.id)
      from public.lesson_steps st
      left join public.presentations p on p.id = st.presentation_id
      left join public.questions q on q.id = st.question_id
      where st.lesson_id = v_lesson
    ), '[]'::jsonb)
  );
end;
$$;

-- ===========================================================================
-- 0025_acik_uclu_sure.sql
-- ===========================================================================

-- 0025: Açık uçlu soruda süre ve "cevapları yansıt"
--
-- Hoca açık uçlu soruyu açar; öğrenciler belirlenen süre (lesson_steps.ayar.sure_sn, 5-600 sn) içinde telefondan yazar;
-- süre bitince (ya da hoca bitirince) "Cevapları yansıt" denir ve cevaplar perdeye ancak o zaman düşer.
-- * ozel.etkinlik: sure_sn ve kalan_ms döner; mod "acik" iken cevaplar yansıtılana (soru_durum = sonuc) kadar gizlenir
--   (gizli_cevap = true). Kumanda (p_hepsi) cevapları hep görür.
-- * katki_gonder: süre verilmişse süre dolunca sure_bitti hatası verir.
-- Süresiz etkinlikler ve diğer kipler eskisi gibi çalışır.

create or replace function ozel.etkinlik(p_session uuid, p_adim uuid, p_hepsi boolean default false)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when st.tur = 'video' then jsonb_build_object('video', st.ayar ->> 'url', 'soru', st.ayar ->> 'baslik')
    else jsonb_build_object(
      'soru', st.ayar ->> 'soru',
      'soru_durum', s.soru_durum,
      'cevap_sayisi', (select count(distinct k.kisi) from public.contributions k where k.session_id = s.id and k.step_id = st.id),
      'sure_sn', case when (st.ayar ->> 'sure_sn') ~ '^[0-9]{1,3}$' and (st.ayar ->> 'sure_sn')::int between 5 and 600
                      then (st.ayar ->> 'sure_sn')::int end,
      'kalan_ms', case when s.soru_durum = 'acik' and (st.ayar ->> 'sure_sn') ~ '^[0-9]{1,3}$'
                            and (st.ayar ->> 'sure_sn')::int between 5 and 600
                       then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => (st.ayar ->> 'sure_sn')::int) - clock_timestamp())) * 1000))::integer end
    ) || case
      when st.tur = 'fikir' then jsonb_build_object(
        'gizli_cevap', (st.ayar ->> 'mod' = 'acik' and not (p_hepsi or s.soru_durum = 'sonuc')),
        'fikirler', case
          when st.ayar ->> 'mod' = 'acik' and not (p_hepsi or s.soru_durum = 'sonuc') then '[]'::jsonb
          else coalesce((
            select jsonb_agg(jsonb_build_object('m', f.metin, 'n', f.sayi) order by f.sayi desc, f.ilk)
            from (
              select min(k.metin) as metin, count(*) as sayi, min(k.zaman) as ilk
              from public.contributions k
              where k.session_id = s.id and k.step_id = st.id and not k.gizli
              group by lower(k.metin)
              order by count(*) desc, min(k.zaman)
              limit case when st.ayar ->> 'mod' in ('acik', 'firtina') then 200 else 60 end
            ) f
          ), '[]'::jsonb)
        end,
        'mod', coalesce(st.ayar ->> 'mod', 'bulut')
      )
      else jsonb_build_object(
        'etiketler', case
          when jsonb_typeof(st.ayar -> 'etiketler') = 'array' and jsonb_array_length(st.ayar -> 'etiketler') = 2
            then st.ayar -> 'etiketler'
          else '["Katılıyorum", "Katılmıyorum"]'::jsonb
        end,
        'sayilar', case when p_hepsi or s.soru_durum = 'sonuc' then (
          select jsonb_build_array(count(*) filter (where k.taraf = 0), count(*) filter (where k.taraf = 1))
          from public.contributions k where k.session_id = s.id and k.step_id = st.id
        ) end,
        'gerekceler', case when p_hepsi or s.soru_durum = 'sonuc' then coalesce((
          select jsonb_agg(jsonb_build_object('t', g.taraf, 'm', g.metin) order by g.zaman desc)
          from (
            select k.taraf, k.metin, k.zaman
            from public.contributions k
            where k.session_id = s.id and k.step_id = st.id and not k.gizli and k.metin <> ''
            order by k.zaman desc
            limit 40
          ) g
        ), '[]'::jsonb) end
      )
    end
  end
  from public.sessions s
  join public.lesson_steps st on st.id = p_adim
  where s.id = p_session;
$$;

create or replace function public.katki_gonder(p_session uuid, p_cihaz text, p_metin text, p_taraf integer default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r        record;
  v_kisi   text;
  v_metin  text := regexp_replace(btrim(coalesce(p_metin, '')), '\s+', ' ', 'g');
  v_sayi   integer;
  v_en     integer;
  v_hak    integer;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;

  select s.aktif_adim, s.soru_durum, s.soru_basladi, s.bitti, st.tur, st.ayar ->> 'mod' as mod,
         case when (st.ayar ->> 'sure_sn') ~ '^[0-9]{1,3}$' and (st.ayar ->> 'sure_sn')::int between 5 and 600
              then (st.ayar ->> 'sure_sn')::int end as sure
    into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur in ('fikir', 'oylama')
  where s.id = p_session;

  if not found then
    return jsonb_build_object('hata', 'etkinlik_yok');
  end if;
  if r.bitti is not null or r.soru_durum is distinct from 'acik' then
    return jsonb_build_object('hata', 'kapali');
  end if;
  -- Etkinliğe süre verilmişse süre dolunca cevap alınmaz (1,5 sn ağ payı)
  if r.sure is not null and r.soru_basladi is not null
     and clock_timestamp() > r.soru_basladi + make_interval(secs => r.sure) + interval '1.5 seconds' then
    return jsonb_build_object('hata', 'sure_bitti');
  end if;

  v_kisi := ozel.katki_kisi(p_session, p_cihaz);
  perform pg_advisory_xact_lock(hashtext(v_kisi));

  if (select count(*) from public.contributions k where k.session_id = p_session and k.step_id = r.aktif_adim) >= 2000 then
    return jsonb_build_object('hata', 'dolu');
  end if;

  if r.tur = 'fikir' then
    v_en := case r.mod when 'acik' then 300 when 'firtina' then 120 else 40 end;
    v_hak := case r.mod when 'acik' then 1 else 3 end;
    if length(v_metin) < 2 then
      return jsonb_build_object('hata', 'metin_kisa');
    end if;
    if length(v_metin) > v_en then
      return jsonb_build_object('hata', 'metin_uzun');
    end if;
    select count(*) into v_sayi from public.contributions k
    where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi;
    if v_sayi >= v_hak then
      return jsonb_build_object('hata', 'sinir');
    end if;
    if exists (
      select 1 from public.contributions k
      where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi and lower(k.metin) = lower(v_metin)
    ) then
      return jsonb_build_object('hata', 'ayni');
    end if;
    insert into public.contributions (session_id, step_id, kisi, metin) values (p_session, r.aktif_adim, v_kisi, v_metin);
    return jsonb_build_object('durum', 'tamam', 'kalan', v_hak - 1 - v_sayi);
  end if;

  if p_taraf is null or p_taraf not in (0, 1) then
    return jsonb_build_object('hata', 'taraf_gecersiz');
  end if;
  if length(v_metin) > 200 then
    return jsonb_build_object('hata', 'metin_uzun');
  end if;
  insert into public.contributions as k (session_id, step_id, kisi, taraf, metin)
  values (p_session, r.aktif_adim, v_kisi, p_taraf, v_metin)
  on conflict (session_id, step_id, kisi) where taraf is not null
  do update set taraf = excluded.taraf,
                gizli = k.gizli and k.metin = excluded.metin,
                metin = excluded.metin,
                zaman = now();
  return jsonb_build_object('durum', 'tamam', 'kalan', 0);
end;
$$;

-- ===========================================================================
-- 0026_devam_serisi.sql
-- ===========================================================================

-- 0026: Öğrenciye devam serisi
--
-- Derse giren öğrencinin telefonunda "🔥 4 ders üst üste" gibi bir rozet göstermek için.
-- devam_serisi(p_session, p_cihaz): cihaz bu oturumun yoklamasındaysa, öğrencinin şubesindeki en son derslerden başlayarak
-- kaç dersin üst üste katıldığını döndürür. Yalnızca en az bir öğrencinin katıldığı oturumlar "yapılmış ders" sayılır
-- (deneme ya da yanlışlıkla açılmış oturum seriyi bozmaz). Öğrencinin adını ya da başkalarının bilgisini döndürmez.
-- Yoklaması olmayan cihaz için { seri: 0 } döner.

create function public.devam_serisi(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ogrenci uuid;
  v_course  uuid;
  v_seri    integer;
  v_katilan integer;
  v_toplam  integer;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('seri', 0, 'katilan', 0, 'toplam', 0);
  end if;
  select a.student_id, s.course_id into v_ogrenci, v_course
  from public.attendance a
  join public.sessions s on s.id = a.session_id
  where a.session_id = p_session and a.cihaz_id = p_cihaz;
  if v_ogrenci is null then
    return jsonb_build_object('seri', 0, 'katilan', 0, 'toplam', 0);
  end if;

  with dersler as (
    select s.id, s.basladi,
           exists (select 1 from public.attendance a where a.session_id = s.id and a.student_id = v_ogrenci) as geldi
    from public.sessions s
    where s.course_id = v_course
      and exists (select 1 from public.attendance x where x.session_id = s.id)
  ),
  sirali as (
    select geldi,
           sum(case when geldi then 0 else 1 end) over (order by basladi desc, id rows unbounded preceding) as bosluk
    from dersler
  )
  select coalesce((select count(*) from sirali where geldi and bosluk = 0), 0)::integer,
         (select count(*) from dersler where geldi)::integer,
         (select count(*) from dersler)::integer
    into v_seri, v_katilan, v_toplam;

  return jsonb_build_object('seri', v_seri, 'katilan', v_katilan, 'toplam', v_toplam);
end;
$$;

revoke all on function public.devam_serisi(uuid, text) from public;
grant execute on function public.devam_serisi(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0027_hoca_davetleri.sql
-- ===========================================================================

-- 0027: Davetle hoca katılımı (Faz 5b)
--
-- Ortak sistemde sahip, başka hocaları e-posta adresleriyle davet eder. Davet edilen hoca siteye kendi e-postasıyla
-- (bağlantı ya da şifre) girer; teachers tablosunda adresi olduğu için hoca sayılır. Her hocanın dersleri, öğrencileri ve
-- yoklamaları teacher_id ile ayrıdır (RLS); sahip bile başkasının dersini göremez.
-- * Sahip: teachers tablosundaki en eski kayıt (kurulumu ilk sahiplenen).
-- * hoca_sahip_mi(): oturumdaki hoca sahip mi (arayüz "Hocalar" sayfasını göstersin).
-- * hoca_listele(): yalnızca sahip; hocalar, ders sayıları ve ilk giriş yapıp yapmadıkları.
-- * hoca_ekle(eposta, ad): yalnızca sahip; adresi izin listesine ekler.
-- * hoca_cikar(eposta): yalnızca sahip; erişimi kaldırır (sahip çıkarılamaz). Hocanın dersleri silinmez, yeniden eklenirse döner.
-- Hepsi security definer; çağıran sahip değilse hata kodu döner, hiçbir bilgi sızmaz.

create function ozel.sahip_eposta()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select t.eposta from public.teachers t order by t.eklendi, t.eposta limit 1;
$$;

create function public.hoca_sahip_mi()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.hoca_mi() and ozel.sahip_eposta() = lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

create function public.hoca_listele()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.hoca_sahip_mi() then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  return jsonb_build_object('hocalar', coalesce((
    select jsonb_agg(jsonb_build_object(
             'eposta', t.eposta,
             'ad_soyad', t.ad_soyad,
             'sahip', t.eposta = ozel.sahip_eposta(),
             'eklendi', t.eklendi,
             'giris_yapti', exists (select 1 from auth.users u where lower(u.email) = t.eposta),
             'ders_sayisi', (select count(*) from public.courses c join auth.users u on u.id = c.teacher_id where lower(u.email) = t.eposta)
           ) order by t.eklendi, t.eposta)
    from public.teachers t
  ), '[]'::jsonb));
end;
$$;

create function public.hoca_ekle(p_eposta text, p_ad text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_eposta text := lower(btrim(coalesce(p_eposta, '')));
  v_ad     text := nullif(left(btrim(coalesce(p_ad, '')), 120), '');
begin
  if not public.hoca_sahip_mi() then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if v_eposta !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_eposta) > 200 then
    return jsonb_build_object('hata', 'eposta_gecersiz');
  end if;
  if exists (select 1 from public.teachers t where t.eposta = v_eposta) then
    return jsonb_build_object('hata', 'zaten_var');
  end if;
  insert into public.teachers (eposta, ad_soyad) values (v_eposta, v_ad);
  return jsonb_build_object('durum', 'tamam', 'eposta', v_eposta);
end;
$$;

create function public.hoca_cikar(p_eposta text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_eposta text := lower(btrim(coalesce(p_eposta, '')));
begin
  if not public.hoca_sahip_mi() then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if v_eposta = ozel.sahip_eposta() then
    return jsonb_build_object('hata', 'sahip_cikarilamaz');
  end if;
  delete from public.teachers t where t.eposta = v_eposta;
  if not found then
    return jsonb_build_object('hata', 'bulunamadi');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function ozel.sahip_eposta()              from public;
revoke all on function public.hoca_sahip_mi()           from public;
revoke all on function public.hoca_listele()            from public;
revoke all on function public.hoca_ekle(text, text)     from public;
revoke all on function public.hoca_cikar(text)          from public;
grant execute on function public.hoca_sahip_mi()        to authenticated;
grant execute on function public.hoca_listele()         to authenticated;
grant execute on function public.hoca_ekle(text, text)  to authenticated;
grant execute on function public.hoca_cikar(text)       to authenticated;

-- ===========================================================================
-- 0028_etkinlik_fotograflari.sql
-- ===========================================================================

-- 0028: Akışa fotoğraf adımı
--
-- Hoca akışa fotoğraf ekler; perdede ve (telefon modunda) öğrencinin telefonunda video gibi gösterilir.
-- Fotoğraflar herkese açık okunabilir bir depoda durur: dosya yolu ders içeriğinin kimliği ve rastgele bir kimlikten oluşur
-- (tahmin edilemez); listeleme yetkisi yalnızca ilgili hocadadır. Yükleme ve silme yalnızca içeriğin sahibi hocaya açıktır.
-- Fotoğraf adımı mevcut "video" adım türünü kullanır (ayar.url bir fotoğraf adresidir); şema ve RPC'ler değişmez.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('etkinlik-fotograflari', 'etkinlik-fotograflari', true, 1048576, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "hoca kendi fotograflarini okur" on storage.objects
  for select to authenticated
  using (bucket_id = 'etkinlik-fotograflari' and public.depo_dersi_benim(name));

create policy "hoca kendi fotograflarini yukler" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'etkinlik-fotograflari' and public.depo_dersi_benim(name));

create policy "hoca kendi fotograflarini siler" on storage.objects
  for delete to authenticated
  using (bucket_id = 'etkinlik-fotograflari' and public.depo_dersi_benim(name));

-- ===========================================================================
-- 0029_kod_yoklama_vermez.sql
-- ===========================================================================

-- 0029: Derse katılım kodu yoklama yazdırmaz (projeksiyonsuz ders hariç)
--
-- Kullanıcı isteği (14 Kasım 2026): perdedeki 6 haneli ders kodu yalnızca öğrenciyi derse (etkinlik, quiz, oyun) dahil etsin;
-- yoklama yalnızca karekodla alınsın. Hoca yoklamayı kapatınca yoklama durur; geç gelenler kodla derse girer, hoca isterse
-- karekodu yeniden açıp onların da yoklamasını alır (aynı haftanın yoklamasına yazılır).
-- İstisna: projeksiyonsuz derste (telefon_modu açık; karekod gösterilecek perde yoktur) kod yoklamayı da yazdırır, yani
-- yoklama açıkken kodu giren öğrenciye numara girişi için bilet verilir.
-- Dönen "yoklama" alanı yoklamanın o an açık olup olmadığını bildirir.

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
  r         record;
  v_sonuc   jsonb;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if length(v_kod) <> 6 then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  -- Kod içinde bulunulan ya da önceki iki pencerenin (6 sn) kodu olabilir (yazarken pencere dönebilir).
  select s.id, s.yoklama_acik, s.telefon_modu, s.baslik, c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), '') as ders, g.anahtar
    into r
  from public.sessions s
  join ozel.session_secrets g on g.session_id = s.id
  join public.courses c on c.id = s.course_id
  where s.bitti is null
    and s.basladi > now() - interval '12 hours'
    and v_kod in (ozel.ders_kodu(g.anahtar, v_pencere), ozel.ders_kodu(g.anahtar, v_pencere - 1), ozel.ders_kodu(g.anahtar, v_pencere - 2))
  order by s.basladi desc
  limit 1;

  if not found then
    return jsonb_build_object('hata', 'kod_yanlis');
  end if;

  v_sonuc := jsonb_build_object('oturum', r.id, 'ders', r.ders, 'baslik', r.baslik, 'yoklama', r.yoklama_acik);
  if r.yoklama_acik and r.telefon_modu then
    v_sonuc := v_sonuc || jsonb_build_object('bilet', v_pencere::text || '.' || ozel.kod(r.anahtar, v_pencere, 'bilet:' || p_cihaz));
  end if;
  return v_sonuc;
end;
$$;

-- ===========================================================================
-- 0030_sabit_ders_kodu.sql
-- ===========================================================================

-- 0030: Ders kodu sabit (yoklama yazdırmadığı için dönmesine gerek yok)
--
-- Kullanıcı isteği (14 Kasım 2026): ders giriş kodu yoklamaya dahil olmadığına göre 6 saniyede bir değişmesi gerekmez.
-- * Projeksiyonlu derste kod oturum boyunca sabittir; öğrenciyi yalnızca derse (etkinlik, quiz, oyun) dahil eder.
--   Yoklamanın sahteciliğe karşı koruması karekodda kalır (6 saniyede bir değişir).
-- * Projeksiyonsuz derste (telefon_modu açık) kod yoklamayı da yazdırdığı için 60 saniyede bir değişir; hoca kodu sesli
--   okuyabilsin diye süre uzundur. Güncel ve önceki iki pencerenin kodu (en fazla 3 dakika) kabul edilir.
-- ozel.kod_bilgisi: sabit kodda kalan süre olarak 30 sn döner (istemci bu aralıkla yeniden sorar ve mod değişimini yakalar).

create or replace function ozel.kod_bilgisi(p_session uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_simdi   double precision := extract(epoch from clock_timestamp());
  v_dakika  bigint := floor(v_simdi / 60)::bigint;
  v_anahtar text;
  v_telefon boolean;
begin
  select g.anahtar, s.telefon_modu into v_anahtar, v_telefon
  from ozel.session_secrets g
  join public.sessions s on s.id = g.session_id
  where g.session_id = p_session;
  if v_anahtar is null then
    return null;
  end if;
  if v_telefon then
    return jsonb_build_object(
      'kod', ozel.ders_kodu(v_anahtar, v_dakika),
      'kalan_ms', ceil(((v_dakika + 1) * 60 - v_simdi) * 1000)
    );
  end if;
  return jsonb_build_object('kod', ozel.ders_kodu(v_anahtar, 0), 'kalan_ms', 30000);
end;
$$;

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

  select s.id, s.yoklama_acik, s.telefon_modu, s.baslik, c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), '') as ders, g.anahtar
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

  v_sonuc := jsonb_build_object('oturum', r.id, 'ders', r.ders, 'baslik', r.baslik, 'yoklama', r.yoklama_acik);
  if r.yoklama_acik and r.telefon_modu then
    v_sonuc := v_sonuc || jsonb_build_object('bilet', v_pencere::text || '.' || ozel.kod(r.anahtar, v_pencere, 'bilet:' || p_cihaz));
  end if;
  return v_sonuc;
end;
$$;

-- ===========================================================================
-- 0031_kumanda_istegi.sql
-- ===========================================================================

-- 0031: Telefon kumandasından Kahoot, oyun ve quiz başlatma
--
-- Kumanda telefonu hoca girişi yapmadan çalışır (yalnızca kumanda anahtarı vardır); Kahoot akışı kurmak, quiz oluşturmak
-- ise hoca yetkisi ister. Bu yüzden kumanda yalnızca bir "istek" bırakır; perdede açık duran sahne ekranı (hoca girişli)
-- isteği realtime ile alır, mevcut Kahoot ve quiz kodlarıyla uygular ve isteği temizler.
-- * sessions.kumanda_istek: bekleyen istek ({ tur, paket, mod, sure, t }); sahne işleyince boşaltır.
-- * kumanda_paketler(oturum, anahtar): kumandada gösterilecek soru paketleri (ad, soru sayısı, önerilen oyun modu).
-- * kumanda_istek(oturum, anahtar, istek): tür 'kahoot' (paket + oyun modu), 'quiz' (paket + süre dk), 'quiz_bitir' ya da 'derse_don'.
-- Kumanda anahtarı olmayan hiçbir şey yapamaz; istek yalnızca açık (bitmemiş) oturuma yazılır.

alter table public.sessions add column kumanda_istek jsonb;

create function public.kumanda_paketler(p_session uuid, p_anahtar text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_subject uuid;
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select c.subject_id into v_subject
  from public.sessions s join public.courses c on c.id = s.course_id
  where s.id = p_session;
  return jsonb_build_object('paketler', coalesce((
    select jsonb_agg(t.x order by t.x ->> 'ad')
    from (
      select jsonb_build_object('ad', btrim(q.ek ->> 'paket'), 'sayi', count(*), 'mod', coalesce(max(q.ek ->> 'mod'), '')) as x
      from public.questions q
      where q.subject_id = v_subject and coalesce(btrim(q.ek ->> 'paket'), '') <> ''
      group by btrim(q.ek ->> 'paket')
    ) t
  ), '[]'::jsonb));
end;
$$;

create function public.kumanda_istek(p_session uuid, p_anahtar text, p_istek jsonb)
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
  if v_mod not in ('oneri', '', 'takim', 'halat', 'hoca', 'zombi', 'roket', 'ejderha', 'arena', 'kule', 'merdiven') then
    return jsonb_build_object('hata', 'istek_gecersiz');
  end if;
  v_sure := least(240, greatest(1, coalesce((p_istek ->> 'sure')::integer, 10)));

  update public.sessions
     set kumanda_istek = jsonb_build_object('tur', v_tur, 'paket', v_paket, 'mod', v_mod, 'sure', v_sure,
                                            't', floor(extract(epoch from clock_timestamp()) * 1000)::bigint)
   where id = p_session and bitti is null;
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function public.kumanda_paketler(uuid, text)       from public;
revoke all on function public.kumanda_istek(uuid, text, jsonb)   from public;
grant execute on function public.kumanda_paketler(uuid, text)    to anon, authenticated;
grant execute on function public.kumanda_istek(uuid, text, jsonb) to anon, authenticated;

-- ===========================================================================
-- 0032_slayt_gorseli_herkese.sql
-- ===========================================================================

-- 0032: Slayt görseli normal (projeksiyonlu) derste de öğrencinin telefonuna gelir
--
-- Kullanıcı isteği (14 Kasım 2026): projeksiyon açıkken de öğrenci slaytı telefonunda telefon modundaki gibi görebilsin.
-- * ozel.durum: slaytın görsel yolu yalnızca telefon modunda değil, görselleri hazır her slaytta döner.
-- * gorsel_gorunur: depo okuma kuralı da aynı şekilde genişler; yine yalnızca açık dersin perdedeki slaytının görseli okunur.
-- Öğrenci telefonda "veri tasarrufu" anahtarıyla bunu kapatabilir (istemci tarafı; görsel indirilmez).

create or replace function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''),
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
        'gorsel', case when a.tur = 'slayt' and p.gorseller_hazir
          then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      )
      when a.tur in ('fikir', 'oylama', 'video') then ozel.etkinlik(s.id, a.id)
      else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

create or replace function public.gorsel_gorunur(p_yol text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.sessions s
    join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'slayt'
    join public.presentations p on p.id = st.presentation_id
    where s.bitti is null
      and p.gorseller_hazir
      and split_part(p_yol, '/', 1) = p.subject_id::text
      and split_part(p_yol, '/', 2) = p.id::text
      and split_part(p_yol, '/', 3) = st.sayfa_no::text
  );
$$;

-- ===========================================================================
-- 0033_slayt_gorseli_telefon_modu.sql
-- ===========================================================================

-- 0033: Slayt görseli yeniden yalnızca telefon modunda (0032'nin geri alınması)
--
-- Kullanıcı kararı (14 Kasım 2026): projeksiyonlu derste her öğrenciye slayt görseli göndermek depo trafiğini (Supabase
-- ücretsiz plan, ayda 5 GB) şişirebilir; eski düzene dönüldü. ozel.durum ve gorsel_gorunur 0010 ve 0006'daki hâline döner:
-- slaytın görseli yalnızca telefon modunda (projeksiyon yok) öğrencinin telefonuna yol olarak iletilir ve okunabilir.

create or replace function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''),
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
        'gorsel', case when s.telefon_modu and a.tur = 'slayt' and p.gorseller_hazir
          then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      )
      when a.tur in ('fikir', 'oylama', 'video') then ozel.etkinlik(s.id, a.id)
      else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

create or replace function public.gorsel_gorunur(p_yol text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.sessions s
    join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'slayt'
    join public.presentations p on p.id = st.presentation_id
    where s.telefon_modu
      and s.bitti is null
      and p.gorseller_hazir
      and split_part(p_yol, '/', 1) = p.subject_id::text
      and split_part(p_yol, '/', 2) = p.id::text
      and split_part(p_yol, '/', 3) = st.sayfa_no::text
  );
$$;

-- ===========================================================================
-- 0034_not_defteri.sql
-- ===========================================================================

-- 0034: Not defteri
--
-- Kullanıcı isteği (15 Kasım 2026): ana sayfada genel notlar, her şubede o şubeye özel notlar tutulabilsin.
-- * notlar: hocaya ait not kartları. course_id boşsa genel not, doluysa o şubenin notudur (şube silinirse notları da silinir).
-- Yalnızca notun sahibi hoca okur, yazar, siler; başka hoca (sahip dahil) görmez.

create table public.notlar (
  id           uuid primary key default gen_random_uuid(),
  teacher_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course_id    uuid references public.courses (id) on delete cascade,
  metin        text not null default '' check (length(metin) <= 20000),
  olusturuldu  timestamptz not null default now(),
  guncellendi  timestamptz not null default now()
);
create index notlar_teacher_idx on public.notlar (teacher_id, course_id, guncellendi desc);
alter table public.notlar enable row level security;

create policy "hoca kendi notlarini yonetir" on public.notlar
  for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (
    teacher_id = (select auth.uid())
    and (select public.hoca_mi())
    and (course_id is null or public.ders_benim(course_id))
  );

-- Güncelleme zamanı kendiliğinden yenilenir
create function ozel.not_guncellendi()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.guncellendi := clock_timestamp();
  return new;
end;
$$;

create trigger notlar_guncellendi
  before update on public.notlar
  for each row execute function ozel.not_guncellendi();

grant select, insert, update, delete on public.notlar to authenticated;
revoke all on function ozel.not_guncellendi() from public;

-- ===========================================================================
-- 0035_kumanda_kale.sql
-- ===========================================================================

-- 0035: Kumandadan "Kale kuşatması" oyun modu
--
-- Yeni oyun modu 'kale' (takımlı kuşatma yarışı) kumanda isteğinde kabul edilir; öteki kurallar 0031 ile aynıdır.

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
  if v_mod not in ('oneri', '', 'takim', 'halat', 'hoca', 'zombi', 'roket', 'ejderha', 'arena', 'kule', 'kale', 'merdiven') then
    return jsonb_build_object('hata', 'istek_gecersiz');
  end if;
  v_sure := least(240, greatest(1, coalesce((p_istek ->> 'sure')::integer, 10)));

  update public.sessions
     set kumanda_istek = jsonb_build_object('tur', v_tur, 'paket', v_paket, 'mod', v_mod, 'sure', v_sure,
                                            't', floor(extract(epoch from clock_timestamp()) * 1000)::bigint)
   where id = p_session and bitti is null;
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ===========================================================================
-- 0036_oyun_turlari.sql
-- ===========================================================================

-- Oyun turu: Zapoot oyunu her başlatıldığında yeni bir tur açılır; tur kendi adım satırlarını taşır.
-- Böylece "ikinci oyun" önceki turun cevaplarını, takım puanlarını ve zombi sonuçlarını devralmaz.
-- Eski kayıtlar etkilenmez: tur_id boş olan adımlar "tursuz" sayılır ve aktif_tur boşken geçerlidir.

create table public.oyun_turlari (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  lesson_id   uuid references public.lessons (id) on delete set null,
  paket       text check (paket is null or length(paket) <= 200),
  mod         text check (mod is null or length(mod) <= 40),
  grup        integer check (grup is null or grup between 2 and 6),
  baslangic   timestamptz not null default now(),
  bitis       timestamptz,
  sonuc       jsonb
);
create index oyun_turlari_oturum_idx on public.oyun_turlari (session_id, baslangic);
alter table public.oyun_turlari enable row level security;

create policy "hoca turlari gorur" on public.oyun_turlari
  for select to authenticated using (public.oturum_benim(session_id));
create policy "hoca tur acar" on public.oyun_turlari
  for insert to authenticated with check (public.oturum_benim(session_id));
create policy "hoca tur gunceller" on public.oyun_turlari
  for update to authenticated using (public.oturum_benim(session_id)) with check (public.oturum_benim(session_id));
create policy "hoca tur siler" on public.oyun_turlari
  for delete to authenticated using (public.oturum_benim(session_id));
grant select, insert, update, delete on public.oyun_turlari to authenticated;

alter table public.lesson_steps
  add column tur_id uuid references public.oyun_turlari (id) on delete cascade;
create index lesson_steps_tur_idx on public.lesson_steps (tur_id) where tur_id is not null;

alter table public.sessions
  add column aktif_tur uuid references public.oyun_turlari (id) on delete set null;

-- Takım sıralaması: yalnızca perdedeki turun adımlarının cevapları sayılır.
create or replace function public.takim_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sayi   integer;
  v_lesson uuid;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select coalesce((select a.sayi from public.takim_ayar a where a.session_id = p_session), 0) into v_sayi;
  select s.lesson_id, s.aktif_tur into v_lesson, v_tur from public.sessions s where s.id = p_session;
  return jsonb_build_object(
    'sayi', v_sayi,
    'takimlar', coalesce((
      select jsonb_agg(jsonb_build_object(
               'takim', s.takim, 'uye', s.uye, 'puan', s.puan, 'dogru', s.dogru, 'ortalama', s.ortalama, 'sira', s.sira
             ) order by s.sira, s.takim)
      from (
        select t.*, rank() over (order by t.ortalama desc, t.puan desc)::integer as sira
        from (
          select g.takim,
                 (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = g.takim)::integer as uye,
                 coalesce(sum(r.puan), 0)::integer as puan,
                 (count(*) filter (where r.dogru))::integer as dogru,
                 case when (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = g.takim) = 0 then 0
                      else round(coalesce(sum(r.puan), 0)::numeric
                                 / (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = g.takim))::integer
                 end as ortalama
          from generate_series(1, v_sayi) as g(takim)
          left join public.takim_uyeleri m on m.session_id = p_session and m.takim = g.takim
          left join public.responses r on r.session_id = p_session and r.cihaz_id = m.cihaz_id
            and exists (select 1 from public.lesson_steps st
                        where st.id = r.step_id and st.lesson_id = v_lesson and st.tur_id is not distinct from v_tur)
          group by g.takim
        ) t
      ) s
    ), '[]'::jsonb)
  );
end;
$$;

-- Zombi Kaçışı: yalnızca perdedeki turun soruları ve o turun oyuncuları.
create or replace function public.zombi_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur into v_lesson, v_aktif, v_durum, v_tur from public.sessions s where s.id = p_session;
  return (
    with sorular as (
      select st.id,
             row_number() over (order by st.sira, st.id)::integer as n,
             ((st.id is distinct from v_aktif or v_durum = 'sonuc')
              and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)) as acildi
      from public.lesson_steps st
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    ),
    cihazlar as (
      select a.cihaz_id as cihaz from public.attendance a where a.session_id = p_session and a.cihaz_id is not null
      union
      select r.cihaz_id from public.responses r where r.session_id = p_session and r.step_id in (select x.id from sorular x)
    ),
    oyuncular as (
      select c.cihaz from cihazlar c order by c.cihaz limit 250
    )
    select jsonb_build_object(
      'sorular', coalesce((select jsonb_agg(jsonb_build_object('adim', x.id, 'sira', x.n, 'acildi', x.acildi) order by x.n) from sorular x), '[]'::jsonb),
      'oyuncular', coalesce((
        select jsonb_agg(jsonb_build_object(
          'ad', coalesce(ozel.oyuncu_adi(p_session, o.cihaz), 'Öğrenci'),
          'sonuc', (
            select jsonb_agg(
              case when not x.acildi then null
                   when r.dogru is null then -1
                   when r.dogru then 1
                   else 0 end
              order by x.n)
            from sorular x
            left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = o.cihaz
          )
        ))
        from oyuncular o
      ), '[]'::jsonb)
    )
  );
end;
$$;

-- Hocayla yarış: yalnızca perdedeki turun soruları sayılır.
create or replace function public.hoca_yaris_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur into v_lesson, v_aktif, v_durum, v_tur from public.sessions s where s.id = p_session;
  return (
    select jsonb_build_object(
      'acik', coalesce((select y.acik from public.hoca_yaris y where y.session_id = p_session), false),
      'hoca', coalesce(sum(case when t.hoca_dogru then 1 else 0 end), 0),
      'sinif', coalesce(sum(case when t.sinif_orani >= 50 then 1 else 0 end), 0),
      'soru', count(*),
      'cevapladi', exists (select 1 from public.hoca_cevaplari c where c.session_id = p_session and c.step_id = v_aktif),
      'son', (
        select jsonb_build_object('hoca_dogru', x.hoca_dogru, 'sinif_orani', x.sinif_orani)
        from (
          select (c.secim = q.dogru) as hoca_dogru,
                 (select round(100.0 * count(*) filter (where r.dogru) / nullif(count(*), 0))::integer
                    from public.responses r where r.session_id = p_session and r.step_id = c.step_id) as sinif_orani
          from public.hoca_cevaplari c
          join public.lesson_steps st on st.id = c.step_id
          join public.questions q on q.id = st.question_id
          where c.session_id = p_session and c.step_id = v_aktif and v_durum = 'sonuc'
        ) x
      )
    )
    from (
      select (c.secim = q.dogru) as hoca_dogru,
             (select round(100.0 * count(*) filter (where r.dogru) / nullif(count(*), 0))::integer
                from public.responses r where r.session_id = p_session and r.step_id = c.step_id) as sinif_orani
      from public.hoca_cevaplari c
      join public.lesson_steps st on st.id = c.step_id
      join public.questions q on q.id = st.question_id
      where c.session_id = p_session
        and st.lesson_id = v_lesson and st.tur_id is not distinct from v_tur
        and (c.step_id is distinct from v_aktif or v_durum = 'sonuc')
        and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = c.step_id)
    ) t
  );
end;
$$;

-- Bilgi merdiveni: yalnızca perdedeki turun soruları.
create or replace function public.merdiven_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur into v_lesson, v_aktif, v_durum, v_tur from public.sessions s where s.id = p_session;
  return jsonb_build_object(
    'sorular', coalesce((
      select jsonb_agg(jsonb_build_object('adim', x.id, 'sira', x.n, 'cevap', x.cevap, 'oran', x.oran, 'acildi', x.acildi) order by x.n)
      from (
        select st.id,
               row_number() over (order by st.sira, st.id)::integer as n,
               (select count(*) from public.responses r where r.session_id = p_session and r.step_id = st.id)::integer as cevap,
               (select round(100.0 * count(*) filter (where r.dogru) / nullif(count(*), 0))::integer
                  from public.responses r where r.session_id = p_session and r.step_id = st.id) as oran,
               (st.id is distinct from v_aktif or v_durum = 'sonuc') as acildi
        from public.lesson_steps st
        where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id is not distinct from v_tur
      ) x
    ), '[]'::jsonb)
  );
end;
$$;

-- ===========================================================================
-- 0037_katki_sil_hoca_yaris.sql
-- ===========================================================================

-- Öğrencinin kendi beyin fırtınası fikrini silmesi ve hocayla yarış skorunun düzeltilmesi.
-- katki_sil: yalnızca kendi cihazının, açık ve süren etkinlikteki fikri; silinen fikir hakkı geri verir.

create function public.katki_sil(p_session uuid, p_cihaz text, p_metin text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r       record;
  v_kisi  text;
  v_metin text := regexp_replace(btrim(coalesce(p_metin, '')), '\s+', ' ', 'g');
  v_sayi  integer;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select s.aktif_adim, s.soru_durum, s.bitti into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'fikir'
  where s.id = p_session;
  if not found then
    return jsonb_build_object('hata', 'etkinlik_yok');
  end if;
  if r.bitti is not null or r.soru_durum is distinct from 'acik' then
    return jsonb_build_object('hata', 'kapali');
  end if;
  v_kisi := ozel.katki_kisi(p_session, p_cihaz);
  perform pg_advisory_xact_lock(hashtext(v_kisi));
  delete from public.contributions k
  where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi
    and k.taraf is null and lower(k.metin) = lower(v_metin);
  select count(*) into v_sayi from public.contributions k
  where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi and k.taraf is null;
  return jsonb_build_object('durum', 'tamam', 'kalan', greatest(0, 3 - v_sayi));
end;
$$;
revoke all on function public.katki_sil(uuid, text, text) from public;
grant execute on function public.katki_sil(uuid, text, text) to anon, authenticated;

-- Hocayla yarış: hoca cevabı verilmiş ve geçilmiş (ya da sonucu açılmış) her soru sayılır; sınıf cevabı olmasa da skor işler.
create or replace function public.hoca_yaris_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur into v_lesson, v_aktif, v_durum, v_tur from public.sessions s where s.id = p_session;
  return (
    select jsonb_build_object(
      'acik', coalesce((select y.acik from public.hoca_yaris y where y.session_id = p_session), false),
      'hoca', coalesce(sum(case when t.hoca_dogru then 1 else 0 end), 0),
      'sinif', coalesce(sum(case when t.sinif_orani >= 50 then 1 else 0 end), 0),
      'soru', count(*),
      'cevapladi', exists (select 1 from public.hoca_cevaplari c where c.session_id = p_session and c.step_id = v_aktif),
      'son', (
        select jsonb_build_object('hoca_dogru', x.hoca_dogru, 'sinif_orani', x.sinif_orani)
        from (
          select (c.secim = q.dogru) as hoca_dogru,
                 (select round(100.0 * count(*) filter (where r.dogru) / nullif(count(*), 0))::integer
                    from public.responses r where r.session_id = p_session and r.step_id = c.step_id) as sinif_orani
          from public.hoca_cevaplari c
          join public.lesson_steps st on st.id = c.step_id
          join public.questions q on q.id = st.question_id
          where c.session_id = p_session and c.step_id = v_aktif and v_durum = 'sonuc'
        ) x
      )
    )
    from (
      select (c.secim = q.dogru) as hoca_dogru,
             (select round(100.0 * count(*) filter (where r.dogru) / nullif(count(*), 0))::integer
                from public.responses r where r.session_id = p_session and r.step_id = c.step_id) as sinif_orani
      from public.hoca_cevaplari c
      join public.lesson_steps st on st.id = c.step_id
      join public.questions q on q.id = st.question_id
      where c.session_id = p_session
        and st.lesson_id = v_lesson and st.tur_id is not distinct from v_tur
        and (c.step_id is distinct from v_aktif or v_durum = 'sonuc')
    ) t
  );
end;
$$;

-- ===========================================================================
-- 0038_puan_turu_lobi.sql
-- ===========================================================================

-- Zapoot puanlama ve lobi.
-- 1) Puan tablosu ve öğrencinin kendi sırası perdedeki oyun turuna göre hesaplanır (aktif_tur boşsa bütün oturum, eskisi gibi).
-- 2) Seri bonusu: bir doğru serisi 3'e ulaşınca +100, 5'e ulaşınca ek +200 (seri başına en çok +300).
-- 3) Lobi: takım üyelerinin adları, "Takımları dengele" ve "Rastgele dağıt".

create function ozel.oyuncu_puanlari(p_session uuid)
returns table (cihaz_id text, toplam integer, dogru_say integer, en_seri integer)
language sql
stable
security definer
set search_path = ''
as $$
  with kapsam as (
    select s.aktif_tur as tur from public.sessions s where s.id = p_session
  ),
  r as (
    select x.cihaz_id as cid, x.dogru as d, x.puan as p, st.sira as sr, st.id as adim
    from public.responses x
    join public.lesson_steps st on st.id = x.step_id
    where x.session_id = p_session
      and ((select k.tur from kapsam k) is null or st.tur_id = (select k.tur from kapsam k))
  ),
  g as (
    select r.*,
           row_number() over (partition by r.cid order by r.sr, r.adim)
           - row_number() over (partition by r.cid, r.d order by r.sr, r.adim) as grp
    from r
  ),
  kosu as (
    select g.cid, g.grp, count(*)::integer as uz from g where g.d group by g.cid, g.grp
  )
  select r.cid,
         (sum(r.p) + coalesce((select sum(case when k.uz >= 5 then 300 when k.uz >= 3 then 100 else 0 end)
                                from kosu k where k.cid = r.cid), 0))::integer,
         (count(*) filter (where r.d))::integer,
         coalesce((select max(k.uz) from kosu k where k.cid = r.cid), 0)::integer
  from r
  group by r.cid;
$$;

create or replace function ozel.puanlar(p_session uuid, p_limit integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('ad', t.ad, 'puan', t.puan, 'dogru', t.dogru, 'seri', t.seri, 'sira', t.sira) order by t.sira, t.ad), '[]'::jsonb)
  from (
    select coalesce(ozel.oyuncu_adi(p_session, o.cihaz_id), 'İsimsiz') as ad,
           o.toplam as puan,
           o.dogru_say as dogru,
           o.en_seri as seri,
           rank() over (order by o.toplam desc)::integer as sira
    from ozel.oyuncu_puanlari(p_session) o
    order by o.toplam desc
    limit greatest(1, least(p_limit, 1000))
  ) t;
$$;

create or replace function public.benim_sonucum(p_session uuid, p_cihaz text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with o as (
    select q.cihaz_id, q.toplam, q.dogru_say, q.en_seri, rank() over (order by q.toplam desc)::integer as sira
    from ozel.oyuncu_puanlari(p_session) q
  )
  select jsonb_build_object(
    'ad', ozel.oyuncu_adi(p_session, p_cihaz),
    'cevapladi', r.cihaz_id is not null,
    'secim', r.secim,
    'dogru', case when s.soru_durum = 'sonuc' then r.dogru end,
    'puan', case when s.soru_durum = 'sonuc' then r.puan end,
    'toplam', coalesce((select x.toplam from o x where x.cihaz_id = p_cihaz), 0),
    'sira', (select x.sira from o x where x.cihaz_id = p_cihaz),
    'dogru_say', coalesce((select x.dogru_say from o x where x.cihaz_id = p_cihaz), 0),
    'seri', coalesce((select x.en_seri from o x where x.cihaz_id = p_cihaz), 0),
    'oyuncu', (select count(*) from o),
    'puanlar', case when s.telefon_modu and s.soru_durum = 'sonuc' then ozel.puanlar(p_session, 5) end
  )
  from public.sessions s
  left join public.responses r on r.session_id = s.id and r.step_id = s.aktif_adim and r.cihaz_id = p_cihaz
  where s.id = p_session;
$$;

-- Lobi: her takımın üyelerinin görünen adları
create function public.takim_listesi(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  return jsonb_build_object('takimlar', coalesce((
    select jsonb_agg(jsonb_build_object('takim', g.takim, 'adlar', g.adlar) order by g.takim)
    from (
      select u.takim,
             jsonb_agg(coalesce(ozel.oyuncu_adi(p_session, u.cihaz_id), 'Öğrenci') order by u.cihaz_id) as adlar
      from public.takim_uyeleri u
      where u.session_id = p_session
      group by u.takim
    ) g
  ), '[]'::jsonb));
end;
$$;

-- Lobi: üyeleri takımlara dağıtır. 'dengele': takımlar arası fark en çok 1; 'rastgele': karıştırıp eşit paylaştırır.
create function public.takim_dagit(p_session uuid, p_anahtar text, p_yontem text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sayi  integer;
  v_en    integer;
  v_az    integer;
  v_en_n  integer;
  v_az_n  integer;
  v_cihaz text;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if p_yontem not in ('dengele', 'rastgele') then
    return jsonb_build_object('hata', 'yontem_gecersiz');
  end if;
  select a.sayi into v_sayi from public.takim_ayar a where a.session_id = p_session;
  if coalesce(v_sayi, 0) < 2 then
    return jsonb_build_object('hata', 'takim_yok');
  end if;

  if p_yontem = 'rastgele' then
    update public.takim_uyeleri u
    set takim = d.yeni
    from (
      select m.cihaz_id, (1 + ((row_number() over (order by random()) - 1) % v_sayi))::smallint as yeni
      from public.takim_uyeleri m where m.session_id = p_session
    ) d
    where u.session_id = p_session and u.cihaz_id = d.cihaz_id;
    return jsonb_build_object('durum', 'tamam');
  end if;

  loop
    select t.takim, t.n into v_en, v_en_n
    from (
      select g.takim, (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = g.takim)::integer as n
      from generate_series(1, v_sayi) as g(takim)
    ) t order by t.n desc, t.takim limit 1;
    select t.takim, t.n into v_az, v_az_n
    from (
      select g.takim, (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = g.takim)::integer as n
      from generate_series(1, v_sayi) as g(takim)
    ) t order by t.n, t.takim limit 1;
    exit when v_en_n - v_az_n <= 1;
    select u.cihaz_id into v_cihaz from public.takim_uyeleri u
    where u.session_id = p_session and u.takim = v_en order by random() limit 1;
    update public.takim_uyeleri set takim = v_az where session_id = p_session and cihaz_id = v_cihaz;
  end loop;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function ozel.oyuncu_puanlari(uuid) from public;
revoke all on function public.takim_listesi(uuid, text) from public;
revoke all on function public.takim_dagit(uuid, text, text) from public;
grant execute on function public.takim_listesi(uuid, text) to anon, authenticated;
grant execute on function public.takim_dagit(uuid, text, text) to anon, authenticated;

-- ===========================================================================
-- 0039_takim_soru_ozeti.sql
-- ===========================================================================

-- Takım oyunları (halat, kule, kale) için soru bazında takım sayımı ve hocayla yarış kuralı.
-- 1) takim_soru_ozeti: perdedeki turun her sorusu için her takımın doğru ve yanlış sayısı (cevap vermeyen = üye - doğru - yanlış).
-- 2) hoca_yaris_goster: hoca cevap vermediyse soru kaybedilmiş sayılır; sınıf puanı için doğru oranı en az %60 olmalı.

create function public.takim_soru_ozeti(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sayi   integer;
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select coalesce((select a.sayi from public.takim_ayar a where a.session_id = p_session), 0) into v_sayi;
  select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur into v_lesson, v_aktif, v_durum, v_tur from public.sessions s where s.id = p_session;
  return (
    with sorular as (
      select st.id,
             row_number() over (order by st.sira, st.id)::integer as n,
             ((st.id is distinct from v_aktif or v_durum = 'sonuc')
              and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)) as acildi
      from public.lesson_steps st
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    ),
    takimlar as (
      select g.takim,
             (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = g.takim)::integer as uye
      from generate_series(1, v_sayi) as g(takim)
    )
    select jsonb_build_object(
      'sayi', v_sayi,
      'sorular', coalesce((select jsonb_agg(jsonb_build_object('adim', x.id, 'sira', x.n, 'acildi', x.acildi) order by x.n) from sorular x), '[]'::jsonb),
      'takimlar', coalesce((
        select jsonb_agg(jsonb_build_object(
          'takim', t.takim,
          'uye', t.uye,
          'sorular', (
            select jsonb_agg(jsonb_build_object(
              'dogru', case when x.acildi then (
                  select count(*) from public.responses r
                  join public.takim_uyeleri u on u.session_id = r.session_id and u.cihaz_id = r.cihaz_id
                  where r.session_id = p_session and r.step_id = x.id and u.takim = t.takim and r.dogru)::integer else 0 end,
              'yanlis', case when x.acildi then (
                  select count(*) from public.responses r
                  join public.takim_uyeleri u on u.session_id = r.session_id and u.cihaz_id = r.cihaz_id
                  where r.session_id = p_session and r.step_id = x.id and u.takim = t.takim and not r.dogru)::integer else 0 end
            ) order by x.n)
            from sorular x)
        ) order by t.takim)
        from takimlar t
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.takim_soru_ozeti(uuid, text) from public;
grant execute on function public.takim_soru_ozeti(uuid, text) to anon, authenticated;

-- Hocayla yarış: geçilmiş ya da sonucu açılmış her soru sayılır; hoca cevap vermediyse kaybeder; sınıf doğru oranı en az %60 ise sınıf kazanır.
create or replace function public.hoca_yaris_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur into v_lesson, v_aktif, v_durum, v_tur from public.sessions s where s.id = p_session;
  return (
    select jsonb_build_object(
      'acik', coalesce((select y.acik from public.hoca_yaris y where y.session_id = p_session), false),
      'hoca', coalesce(sum(case when t.hoca_dogru then 1 else 0 end), 0),
      'sinif', coalesce(sum(case when t.sinif_orani >= 60 then 1 else 0 end), 0),
      'soru', count(*),
      'cevapladi', exists (select 1 from public.hoca_cevaplari c where c.session_id = p_session and c.step_id = v_aktif),
      'son', (
        select jsonb_build_object('hoca_dogru', x.hoca_dogru, 'sinif_orani', x.sinif_orani)
        from (
          select coalesce(c.secim = q.dogru, false) as hoca_dogru,
                 (select round(100.0 * count(*) filter (where r.dogru) / nullif(count(*), 0))::integer
                    from public.responses r where r.session_id = p_session and r.step_id = st.id) as sinif_orani
          from public.lesson_steps st
          join public.questions q on q.id = st.question_id
          left join public.hoca_cevaplari c on c.session_id = p_session and c.step_id = st.id
          where st.id = v_aktif and v_durum = 'sonuc'
        ) x
      )
    )
    from (
      select coalesce(c.secim = q.dogru, false) as hoca_dogru,
             (select round(100.0 * count(*) filter (where r.dogru) / nullif(count(*), 0))::integer
                from public.responses r where r.session_id = p_session and r.step_id = st.id) as sinif_orani
      from public.lesson_steps st
      join public.questions q on q.id = st.question_id
      left join public.hoca_cevaplari c on c.session_id = p_session and c.step_id = st.id
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id is not distinct from v_tur
        and (st.id is distinct from v_aktif or v_durum = 'sonuc')
        and (c.step_id is not null or exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id))
    ) t
  );
end;
$$;

-- ===========================================================================
-- 0040_kumanda_soru_sayisi.sql
-- ===========================================================================

-- 0040: Kumanda isteğinde soru sayısı
--
-- Telefondan Zapoot ya da quiz başlatılırken kaç soru oynanacağı da gönderilir (adet, 5-100, varsayılan 20).
-- Sahne, pakette bu kadar soruyu karışık çeker. Öteki kurallar 0035 ile aynıdır.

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
  if v_mod not in ('oneri', '', 'takim', 'halat', 'hoca', 'zombi', 'roket', 'ejderha', 'arena', 'kule', 'kale', 'merdiven') then
    return jsonb_build_object('hata', 'istek_gecersiz');
  end if;
  v_sure := least(240, greatest(1, coalesce((p_istek ->> 'sure')::integer, 10)));
  v_adet := least(100, greatest(5, coalesce((p_istek ->> 'adet')::integer, 20)));

  update public.sessions
     set kumanda_istek = jsonb_build_object('tur', v_tur, 'paket', v_paket, 'mod', v_mod, 'sure', v_sure, 'adet', v_adet,
                                            't', floor(extract(epoch from clock_timestamp()) * 1000)::bigint)
   where id = p_session and bitti is null;
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ===========================================================================
-- 0041_takim_oyuncu_sonuclari.sql
-- ===========================================================================

-- 0041: Kale hücre haritası için oyuncu bazında takım ve soru sonuçları
--
-- takim_oyuncu_sonuclari: perdedeki turun soruları için takımdaki her oyuncunun sonucu (1 doğru, 0 yanlış, -1 cevapsız, null açılmamış).
-- Yalnızca okur; perde (anahtarsız hoca) ya da kumanda (anahtarla) çağırır (ozel.sinif_yetki).

create function public.takim_oyuncu_sonuclari(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sayi   integer;
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select coalesce((select a.sayi from public.takim_ayar a where a.session_id = p_session), 0) into v_sayi;
  select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur into v_lesson, v_aktif, v_durum, v_tur from public.sessions s where s.id = p_session;
  return (
    with sorular as (
      select st.id,
             row_number() over (order by st.sira, st.id)::integer as n,
             ((st.id is distinct from v_aktif or v_durum = 'sonuc')
              and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)) as acildi
      from public.lesson_steps st
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    )
    select jsonb_build_object(
      'sayi', v_sayi,
      'sorular', coalesce((select jsonb_agg(jsonb_build_object('adim', x.id, 'sira', x.n, 'acildi', x.acildi) order by x.n) from sorular x), '[]'::jsonb),
      'oyuncular', coalesce((
        select jsonb_agg(jsonb_build_object(
          'ad', coalesce(ozel.oyuncu_adi(p_session, u.cihaz_id), 'Öğrenci'),
          'takim', u.takim,
          'sonuc', (
            select jsonb_agg(
              case when not x.acildi then null
                   when r.dogru is null then -1
                   when r.dogru then 1
                   else 0 end
              order by x.n)
            from sorular x
            left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = u.cihaz_id
          )
        ) order by u.takim, u.cihaz_id)
        from (select * from public.takim_uyeleri m where m.session_id = p_session and m.takim <= v_sayi order by m.takim, m.cihaz_id limit 250) u
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.takim_oyuncu_sonuclari(uuid, text) from public;
grant execute on function public.takim_oyuncu_sonuclari(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0042_soru_jokerleri.sql
-- ===========================================================================

-- 0042: Bilgi merdiveni jokerleri (yarı yarıya, seyirci, +15 saniye)
--
-- Hoca, açık soruda joker kullanır (perdeden ya da kumandadan):
-- * yarim: telefonlarda 2 yanlış şık silinir (ders_durumu 'elenen' alanı);
-- * sure: sorunun süresi 15 saniye uzar (soru_basladi 15 sn ileri alınır; telefon, perde ve cevap_ver aynı başlangıcı kullanır);
-- * seyirci: o ana kadar ilk 10 saniyede gelen cevapların şık dağılımı perdede gösterilir.
-- Her joker, bir oyun turunda (aktif_tur ya da akış) en çok bir kez kullanılır.

create table public.soru_jokerleri (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  step_id     uuid not null references public.lesson_steps (id) on delete cascade,
  tur         text not null check (tur in ('yarim', 'sure', 'seyirci')),
  veri        jsonb not null default '{}'::jsonb,
  zaman       timestamptz not null default now(),
  primary key (session_id, step_id, tur)
);
alter table public.soru_jokerleri enable row level security;
create policy "hoca jokerleri gorur" on public.soru_jokerleri
  for select to authenticated using (public.oturum_benim(session_id));
grant select on public.soru_jokerleri to authenticated;


-- ozel.durum: elenen alanı yarı yarıya jokerini içerir (0033 sürümünden türetilmiştir)
create or replace function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''),
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
        'gorsel', case when s.telefon_modu and a.tur = 'slayt' and p.gorseller_hazir
          then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'elenen', (select j.veri -> 'elenen' from public.soru_jokerleri j where j.session_id = s.id and j.step_id = a.id and j.tur = 'yarim'),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      )
      when a.tur in ('fikir', 'oylama', 'video') then ozel.etkinlik(s.id, a.id)
      else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

-- Jokerin kullanımı: hoca (perde anahtarsız) ya da kumanda (anahtarla). Yalnızca cevap alınan soruda, tur başına bir kez.
create function public.joker_kullan(p_session uuid, p_anahtar text, p_tur text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  s        record;
  v_secenek text[];
  v_dogru  integer;
  v_veri   jsonb := '{}'::jsonb;
  v_ilk    integer[];
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if p_tur is null or p_tur not in ('yarim', 'sure', 'seyirci') then
    return jsonb_build_object('hata', 'joker_gecersiz');
  end if;
  select se.aktif_adim, se.soru_durum, se.soru_basladi, se.lesson_id, se.aktif_tur, se.bitti, q.id as soru, q.dogru
    into s
  from public.sessions se
  join public.lesson_steps st on st.id = se.aktif_adim and st.tur = 'soru'
  join public.questions q on q.id = st.question_id
  where se.id = p_session;
  if not found or s.bitti is not null or s.soru_durum is distinct from 'acik' then
    return jsonb_build_object('hata', 'soru_acik_degil');
  end if;
  -- Aynı turda aynı joker ikinci kez kullanılamaz
  if exists (
    select 1 from public.soru_jokerleri j
    join public.lesson_steps st on st.id = j.step_id
    where j.session_id = p_session and j.tur = p_tur and st.lesson_id = s.lesson_id and st.tur_id is not distinct from s.aktif_tur
  ) then
    return jsonb_build_object('hata', 'kullanildi');
  end if;

  v_secenek := ozel.secenekler(p_session, s.soru);
  if p_tur = 'yarim' then
    v_dogru := array_position(v_secenek, s.dogru);
    select array_agg(i - 1 order by i) into v_ilk
    from (select i from generate_series(1, cardinality(v_secenek)) i where i <> v_dogru order by md5(p_session::text || s.aktif_adim::text || i::text) limit 2) x;
    v_veri := jsonb_build_object('elenen', to_jsonb(coalesce(v_ilk, '{}'::integer[])));
  elsif p_tur = 'sure' then
    update public.sessions set soru_basladi = soru_basladi + interval '15 seconds' where id = p_session;
    v_veri := jsonb_build_object('saniye', 15);
  else
    v_veri := jsonb_build_object('dagilim', (
      select jsonb_agg((select count(*) from public.responses r
                        where r.session_id = p_session and r.step_id = s.aktif_adim and r.secim = i - 1
                          and r.zaman <= s.soru_basladi + interval '10 seconds') order by i)
      from generate_series(1, cardinality(v_secenek)) as i));
  end if;

  insert into public.soru_jokerleri (session_id, step_id, tur, veri) values (p_session, s.aktif_adim, p_tur, v_veri);
  -- Telefonlar yeni durumu hemen alsın (ozel.durum_yayinla yalnızca adım değişiminde çalışır)
  begin
    perform realtime.send(ozel.durum(p_session), 'durum', 'oturum:' || p_session::text, false);
  exception when others then
    null;
  end;
  return jsonb_build_object('durum', 'tamam', 'tur', p_tur, 'veri', v_veri);
end;
$$;

-- Perde ve kumanda için: bu turda kullanılan jokerler ve şu anki sorudaki etkileri
create function public.joker_durumu(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_adim   uuid;
  v_lesson uuid;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.aktif_adim, s.lesson_id, s.aktif_tur into v_adim, v_lesson, v_tur from public.sessions s where s.id = p_session;
  return jsonb_build_object(
    'kullanilan', coalesce((
      select jsonb_agg(distinct j.tur)
      from public.soru_jokerleri j join public.lesson_steps st on st.id = j.step_id
      where j.session_id = p_session and st.lesson_id = v_lesson and st.tur_id is not distinct from v_tur), '[]'::jsonb),
    'bu_soru', coalesce((
      select jsonb_object_agg(j.tur, j.veri)
      from public.soru_jokerleri j where j.session_id = p_session and j.step_id = v_adim), '{}'::jsonb)
  );
end;
$$;

revoke all on function public.joker_kullan(uuid, text, text) from public;
revoke all on function public.joker_durumu(uuid, text) from public;
grant execute on function public.joker_kullan(uuid, text, text) to anon, authenticated;
grant execute on function public.joker_durumu(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0043_kumanda_orman.sql
-- ===========================================================================

-- 0043: Kumandadan Orman'dan eve dönüş oyun modu
--
-- Yeni oyun modu 'orman' kumanda isteğinde kabul edilir; öteki kurallar 0040 ile aynıdır.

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
  if v_mod not in ('oneri', '', 'takim', 'halat', 'hoca', 'zombi', 'roket', 'ejderha', 'arena', 'kule', 'kale', 'merdiven', 'orman') then
    return jsonb_build_object('hata', 'istek_gecersiz');
  end if;
  v_sure := least(240, greatest(1, coalesce((p_istek ->> 'sure')::integer, 10)));
  v_adet := least(100, greatest(5, coalesce((p_istek ->> 'adet')::integer, 20)));

  update public.sessions
     set kumanda_istek = jsonb_build_object('tur', v_tur, 'paket', v_paket, 'mod', v_mod, 'sure', v_sure, 'adet', v_adet,
                                            't', floor(extract(epoch from clock_timestamp()) * 1000)::bigint)
   where id = p_session and bitti is null;
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ===========================================================================
-- 0044_hizli_cevap.sql
-- ===========================================================================

-- 0044: Oyuncu başına hızlı doğru ve "cevap verdi" bilgisi
--
-- zombi_goster her oyuncu için iki alan daha döndürür (eski alanlar aynen durur):
-- * hizli: soru sırasıyla 1 (doğru ve sürenin ilk üçte birinde cevaplandı) ya da 0;
-- * cevapladi: açık soruda bu oyuncu cevap verdi mi (doğruluğu sızdırmaz).

create or replace function public.zombi_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur into v_lesson, v_aktif, v_durum, v_tur from public.sessions s where s.id = p_session;
  return (
    with sorular as (
      select st.id, q.sure_sn,
             row_number() over (order by st.sira, st.id)::integer as n,
             ((st.id is distinct from v_aktif or v_durum = 'sonuc')
              and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)) as acildi
      from public.lesson_steps st
      join public.questions q on q.id = st.question_id
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    ),
    cihazlar as (
      select a.cihaz_id as cihaz from public.attendance a where a.session_id = p_session and a.cihaz_id is not null
      union
      select r.cihaz_id from public.responses r where r.session_id = p_session and r.step_id in (select x.id from sorular x)
    ),
    oyuncular as (
      select c.cihaz from cihazlar c order by c.cihaz limit 250
    )
    select jsonb_build_object(
      'sorular', coalesce((select jsonb_agg(jsonb_build_object('adim', x.id, 'sira', x.n, 'acildi', x.acildi) order by x.n) from sorular x), '[]'::jsonb),
      'oyuncular', coalesce((
        select jsonb_agg(jsonb_build_object(
          'ad', coalesce(ozel.oyuncu_adi(p_session, o.cihaz), 'Öğrenci'),
          'sonuc', (
            select jsonb_agg(
              case when not x.acildi then null
                   when r.dogru is null then -1
                   when r.dogru then 1
                   else 0 end
              order by x.n)
            from sorular x
            left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = o.cihaz
          ),
          'hizli', (
            select jsonb_agg(case when x.acildi and r.dogru and r.sure_ms <= x.sure_sn * 1000 / 3 then 1 else 0 end order by x.n)
            from sorular x
            left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = o.cihaz
          ),
          'cevapladi', (v_durum = 'acik' and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = v_aktif and r.cihaz_id = o.cihaz))
        ))
        from oyuncular o
      ), '[]'::jsonb)
    )
  );
end;
$$;

-- ===========================================================================
-- 0045_ekran_goruntusu_kumanda_notu.sql
-- ===========================================================================

-- 0045: Ekran görüntüsü düğmesini hoca kapatabilsin; kumandadan not yazma
--
-- * sessions.ekran_goruntusu (varsayılan açık): kapalıysa öğrenci telefonunda "Ekran görüntüsü" düğmesi görünmez (ders_durumu bu alanı verir).
-- * kumanda_not_ekle: telefon kumandası (anahtarla) şubenin not defterine yeni bir not ekler; not oturumun hocasına yazılır.

alter table public.sessions add column ekran_goruntusu boolean not null default true;

create or replace function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''),
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'ekran_goruntusu', s.ekran_goruntusu,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
        'gorsel', case when s.telefon_modu and a.tur = 'slayt' and p.gorseller_hazir
          then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'elenen', (select j.veri -> 'elenen' from public.soru_jokerleri j where j.session_id = s.id and j.step_id = a.id and j.tur = 'yarim'),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      )
      when a.tur in ('fikir', 'oylama', 'video') then ozel.etkinlik(s.id, a.id)
      else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

create function public.kumanda_not_ekle(p_session uuid, p_anahtar text, p_metin text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_metin text := btrim(coalesce(p_metin, ''));
  v_id    uuid;
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if length(v_metin) < 1 then
    return jsonb_build_object('hata', 'metin_bos');
  end if;
  insert into public.notlar (teacher_id, course_id, metin)
  select c.teacher_id, c.id, left(v_metin, 20000)
  from public.sessions s join public.courses c on c.id = s.course_id
  where s.id = p_session
  returning id into v_id;
  if v_id is null then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  return jsonb_build_object('durum', 'tamam', 'id', v_id);
end;
$$;

revoke all on function public.kumanda_not_ekle(uuid, text, text) from public;
grant execute on function public.kumanda_not_ekle(uuid, text, text) to anon, authenticated;

-- ===========================================================================
-- 0046_takim_on.sql
-- ===========================================================================

-- 0046: Takım sayısı en çok 10
--
-- Takım yarışması ve takımlı oyunlar (halat hariç, o hep 2 takım) 2 ile 10 arası takımla oynanabilir.
-- Kısıtlar ve takim_ayarla genişletildi; öğrenci tarafı (takim_sec) takım numarasını ayarlanan sayıya göre denetler.

alter table public.takim_ayar drop constraint if exists takim_ayar_sayi_check;
alter table public.takim_ayar add constraint takim_ayar_sayi_check check (sayi = 0 or sayi between 2 and 10);
alter table public.takim_uyeleri drop constraint if exists takim_uyeleri_takim_check;
alter table public.takim_uyeleri add constraint takim_uyeleri_takim_check check (takim between 1 and 10);
alter table public.oyun_turlari drop constraint if exists oyun_turlari_grup_check;
alter table public.oyun_turlari add constraint oyun_turlari_grup_check check (grup is null or grup between 2 and 10);

create or replace function public.takim_ayarla(p_session uuid, p_anahtar text, p_sayi integer)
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
  if p_sayi is null or not (p_sayi = 0 or p_sayi between 2 and 10) then
    return jsonb_build_object('hata', 'sayi_gecersiz');
  end if;
  insert into public.takim_ayar (session_id, sayi) values (p_session, p_sayi)
  on conflict (session_id) do update set sayi = excluded.sayi;
  delete from public.takim_uyeleri where session_id = p_session and (p_sayi = 0 or takim > p_sayi);
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- ===========================================================================
-- 0047_test_botu.sql
-- ===========================================================================

-- 0047: Test botu için doğru cevap sorgusu
--
-- scripts/bot.mjs gerçek ders yolundan sanal öğrencilerle cevap verir ve ayarlanan başarı oranına uymak için doğru şıkkı bilmelidir.
-- Bu işlev doğru şıkkı YALNIZCA dersin adı "TEST-BOT" ile başlayan bir şubede, soru açıkken döndürür.
-- Gerçek derslerde her zaman { hata: 'test_dersi_degil' } döner; öğrenciye hiçbir bilgi sızmaz.

create function public.test_dogru_index(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not exists (
      select 1 from public.sessions s join public.courses c on c.id = s.course_id
      where s.id = p_session and s.bitti is null and c.ad like 'TEST-BOT%'
    ) then jsonb_build_object('hata', 'test_dersi_degil')
    else coalesce((
      select jsonb_build_object('adim', st.id, 'dogru_index', array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1)
      from public.sessions s
      join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
      join public.questions q on q.id = st.question_id
      where s.id = p_session and s.soru_durum = 'acik'
    ), jsonb_build_object('hata', 'soru_acik_degil'))
  end;
$$;

revoke all on function public.test_dogru_index(uuid) from public;
grant execute on function public.test_dogru_index(uuid) to anon, authenticated;

-- ===========================================================================
-- 0048_tur_sirasi.sql
-- ===========================================================================

-- 0048: Soru sırası ve toplamı yalnızca etkin oyun turunun adımlarını saysın
--
-- Aynı gizli ⚡ akışta her oyun turu yeni adım satırları ekler; eski turların adımları silinmez. ders_durumu "Soru 11 / 20" gibi
-- eski turları da sayıyordu (ikinci oyunda 1/10 yerine 11/20). Sıra ve toplam artık etkin adımla aynı tura ait adımlardan hesaplanır;
-- normal ders akışında (tur_id boş) davranış aynen kalır.

create or replace function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''),
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'ekran_goruntusu', s.ekran_goruntusu,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
        'gorsel', case when s.telefon_modu and a.tur = 'slayt' and p.gorseller_hazir
          then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'elenen', (select j.veri -> 'elenen' from public.soru_jokerleri j where j.session_id = s.id and j.step_id = a.id and j.tur = 'yarim'),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      )
      when a.tur in ('fikir', 'oylama', 'video') then ozel.etkinlik(s.id, a.id)
      else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
          -- Oyun turlarında sıra ve toplam yalnızca etkin turun adımlarını sayar (eski turların adımları saymaz)
          and st.tur_id is not distinct from (select x.tur_id from public.lesson_steps x where x.id = s.aktif_adim)
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

-- ===========================================================================
-- 0049_final_turu.sql
-- ===========================================================================

-- 0049: Final turu: oyun turunun son 3 sorusunda puan x2
--
-- Geride kalana geri dönüş şansı: Zapoot ve oyun turlarında (en az 6 soruluk tur) son 3 soruda doğru cevabın puanı iki katı olur.
-- * ozel.final_turu(adim): bu adım, kendi turunun son 3 sorusundan biri mi (turu olmayan normal ders soruları hiçbir zaman değil).
-- * responses.puan üst sınırı 2000'e çıkar (tek soru en çok 2000).
-- * cevap_ver: final turunda doğru cevap puanı x2 (yanlış 0 kalır).
-- * ozel.durum: adim.final_turu alanı; perde "FİNAL TURU x2" duyurur, telefon etiket gösterir.

-- Final turunda tek soru 2000 puana çıkabilir
alter table public.responses drop constraint if exists responses_puan_check;
alter table public.responses add constraint responses_puan_check check (puan between 0 and 2000);

create function ozel.final_turu(p_adim uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    with t as (
      select st.id, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
      from public.lesson_steps st
      where st.tur_id = (select x.tur_id from public.lesson_steps x where x.id = p_adim)
    )
    select t.toplam >= 6 and t.no > t.toplam - 3 from t where t.id = p_adim
  ), false);
$$;

revoke all on function ozel.final_turu(uuid) from public;

create or replace function public.cevap_ver(p_session uuid, p_cihaz text, p_secim integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r          record;
  v_ms       integer;
  v_secenek  text[];
  v_dogru    boolean;
  v_puan     integer;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;

  select s.aktif_adim, s.soru_durum, s.soru_basladi, s.bitti, q.id as soru, q.dogru, q.sure_sn
    into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.questions q on q.id = st.question_id
  where s.id = p_session;

  if not found then
    return jsonb_build_object('hata', 'soru_yok');
  end if;
  v_ms := floor(extract(epoch from (clock_timestamp() - r.soru_basladi)) * 1000)::integer;
  -- Ağ gecikmesi için 1,5 saniye pay
  if r.bitti is not null or r.soru_durum is distinct from 'acik' or v_ms > r.sure_sn * 1000 + 1500 then
    return jsonb_build_object('hata', 'sure_bitti');
  end if;
  if ozel.oyuncu_adi(p_session, p_cihaz) is null then
    return jsonb_build_object('hata', 'kimlik_yok');
  end if;

  v_secenek := ozel.secenekler(p_session, r.soru);
  if p_secim is null or p_secim < 0 or p_secim >= cardinality(v_secenek) then
    return jsonb_build_object('hata', 'secim_gecersiz');
  end if;

  v_dogru := v_secenek[p_secim + 1] = r.dogru;
  v_puan := case when v_dogru
    then 1000 - round(500.0 * least(greatest(v_ms, 0), r.sure_sn * 1000) / (r.sure_sn * 1000))::integer
    else 0 end;
  -- Final turu: oyun turunun son 3 sorusunda (tur en az 6 soruysa) doğru cevabın puanı iki katıdır
  if v_dogru and ozel.final_turu(r.aktif_adim) then
    v_puan := v_puan * 2;
  end if;

  insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
  values (p_session, r.aktif_adim, r.soru, p_cihaz, p_secim, v_dogru, v_puan, greatest(v_ms, 0))
  on conflict do nothing;
  if not found then
    return jsonb_build_object('hata', 'zaten_cevapladin');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

create or replace function ozel.durum(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''),
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'ekran_goruntusu', s.ekran_goruntusu,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'final_turu', (a.tur_id is not null and a.toplam >= 6 and a.no > a.toplam - 3),
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
        'gorsel', case when s.telefon_modu and a.tur = 'slayt' and p.gorseller_hazir
          then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'elenen', (select j.veri -> 'elenen' from public.soru_jokerleri j where j.session_id = s.id and j.step_id = a.id and j.tur = 'yarim'),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      )
      when a.tur in ('fikir', 'oylama', 'video') then ozel.etkinlik(s.id, a.id)
      else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
          -- Oyun turlarında sıra ve toplam yalnızca etkin turun adımlarını sayar (eski turların adımları saymaz)
          and st.tur_id is not distinct from (select x.tur_id from public.lesson_steps x where x.id = s.aktif_adim)
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

-- ===========================================================================
-- 0050_kumanda_zorluk.sql
-- ===========================================================================

-- 0050: Kumanda isteğine oyun zorluğu
--
-- Telefon kumandasından oyun başlatırken zorluk (kolay / orta / zor) seçilebilir; perde isteği alınca zorluğu oyunun başında uygular.
-- Başka bir değişiklik yok: kumanda_istek önceki tanımın aynısıdır, yalnızca `zorluk` alanını (varsayılan orta) taşır ve doğrular.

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
  if v_mod not in ('oneri', '', 'takim', 'halat', 'hoca', 'zombi', 'roket', 'ejderha', 'arena', 'kule', 'kale', 'merdiven', 'orman') then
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

-- ===========================================================================
-- 0051_etkinlikler.sql
-- ===========================================================================

-- 0051: Etkinlikler (derse bağlı olmayan, yoklamasız, kodla girilen Zapoot / Oyun / Quiz alanı)
--
-- Hoca anasayfadan Zapoot, Oyunlar ya da Quiz bölümüne girer; her bölümde kendi adlandırdığı etkinlik satırları vardır
-- (ad + soru paketi + oyun modu + soru sayısı + zorluk). Satıra tıklayınca yoklamasız bir oturum açılır, öğrenciler kodla girer.
-- * Her bölümün soru bankası gizli bir derse bağlıdır (ders adı "__etkinlik_zapoot" gibi; istemci ilk kullanımda açar).
-- * Bu tablo yalnızca etkinlik satırlarını tutar; oturumlar ve sonuçlar mevcut tablolarda kalır, şube yoklamasına yazılmaz.

create table public.etkinlikler (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references public.courses (id) on delete cascade,
  ad          text not null check (length(btrim(ad)) between 1 and 120),
  paket       text not null default '' check (length(paket) <= 200),
  mod         text not null default 'bireysel' check (length(mod) between 1 and 40),
  adet        smallint not null default 20 check (adet between 1 and 100),
  zorluk      text not null default 'orta' check (zorluk in ('kolay', 'orta', 'zor')),
  sira        integer not null default 0,
  olusturuldu timestamptz not null default now()
);
create index etkinlikler_ders_idx on public.etkinlikler (course_id, sira);
alter table public.etkinlikler enable row level security;

create policy "hoca kendi etkinliklerini yonetir" on public.etkinlikler
  for all to authenticated
  using (public.ders_benim(course_id))
  with check (public.ders_benim(course_id));

grant select, insert, update, delete on public.etkinlikler to authenticated;

-- ===========================================================================
-- 0052_etkinlik_arsiv_akis.sql
-- ===========================================================================

-- 0052: Etkinlik arşivi ve slaytlı (ders gibi işlenen) etkinlik
--
-- * etkinlikler.arsiv: silmeden saklamak için; arşivdeki etkinlikler listeden gizlenir, geri alınabilir.
-- * etkinlikler.akis_id: etkinliğe bir ders akışı (slayt, video, soru adımları) bağlanır; "Başlat" akışı yoklamasız oturum olarak açar.
--   Akış silinirse etkinlik satırı kalır, bağı boşalır.

alter table public.etkinlikler
  add column arsiv   boolean not null default false,
  add column akis_id uuid references public.lessons (id) on delete set null;

create index etkinlikler_akis_idx on public.etkinlikler (akis_id) where akis_id is not null;

-- ===========================================================================
-- 0053_numarayla_katil.sql
-- ===========================================================================

-- 0053: Derste kodla giren öğrenci numarasıyla kimliğini bildirir (yoklama yazılmaz)
--
-- Kullanıcı kararı (24 Kasım 2026): ders başladıktan sonra perdedeki ders koduyla giren öğrenci takma ad yerine
-- öğrenci numarasını girer; numara şube listesinden ad soyada çevrilir ve oyunlarda ilk adıyla görünür.
-- Kod sınıfta paylaşılabileceği için bu yol YOKLAMA YAZMAZ (yoklama yalnızca karekodla).
-- * Numara oturumun şubesinin listesinde olmalı (misafir öğrenciler dahil, şubeye eklenmiş her kayıt).
-- * Görünen ad ilk addır ("Ahmet Can Yılmaz" -> "Ahmet Can"); aynı oturumda bu ad alınmışsa soyadın baş harfi eklenir.
--   Aynı numarayı başka cihaz kullanıyorsa 'numara_kullanildi' döner.
-- * Ders dışı etkinliklerde (gizli __etkinlik_* dersleri) liste olmadığı için kullanılmaz; orada yalnızca takma ad vardır.

alter table public.session_players add column ogrenci_id uuid references public.students (id) on delete cascade;

create function public.numarayla_katil(p_session uuid, p_cihaz text, p_numara text)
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
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if v_no !~ '^[0-9A-Za-z]{1,20}$' then
    return jsonb_build_object('hata', 'numara_gecersiz');
  end if;
  select s.course_id into v_ders from public.sessions s where s.id = p_session and s.bitti is null;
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
  v_ad := left(v_ilk, 24);
  begin
    insert into public.session_players (session_id, cihaz_id, takma_ad, ogrenci_id) values (p_session, p_cihaz, v_ad, v_ogr.id)
    on conflict (session_id, cihaz_id) do update set takma_ad = excluded.takma_ad, ogrenci_id = excluded.ogrenci_id;
  exception when unique_violation then
    v_ad := left(v_ilk || ' ' || left(v_soyad, 1) || '.', 24);
    begin
      insert into public.session_players (session_id, cihaz_id, takma_ad, ogrenci_id) values (p_session, p_cihaz, v_ad, v_ogr.id)
      on conflict (session_id, cihaz_id) do update set takma_ad = excluded.takma_ad, ogrenci_id = excluded.ogrenci_id;
    exception when unique_violation then
      return jsonb_build_object('hata', 'numara_kullanildi');
    end;
  end;
  return jsonb_build_object('durum', 'tamam', 'ad', v_ad);
end;
$$;

revoke all on function public.numarayla_katil(uuid, text, text) from public;
grant execute on function public.numarayla_katil(uuid, text, text) to anon, authenticated;

-- ===========================================================================
-- 0054_buradayim.sql
-- ===========================================================================

-- 0054: "Hâlâ buradayım" ders ortası doğrulaması (isteğe bağlı, varsayılan kapalı)
--
-- Hoca ⋯ menüsünden tek dokunuşla öğrencilere 20 saniyelik bir pencere açar; telefonunda "Buradayım"a basan, yoklaması olan
-- öğrencinin kaydına doğrulama saati yazılır. Basmayanın yoklaması DEĞİŞMEZ; yalnızca raporda ayrı sütun olarak görünür.
-- * sessions.burada_istek: son pencerenin açıldığı an.
-- * attendance.ara_dogrulama: öğrencinin son doğrulama anı (boş: doğrulamadı).
-- * Pencere 20 saniyedir; ağ gecikmesi için sunucu 5 saniye pay tanır.

alter table public.sessions   add column burada_istek  timestamptz;
alter table public.attendance add column ara_dogrulama timestamptz;

create function public.burada_ac(p_session uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.oturum_benim(p_session) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  update public.sessions set burada_istek = clock_timestamp() where id = p_session and bitti is null;
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  return jsonb_build_object('durum', 'tamam', 'sure_sn', 20);
end;
$$;

create function public.buradayim(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_istek timestamptz;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select s.burada_istek into v_istek from public.sessions s where s.id = p_session and s.bitti is null;
  if v_istek is null or clock_timestamp() > v_istek + interval '25 seconds' then
    return jsonb_build_object('hata', 'sure_doldu');
  end if;
  update public.attendance set ara_dogrulama = clock_timestamp() where session_id = p_session and cihaz_id = p_cihaz;
  if not found then
    return jsonb_build_object('hata', 'yoklama_yok');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function public.burada_ac(uuid)        from public, anon;
revoke all on function public.buradayim(uuid, text)  from public;
grant execute on function public.burada_ac(uuid)       to authenticated;
grant execute on function public.buradayim(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0055_hedef_oyunu.sql
-- ===========================================================================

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

-- ===========================================================================
-- 0056_hedef_duzeltme.sql
-- ===========================================================================

-- 0056: Hedefi Vur düzeltmesi: zor soru çarpanı doğru alandan okunur; öğrenci kendi atış sonucunu görebilir
--
-- * 0055 zorluğu ek.easiness alanından okuyordu; soru bankasında alan ek.zorluk ('kolay' / 'orta' / 'zor') olduğu için
--   1,5 çarpanı hiç uygulanmıyordu.
-- * hedef_benim(): telefon, turdaki kendi atış puanını ve sırasını görür (yalnızca kendi cihazı).

create or replace function public.hedef_baslat(p_session uuid, p_cihaz text)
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
  select st.id as adim, t.mod, t.teselli, coalesce(lower(q.ek ->> 'zorluk') = 'zor', false) as zor, s.soru_durum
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

create function public.hedef_benim(p_session uuid, p_cihaz text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with tur as (
    select t.id from public.sessions s join public.oyun_turlari t on t.id = s.aktif_tur
    where s.id = p_session and t.mod in ('okculuk', 'dart')
  ), g as (
    select a.cihaz_id, sum(a.puan)::integer as puan, count(*)::integer as atis, count(*) filter (where a.halka >= 10)::integer as onluk
    from public.hedef_atislari a
    join public.lesson_steps st on st.id = a.step_id and st.tur_id = (select id from tur)
    where a.session_id = p_session and a.atildi is not null
    group by a.cihaz_id
  ), s as (
    select g.*, rank() over (order by puan desc, onluk desc) as sira, count(*) over () as oyuncu from g
  )
  select case when not exists (select 1 from tur) then jsonb_build_object('hata', 'oyun_degil')
    else coalesce((select jsonb_build_object('puan', puan, 'atis', atis, 'onluk', onluk, 'sira', sira, 'oyuncu', oyuncu) from s where cihaz_id = p_cihaz),
                  jsonb_build_object('puan', 0, 'atis', 0, 'onluk', 0, 'sira', null, 'oyuncu', (select count(*) from g))) end
$$;

revoke all on function public.hedef_benim(uuid, text) from public;
grant execute on function public.hedef_benim(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0057_iki_mod.sql
-- ===========================================================================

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

-- ===========================================================================
-- 0058_ogrenci_enerjisi.sql
-- ===========================================================================

-- 0058: Öğrenci telefonda kendi enerjisini ve takımının toplamını görür
--
-- Enerji istemcide tek formülle (enerjiHesapla) hesaplanır; bu fonksiyon yalnızca gereken sonuç dizilerini verir:
-- çağıran cihazın kendi dizisi ve takım arkadaşlarının ADSIZ dizileri (kimin ne yaptığı anlaşılmaz). Salt okunur.
-- Dizi: açılan her soru için 1 doğru, 0 yanlış, -1 cevapsız, null henüz açılmamış (zombi_goster ile aynı kural).

create function public.benim_enerjim(p_session uuid, p_cihaz text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with o as (
    select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur from public.sessions s
    where s.id = p_session and p_cihaz ~ '^[0-9A-Za-z-]{8,64}$'
  ),
  sorular as (
    select st.id, q.sure_sn,
           row_number() over (order by st.sira, st.id)::integer as n,
           ((st.id is distinct from o.aktif_adim or o.soru_durum = 'sonuc')
            and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)) as acildi
    from o
    join public.lesson_steps st on st.lesson_id = o.lesson_id and st.tur = 'soru' and st.tur_id is not distinct from o.aktif_tur
    join public.questions q on q.id = st.question_id
  ),
  benim as (
    select u.takim from public.takim_uyeleri u
    join public.takim_ayar a on a.session_id = u.session_id and u.takim <= a.sayi
    where u.session_id = p_session and u.cihaz_id = p_cihaz
  ),
  cihazlar as (
    select p_cihaz as cihaz
    union
    select u.cihaz_id from public.takim_uyeleri u where u.session_id = p_session and u.takim = (select takim from benim)
  ),
  diziler as (
    select c.cihaz,
      jsonb_build_object(
        'sonuc', coalesce((
          select jsonb_agg(case when not x.acildi then null when r.dogru is null then -1 when r.dogru then 1 else 0 end order by x.n)
          from sorular x
          left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = c.cihaz), '[]'::jsonb),
        'hizli', coalesce((
          select jsonb_agg(case when x.acildi and r.dogru and r.sure_ms <= x.sure_sn * 1000 / 3 then 1 else 0 end order by x.n)
          from sorular x
          left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = c.cihaz), '[]'::jsonb)
      ) as d
    from cihazlar c
    limit 250
  )
  select case when not exists (select 1 from o) then jsonb_build_object('hata', 'oturum_yok')
    else jsonb_build_object(
      'soru', (select count(*) from sorular where acildi),
      'ben', (select d from diziler where cihaz = p_cihaz),
      'takim', (select takim from benim),
      'uyeler', case when exists (select 1 from benim) then (select jsonb_agg(d order by cihaz) from diziler) end
    ) end
$$;

revoke all on function public.benim_enerjim(uuid, text) from public;
grant execute on function public.benim_enerjim(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0059_gec_gelen_ve_kayip.sql
-- ===========================================================================

-- 0059: Geç gelen en az kişili takıma yerleşir; derste yanlış numara yazanlar hocaya listelenir ("kim kayıp?")

-- Takımı olmayan öğrenciyi en az üyeli takıma (eşitlikte küçük numaraya) yerleştirir. Takımı olan dokunulmaz.
create function public.takim_otomatik(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sayi   integer;
  v_takim  integer;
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
  if ozel.sinif_adi(p_session, p_cihaz) is null then
    return jsonb_build_object('hata', 'katilmadin');
  end if;
  -- Aynı anda gelenler sırayla yerleşsin
  perform pg_advisory_xact_lock(hashtext('takim-oto:' || p_session::text));
  select u.takim into v_takim from public.takim_uyeleri u where u.session_id = p_session and u.cihaz_id = p_cihaz and u.takim <= v_sayi;
  if v_takim is not null then
    return jsonb_build_object('durum', 'tamam', 'takim', v_takim, 'yeni', false);
  end if;
  select n into v_takim
  from generate_series(1, v_sayi) n
  order by (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = n), n
  limit 1;
  insert into public.takim_uyeleri (session_id, cihaz_id, takim) values (p_session, p_cihaz, v_takim)
  on conflict (session_id, cihaz_id) do update set takim = excluded.takim;
  return jsonb_build_object('durum', 'tamam', 'takim', v_takim, 'yeni', true);
end;
$$;

-- Sınıf listesinde olmayan numarayla yapılan giriş denemeleri (cihaz başına sonuncusu)
create table public.giris_denemeleri (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  cihaz_id    text not null check (length(cihaz_id) between 8 and 64),
  numara      text not null check (length(numara) between 1 and 20),
  zaman       timestamptz not null default now(),
  primary key (session_id, cihaz_id)
);
alter table public.giris_denemeleri enable row level security;
create policy "hoca giris denemelerini yonetir" on public.giris_denemeleri
  for all to authenticated
  using (public.oturum_benim(session_id))
  with check (public.oturum_benim(session_id));
grant select, delete on public.giris_denemeleri to authenticated;

-- Telefon, "bu numara listede yok" yanıtını alınca çağırır. Yalnız açık ders oturumunda ve numara gerçekten listede yoksa yazar.
create function public.giris_denemesi_yaz(p_session uuid, p_cihaz text, p_numara text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_no   text := upper(regexp_replace(coalesce(p_numara, ''), '\s', '', 'g'));
  v_ders uuid;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' or v_no !~ '^[0-9A-Z]{1,20}$' then
    return;
  end if;
  select s.course_id into v_ders from public.sessions s where s.id = p_session and s.bitti is null and s.tur = 'ders';
  if v_ders is null or exists (select 1 from public.students st where st.course_id = v_ders and upper(st.ogrenci_no) = v_no) then
    return;
  end if;
  if (select count(*) from public.giris_denemeleri g where g.session_id = p_session) >= 200 then
    return;
  end if;
  insert into public.giris_denemeleri (session_id, cihaz_id, numara) values (p_session, p_cihaz, v_no)
  on conflict (session_id, cihaz_id) do update set numara = excluded.numara, zaman = now();
end;
$$;

revoke all on function public.takim_otomatik(uuid, text)               from public;
revoke all on function public.giris_denemesi_yaz(uuid, text, text)     from public;
grant execute on function public.takim_otomatik(uuid, text)           to anon, authenticated;
grant execute on function public.giris_denemesi_yaz(uuid, text, text) to anon, authenticated;

-- ===========================================================================
-- 0060_keskin_nisanci.sql
-- ===========================================================================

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

-- ===========================================================================
-- 0061_mahalle_kapismasi.sql
-- ===========================================================================

-- 0061: "Mahalle Kapışması" oyunu (2-3 takımlı çizgi film kapışması; kan yok, kimse elenmez)
--
-- Akış: sorunun sonucu açılınca doğru bilen öğrenci kavga_baslat() ile 8 saniyelik hamle aşamasını açar ve tek mesajla
-- (kavga_hamle) bir hareket (yumruk, tekme, salto) ve hedef takım seçer. Süre dolarsa telefon otomatik hamle yollar,
-- gücü yarımdır. Sunucu yalnız hakkı olanın, takımına göre ve süre içindeki hamlesini yazar; canlar ve kazanan bu
-- hamlelerden ortak kurallarla hesaplanır (src/lib/kavga.ts). Özet fonksiyonu ad içermez, telefonlar da okuyabilir.

create table public.kavga_hamleleri (
  session_id uuid not null references public.sessions (id) on delete cascade,
  step_id    uuid not null references public.lesson_steps (id) on delete cascade,
  cihaz_id   text not null check (length(cihaz_id) between 8 and 64),
  takim      smallint not null check (takim between 1 and 3),
  basladi    timestamptz not null default clock_timestamp(),
  teselli    boolean not null default false,
  hamle      text check (hamle in ('yumruk', 'tekme', 'salto')),
  hedef      smallint check (hedef between 1 and 3),
  otomatik   boolean not null default false,
  atildi     timestamptz,
  primary key (session_id, step_id, cihaz_id)
);
alter table public.kavga_hamleleri enable row level security;
create policy "hoca kavga hamlelerini gorur" on public.kavga_hamleleri for select to authenticated using (public.oturum_benim(session_id));
grant select on public.kavga_hamleleri to authenticated;

create function public.kavga_baslat(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r        record;
  v_dogru  boolean;
  v_takim  integer;
  v_sayi   integer;
  v_h      public.kavga_hamleleri;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select st.id as adim, t.mod, t.teselli, s.soru_durum into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.oyun_turlari t on t.id = s.aktif_tur
  where s.id = p_session and s.bitti is null;
  if not found or r.mod is distinct from 'kavga' then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  if r.soru_durum is distinct from 'sonuc' then
    return jsonb_build_object('hata', 'sonuc_bekleniyor');
  end if;
  select least(a.sayi, 3) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  select u.takim into v_takim from public.takim_uyeleri u where u.session_id = p_session and u.cihaz_id = p_cihaz;
  if v_takim is null or coalesce(v_sayi, 0) < 2 or v_takim > v_sayi then
    return jsonb_build_object('hata', 'takim_yok');
  end if;
  select * into v_h from public.kavga_hamleleri h where h.session_id = p_session and h.step_id = r.adim and h.cihaz_id = p_cihaz;
  if not found then
    select c.dogru into v_dogru from public.responses c where c.session_id = p_session and c.step_id = r.adim and c.cihaz_id = p_cihaz;
    if v_dogru is null then
      return jsonb_build_object('hata', 'cevap_yok');
    end if;
    if not v_dogru and not r.teselli then
      return jsonb_build_object('hata', 'hak_yok');
    end if;
    insert into public.kavga_hamleleri (session_id, step_id, cihaz_id, takim, teselli)
    values (p_session, r.adim, p_cihaz, v_takim, not v_dogru)
    on conflict (session_id, step_id, cihaz_id) do nothing;
    select * into v_h from public.kavga_hamleleri h where h.session_id = p_session and h.step_id = r.adim and h.cihaz_id = p_cihaz;
  end if;
  return jsonb_build_object(
    'adim', v_h.step_id, 'takim', v_h.takim, 'takim_sayisi', v_sayi, 'teselli', v_h.teselli,
    'gecen_ms', least(8000, floor(extract(epoch from clock_timestamp() - v_h.basladi) * 1000))::integer,
    'atildi', v_h.atildi is not null, 'hamle', v_h.hamle, 'hedef', v_h.hedef
  );
end;
$$;

create function public.kavga_hamle(p_session uuid, p_cihaz text, p_hamle text, p_hedef integer, p_otomatik boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_h     public.kavga_hamleleri;
  v_sayi  integer;
  v_gecen integer;
begin
  select h.* into v_h
  from public.kavga_hamleleri h
  join public.sessions s on s.id = h.session_id and s.aktif_adim = h.step_id and s.bitti is null
  where h.session_id = p_session and h.cihaz_id = p_cihaz
  for update of h;
  if not found then
    return jsonb_build_object('hata', 'hamle_yok');
  end if;
  if v_h.atildi is not null then
    return jsonb_build_object('hata', 'zaten_atildi', 'hamle', v_h.hamle, 'hedef', v_h.hedef);
  end if;
  select least(a.sayi, 3) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  if p_hamle is null or p_hamle not in ('yumruk', 'tekme', 'salto') or p_hedef is null or p_hedef < 1 or p_hedef > coalesce(v_sayi, 0) or p_hedef = v_h.takim then
    return jsonb_build_object('hata', 'hamle_gecersiz');
  end if;
  v_gecen := floor(extract(epoch from clock_timestamp() - v_h.basladi) * 1000)::integer;
  if v_gecen > 14000 then
    return jsonb_build_object('hata', 'sure_doldu');
  end if;
  update public.kavga_hamleleri h
     set hamle = p_hamle, hedef = p_hedef, atildi = clock_timestamp(),
         otomatik = coalesce(p_otomatik, false) or v_gecen > 10000
   where h.session_id = p_session and h.step_id = v_h.step_id and h.cihaz_id = p_cihaz
  returning h.* into v_h;
  return jsonb_build_object('durum', 'tamam', 'hamle', v_h.hamle, 'hedef', v_h.hedef, 'otomatik', v_h.otomatik);
end;
$$;

-- Turun soru soru özeti: takım başına üye ve doğru sayısı, hamle sayıları. Ad ve cihaz içermez.
create function public.kavga_goster(p_session uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tur    uuid;
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_sayi   integer;
begin
  select s.aktif_tur, s.lesson_id, s.aktif_adim, s.soru_durum into v_tur, v_lesson, v_aktif, v_durum
  from public.sessions s join public.oyun_turlari t on t.id = s.aktif_tur and t.mod = 'kavga'
  where s.id = p_session;
  if not found then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  select least(a.sayi, 3) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  return jsonb_build_object(
    'takim_sayisi', coalesce(v_sayi, 0),
    'uyeler', (select coalesce(jsonb_object_agg(g.takim, g.n), '{}'::jsonb)
               from (select u.takim, count(*)::integer as n from public.takim_uyeleri u where u.session_id = p_session group by u.takim) g),
    'bekleyen', (select count(*) from public.kavga_hamleleri h where h.session_id = p_session and h.step_id = v_aktif and h.atildi is null and h.basladi > clock_timestamp() - interval '14 seconds'),
    'sorular', coalesce((
      select jsonb_agg(jsonb_build_object(
        'adim', st.id,
        'dogru', (select coalesce(jsonb_object_agg(g.takim, g.n), '{}'::jsonb)
                  from (select u.takim, count(*)::integer as n from public.responses r
                        join public.takim_uyeleri u on u.session_id = r.session_id and u.cihaz_id = r.cihaz_id
                        where r.session_id = p_session and r.step_id = st.id and r.dogru group by u.takim) g),
        'hamleler', (select coalesce(jsonb_agg(jsonb_build_object('takim', g.takim, 'hamle', g.hamle, 'hedef', g.hedef, 'otomatik', g.otomatik, 'teselli', g.teselli, 'sayi', g.n) order by g.takim, g.hamle, g.hedef, g.otomatik, g.teselli), '[]'::jsonb)
                     from (select h.takim, h.hamle, h.hedef, h.otomatik, h.teselli, count(*)::integer as n from public.kavga_hamleleri h
                           where h.session_id = p_session and h.step_id = st.id and h.atildi is not null
                           group by h.takim, h.hamle, h.hedef, h.otomatik, h.teselli) g)
      ) order by st.sira, st.id)
      from public.lesson_steps st
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id = v_tur
        and (st.id is distinct from v_aktif or v_durum = 'sonuc')
        and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)
    ), '[]'::jsonb),
    'aktif', v_aktif
  );
end;
$$;

revoke all on function public.kavga_baslat(uuid, text)                          from public;
revoke all on function public.kavga_hamle(uuid, text, text, integer, boolean)   from public;
revoke all on function public.kavga_goster(uuid)                                from public;
grant execute on function public.kavga_baslat(uuid, text)                        to anon, authenticated;
grant execute on function public.kavga_hamle(uuid, text, text, integer, boolean) to anon, authenticated;
grant execute on function public.kavga_goster(uuid)                              to anon, authenticated;

-- Telefon kumandasından da başlatılabilir (0060 tanımının aynısı; yalnız oyun listesi genişledi)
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
  if v_mod not in ('oneri', '', 'takim', 'halat', 'hoca', 'zombi', 'roket', 'ejderha', 'arena', 'kule', 'kale', 'merdiven', 'orman', 'okculuk', 'dart', 'nisan', 'kavga') then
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

-- Etkinlik temizliği kapışma kayıtlarını da siler (0060 tanımı, iki satır eklendi)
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
  delete from public.kavga_hamleleri where session_id = any (v_oturumlar);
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

-- ===========================================================================
-- 0062_bitis_nedeni.sql
-- ===========================================================================

-- 0062: Oturumun neden bittiği
--
-- Canlıda bir kez sahne kendiliğinden kapandı; tekrarlarsa kimin bitirdiği görülebilsin diye bitiş nedeni yazılır.
-- 'hoca' (düğme ya da kumanda), 'yeni_etkinlik' (aynı şubede yeni oturum açılınca öncekinin kapanması),
-- 'sure' ve 'hata' (ileride süreyle ya da hatayla kapatan bir yol eklenirse). Neden belirtilmeden bitirilen oturum
-- 'hoca' sayılır; yeniden açılınca neden silinir. Kişisel veri yoktur.

alter table public.sessions add column bitis_nedeni text check (bitis_nedeni in ('hoca', 'yeni_etkinlik', 'sure', 'hata'));

create function ozel.bitis_nedeni_yaz()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.bitti is null then
    new.bitis_nedeni := null;
  elsif tg_op = 'UPDATE' and old.bitti is null then
    new.bitis_nedeni := coalesce(new.bitis_nedeni, 'hoca');
  elsif tg_op = 'UPDATE' then
    -- Bitmiş oturumun nedeni sonradan değişmez
    new.bitis_nedeni := old.bitis_nedeni;
  end if;
  return new;
end;
$$;
create trigger bitis_nedeni before insert or update on public.sessions
  for each row execute function ozel.bitis_nedeni_yaz();

-- ===========================================================================
-- 0063_rozetler.sql
-- ===========================================================================

-- 0063: Rozetler ve yoklama tur kaydı
--
-- Kullanıcı kararı (30 Kasım 2026, v0.77.7): sekiz bireysel rozet; yalnız bilgi ve katılım ödüllendirilir, rozet not
-- değildir. Rozetler sunucuda mevcut cevap, süre, takım ve "soru sor" kayıtlarından hesaplanır; istemci rozet söyleyemez.
-- "Tam yoklama" için yoklama satırına katılınan tur numaraları yazılır (kullanıcı onayı, aynı gün); yeni kişisel bilgi
-- yoktur. Etkinlikte rozet cihaz kimliğine bağlıdır ve etkinlik verisiyle 24 saatte silinir; derste kayıtlı öğrenciye
-- bağlanır ve kalır. Ad saklanmaz, okurken türetilir.
--
-- Kurallar:
--   ilk-dogru  oturumdaki ilk doğru cevap
--   seri       soru sırasında üst üste 5 doğru (cevaplanmayan soru seriyi bozar)
--   hizli      en az 3 doğru cevabı sorunun süresinin ilk %20'sinde
--   donus      bir yanlıştan hemen sonra üst üste 3 doğru
--   lider      takımında en çok doğrusu olan                  (en az 3 katılımcı ve 5 soru)
--   sessiz     takımında en çok doğrusu olup puan sıralamasında ilk 3 dışında kalan   (aynı şart)
--   soru       "Soru sor"u en çok kullanan, en az 2 kez       (aynı şart; yalnız oturum bitince)
--   yoklama    bütün yoklama turlarına katılan (elle yazılan kayıt tam sayılır)      (yalnız ders, oturum bitince)
-- Eşitlikte eşit olanların hepsi alır; bir kişi bir rozeti bir oturumda bir kez alır.

-- ---------------------------------------------------------------------------
-- Yoklama tur kaydı
alter table public.attendance add column turlar smallint[] not null default '{}';

create function ozel.yoklama_turu_yaz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_tur smallint;
begin
  if new.yontem in ('qr', 'kod') then
    select s.yoklama_turu into v_tur from public.sessions s where s.id = new.session_id;
    if coalesce(v_tur, 0) > 0 then
      new.turlar := array[v_tur];
    end if;
  end if;
  return new;
end;
$$;
create trigger yoklama_turu before insert on public.attendance
  for each row execute function ozel.yoklama_turu_yaz();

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
      -- 0063: aynı öğrencinin sonraki turdaki okutması tur listesine eklenir
      update public.attendance t set turlar = array(select distinct x from unnest(t.turlar || s.yoklama_turu::smallint) x order by 1)
      from public.sessions s
      where s.id = p_session and t.session_id = p_session and t.student_id = v_student;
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

-- ---------------------------------------------------------------------------
create table public.rozetler (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  kimlik      text not null check (length(kimlik) between 8 and 64),
  student_id  uuid references public.students (id) on delete cascade,
  rozet       text not null check (rozet in ('ilk-dogru', 'seri', 'hizli', 'donus', 'lider', 'sessiz', 'soru', 'yoklama')),
  kazanildi   timestamptz not null default now(),
  primary key (session_id, kimlik, rozet)
);
create index rozetler_ogrenci_idx on public.rozetler (student_id) where student_id is not null;
alter table public.rozetler enable row level security;
create policy "hoca rozetleri gorur" on public.rozetler
  for select to authenticated using (public.oturum_benim(session_id));
grant select on public.rozetler to authenticated;

-- Cihazın bu oturumda bağlı olduğu kayıtlı öğrenci (yoklaması ya da numarayla katılımı)
create function ozel.cihaz_ogrencisi(p_session uuid, p_cihaz text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select a.student_id from public.attendance a where a.session_id = p_session and a.cihaz_id = p_cihaz),
    (select p.ogrenci_id from public.session_players p where p.session_id = p_session and p.cihaz_id = p_cihaz)
  );
$$;

create function ozel.rozet_hesapla(p_session uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_tur    text;
  v_bitti  timestamptz;
  v_tura   integer;
  v_kisi   integer;
  v_soru   integer;
  v_n      integer;
  v_yeni   integer := 0;
begin
  select s.tur, s.bitti, s.yoklama_turu into v_tur, v_bitti, v_tura from public.sessions s where s.id = p_session;
  if v_tur is null then
    return 0;
  end if;
  perform pg_advisory_xact_lock(hashtext('rozet:' || p_session::text));
  select count(distinct r.cihaz_id), count(distinct r.step_id) into v_kisi, v_soru from public.responses r where r.session_id = p_session;

  with
  adimlar as (
    select r.step_id, row_number() over (order by min(r.zaman), r.step_id) as no
    from public.responses r where r.session_id = p_session group by r.step_id
  ),
  cevap as (
    select r.cihaz_id as c, a.no, r.dogru, r.zaman, r.sure_ms, q.sure_sn, r.puan
    from public.responses r
    join adimlar a on a.step_id = r.step_id
    join public.questions q on q.id = r.question_id
    where r.session_id = p_session
  ),
  -- Kişi başına bütün sorular: cevaplanmayan soru "doğru değil, yanlış da değil"
  dizi as (
    select k.c, a.no, coalesce(x.dogru, false) as dogru, x.dogru is false as yanlis
    from (select distinct c from cevap) k
    cross join adimlar a
    left join cevap x on x.c = k.c and x.no = a.no
  ),
  pencere as (
    select d.c, d.no,
           count(*) filter (where d.dogru) over son5 as dogru5,
           lag(d.yanlis, 3) over sirali as once_yanlis,
           count(*) filter (where d.dogru) over son3 as dogru3
    from dizi d
    window sirali as (partition by d.c order by d.no),
           son5 as (partition by d.c order by d.no rows between 4 preceding and current row),
           son3 as (partition by d.c order by d.no rows between 2 preceding and current row)
  ),
  kisi as (
    select c.c, count(*) filter (where c.dogru) as dogru, sum(c.puan) as puan from cevap c group by c.c
  ),
  sira as (
    select k.c, k.dogru, rank() over (order by k.puan desc) as sira from kisi k
  ),
  takim as (
    select t.cihaz_id as c, s.sira, s.dogru, max(s.dogru) over (partition by t.takim) as en
    from public.takim_uyeleri t join sira s on s.c = t.cihaz_id
    where t.session_id = p_session
  ),
  soran as (
    select k.c, count(*) as n
    from (
      select p.cihaz_id as c from public.session_players p where p.session_id = p_session
      union select a.cihaz_id from public.attendance a where a.session_id = p_session and a.cihaz_id is not null
      union select c.c from cevap c
    ) k
    join public.sinif_olaylari o on o.session_id = p_session and o.tur = 'soru' and o.kisi = ozel.katki_kisi(p_session, k.c)
    group by k.c
  ),
  hak as (
    select c.c, 'ilk-dogru'::text as rozet from cevap c where c.dogru and c.zaman = (select min(x.zaman) from cevap x where x.dogru)
    union select p.c, 'seri' from pencere p where p.dogru5 = 5
    union select c.c, 'hizli' from cevap c where c.dogru and c.sure_ms <= c.sure_sn * 200 group by c.c having count(*) >= 3
    union select p.c, 'donus' from pencere p where p.once_yanlis and p.dogru3 = 3
    union select t.c, 'lider' from takim t where v_kisi >= 3 and v_soru >= 5 and t.dogru = t.en and t.en > 0
    union select t.c, 'sessiz' from takim t where v_kisi >= 3 and v_soru >= 5 and t.dogru = t.en and t.en > 0 and t.sira > 3
    union select s.c, 'soru' from soran s where v_bitti is not null and v_kisi >= 3 and v_soru >= 5 and s.n >= 2 and s.n = (select max(x.n) from soran x)
  ),
  bagli as (
    select h.rozet,
           case when v_tur = 'etkinlik' then h.c else o.id::text end as kimlik,
           case when v_tur = 'etkinlik' then null else o.id end as student_id
    from hak h
    left join lateral (select ozel.cihaz_ogrencisi(p_session, h.c) as id) o on true
  )
  insert into public.rozetler (session_id, kimlik, student_id, rozet)
  select distinct p_session, b.kimlik, b.student_id, b.rozet from bagli b where b.kimlik is not null
  on conflict do nothing;
  get diagnostics v_n = row_count;
  v_yeni := v_n;

  if v_tur = 'ders' and v_bitti is not null and v_tura > 0 then
    insert into public.rozetler (session_id, kimlik, student_id, rozet)
    select p_session, a.student_id::text, a.student_id, 'yoklama'
    from public.attendance a
    where a.session_id = p_session
      and (a.yontem = 'elle' or a.turlar @> array(select generate_series(1, v_tura)::smallint))
    on conflict do nothing;
    get diagnostics v_n = row_count;
    v_yeni := v_yeni + v_n;
  end if;
  return v_yeni;
end;
$$;

-- Oturum bitince kendiliğinden hesaplanır (perde, kumanda ya da yeni oturum: hangi yoldan biterse bitsin).
-- Rozet hesabındaki bir hata dersin bitirilmesini engellemez.
create function ozel.rozet_bitiste()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform ozel.rozet_hesapla(new.id);
  exception when others then
    raise warning 'rozet hesaplanamadi: %', sqlerrm;
  end;
  return null;
end;
$$;
create trigger rozet_bitiste after update of bitti on public.sessions
  for each row when (old.bitti is null and new.bitti is not null)
  execute function ozel.rozet_bitiste();

-- Oyun finalinde hoca (ya da kumanda) ara hesap ister
create function public.rozetleri_hesapla(p_session uuid, p_anahtar text default null)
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
  return jsonb_build_object('durum', 'tamam', 'yeni', ozel.rozet_hesapla(p_session));
end;
$$;

-- Hoca finali: bu oturumun rozetleri adlarıyla
create function public.rozetler_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  return jsonb_build_object('rozetler', coalesce((
    select jsonb_agg(jsonb_build_object('ad', x.ad, 'rozet', x.rozet) order by x.rozet, x.ad)
    from (
      select r.rozet,
             case when r.student_id is null then ozel.oyuncu_adi(p_session, r.kimlik) else ozel.ilk_ad(p_session, r.student_id) end as ad
      from public.rozetler r where r.session_id = p_session
    ) x
    where x.ad is not null), '[]'::jsonb));
end;
$$;

-- Öğrenci yalnız kendi rozetlerini görür: bu oturumdakiler ve (derste) bu şubede birikenler
create function public.rozetlerim(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tur  text;
  v_ders uuid;
  v_ogr  uuid;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select s.tur, s.course_id into v_tur, v_ders from public.sessions s where s.id = p_session;
  if v_tur is null then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  if v_tur = 'ders' then
    v_ogr := ozel.cihaz_ogrencisi(p_session, p_cihaz);
  end if;
  return jsonb_build_object(
    'oturum', coalesce((
      select jsonb_agg(r.rozet order by r.rozet) from public.rozetler r
      where r.session_id = p_session and r.kimlik = case when v_tur = 'ders' then v_ogr::text else p_cihaz end), '[]'::jsonb),
    'birikmis', coalesce((
      select jsonb_agg(jsonb_build_object('rozet', x.rozet, 'sayi', x.sayi) order by x.rozet)
      from (
        select r.rozet, count(*)::integer as sayi from public.rozetler r
        join public.sessions s on s.id = r.session_id
        where v_ogr is not null and r.student_id = v_ogr and s.course_id = v_ders
        group by r.rozet
      ) x), '[]'::jsonb));
end;
$$;

revoke all on function ozel.yoklama_turu_yaz() from public;
revoke all on function ozel.cihaz_ogrencisi(uuid, text) from public;
revoke all on function ozel.rozet_hesapla(uuid) from public;
revoke all on function ozel.rozet_bitiste() from public;
revoke all on function public.rozetleri_hesapla(uuid, text) from public;
revoke all on function public.rozetler_goster(uuid, text) from public;
revoke all on function public.rozetlerim(uuid, text) from public;
grant execute on function public.rozetleri_hesapla(uuid, text) to anon, authenticated;
grant execute on function public.rozetler_goster(uuid, text) to anon, authenticated;
grant execute on function public.rozetlerim(uuid, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Etkinlik temizliği rozetleri de siler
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
  delete from public.rozetler where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.hedef_atislari where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.nisan_haklari where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.kavga_hamleleri where session_id = any (v_oturumlar);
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

-- ===========================================================================
-- 0064_beceri_gunlugu.sql
-- ===========================================================================

-- 0064: Beceri denemesi kaydı (Faz 0)
--
-- Kullanıcı kararı (30 Kasım 2026, v0.78 Bölüm 0): Hedefi Vur, Keskin Nişancı ve Mahalle Kapışması'nın 8 saniyelik
-- beceri aşaması gerçek telefonlarda ölçülecek. Oyun kuralları değişmez. Yalnız etkinlik oturumlarında kayıt tutulur;
-- kişisel veri yoktur (cihazın rastgele kimliği, tarayıcı ailesi, ekran genişliği); etkinlik verisiyle 24 saatte silinir.
-- Atışın zamanı, otomatik olup olmadığı ve sonucu zaten oyun tablolarındadır; telefon yalnız cihaz bilgisini ve ilk
-- dokunma anını ekler.

create table public.beceri_gunlugu (
  session_id       uuid not null references public.sessions (id) on delete cascade,
  step_id          uuid not null references public.lesson_steps (id) on delete cascade,
  cihaz_id         text not null check (length(cihaz_id) between 8 and 64),
  oyun             text not null check (oyun in ('hedef', 'nisan', 'kavga')),
  ilk_dokunma_ms   integer check (ilk_dokunma_ms between 0 and 20000),
  tarayici         text not null check (tarayici in ('android', 'iphone', 'diger')),
  genislik         integer not null check (genislik between 100 and 10000),
  zaman            timestamptz not null default now(),
  primary key (session_id, step_id, cihaz_id, oyun)
);
alter table public.beceri_gunlugu enable row level security;

create table public.beceri_anketi (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  cihaz_id    text not null check (length(cihaz_id) between 8 and 64),
  aciklik     smallint not null check (aciklik between 1 and 5),
  sure        smallint not null check (sure between 1 and 5),
  haksizlik   smallint not null check (haksizlik between 1 and 5),
  zaman       timestamptz not null default now(),
  primary key (session_id, cihaz_id)
);
alter table public.beceri_anketi enable row level security;

-- Oturumdaki bütün beceri hakları tek biçimde: süre (ms, ekran açılışından), otomatik mi (hiç gönderilmeyen de sayılır)
create function ozel.beceri_haklari(p_session uuid)
returns table (oyun text, step_id uuid, cihaz_id text, otomatik boolean, ms integer)
language sql
stable
security definer
set search_path = ''
as $$
  select 'hedef'::text, h.step_id, h.cihaz_id, h.otomatik or h.atildi is null, case when h.otomatik or h.atildi is null then null else h.ms end
  from public.hedef_atislari h where h.session_id = p_session
  union all
  select 'nisan', n.step_id, n.cihaz_id,
         n.bitti is null or not exists (select 1 from public.nisan_atislari a where a.session_id = n.session_id and a.step_id = n.step_id and a.cihaz_id = n.cihaz_id and not a.otomatik),
         (select min(a.ms) from public.nisan_atislari a where a.session_id = n.session_id and a.step_id = n.step_id and a.cihaz_id = n.cihaz_id and not a.otomatik)
  from public.nisan_haklari n where n.session_id = p_session
  union all
  select 'kavga', k.step_id, k.cihaz_id, k.otomatik or k.atildi is null,
         case when k.otomatik or k.atildi is null then null else least(20000, (extract(epoch from (k.atildi - k.basladi)) * 1000)::integer) end
  from public.kavga_hamleleri k where k.session_id = p_session;
$$;

-- Telefon: son hakkına cihaz bilgisini ekler
create function public.beceri_kaydet(p_session uuid, p_cihaz text, p_oyun text, p_ilk_ms integer, p_tarayici text, p_genislik integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare v_adim uuid;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if not exists (select 1 from public.sessions s where s.id = p_session and s.tur = 'etkinlik') then
    return jsonb_build_object('hata', 'etkinlik_degil');
  end if;
  if p_oyun not in ('hedef', 'nisan', 'kavga') or p_tarayici not in ('android', 'iphone', 'diger') or p_genislik is null or p_genislik not between 100 and 10000 then
    return jsonb_build_object('hata', 'gecersiz');
  end if;
  select h.step_id into v_adim
  from ozel.beceri_haklari(p_session) h
  join public.sessions s on s.id = p_session and s.aktif_adim = h.step_id
  where h.cihaz_id = p_cihaz and h.oyun = p_oyun;
  if v_adim is null then
    return jsonb_build_object('hata', 'hak_yok');
  end if;
  insert into public.beceri_gunlugu (session_id, step_id, cihaz_id, oyun, ilk_dokunma_ms, tarayici, genislik)
  values (p_session, v_adim, p_cihaz, p_oyun, case when p_ilk_ms between 0 and 20000 then p_ilk_ms end, p_tarayici, p_genislik)
  on conflict do nothing;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Telefon, etkinlik bitince: bu cihaz beceri aşaması oynadı mı ve anketi doldurmadı mı
create function public.beceri_anketi_durumu(p_session uuid, p_cihaz text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('goster',
    exists (select 1 from public.sessions s where s.id = p_session and s.tur = 'etkinlik' and s.bitti is not null and s.bitti > now() - interval '6 hours')
    and exists (select 1 from ozel.beceri_haklari(p_session) h where h.cihaz_id = p_cihaz)
    and not exists (select 1 from public.beceri_anketi a where a.session_id = p_session and a.cihaz_id = p_cihaz));
$$;

create function public.beceri_anketi_yaz(p_session uuid, p_cihaz text, p_aciklik integer, p_sure integer, p_haksizlik integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not (public.beceri_anketi_durumu(p_session, p_cihaz) ->> 'goster')::boolean then
    return jsonb_build_object('hata', 'anket_yok');
  end if;
  if p_aciklik not between 1 and 5 or p_sure not between 1 and 5 or p_haksizlik not between 1 and 5 or p_aciklik is null or p_sure is null or p_haksizlik is null then
    return jsonb_build_object('hata', 'gecersiz');
  end if;
  insert into public.beceri_anketi (session_id, cihaz_id, aciklik, sure, haksizlik) values (p_session, p_cihaz, p_aciklik, p_sure, p_haksizlik)
  on conflict do nothing;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Hoca: kendi etkinliklerinin (silinmemiş) beceri denemesi özeti
create function public.beceri_ozeti()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with oturum as (
    select s.id, s.baslik, s.basladi, s.bitti from public.sessions s
    where auth.uid() is not null and s.tur = 'etkinlik' and public.oturum_benim(s.id)
  ),
  hak as (
    select o.id as sid, h.*, g.tarayici, g.genislik, g.ilk_dokunma_ms
    from oturum o
    cross join lateral ozel.beceri_haklari(o.id) h
    left join public.beceri_gunlugu g on g.session_id = o.id and g.step_id = h.step_id and g.cihaz_id = h.cihaz_id and g.oyun = h.oyun
  ),
  oyun as (
    select sid, oyun, jsonb_build_object(
      'oyun', oyun, 'hak', count(*), 'otomatik', count(*) filter (where otomatik),
      'soru', count(distinct step_id), 'kisi', count(distinct cihaz_id),
      'ort_ms', round(avg(ms)), 'ort_ilk_ms', round(avg(ilk_dokunma_ms)),
      'hizli', count(*) filter (where ms < 3000), 'orta', count(*) filter (where ms >= 3000 and ms < 6000), 'sinirda', count(*) filter (where ms >= 6000)) as j
    from hak group by sid, oyun
  ),
  cihaz as (
    select sid, jsonb_agg(jsonb_build_object('tarayici', tarayici, 'dar', dar, 'hak', n, 'otomatik', oto) order by tarayici, dar) as j
    from (
      select sid, coalesce(tarayici, 'bilinmiyor') as tarayici, coalesce(genislik < 380, false) as dar, count(*) as n, count(*) filter (where otomatik) as oto
      from hak group by 1, 2, 3
    ) x group by sid
  ),
  anket as (
    select a.session_id as sid, jsonb_build_object('sayi', count(*), 'aciklik', round(avg(a.aciklik), 1), 'sure', round(avg(a.sure), 1), 'haksizlik', round(avg(a.haksizlik), 1)) as j
    from public.beceri_anketi a join oturum o on o.id = a.session_id group by a.session_id
  )
  select jsonb_build_object('oturumlar', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', o.id, 'baslik', o.baslik, 'basladi', o.basladi, 'bitti', o.bitti,
      'oyunlar', (select jsonb_agg(y.j order by y.oyun) from oyun y where y.sid = o.id),
      'cihazlar', (select c.j from cihaz c where c.sid = o.id),
      'anket', (select a.j from anket a where a.sid = o.id)) order by o.basladi desc)
    from oturum o where exists (select 1 from oyun y where y.sid = o.id)), '[]'::jsonb));
$$;

revoke all on function ozel.beceri_haklari(uuid) from public;
revoke all on function public.beceri_kaydet(uuid, text, text, integer, text, integer) from public;
revoke all on function public.beceri_anketi_durumu(uuid, text) from public;
revoke all on function public.beceri_anketi_yaz(uuid, text, integer, integer, integer) from public;
revoke all on function public.beceri_ozeti() from public;
grant execute on function public.beceri_kaydet(uuid, text, text, integer, text, integer) to anon, authenticated;
grant execute on function public.beceri_anketi_durumu(uuid, text) to anon, authenticated;
grant execute on function public.beceri_anketi_yaz(uuid, text, integer, integer, integer) to anon, authenticated;
grant execute on function public.beceri_ozeti() to authenticated;

-- ---------------------------------------------------------------------------
-- Etkinlik temizliği yeni tabloları da siler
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
  delete from public.beceri_gunlugu where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.beceri_anketi where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.rozetler where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.hedef_atislari where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.nisan_haklari where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.kavga_hamleleri where session_id = any (v_oturumlar);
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

-- ===========================================================================
-- 0065_oyuncu_anahtari_prova.sql
-- ===========================================================================

-- 0065: Oyuncu anahtarı, telefonda görünen ad ve canlı prova hazırlığı
--
-- 1. Takım ve enerji eşleştirmesi şimdiye kadar görünen adla yapılıyordu. Derste "Ayşe Yılmaz" ile "Ayşe Yıldız" ikisi de
--    "Ayşe Yı." göründüğü için karışabiliyordu. zombi_goster ve takim_oyuncu_sonuclari artık her oyuncu için 'k' verir:
--    oturuma ve cihaza bağlı kısa bir özet. Cihaz kimliğinin kendisi dışarı çıkmaz, başka oturumda başka değerdir.
-- 2. benim_enerjim öğrencinin kendi görünen adını da döndürür ('ad'); telefondaki avatar perdedekiyle aynı olur.
-- 3. Canlı prova (gizli '__etkinlik_prova' dersi) beceri özetine girmez ve ders koduyla katılıma kapalıdır.
-- Yetkiler değişmez (create or replace mevcut grant satırlarını korur).

create function ozel.oyuncu_anahtari(p_session uuid, p_cihaz text)
returns text
language sql
immutable
set search_path = ''
as $$
  select left(md5(p_session::text || ':' || p_cihaz), 12);
$$;

revoke all on function ozel.oyuncu_anahtari(uuid, text) from public;

create or replace function public.zombi_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur into v_lesson, v_aktif, v_durum, v_tur from public.sessions s where s.id = p_session;
  return (
    with sorular as (
      select st.id, q.sure_sn,
             row_number() over (order by st.sira, st.id)::integer as n,
             ((st.id is distinct from v_aktif or v_durum = 'sonuc')
              and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)) as acildi
      from public.lesson_steps st
      join public.questions q on q.id = st.question_id
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    ),
    cihazlar as (
      select a.cihaz_id as cihaz from public.attendance a where a.session_id = p_session and a.cihaz_id is not null
      union
      select r.cihaz_id from public.responses r where r.session_id = p_session and r.step_id in (select x.id from sorular x)
    ),
    oyuncular as (
      select c.cihaz from cihazlar c order by c.cihaz limit 250
    )
    select jsonb_build_object(
      'sorular', coalesce((select jsonb_agg(jsonb_build_object('adim', x.id, 'sira', x.n, 'acildi', x.acildi) order by x.n) from sorular x), '[]'::jsonb),
      'oyuncular', coalesce((
        select jsonb_agg(jsonb_build_object(
          'ad', coalesce(ozel.oyuncu_adi(p_session, o.cihaz), 'Öğrenci'),
          'k', ozel.oyuncu_anahtari(p_session, o.cihaz),
          'sonuc', (
            select jsonb_agg(
              case when not x.acildi then null
                   when r.dogru is null then -1
                   when r.dogru then 1
                   else 0 end
              order by x.n)
            from sorular x
            left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = o.cihaz
          ),
          'hizli', (
            select jsonb_agg(case when x.acildi and r.dogru and r.sure_ms <= x.sure_sn * 1000 / 3 then 1 else 0 end order by x.n)
            from sorular x
            left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = o.cihaz
          ),
          'cevapladi', (v_durum = 'acik' and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = v_aktif and r.cihaz_id = o.cihaz))
        ))
        from oyuncular o
      ), '[]'::jsonb)
    )
  );
end;
$$;

create or replace function public.takim_oyuncu_sonuclari(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sayi   integer;
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select coalesce((select a.sayi from public.takim_ayar a where a.session_id = p_session), 0) into v_sayi;
  select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur into v_lesson, v_aktif, v_durum, v_tur from public.sessions s where s.id = p_session;
  return (
    with sorular as (
      select st.id,
             row_number() over (order by st.sira, st.id)::integer as n,
             ((st.id is distinct from v_aktif or v_durum = 'sonuc')
              and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)) as acildi
      from public.lesson_steps st
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    )
    select jsonb_build_object(
      'sayi', v_sayi,
      'sorular', coalesce((select jsonb_agg(jsonb_build_object('adim', x.id, 'sira', x.n, 'acildi', x.acildi) order by x.n) from sorular x), '[]'::jsonb),
      'oyuncular', coalesce((
        select jsonb_agg(jsonb_build_object(
          'ad', coalesce(ozel.oyuncu_adi(p_session, u.cihaz_id), 'Öğrenci'),
          'k', ozel.oyuncu_anahtari(p_session, u.cihaz_id),
          'takim', u.takim,
          'sonuc', (
            select jsonb_agg(
              case when not x.acildi then null
                   when r.dogru is null then -1
                   when r.dogru then 1
                   else 0 end
              order by x.n)
            from sorular x
            left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = u.cihaz_id
          )
        ) order by u.takim, u.cihaz_id)
        from (select * from public.takim_uyeleri m where m.session_id = p_session and m.takim <= v_sayi order by m.takim, m.cihaz_id limit 250) u
      ), '[]'::jsonb)
    )
  );
end;
$$;

create or replace function public.benim_enerjim(p_session uuid, p_cihaz text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with o as (
    select s.lesson_id, s.aktif_adim, s.soru_durum, s.aktif_tur from public.sessions s
    where s.id = p_session and p_cihaz ~ '^[0-9A-Za-z-]{8,64}$'
  ),
  sorular as (
    select st.id, q.sure_sn,
           row_number() over (order by st.sira, st.id)::integer as n,
           ((st.id is distinct from o.aktif_adim or o.soru_durum = 'sonuc')
            and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)) as acildi
    from o
    join public.lesson_steps st on st.lesson_id = o.lesson_id and st.tur = 'soru' and st.tur_id is not distinct from o.aktif_tur
    join public.questions q on q.id = st.question_id
  ),
  benim as (
    select u.takim from public.takim_uyeleri u
    join public.takim_ayar a on a.session_id = u.session_id and u.takim <= a.sayi
    where u.session_id = p_session and u.cihaz_id = p_cihaz
  ),
  cihazlar as (
    select p_cihaz as cihaz
    union
    select u.cihaz_id from public.takim_uyeleri u where u.session_id = p_session and u.takim = (select takim from benim)
  ),
  diziler as (
    select c.cihaz,
      jsonb_build_object(
        'sonuc', coalesce((
          select jsonb_agg(case when not x.acildi then null when r.dogru is null then -1 when r.dogru then 1 else 0 end order by x.n)
          from sorular x
          left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = c.cihaz), '[]'::jsonb),
        'hizli', coalesce((
          select jsonb_agg(case when x.acildi and r.dogru and r.sure_ms <= x.sure_sn * 1000 / 3 then 1 else 0 end order by x.n)
          from sorular x
          left join public.responses r on r.session_id = p_session and r.step_id = x.id and r.cihaz_id = c.cihaz), '[]'::jsonb)
      ) as d
    from cihazlar c
    limit 250
  )
  select case when not exists (select 1 from o) then jsonb_build_object('hata', 'oturum_yok')
    else jsonb_build_object(
      'soru', (select count(*) from sorular where acildi),
      'ben', (select d from diziler where cihaz = p_cihaz),
      'takim', (select takim from benim),
      'ad', ozel.oyuncu_adi(p_session, p_cihaz),
      'uyeler', case when exists (select 1 from benim) then (select jsonb_agg(d order by cihaz) from diziler) end
    ) end
$$;

create or replace function public.beceri_ozeti()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with oturum as (
    select s.id, s.baslik, s.basladi, s.bitti from public.sessions s
    join public.courses c on c.id = s.course_id
    where auth.uid() is not null and s.tur = 'etkinlik' and public.oturum_benim(s.id)
      and c.kod is distinct from '__etkinlik_prova'
  ),
  hak as (
    select o.id as sid, h.*, g.tarayici, g.genislik, g.ilk_dokunma_ms
    from oturum o
    cross join lateral ozel.beceri_haklari(o.id) h
    left join public.beceri_gunlugu g on g.session_id = o.id and g.step_id = h.step_id and g.cihaz_id = h.cihaz_id and g.oyun = h.oyun
  ),
  oyun as (
    select sid, oyun, jsonb_build_object(
      'oyun', oyun, 'hak', count(*), 'otomatik', count(*) filter (where otomatik),
      'soru', count(distinct step_id), 'kisi', count(distinct cihaz_id),
      'ort_ms', round(avg(ms)), 'ort_ilk_ms', round(avg(ilk_dokunma_ms)),
      'hizli', count(*) filter (where ms < 3000), 'orta', count(*) filter (where ms >= 3000 and ms < 6000), 'sinirda', count(*) filter (where ms >= 6000)) as j
    from hak group by sid, oyun
  ),
  cihaz as (
    select sid, jsonb_agg(jsonb_build_object('tarayici', tarayici, 'dar', dar, 'hak', n, 'otomatik', oto) order by tarayici, dar) as j
    from (
      select sid, coalesce(tarayici, 'bilinmiyor') as tarayici, coalesce(genislik < 380, false) as dar, count(*) as n, count(*) filter (where otomatik) as oto
      from hak group by 1, 2, 3
    ) x group by sid
  ),
  anket as (
    select a.session_id as sid, jsonb_build_object('sayi', count(*), 'aciklik', round(avg(a.aciklik), 1), 'sure', round(avg(a.sure), 1), 'haksizlik', round(avg(a.haksizlik), 1)) as j
    from public.beceri_anketi a join oturum o on o.id = a.session_id group by a.session_id
  )
  select jsonb_build_object('oturumlar', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', o.id, 'baslik', o.baslik, 'basladi', o.basladi, 'bitti', o.bitti,
      'oyunlar', (select jsonb_agg(y.j order by y.oyun) from oyun y where y.sid = o.id),
      'cihazlar', (select c.j from cihaz c where c.sid = o.id),
      'anket', (select a.j from anket a where a.sid = o.id)) order by o.basladi desc)
    from oturum o where exists (select 1 from oyun y where y.sid = o.id)), '[]'::jsonb));
$$;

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
    and c.kod is distinct from '__etkinlik_prova'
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

-- ===========================================================================
-- 0066_oyun_kurali.sql
-- ===========================================================================

-- 0066: Telefon hangi oyunun oynandığını öğrenir; hoca atışları durdurabilir
--
-- oyun_kurali: öğrenci telefonu "Doğru bil, atış kazan" şeridini doğru oyunda gösterebilsin diye perdedeki turun modunu
-- okur. Salt okunur; kişisel veri döndürmez. Oyun yoksa, tur modsuzsa ya da ders bittiyse boş nesne döner. Hoca o sorudaki
-- atışları durdurduysa 'dur': true da döner.
-- atisi_durdur: yalnız hoca (perde) ya da kumanda anahtarı. Durdurma o soruya yazılır; sonraki soruda kendiliğinden kalkar.
-- Puan hesabı değişmez: atış yapmayanlar süre dolmuş gibi tamamlanır. ders_durumu'na dokunulmaz.

alter table public.oyun_turlari add column atis_durdurulan uuid;

create function public.oyun_kurali(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('mod', t.mod)
       || case when t.atis_durdurulan = s.aktif_adim then jsonb_build_object('dur', true) else '{}'::jsonb end
     from public.sessions s
     join public.oyun_turlari t on t.id = s.aktif_tur
     where s.id = p_session and s.bitti is null and t.mod is not null),
    '{}'::jsonb);
$$;

revoke all on function public.oyun_kurali(uuid) from public;
grant execute on function public.oyun_kurali(uuid) to anon, authenticated;

create function public.atisi_durdur(p_session uuid, p_anahtar text default null)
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
  update public.oyun_turlari t set atis_durdurulan = s.aktif_adim
  from public.sessions s
  where s.id = p_session and t.id = s.aktif_tur and s.bitti is null and s.aktif_adim is not null;
  if not found then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function public.atisi_durdur(uuid, text) from public;
grant execute on function public.atisi_durdur(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0067_puan_anahtari_prova_adimi.sql
-- ===========================================================================

-- 0067: Puan tablosunda oyuncu anahtarı ve prova dersinde herhangi bir ders adımını deneyebilme
--
-- 1. puanlar artık her satırda 'k' (0065 oyuncu anahtarı) verir: aynı görünen adlı iki öğrencinin puanı kadro
--    şeridinde karışmaz. Puan hesabı ve sıralama değişmez.
-- 2. Gizli '__etkinlik_prova' dersinde açılan oturum, aynı hocanın başka içeriğindeki bir akışı kullanabilir ("Bu adımı
--    dene"). Başka hiçbir ders için kural gevşemez; başka hocanın akışı provada da açılamaz.
-- 3. Prova oturumunda rozet yazılmaz: sanal öğrencilerin rozeti birikmez, gerçek kayıtlar değişmez.

create or replace function ozel.puanlar(p_session uuid, p_limit integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('ad', t.ad, 'k', t.k, 'puan', t.puan, 'dogru', t.dogru, 'seri', t.seri, 'sira', t.sira) order by t.sira, t.ad), '[]'::jsonb)
  from (
    select coalesce(ozel.oyuncu_adi(p_session, o.cihaz_id), 'İsimsiz') as ad,
           ozel.oyuncu_anahtari(p_session, o.cihaz_id) as k,
           o.toplam as puan,
           o.dogru_say as dogru,
           o.en_seri as seri,
           rank() over (order by o.toplam desc)::integer as sira
    from ozel.oyuncu_puanlari(p_session) o
    order by o.toplam desc
    limit greatest(1, least(p_limit, 1000))
  ) t;
$$;

create or replace function ozel.oturum_akisi_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.lesson_id is not null
     and (tg_op = 'INSERT' or new.lesson_id is distinct from old.lesson_id)
     and not exists (
       select 1 from public.lessons l
       join public.courses c on c.subject_id = l.subject_id
       where l.id = new.lesson_id and c.id = new.course_id
     )
     and not exists (
       select 1 from public.courses c
       join public.lessons l on l.id = new.lesson_id
       join public.subjects k on k.id = l.subject_id and k.teacher_id = c.teacher_id
       where c.id = new.course_id and c.kod = '__etkinlik_prova'
     ) then
    raise exception 'akis bu derse ait degil' using errcode = '23514';
  end if;
  if new.aktif_adim is not null
     and (tg_op = 'INSERT' or new.aktif_adim is distinct from old.aktif_adim or new.lesson_id is distinct from old.lesson_id)
     and not exists (select 1 from public.lesson_steps st where st.id = new.aktif_adim and st.lesson_id = new.lesson_id) then
    raise exception 'adim bu akista yok' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function ozel.prova_rozeti_yazma()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.sessions s join public.courses c on c.id = s.course_id
             where s.id = new.session_id and c.kod = '__etkinlik_prova') then
    return null;
  end if;
  return new;
end;
$$;
create trigger prova_rozeti before insert on public.rozetler
  for each row execute function ozel.prova_rozeti_yazma();
revoke all on function ozel.prova_rozeti_yazma() from public;

-- ===========================================================================
-- 0068_durum_onbellek.sql
-- ===========================================================================

-- 0068: Ders durumu önbelleği, tek istekte sonuç, etkinlik kodu
--
-- 1 Aralık 2026'da kalabalık derste veritabanı yanıt veremez oldu. ders_durumu en çok çalışan sorgulardandı: her
-- çağrıda akışın bütün adımlarını sıralıyor, sunum metinlerini açıyor, seçenekleri iki kez karıştırıyordu.
-- 1. sessions.adim_onbellek: adımın değişmeyen kısmı adım, akış, soru başlangıcı ya da telefon modu değişince bir kez
--    hesaplanır. ozel.durum yalnız değişen kısmı (soru durumu, kalan süre, cevap sayısı, dağılım) ekler. Çıktı aynıdır.
--    Ders sürerken soru, sunum ya da akış adımı düzenlenirse önbellek boşaltılır ve bir sonraki adıma kadar canlı
--    hesaplanır. Önbelleği yalnız dersin hocası okuyabilir (sessions satır güvenliği).
-- 2. telefon_sonucum: sonuç açılınca telefonun ayrı ayrı sorduğu iki bilgi (puan durumu ve enerji) tek istekte döner
--    (mevcut fonksiyonları çağırır; hesaplar değişmez). Takım ve oyun bilgisi o an istenmediği için eklenmedi.
-- 3. etkinlik_kodu: yalnız süren etkinlik oturumunda ders kodunu verir; telefondan düşen öğrenci geri dönebilsin.
-- 4. kumanda_durumu yoklama ekranında derse geçilecek adımı da verir.
-- cevap_sayisi ve dagilim için ayrı indeks gerekmez: responses birincil anahtarı (session_id, step_id, cihaz_id).

alter table public.sessions add column adim_onbellek jsonb;

-- Adımın değişmeyen kısmı. Alt çizgili anahtarlar telefona gönderilmez.
create function ozel.adim_statik(p_session uuid, p_lesson uuid, p_adim uuid, p_telefon boolean)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
      'id', a.id,
      'tur', a.tur,
      'sira', a.no,
      'toplam', a.toplam,
      'final_turu', (a.tur_id is not null and a.toplam >= 6 and a.no > a.toplam - 3),
      'sunum', p.ad,
      'sayfa_no', a.sayfa_no,
      'sayfa_sayisi', p.sayfa_sayisi,
      'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
      'gorsel', case when p_telefon and a.tur = 'slayt' and p.gorseller_hazir
        then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end,
      '_telefon', p_telefon
    ) || case when a.tur = 'soru' then (
      select jsonb_build_object(
        'soru', q.soru,
        'secenekler', to_jsonb(x.l),
        'sure_sn', q.sure_sn,
        '_dogru', array_position(x.l, q.dogru) - 1
      )
      from public.questions q, lateral (select ozel.secenekler(p_session, q.id) as l) x
      where q.id = a.question_id
    ) else '{}'::jsonb end
  from (
    select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
    from public.lesson_steps st
    where st.lesson_id = p_lesson
      -- Oyun turlarında sıra ve toplam yalnızca etkin turun adımlarını sayar (eski turların adımları saymaz)
      and st.tur_id is not distinct from (select x.tur_id from public.lesson_steps x where x.id = p_adim)
  ) a
  left join public.presentations p on p.id = a.presentation_id
  where a.id = p_adim;
$$;

create function ozel.adim_onbellek_yaz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.adim_onbellek := case when new.aktif_adim is null then null
    else ozel.adim_statik(new.id, new.lesson_id, new.aktif_adim, new.telefon_modu) end;
  return new;
end;
$$;
-- Adı "zz" ile başlar: akış denetimi ve soru durumu tetiklerinden sonra çalışır
create trigger zz_adim_onbellek before insert or update of aktif_adim, lesson_id, telefon_modu, soru_basladi on public.sessions
  for each row execute function ozel.adim_onbellek_yaz();

-- İçerik ders sürerken değişirse önbellek boşaltılır
create function ozel.adim_onbellek_bosalt()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id     uuid := coalesce((to_jsonb(new) ->> 'id'), (to_jsonb(old) ->> 'id'))::uuid;
  v_akis   uuid := coalesce((to_jsonb(new) ->> 'lesson_id'), (to_jsonb(old) ->> 'lesson_id'))::uuid;
begin
  if tg_table_name = 'lesson_steps' then
    update public.sessions s set adim_onbellek = null
    where s.lesson_id = v_akis and s.bitti is null and s.adim_onbellek is not null;
  else
    update public.sessions s set adim_onbellek = null
    where s.bitti is null and s.adim_onbellek is not null and exists (
      select 1 from public.lesson_steps st where st.id = s.aktif_adim
        and case when tg_table_name = 'questions' then st.question_id = v_id else st.presentation_id = v_id end);
  end if;
  return null;
end;
$$;
create trigger adim_onbellek_adim after insert or update or delete on public.lesson_steps
  for each row execute function ozel.adim_onbellek_bosalt();
create trigger adim_onbellek_soru after update on public.questions
  for each row execute function ozel.adim_onbellek_bosalt();
create trigger adim_onbellek_sunum after update on public.presentations
  for each row execute function ozel.adim_onbellek_bosalt();

create or replace function ozel.durum(p_session uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  s        record;
  v_statik jsonb;
  v_adim   jsonb;
  v_sayi   integer;
  v_dagilim jsonb;
begin
  select o.id, o.baslik, o.bitti, o.yoklama_acik, o.telefon_modu, o.ekran_goruntusu, o.lesson_id, o.aktif_adim, o.soru_durum,
         o.soru_basladi, o.adim_onbellek, c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), '') as ders
    into s
  from public.sessions o join public.courses c on c.id = o.course_id
  where o.id = p_session;
  if not found then
    return null;
  end if;

  if s.aktif_adim is not null then
    if s.adim_onbellek ->> 'id' = s.aktif_adim::text and (s.adim_onbellek ->> '_telefon')::boolean = s.telefon_modu then
      v_statik := s.adim_onbellek;
    else
      v_statik := ozel.adim_statik(s.id, s.lesson_id, s.aktif_adim, s.telefon_modu);
    end if;
  end if;

  if v_statik is not null then
    v_adim := v_statik - '_telefon' - '_dogru';
    if v_statik ->> 'tur' = 'soru' then
      -- Cevap sayısı ve dağılım tek taramada
      select count(*)::integer,
             case when s.soru_durum = 'sonuc' then (
               select jsonb_agg(coalesce(g.n, 0) order by i.i)
               from generate_series(0, jsonb_array_length(v_statik -> 'secenekler') - 1) as i(i)
               left join (select r.secim, count(*)::integer as n from public.responses r
                          where r.session_id = s.id and r.step_id = s.aktif_adim group by r.secim) g on g.secim = i.i
             ) end
        into v_sayi, v_dagilim
      from public.responses r where r.session_id = s.id and r.step_id = s.aktif_adim;
      v_adim := v_adim || jsonb_build_object(
        'elenen', (select j.veri -> 'elenen' from public.soru_jokerleri j where j.session_id = s.id and j.step_id = s.aktif_adim and j.tur = 'yarim'),
        'soru_durum', s.soru_durum,
        'kalan_ms', case when s.soru_durum = 'acik'
          then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => (v_statik ->> 'sure_sn')::integer) - clock_timestamp())) * 1000))::integer
          end,
        'cevap_sayisi', v_sayi,
        'dogru_index', case when s.soru_durum = 'sonuc' then (v_statik ->> '_dogru')::integer end,
        'dagilim', v_dagilim);
    elsif v_statik ->> 'tur' in ('fikir', 'oylama', 'video') then
      v_adim := v_adim || ozel.etkinlik(s.id, s.aktif_adim);
    end if;
  end if;

  return jsonb_build_object(
    'ders', s.ders,
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'ekran_goruntusu', s.ekran_goruntusu,
    'adim', v_adim);
end;
$$;

create function public.telefon_sonucum(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  return jsonb_build_object(
    'sonucum', public.benim_sonucum(p_session, p_cihaz),
    'enerji', public.benim_enerjim(p_session, p_cihaz));
end;
$$;

create function public.etkinlik_kodu(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select jsonb_build_object('kod', ozel.ders_kodu(g.anahtar,
             case when s.telefon_modu then floor(extract(epoch from clock_timestamp()) / 60)::bigint else 0 end))
    from public.sessions s
    join ozel.session_secrets g on g.session_id = s.id
    join public.courses c on c.id = s.course_id
    where s.id = p_session and s.tur = 'etkinlik' and s.bitti is null and c.kod is distinct from '__etkinlik_prova'
  ), '{}'::jsonb);
$$;

revoke all on function ozel.adim_statik(uuid, uuid, uuid, boolean) from public;
revoke all on function ozel.adim_onbellek_yaz()                    from public;
revoke all on function ozel.adim_onbellek_bosalt()                 from public;
revoke all on function public.telefon_sonucum(uuid, text)          from public;
revoke all on function public.etkinlik_kodu(uuid)                  from public;
grant execute on function public.telefon_sonucum(uuid, text) to anon, authenticated;
grant execute on function public.etkinlik_kodu(uuid)         to anon, authenticated;

create or replace function public.kumanda_durumu(p_session uuid, p_anahtar text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_course uuid;
  v_lesson uuid;
  v_adim   uuid;
  v_durum  jsonb;
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;
  select s.course_id, s.lesson_id, s.aktif_adim into v_course, v_lesson, v_adim from public.sessions s where s.id = p_session;

  v_durum := ozel.durum(p_session);
  if v_durum -> 'adim' ->> 'tur' in ('fikir', 'oylama') then
    v_durum := jsonb_set(v_durum, '{adim}', (v_durum -> 'adim') || ozel.etkinlik(p_session, v_adim, true));
  end if;

  return v_durum || jsonb_build_object(
    -- Yoklama ekranından derse geçilecek adım: bu şubede bu akışta en son kalınan, yoksa ilk adım
    'hedef_adim', case when v_adim is null then coalesce(
      (select p.aktif_adim from public.sessions p
        join public.lesson_steps k on k.id = p.aktif_adim and k.lesson_id = v_lesson and k.tur_id is null
        where p.course_id = v_course and p.lesson_id = v_lesson and p.id <> p_session
        order by p.basladi desc limit 1),
      (select k.id from public.lesson_steps k where k.lesson_id = v_lesson and k.tur_id is null order by k.sira, k.id limit 1)) end,
    'katilan', (select count(*) from public.attendance a where a.session_id = p_session),
    'mevcut', (select count(*) from public.students st where st.course_id = v_course),
    'kod', ozel.kod_bilgisi(p_session),
    'puanlar', ozel.puanlar(p_session, 5),
    'adimlar', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', st.id,
        'tur', st.tur,
        'sunum', p.ad,
        'sayfa_no', st.sayfa_no,
        'ozet', left(case
          when st.tur = 'slayt' then p.metinler ->> (st.sayfa_no - 1)
          when st.tur = 'soru' then q.soru
          when st.tur in ('fikir', 'oylama') then st.ayar ->> 'soru'
          when st.tur = 'video' then coalesce(nullif(st.ayar ->> 'baslik', ''), st.ayar ->> 'url')
        end, 140),
        'not', left(nullif(btrim(coalesce(st.ayar ->> 'not', '')), ''), 600)
      ) order by st.sira, st.id)
      from public.lesson_steps st
      left join public.presentations p on p.id = st.presentation_id
      left join public.questions q on q.id = st.question_id
      where st.lesson_id = v_lesson
    ), '[]'::jsonb)
  );
end;
$$;

-- ===========================================================================
-- 0069_sure_ayari.sql
-- ===========================================================================

-- 0069: Soru süresini uzatma düğmesi çalışsın
--
-- Sorun: perdedeki "+10 sn" yalnız sessions.soru_basladi alanını ileri alıyordu. Durum yayını (ozel.durum_yayinla) bu alanın
-- değişimini dinlemediği için telefonlara hiçbir şey gitmiyor, telefondaki geri sayım eski bitişe göre akıp soruyu
-- kapatıyordu. İstemci ayrıca önce okuyup sonra yazıyordu (iki basışta yarış) ve hata görmüyordu.
-- 1. Durum yayını, soru açıkken soru_basladi değişince de gider (soru_durum değişimi zaten yayınlıyor, çift yayın olmaz).
-- 2. Önbellek tetikleyicisi soru_basladi'ye bağlı değil (adım içeriği başlama anından bağımsız); her uzatmada boşuna
--    çalışmasın diye sütun listesinden çıkarıldı.
-- 3. public.soru_suresi_uzat: yalnız hoca (ya da kumanda anahtarı), tek UPDATE, yeni kalan süreyi döndürür.

create or replace function ozel.durum_yayinla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.aktif_adim is distinct from old.aktif_adim
     or new.lesson_id is distinct from old.lesson_id
     or new.yoklama_acik is distinct from old.yoklama_acik
     or new.bitti is distinct from old.bitti
     or new.soru_durum is distinct from old.soru_durum
     or new.telefon_modu is distinct from old.telefon_modu
     -- Süre uzatıldı ya da kısaltıldı: telefonlar yeni kalan süreyi hemen alsın
     or (new.soru_durum = 'acik' and new.soru_basladi is distinct from old.soru_basladi) then
    begin
      perform realtime.send(ozel.durum(new.id), 'durum', 'oturum:' || new.id::text, false);
    exception when others then
      null;
    end;
  end if;
  return new;
end;
$$;

drop trigger zz_adim_onbellek on public.sessions;
create trigger zz_adim_onbellek before insert or update of aktif_adim, lesson_id, telefon_modu on public.sessions
  for each row execute function ozel.adim_onbellek_yaz();

-- p_anahtar: kumandadan çağrılırsa kumanda anahtarı, perdeden (hoca girişiyle) çağrılırsa boş
create function public.soru_suresi_uzat(p_session uuid, p_sn integer, p_anahtar text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_kalan integer;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if p_sn is null or p_sn < 1 or p_sn > 300 then
    return jsonb_build_object('hata', 'sn_gecersiz');
  end if;
  update public.sessions s
     set soru_basladi = s.soru_basladi + make_interval(secs => p_sn)
   where s.id = p_session and s.soru_durum = 'acik' and s.bitti is null and s.aktif_adim is not null;
  if not found then
    return jsonb_build_object('hata', 'soru_acik_degil');
  end if;
  v_kalan := (ozel.durum(p_session) -> 'adim' ->> 'kalan_ms')::integer;
  return jsonb_build_object('durum', 'tamam', 'sn', p_sn, 'kalan_ms', v_kalan);
end;
$$;

revoke all on function public.soru_suresi_uzat(uuid, integer, text) from public;
grant execute on function public.soru_suresi_uzat(uuid, integer, text) to anon, authenticated;

-- ===========================================================================
-- 0070_sure_ezme.sql
-- ===========================================================================

-- 0070: Toplu süre ezme. Hoca, o ders oturumundaki bütün soruların (ve süreli etkinliklerin) süresini tek ayarla değiştirir
-- (örn. 30 sn); sorunun kendi süresi dokunulmaz kalır, ayar kalkınca eski süre geri gelir.
--   sessions.sure_ezme (5-300 sn, null = soruların kendi süresi)
--   ozel.etkin_sure(oturum, sorunun_suresi): geçerli süre = coalesce(sure_ezme, sorunun süresi)
--   durum, cevap_ver, katki_gonder, benim_enerjim, zombi_goster, rozet_hesapla geçerli süreyi kullanır
--   public.sure_ezme_ayarla(oturum, sn, simdiki, anahtar): ayarı koyar/kaldırır; "şimdiki soruya da uygula" açıksa geçen süre
--   korunur, kalan = yeni süre - geçen (en az 3 sn); kapalıysa şimdiki sorunun kalan süresi aynen kalır.
-- Atış pencereleri (hedef, nişan, kavga) ve "hâlâ buradayım" (20 sn) bu ayardan etkilenmez.
-- Mevcut fonksiyonlar, canlı gövdeleri üzerinde küçük metin değişiklikleriyle yamanır (her yama eski metni bulamazsa hata verir).

alter table public.sessions add column sure_ezme integer check (sure_ezme is null or (sure_ezme between 5 and 300));

create function ozel.etkin_sure(p_session uuid, p_sure integer)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.sure_ezme from public.sessions s where s.id = p_session), p_sure)
$$;

revoke all on function ozel.etkin_sure(uuid, integer) from public;

create function pg_temp.yama(p_fn text, p_eski text, p_yeni text)
returns void
language plpgsql
as $$
declare
  v_tanim text;
begin
  v_tanim := pg_get_functiondef(p_fn::regprocedure);
  if position(p_eski in v_tanim) = 0 then
    raise exception 'yama: eski metin % icinde bulunamadi: %', p_fn, left(p_eski, 80);
  end if;
  execute replace(v_tanim, p_eski, p_yeni);
end;
$$;

-- Durum: geçerli süre hem kalan_ms'te hem sure_sn'de; etkinlikte de (yalnız zaten süreli olanlarda) geçerli
select pg_temp.yama('ozel.durum(uuid)', 'o.soru_basladi, o.adim_onbellek,', 'o.soru_basladi, o.sure_ezme, o.adim_onbellek,');
select pg_temp.yama('ozel.durum(uuid)', 'make_interval(secs => (v_statik ->> ''sure_sn'')::integer)', 'make_interval(secs => ozel.etkin_sure(s.id, (v_statik ->> ''sure_sn'')::integer))');
select pg_temp.yama('ozel.durum(uuid)', '''cevap_sayisi'', v_sayi,', '''sure_sn'', ozel.etkin_sure(s.id, (v_statik ->> ''sure_sn'')::integer), ''cevap_sayisi'', v_sayi,');
-- Ayar yokken durum çıktısı eskisiyle birebir aynı kalır (sure_ezme anahtarı yalnız ayar varken eklenir)
select pg_temp.yama('ozel.durum(uuid)', '''dagilim'', v_dagilim);', '''dagilim'', v_dagilim) || case when s.sure_ezme is not null then jsonb_build_object(''sure_ezme'', s.sure_ezme) else ''{}''::jsonb end;');
select pg_temp.yama(
  'ozel.durum(uuid)',
  'v_adim := v_adim || ozel.etkinlik(s.id, s.aktif_adim);',
  'v_adim := v_adim || ozel.etkinlik(s.id, s.aktif_adim);
if s.sure_ezme is not null and (v_adim ->> ''sure_sn'') is not null then
v_adim := v_adim || jsonb_build_object(''sure_sn'', s.sure_ezme, ''sure_ezme'', s.sure_ezme,
''kalan_ms'', case when s.soru_durum = ''acik'' then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => s.sure_ezme) - clock_timestamp())) * 1000))::integer end);
end if;');

-- Cevap: pencere ve puan ölçeği geçerli süreye göre
select pg_temp.yama('public.cevap_ver(uuid,text,integer)', 'q.id as soru, q.dogru, q.sure_sn', 'q.id as soru, q.dogru, coalesce(s.sure_ezme, q.sure_sn) as sure_sn');

-- Katkı (beyin fırtınası, oylama): süreli etkinlikte son kabul anı geçerli süreye göre
select pg_temp.yama('public.katki_gonder(uuid,text,text,integer)', 's.soru_basladi, s.bitti, st.tur,', 's.soru_basladi, s.sure_ezme, s.bitti, st.tur,');
select pg_temp.yama('public.katki_gonder(uuid,text,text,integer)', 'make_interval(secs => r.sure)', 'make_interval(secs => coalesce(r.sure_ezme, r.sure))');

-- Hızlı bonusu ve hızlı rozeti: süre ne kadar gösterildiyse ona göre
select pg_temp.yama('public.benim_enerjim(uuid,text)', 'select st.id, q.sure_sn,', 'select st.id, coalesce((select z.sure_ezme from public.sessions z where z.id = p_session), q.sure_sn) as sure_sn,');
select pg_temp.yama('public.zombi_goster(uuid,text)', 'select st.id, q.sure_sn,', 'select st.id, coalesce((select z.sure_ezme from public.sessions z where z.id = p_session), q.sure_sn) as sure_sn,');
select pg_temp.yama('ozel.rozet_hesapla(uuid)', 'q.sure_sn, r.puan', 'coalesce((select z.sure_ezme from public.sessions z where z.id = p_session), q.sure_sn) as sure_sn, r.puan');

-- Ayar değişince telefonlara da durum gitsin
select pg_temp.yama('ozel.durum_yayinla()', 'or new.telefon_modu is distinct from old.telefon_modu', 'or new.telefon_modu is distinct from old.telefon_modu
     or new.sure_ezme is distinct from old.sure_ezme');

create function public.sure_ezme_ayarla(p_session uuid, p_sn integer, p_simdiki boolean default true, p_anahtar text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_acik   boolean;
  v_kalan  integer;
  v_toplam integer;
  v_gecen  numeric;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if p_sn is not null and (p_sn < 5 or p_sn > 300) then
    return jsonb_build_object('hata', 'sn_gecersiz');
  end if;
  select s.soru_durum = 'acik' and s.bitti is null and s.aktif_adim is not null
    into v_acik
  from public.sessions s where s.id = p_session for update;
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  -- Ayardan önceki geçerli kalan süre (süresiz adımda null)
  v_kalan := case when v_acik then (ozel.durum(p_session) -> 'adim' ->> 'kalan_ms')::integer end;
  update public.sessions set sure_ezme = p_sn where id = p_session;
  if v_kalan is not null then
    v_toplam := (ozel.durum(p_session) -> 'adim' ->> 'sure_sn')::integer;
    if v_toplam is not null then
      if p_simdiki then
        -- Geçen süre korunur; kalan = yeni süre - geçen, en az 3 sn
        select extract(epoch from (clock_timestamp() - s.soru_basladi)) into v_gecen from public.sessions s where s.id = p_session;
        if v_toplam - v_gecen < 3 then
          update public.sessions set soru_basladi = clock_timestamp() - make_interval(secs => greatest(v_toplam - 3, 0)) where id = p_session;
        end if;
      else
        -- Şimdiki soru eski kalan süresini sürdürür
        update public.sessions
           set soru_basladi = clock_timestamp() - make_interval(secs => greatest(v_toplam - v_kalan / 1000.0, 0))
         where id = p_session;
      end if;
    end if;
  end if;
  return jsonb_build_object('durum', 'tamam', 'sure_ezme', p_sn, 'kalan_ms', (ozel.durum(p_session) -> 'adim' ->> 'kalan_ms')::integer);
end;
$$;

revoke all on function public.sure_ezme_ayarla(uuid, integer, boolean, text) from public;
grant execute on function public.sure_ezme_ayarla(uuid, integer, boolean, text) to anon, authenticated;

-- ===========================================================================
-- 0071_nisan_zorluk.sql
-- ===========================================================================

-- 0071: Keskin Nişancı zorluğu ve dengesi (gerçek veri: 168 atış, isabet %28, otomatik atış %17, ortalama 3,9 sn).
--   sessions.oyun_zorluk (kolay | orta | zor): hoca oyunu başlatırken seçer, nisan_baslat atış hakkına kopyalar.
--   Hedef yarıçapı çarpanı 1,5 / 1,3 / 1,0, hedef hızı çarpanı 0,6 / 0,75 / 1,0, atış aşaması 12 / 10 / 8 sn.
--   Altın hedefin hızı 42 -> 30; aynı hedefi sonradan vuranın puanı yarım yerine %70.
-- Formüller src/lib/nisan.ts ile birebir aynıdır (NISAN_ZORLUK ve nisanHedefleri); isabet yarıçapı hem çizimde hem sunucuda aynı.
-- Mevcut fonksiyonlar canlı gövdeleri üzerinde küçük metin yamasıyla değişir (eski metin bulunamazsa hata verir).

alter table public.sessions add column oyun_zorluk text not null default 'orta' check (oyun_zorluk in ('kolay', 'orta', 'zor'));
alter table public.nisan_haklari add column zorluk text not null default 'orta' check (zorluk in ('kolay', 'orta', 'zor'));
alter table public.nisan_atislari drop constraint nisan_atislari_ms_check;
alter table public.nisan_atislari add constraint nisan_atislari_ms_check check (ms between 0 and 12000);

create function ozel.nisan_sure_ms(p_zorluk text)
returns integer
language sql
immutable
set search_path = ''
as $$ select case p_zorluk when 'kolay' then 12000 when 'zor' then 8000 else 10000 end $$;

-- 3 bağımsız değişkenli yeni sürüm eskisinin yerine geçer (varsayılan 'orta')
drop function ozel.nisan_hedefleri(integer, integer);
create function ozel.nisan_hedefleri(p_tohum integer, p_ms integer, p_zorluk text default 'orta')
returns table (no integer, puan integer, r double precision, x double precision, y double precision)
language sql
immutable
set search_path = ''
as $$
  select h.no, h.puan, (h.r * z.rk)::double precision,
         (m.ham - 180 * floor(m.ham / 180)) - 10,
         h.taban + 6 * sin(2 * pi() * p_ms / (1500 + h.no * 170) + 2 * pi() * (p_tohum % (97 + h.no)) / (97 + h.no)::double precision)
  from (values (0, 30, 9.0, 14, 18), (1, 30, 9.0, 14, 34), (2, 40, 7.0, 8, 74), (3, 60, 5.5, 26, 52),
               (4, 70, 6.5, 34, 14), (5, 40, 7.0, 8, 76), (6, 150, 4.5, 30, 58)) as h(no, puan, r, hiz, taban)
  cross join (select case p_zorluk when 'kolay' then 1.5 when 'zor' then 1.0 else 1.3 end::double precision as rk,
                     case p_zorluk when 'kolay' then 0.6 when 'zor' then 1.0 else 0.75 end::double precision as hk) z
  cross join lateral (
    select ((p_tohum * (h.no + 3) * 37) % 1000) / 1000.0::double precision * 180
           + (case when h.no % 2 = 1 then -1 else 1 end) * h.hiz * z.hk * p_ms / 1000.0::double precision as ham
  ) m
  where h.no < 6 or p_tohum % 4 = 0
$$;
revoke all on function ozel.nisan_hedefleri(integer, integer, text) from public;
revoke all on function ozel.nisan_sure_ms(text) from public;

create or replace function pg_temp.yama(p_fn text, p_eski text, p_yeni text)
returns void
language plpgsql
as $$
declare
  v_tanim text;
begin
  v_tanim := pg_get_functiondef(p_fn::regprocedure);
  if position(p_eski in v_tanim) = 0 then
    raise exception 'yama: eski metin % icinde bulunamadi: %', p_fn, left(p_eski, 80);
  end if;
  execute replace(v_tanim, p_eski, p_yeni);
end;
$$;

-- Aynı hedefi sonradan vuran: yarım yerine %70
select pg_temp.yama('ozel.nisan_sonuclari(uuid,uuid)', 'round(s.puan / 2.0)::integer', 'round(s.puan * 0.7)::integer');
-- Atış hakkı JSON'u: zorluk ve atış süresi
select pg_temp.yama('ozel.nisan_hak_json(public.nisan_haklari)', '''adim'', p_hak.step_id,', '''adim'', p_hak.step_id, ''zorluk'', p_hak.zorluk, ''sure_ms'', ozel.nisan_sure_ms(p_hak.zorluk),');
select pg_temp.yama('ozel.nisan_hak_json(public.nisan_haklari)', 'least(8000, floor(', 'least(ozel.nisan_sure_ms(p_hak.zorluk), floor(');
-- Hak açılırken oturumun zorluğu kopyalanır
select pg_temp.yama('public.nisan_baslat(uuid,text)', 'insert into public.nisan_haklari (session_id, step_id, cihaz_id, mermi, teselli, zor)', 'insert into public.nisan_haklari (session_id, step_id, cihaz_id, mermi, teselli, zor, zorluk)');
select pg_temp.yama('public.nisan_baslat(uuid,text)', 'values (p_session, r.adim, p_cihaz, v_mermi, v_tes, r.zor)', 'values (p_session, r.adim, p_cihaz, v_mermi, v_tes, r.zor, (select s.oyun_zorluk from public.sessions s where s.id = p_session))');
-- Gönderim: süre sınırı ve isabet hesabı zorluğa göre
select pg_temp.yama('public.nisan_gonder(uuid,text,jsonb)', '(v_atis ->> ''ms'')::numeric > 8000', '(v_atis ->> ''ms'')::numeric > ozel.nisan_sure_ms(v_hak.zorluk)');
select pg_temp.yama('public.nisan_gonder(uuid,text,jsonb)', 'if v_gecen > 14000 then', 'if v_gecen > ozel.nisan_sure_ms(v_hak.zorluk) + 6000 then');
select pg_temp.yama('public.nisan_gonder(uuid,text,jsonb)', 'ozel.nisan_hedefleri(ozel.nisan_tohumu(v_hak.step_id), v_ms) h', 'ozel.nisan_hedefleri(ozel.nisan_tohumu(v_hak.step_id), v_ms, v_hak.zorluk) h');
-- Perde: zorluk ve bekleyen atıcı penceresi
select pg_temp.yama('public.nisan_goster(uuid,text)', '''adim'', v_adim, ''tohum'',', '''adim'', v_adim, ''zorluk'', (select s.oyun_zorluk from public.sessions s where s.id = p_session), ''tohum'',');
select pg_temp.yama('public.nisan_goster(uuid,text)', 'interval ''14 seconds''', 'interval ''18 seconds''');

-- ===========================================================================
-- 0072_kale_kusatma.sql
-- ===========================================================================

-- 0072: "Kale Kuşatması" strateji + beceri hamleleri (2-10 takımlı karşılıklı kale kuşatması)
--
-- Akış: sorunun sonucu açılınca doğru bilen öğrenci kale_baslat() ile 10 saniyelik komuta aşamasını açar ve tek mesajla
-- (kale_hamle) stratejisini seçer: 'mancinik' (zamanlama barı gücü 0-100 + hedef kale), 'hucum' (hedef kale) ya da
-- 'savunma' (kendi kalesine kalkan + sur onarımı). Süre dolarsa telefon otomatik hamle yollar, gücü yarımdır.
-- Sunucu yalnız hakkı olanın, takımına göre ve süre içindeki hamlesini yazar; sur, iç kale ve kazanan ortak kurallarla
-- hesaplanır (src/lib/kaleKusatma.ts). Özet fonksiyonu ad ve cihaz içermez, telefonlar da okuyabilir.

create table public.kale_hamleleri (
  session_id uuid not null references public.sessions (id) on delete cascade,
  step_id    uuid not null references public.lesson_steps (id) on delete cascade,
  cihaz_id   text not null check (length(cihaz_id) between 8 and 64),
  takim      smallint not null check (takim between 1 and 10),
  basladi    timestamptz not null default clock_timestamp(),
  teselli    boolean not null default false,
  hamle      text check (hamle in ('mancinik', 'hucum', 'savunma')),
  hedef      smallint check (hedef between 1 and 10),
  guc        smallint not null default 70 check (guc between 0 and 100),
  otomatik   boolean not null default false,
  atildi     timestamptz,
  primary key (session_id, step_id, cihaz_id)
);
alter table public.kale_hamleleri enable row level security;
create policy "hoca kale hamlelerini gorur" on public.kale_hamleleri for select to authenticated using (public.oturum_benim(session_id));
grant select on public.kale_hamleleri to authenticated;

create function public.kale_baslat(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r       record;
  v_dogru boolean;
  v_takim integer;
  v_sayi  integer;
  v_h     public.kale_hamleleri;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select st.id as adim, t.mod, t.teselli, s.soru_durum into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.oyun_turlari t on t.id = s.aktif_tur
  where s.id = p_session and s.bitti is null;
  if not found or r.mod is distinct from 'kale' then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  if r.soru_durum is distinct from 'sonuc' then
    return jsonb_build_object('hata', 'sonuc_bekleniyor');
  end if;
  select least(a.sayi, 10) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  select u.takim into v_takim from public.takim_uyeleri u where u.session_id = p_session and u.cihaz_id = p_cihaz;
  if v_takim is null or coalesce(v_sayi, 0) < 2 or v_takim > v_sayi then
    return jsonb_build_object('hata', 'takim_yok');
  end if;
  select * into v_h from public.kale_hamleleri h where h.session_id = p_session and h.step_id = r.adim and h.cihaz_id = p_cihaz;
  if not found then
    select c.dogru into v_dogru from public.responses c where c.session_id = p_session and c.step_id = r.adim and c.cihaz_id = p_cihaz;
    if v_dogru is null then
      return jsonb_build_object('hata', 'cevap_yok');
    end if;
    if not v_dogru and not r.teselli then
      return jsonb_build_object('hata', 'hak_yok');
    end if;
    insert into public.kale_hamleleri (session_id, step_id, cihaz_id, takim, teselli)
    values (p_session, r.adim, p_cihaz, v_takim, not v_dogru)
    on conflict (session_id, step_id, cihaz_id) do nothing;
    select * into v_h from public.kale_hamleleri h where h.session_id = p_session and h.step_id = r.adim and h.cihaz_id = p_cihaz;
  end if;
  return jsonb_build_object(
    'adim', v_h.step_id, 'takim', v_h.takim, 'takim_sayisi', v_sayi, 'teselli', v_h.teselli,
    'gecen_ms', least(10000, floor(extract(epoch from clock_timestamp() - v_h.basladi) * 1000))::integer,
    'atildi', v_h.atildi is not null, 'hamle', v_h.hamle, 'hedef', v_h.hedef, 'guc', v_h.guc
  );
end;
$$;

create function public.kale_hamle(
  p_session  uuid,
  p_cihaz    text,
  p_hamle    text,
  p_hedef    integer,
  p_guc      integer default 70,
  p_otomatik boolean default false
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_h     public.kale_hamleleri;
  v_sayi  integer;
  v_hedef integer;
  v_guc   integer;
  v_gecen integer;
begin
  select h.* into v_h
  from public.kale_hamleleri h
  join public.sessions s on s.id = h.session_id and s.aktif_adim = h.step_id and s.bitti is null
  where h.session_id = p_session and h.cihaz_id = p_cihaz
  for update of h;
  if not found then
    return jsonb_build_object('hata', 'hamle_yok');
  end if;
  if v_h.atildi is not null then
    return jsonb_build_object('hata', 'zaten_atildi', 'hamle', v_h.hamle, 'hedef', v_h.hedef, 'guc', v_h.guc);
  end if;
  select least(a.sayi, 10) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  if p_hamle is null or p_hamle not in ('mancinik', 'hucum', 'savunma') then
    return jsonb_build_object('hata', 'hamle_gecersiz');
  end if;
  if p_hamle = 'savunma' then
    v_hedef := v_h.takim;
  else
    if p_hedef is null or p_hedef < 1 or p_hedef > coalesce(v_sayi, 0) or p_hedef = v_h.takim then
      return jsonb_build_object('hata', 'hamle_gecersiz');
    end if;
    v_hedef := p_hedef;
  end if;
  v_guc := least(100, greatest(0, coalesce(p_guc, 70)));
  v_gecen := floor(extract(epoch from clock_timestamp() - v_h.basladi) * 1000)::integer;
  if v_gecen > 16000 then
    return jsonb_build_object('hata', 'sure_doldu');
  end if;
  update public.kale_hamleleri h
     set hamle = p_hamle, hedef = v_hedef, guc = v_guc, atildi = clock_timestamp(),
         otomatik = coalesce(p_otomatik, false) or v_gecen > 12000
   where h.session_id = p_session and h.step_id = v_h.step_id and h.cihaz_id = p_cihaz
  returning h.* into v_h;
  return jsonb_build_object('durum', 'tamam', 'hamle', v_h.hamle, 'hedef', v_h.hedef, 'guc', v_h.guc, 'otomatik', v_h.otomatik);
end;
$$;

-- Turun soru soru özeti: takım başına üye ve doğru sayısı, hamle ve güç özetleri. Ad ve cihaz içermez.
create function public.kale_goster(p_session uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tur    uuid;
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_sayi   integer;
  v_toplam integer;
begin
  select s.aktif_tur, s.lesson_id, s.aktif_adim, s.soru_durum into v_tur, v_lesson, v_aktif, v_durum
  from public.sessions s join public.oyun_turlari t on t.id = s.aktif_tur and t.mod = 'kale'
  where s.id = p_session;
  if not found then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  select least(a.sayi, 10) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  select count(*)::integer into v_toplam
  from public.lesson_steps st
  where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id = v_tur;
  return jsonb_build_object(
    'takim_sayisi', coalesce(v_sayi, 0),
    'toplam_soru', coalesce(v_toplam, 0),
    'uyeler', (select coalesce(jsonb_object_agg(g.takim, g.n), '{}'::jsonb)
               from (select u.takim, count(*)::integer as n from public.takim_uyeleri u where u.session_id = p_session group by u.takim) g),
    'bekleyen', (select count(*) from public.kale_hamleleri h where h.session_id = p_session and h.step_id = v_aktif and h.atildi is null and h.basladi > clock_timestamp() - interval '16 seconds'),
    'sorular', coalesce((
      select jsonb_agg(jsonb_build_object(
        'adim', st.id,
        'dogru', (select coalesce(jsonb_object_agg(g.takim, g.n), '{}'::jsonb)
                  from (select u.takim, count(*)::integer as n from public.responses r
                        join public.takim_uyeleri u on u.session_id = r.session_id and u.cihaz_id = r.cihaz_id
                        where r.session_id = p_session and r.step_id = st.id and r.dogru group by u.takim) g),
        'hamleler', (select coalesce(jsonb_agg(jsonb_build_object(
                       'takim', g.takim, 'hamle', g.hamle, 'hedef', g.hedef,
                       'guc_ort', g.guc_ort, 'kritik', g.kritik,
                       'otomatik', g.otomatik, 'teselli', g.teselli, 'sayi', g.n
                     ) order by g.takim, g.hamle, g.hedef, g.otomatik, g.teselli), '[]'::jsonb)
                     from (select h.takim, h.hamle, h.hedef, h.otomatik, h.teselli,
                                  round(avg(h.guc))::integer as guc_ort,
                                  count(*) filter (where h.hamle = 'mancinik' and h.guc >= 85 and not h.otomatik)::integer as kritik,
                                  count(*)::integer as n
                           from public.kale_hamleleri h
                           where h.session_id = p_session and h.step_id = st.id and h.atildi is not null
                           group by h.takim, h.hamle, h.hedef, h.otomatik, h.teselli) g)
      ) order by st.sira, st.id)
      from public.lesson_steps st
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id = v_tur
        and (st.id is distinct from v_aktif or v_durum = 'sonuc')
        and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)
    ), '[]'::jsonb),
    'aktif', v_aktif
  );
end;
$$;

revoke all on function public.kale_baslat(uuid, text)                                    from public;
revoke all on function public.kale_hamle(uuid, text, text, integer, integer, boolean)    from public;
revoke all on function public.kale_goster(uuid)                                          from public;
grant execute on function public.kale_baslat(uuid, text)                                 to anon, authenticated;
grant execute on function public.kale_hamle(uuid, text, text, integer, integer, boolean) to anon, authenticated;
grant execute on function public.kale_goster(uuid)                                       to anon, authenticated;

-- Etkinlik temizliği kale hamlelerini de siler
do $$
declare
  v_tanim text;
begin
  v_tanim := pg_get_functiondef('ozel.etkinlik_temizle()'::regprocedure);
  if position('public.kale_hamleleri' in v_tanim) = 0 then
    execute replace(
      v_tanim,
      'delete from public.kavga_hamleleri where session_id = any (v_oturumlar);',
      'delete from public.kavga_hamleleri where session_id = any (v_oturumlar);' || E'\n' ||
      '  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;' || E'\n' ||
      '  delete from public.kale_hamleleri where session_id = any (v_oturumlar);'
    );
  end if;
end;
$$;

-- ===========================================================================
-- 0073_beceri_atislari.sql
-- ===========================================================================

-- 0073: Ejderha savaşı ve Roket yarışı için beceri aşaması
--
-- Akış: sorunun sonucu açılınca doğru bilen öğrenci beceri_baslat() ile 12 saniyelik atış aşamasını açar ve tek atış yapar
-- (beceri_at). Ejderhada nişan gezinir, öğrenci ejderhanın bir bölgesine (göz, kalp, kafa, gövde, kanat, kuyruk ya da ıska)
-- ok atar; roketlerde turbo ibresini yeşil bölgede durdurur (güç 0-100). Sunucu yalnız hakkı olanın ve süresi içindeki atışını
-- yazar; hasar ve ek itki ortak kurallarla hesaplanır (src/lib/ejderhaVurus.ts). Atış yapmayan oyuncu eskisi gibi sayılır.
-- beceri_goster, perdenin ve kumandanın oyuncu başına atış listesini (soru sırasıyla) okumasını sağlar; ad yerine zombi_goster
-- ile aynı oyuncu anahtarını (k) döndürür.

create table public.beceri_atislari (
  session_id uuid not null references public.sessions (id) on delete cascade,
  step_id    uuid not null references public.lesson_steps (id) on delete cascade,
  cihaz_id   text not null check (length(cihaz_id) between 8 and 64),
  oyun       text not null check (oyun in ('ejderha', 'roket')),
  basladi    timestamptz not null default clock_timestamp(),
  bolge      text check (bolge in ('goz', 'kalp', 'kafa', 'govde', 'kanat', 'kuyruk', 'iska')),
  guc        smallint not null default 0 check (guc between 0 and 100),
  otomatik   boolean not null default false,
  atildi     timestamptz,
  primary key (session_id, step_id, cihaz_id)
);
alter table public.beceri_atislari enable row level security;
create policy "hoca beceri atislarini gorur" on public.beceri_atislari for select to authenticated using (public.oturum_benim(session_id));
grant select on public.beceri_atislari to authenticated;

create function public.beceri_baslat(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r       record;
  v_dogru boolean;
  v_a     public.beceri_atislari;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select st.id as adim, t.mod, s.soru_durum into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.oyun_turlari t on t.id = s.aktif_tur
  where s.id = p_session and s.bitti is null;
  if not found or r.mod is null or r.mod not in ('ejderha', 'roket') then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  if r.soru_durum is distinct from 'sonuc' then
    return jsonb_build_object('hata', 'sonuc_bekleniyor');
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
    insert into public.beceri_atislari (session_id, step_id, cihaz_id, oyun)
    values (p_session, r.adim, p_cihaz, r.mod)
    on conflict (session_id, step_id, cihaz_id) do nothing;
    select * into v_a from public.beceri_atislari a where a.session_id = p_session and a.step_id = r.adim and a.cihaz_id = p_cihaz;
  end if;
  return jsonb_build_object(
    'adim', v_a.step_id, 'oyun', v_a.oyun,
    'gecen_ms', least(12000, floor(extract(epoch from clock_timestamp() - v_a.basladi) * 1000))::integer,
    'atildi', v_a.atildi is not null, 'bolge', v_a.bolge, 'guc', v_a.guc, 'otomatik', v_a.otomatik
  );
end;
$$;

create function public.beceri_at(p_session uuid, p_cihaz text, p_bolge text, p_guc integer default 0, p_otomatik boolean default false)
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
begin
  select a.* into v_a
  from public.beceri_atislari a
  join public.sessions s on s.id = a.session_id and s.aktif_adim = a.step_id and s.bitti is null
  where a.session_id = p_session and a.cihaz_id = p_cihaz
  for update of a;
  if not found then
    return jsonb_build_object('hata', 'atis_yok');
  end if;
  if v_a.atildi is not null then
    return jsonb_build_object('hata', 'zaten_atildi', 'bolge', v_a.bolge, 'guc', v_a.guc);
  end if;
  if v_a.oyun = 'ejderha' then
    if p_bolge is null or p_bolge not in ('goz', 'kalp', 'kafa', 'govde', 'kanat', 'kuyruk', 'iska') then
      return jsonb_build_object('hata', 'atis_gecersiz');
    end if;
    v_bolge := p_bolge;
  else
    v_bolge := null;
  end if;
  v_guc := least(100, greatest(0, coalesce(p_guc, 0)));
  v_gecen := floor(extract(epoch from clock_timestamp() - v_a.basladi) * 1000)::integer;
  if v_gecen > 16000 then
    return jsonb_build_object('hata', 'sure_doldu');
  end if;
  update public.beceri_atislari a
     set bolge = v_bolge, guc = v_guc, atildi = clock_timestamp(),
         otomatik = coalesce(p_otomatik, false) or v_gecen > 13500
   where a.session_id = p_session and a.step_id = v_a.step_id and a.cihaz_id = p_cihaz
  returning a.* into v_a;
  return jsonb_build_object('durum', 'tamam', 'bolge', v_a.bolge, 'guc', v_a.guc, 'otomatik', v_a.otomatik);
end;
$$;

-- Oyuncu başına, turun sorularıyla aynı sırada atış listesi (atış yoksa null). Yetki zombi_goster ile aynıdır.
create function public.beceri_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_tur into v_lesson, v_tur from public.sessions s where s.id = p_session;
  return (
    with sorular as (
      select st.id, row_number() over (order by st.sira, st.id)::integer as n
      from public.lesson_steps st
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    ),
    atanlar as (
      select distinct a.cihaz_id from public.beceri_atislari a where a.session_id = p_session and a.atildi is not null and a.step_id in (select x.id from sorular x)
    )
    select jsonb_build_object(
      'oyuncular', coalesce((
        select jsonb_agg(jsonb_build_object(
          'k', ozel.oyuncu_anahtari(p_session, t.cihaz_id),
          'atis', (
            select jsonb_agg(case when a.atildi is null then null else jsonb_build_object('b', a.bolge, 'g', a.guc, 'o', a.otomatik) end order by x.n)
            from sorular x
            left join public.beceri_atislari a on a.session_id = p_session and a.step_id = x.id and a.cihaz_id = t.cihaz_id
          )
        ))
        from atanlar t
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.beceri_baslat(uuid, text)                              from public;
revoke all on function public.beceri_at(uuid, text, text, integer, boolean)         from public;
revoke all on function public.beceri_goster(uuid, text)                              from public;
grant execute on function public.beceri_baslat(uuid, text)                           to anon, authenticated;
grant execute on function public.beceri_at(uuid, text, text, integer, boolean)      to anon, authenticated;
grant execute on function public.beceri_goster(uuid, text)                           to anon, authenticated;

-- Etkinlik temizliği beceri atışlarını da siler
do $$
declare
  v_tanim text;
begin
  v_tanim := pg_get_functiondef('ozel.etkinlik_temizle()'::regprocedure);
  if position('public.beceri_atislari' in v_tanim) = 0 then
    execute replace(
      v_tanim,
      'delete from public.kale_hamleleri where session_id = any (v_oturumlar);',
      'delete from public.kale_hamleleri where session_id = any (v_oturumlar);' || E'\n' ||
      '  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;' || E'\n' ||
      '  delete from public.beceri_atislari where session_id = any (v_oturumlar);'
    );
  end if;
end;
$$;

-- ===========================================================================
-- 0074_beceri_sunucu_hesabi.sql
-- ===========================================================================

-- 0074: Beceri aşamalarında sunucu hesabı (hile kapanır) ve ok izi
-- Ejderha: telefon artık bölge ve güç göndermez; atış anını (ms) gönderir. Sunucu gezinen nişanın o andaki yerini
-- (ozel.ejderha_nisani, src/lib/ejderhaVurus.ts ejderhaNisani ile aynı formül) ve bölgeyi (ozel.ejderha_bolge, çokgenler
-- src/lib/ejderhaBolgeleri.ts ile aynı) kendisi hesaplar; isabet noktası (x, y) kaydedilir ve perde oku oraya saplar.
-- Roket: turbo gücü sunucuda turbo_konumu(ms) ile hesaplanır. İstemci ms'si sunucunun ölçtüğü süreden 400 ms'den fazla
-- sapıyorsa sunucunun ölçtüğü kullanılır (gecikme toleransı). Bitişe varmış roket oyuncusu turbo hakkı alamaz.
-- Bu dosya scripts/beceri-uyum-uret.mjs ile 0074-sablon.sql'den üretilir (çokgenler ejderha-bolgeler.json'dan).

alter table public.beceri_atislari add column if not exists x real;
alter table public.beceri_atislari add column if not exists y real;
alter table public.beceri_atislari add column if not exists ms integer;

create or replace function ozel.nokta_poligonda(p_x double precision, p_y double precision, p_poly double precision[])
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  n int := array_length(p_poly, 1) / 2;
  i int;
  j int;
  icinde boolean := false;
  xi double precision; yi double precision; xj double precision; yj double precision;
begin
  j := n;
  for i in 1..n loop
    xi := p_poly[2 * i - 1]; yi := p_poly[2 * i]; xj := p_poly[2 * j - 1]; yj := p_poly[2 * j];
    if ((yi > p_y) <> (yj > p_y)) and (p_x < (xj - xi) * (p_y - yi) / (yj - yi) + xi) then
      icinde := not icinde;
    end if;
    j := i;
  end loop;
  return icinde;
end;
$$;

create or replace function ozel.ejderha_nisani(p_ms integer)
returns table (x double precision, y double precision)
language sql
immutable
set search_path = ''
as $$
  select 0.5 + 0.4 * sin(p_ms / 640.0) * cos(p_ms / 2300.0), 0.5 + 0.38 * sin(p_ms / 870.0 + 1.1)
$$;

create or replace function ozel.ejderha_bolge(p_x double precision, p_y double precision)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when ozel.nokta_poligonda(p_x, p_y, array[0.1835,0.12,0.2117,0.1337,0.2232,0.1676,0.2117,0.2015,0.1835,0.2152,0.1554,0.2015,0.1439,0.1676,0.1554,0.1337]::double precision[]) then 'goz'
    when ozel.nokta_poligonda(p_x, p_y, array[0.1584,0.4148,0.195,0.381,0.2422,0.4103,0.2544,0.4652,0.2331,0.5247,0.1912,0.5385,0.1584,0.4881]::double precision[]) then 'kalp'
    when ozel.nokta_poligonda(p_x, p_y, array[0.0084,0.2271,0.0198,0.1859,0.0541,0.1584,0.0899,0.0989,0.1188,0.0806,0.1645,0.0577,0.2178,0.044,0.2864,0.0256,0.3778,0.0092,0.4539,0.033,0.4448,0.0897,0.3778,0.1447,0.3244,0.1648,0.3016,0.2271,0.2864,0.3004,0.2483,0.3187,0.195,0.3049,0.1417,0.3095,0.0807,0.3049,0.0312,0.2821]::double precision[]) then 'kafa'
    when ozel.nokta_poligonda(p_x, p_y, array[0.4577,0.1264,0.4996,0.0714,0.5758,0.0577,0.69,0.0485,0.8043,0.0623,0.9033,0.1035,0.9909,0.1676,0.9718,0.1905,0.9033,0.2271,0.8728,0.2912,0.8462,0.369,0.8309,0.3553,0.789,0.3187,0.7281,0.4103,0.6824,0.4652,0.6596,0.4789,0.6443,0.4286,0.5758,0.4469,0.4996,0.4744,0.4158,0.4744,0.3778,0.4286,0.4235,0.337,0.4539,0.2546]::double precision[]) then 'kanat'
    when ozel.nokta_poligonda(p_x, p_y, array[0.572,0.7253,0.655,0.7647,0.7426,0.7949,0.8241,0.772,0.8766,0.6923,0.8919,0.6044,0.8759,0.5302,0.8804,0.4881,0.9117,0.4725,0.9444,0.4634,0.9444,0.4377,0.9056,0.4286,0.8423,0.446,0.818,0.5302,0.8309,0.6044,0.8172,0.6538,0.7845,0.6896,0.7517,0.6886,0.687,0.6621,0.6085,0.6209]::double precision[]) then 'kuyruk'
    when ozel.nokta_poligonda(p_x, p_y, array[0.1417,0.3187,0.3168,0.3187,0.3625,0.4286,0.5605,0.4744,0.6215,0.5751,0.6062,0.7125,0.5758,0.8681,0.5225,0.9597,0.4235,0.9689,0.3168,0.9414,0.2254,0.9505,0.2102,0.8498,0.1417,0.685,0.1188,0.5934,0.1493,0.4652]::double precision[]) then 'govde'
    else 'iska' end
$$;

create or replace function ozel.ejderha_carpan(p_bolge text)
returns numeric
language sql
immutable
set search_path = ''
as $$ select case p_bolge when 'goz' then 3 when 'kalp' then 2.5 when 'kafa' then 2 when 'govde' then 1.25 when 'kanat' then 1 when 'kuyruk' then 0.75 else 0.4 end $$;

create or replace function ozel.turbo_konumu(p_ms integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select round((case when (p_ms % 1500) / 1500.0 < 0.5 then (p_ms % 1500) / 1500.0 * 2 else (1 - (p_ms % 1500) / 1500.0) * 2 end) * 100)::integer
$$;

create or replace function ozel.turbo_gucu(p_konum integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when abs(least(100, greatest(0, p_konum)) - 50) <= 8 then 100
              when abs(least(100, greatest(0, p_konum)) - 50) <= 18 then 75
              when abs(least(100, greatest(0, p_konum)) - 50) <= 30 then 50 else 15 end
$$;

revoke all on function ozel.nokta_poligonda(double precision, double precision, double precision[]) from public;
revoke all on function ozel.ejderha_nisani(integer) from public;
revoke all on function ozel.ejderha_bolge(double precision, double precision) from public;
revoke all on function ozel.ejderha_carpan(text) from public;
revoke all on function ozel.turbo_konumu(integer) from public;
revoke all on function ozel.turbo_gucu(integer) from public;

-- Eski imza (istemciden bölge ve güç alıyordu) kaldırılır
drop function if exists public.beceri_at(uuid, text, text, integer, boolean);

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
    return jsonb_build_object('hata', 'zaten_atildi', 'bolge', v_a.bolge, 'guc', v_a.guc, 'x', v_a.x, 'y', v_a.y, 'otomatik', v_a.otomatik);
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
  return jsonb_build_object('durum', 'tamam', 'bolge', v_a.bolge, 'guc', v_a.guc, 'otomatik', v_a.otomatik, 'x', v_a.x, 'y', v_a.y, 'ms', v_a.ms)
         || case when coalesce((v_b ->> 'bitirdi')::boolean, false) then jsonb_build_object('bitirdi', true, 'sira', v_b -> 'sira') else '{}'::jsonb end;
end;
$$;

revoke all on function public.beceri_at(uuid, uuid, text, integer, boolean) from public;
grant execute on function public.beceri_at(uuid, uuid, text, integer, boolean) to anon, authenticated;

-- beceri_baslat ve beceri_goster: atış noktası (x, y) ve adım kimliği döner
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
select pg_temp.yama('public.beceri_baslat(uuid,text)', '''bolge'', v_a.bolge, ''guc'', v_a.guc, ''otomatik'', v_a.otomatik', '''bolge'', v_a.bolge, ''guc'', v_a.guc, ''otomatik'', v_a.otomatik, ''x'', v_a.x, ''y'', v_a.y');
select pg_temp.yama('public.beceri_goster(uuid,text)', 'jsonb_build_object(''b'', a.bolge, ''g'', a.guc, ''o'', a.otomatik)', 'jsonb_build_object(''b'', a.bolge, ''g'', a.guc, ''o'', a.otomatik, ''x'', a.x, ''y'', a.y)');

-- ---------------------------------------------------------------------------------------------- Roket: bitiş kontrolü
-- roketHesapla (src/lib/roket.ts) ile aynı hesap, tek oyuncu için: doğru +1, hızlı doğru +1 daha (süre / 3), turbo +0,25 / 0,5 / 0,75,
-- yanlıştan sonraki ilk doğru ilerletmez (motor arızası). Hedef = en az 3, soru sayısı x oran (zorluğa göre .55 / .7 / .85).
create table if not exists public.roket_bitirenler (
  session_id uuid not null references public.sessions (id) on delete cascade,
  tur_id     uuid not null,
  cihaz_id   text not null,
  soru_no    integer not null,
  ilerleme   numeric not null,
  primary key (session_id, tur_id, cihaz_id)
);
alter table public.roket_bitirenler enable row level security;

create or replace function ozel.roket_ilerleme(p_session uuid, p_cihaz text, p_once uuid default null)
returns table (r_ilerleme numeric, r_bitirdi integer, r_hedef integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tur      uuid;
  v_aktif    uuid;
  v_durum    text;
  v_zor      text;
  v_toplam   integer;
  v_hedef    integer;
  v_ilerleme numeric := 0;
  v_bitirdi  integer := null;
  v_ariza    boolean := false;
  v_k        integer := 0;
  r          record;
begin
  select s.aktif_tur, s.aktif_adim, s.soru_durum, s.oyun_zorluk into v_tur, v_aktif, v_durum, v_zor from public.sessions s where s.id = p_session;
  select count(*)::integer into v_toplam
  from public.lesson_steps st join public.sessions s on s.id = p_session
  where st.lesson_id = s.lesson_id and st.tur = 'soru' and st.tur_id is not distinct from v_tur;
  v_hedef := greatest(3, round(v_toplam * (case v_zor when 'kolay' then 0.55 when 'zor' then 0.85 else 0.7 end))::integer);
  for r in
    select st.id, c.dogru, c.sure_ms, q.sure_sn, a.guc, a.otomatik, a.atildi
    from public.sessions s
    join public.lesson_steps st on st.lesson_id = s.lesson_id and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    join public.questions q on q.id = st.question_id
    left join public.responses c on c.session_id = p_session and c.step_id = st.id and c.cihaz_id = p_cihaz
    left join public.beceri_atislari a on a.session_id = p_session and a.step_id = st.id and a.cihaz_id = p_cihaz
    where s.id = p_session
      and (st.id is distinct from v_aktif or v_durum = 'sonuc')
      and exists (select 1 from public.responses x where x.session_id = p_session and x.step_id = st.id)
    order by st.sira, st.id
  loop
    exit when p_once is not null and r.id = p_once;
    v_k := v_k + 1;
    if v_bitirdi is not null then
      continue;
    end if;
    if r.dogru is true then
      if v_ariza then
        v_ariza := false;
      else
        v_ilerleme := v_ilerleme + 1;
        if r.sure_ms <= ozel.etkin_sure(p_session, r.sure_sn) * 1000 / 3 then
          v_ilerleme := v_ilerleme + 1;
        end if;
        if r.atildi is not null and not coalesce(r.otomatik, false) then
          v_ilerleme := v_ilerleme + case when r.guc >= 100 then 0.75 when r.guc >= 75 then 0.5 when r.guc >= 50 then 0.25 else 0 end;
        end if;
      end if;
    else
      v_ariza := true;
    end if;
    v_ilerleme := round(v_ilerleme, 2);
    if v_ilerleme >= v_hedef then
      v_bitirdi := v_k;
    end if;
  end loop;
  return query select v_ilerleme, v_bitirdi, v_hedef;
end;
$$;

-- Bitişe varmışsa kaydeder ve sırasını döndürür (sıra: önce bitirilen soru, sonra ilerleme)
create or replace function ozel.roket_bitis_kontrol(p_session uuid, p_cihaz text, p_once uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v record;
  v_tur uuid;
  v_sira integer;
begin
  select i.* into v from ozel.roket_ilerleme(p_session, p_cihaz, p_once) i;
  if v.r_bitirdi is null then
    return jsonb_build_object('bitirdi', false);
  end if;
  select s.aktif_tur into v_tur from public.sessions s where s.id = p_session;
  if v_tur is null then
    return jsonb_build_object('bitirdi', false);
  end if;
  insert into public.roket_bitirenler (session_id, tur_id, cihaz_id, soru_no, ilerleme)
  values (p_session, v_tur, p_cihaz, v.r_bitirdi, v.r_ilerleme)
  on conflict (session_id, tur_id, cihaz_id) do nothing;
  select x.sira into v_sira from (
    select b.cihaz_id, rank() over (order by b.soru_no, b.ilerleme desc)::integer as sira
    from public.roket_bitirenler b where b.session_id = p_session and b.tur_id = v_tur
  ) x where x.cihaz_id = p_cihaz;
  return jsonb_build_object('bitirdi', true, 'sira', v_sira, 'soru', v.r_bitirdi);
end;
$$;
revoke all on function ozel.roket_ilerleme(uuid, text, uuid) from public;
revoke all on function ozel.roket_bitis_kontrol(uuid, text, uuid) from public;

-- beceri_baslat: bitişe varmış oyuncuya turbo hakkı verilmez (şimdiki soruya kadarki sorulara bakılır)
select pg_temp.yama('public.beceri_baslat(uuid,text)', 'v_dogru boolean;', 'v_dogru boolean;
  v_bitis jsonb;');
select pg_temp.yama(
  'public.beceri_baslat(uuid,text)',
  'return jsonb_build_object(''hata'', ''sonuc_bekleniyor'');',
  'return jsonb_build_object(''hata'', ''sonuc_bekleniyor'');
  end if;
  if r.mod = ''roket'' then
    v_bitis := ozel.roket_bitis_kontrol(p_session, p_cihaz, r.adim);
    if (v_bitis ->> ''bitirdi'')::boolean then
      return jsonb_build_object(''hata'', ''bitirdi'', ''sira'', v_bitis -> ''sira'');
    end if;
  end if;
  if false then
    null;');

-- ===========================================================================
-- 0075_yayin_temizligi.sql
-- ===========================================================================

-- 0075: Realtime yayın temizliği (v0.94)
-- İstemci (src) hiçbir yerde postgres_changes dinlemiyor: canlı akış yalnız Broadcast kanallarıyla (oturum:<id>, atis:<id>,
-- tazele, tepki, lazer) ve `sessions` üzerindeki tetikleyicinin realtime.send() çağrısıyla yürür. Canlıda realtime.subscription
-- tablosu boş (6 Aralık 2026). Buna rağmen her yazma WAL'a gidip Realtime tarafından çözümleniyordu (en çok süre alan sorgu).
-- Bu tablolar yayından çıkarılır; tablolar ve verileri aynen durur, yalnız postgres_changes olayı üretmezler.
-- Geri dönmek için: alter publication supabase_realtime add table public.<tablo>;
do $$
declare
  t text;
begin
  foreach t in array array['attendance', 'sessions', 'responses', 'contributions', 'sinif_olaylari', 'sinif_durum'] loop
    if exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime drop table public.%I', t);
    end if;
  end loop;
end $$;

-- ===========================================================================
-- 0076_yabanci_anahtar_indeksleri.sql
-- ===========================================================================

-- 0076: Kapsayıcı indeksi olmayan yabancı anahtarlar (Supabase danışmanı, 6 Aralık 2026; öncelikli 9 sütun)
-- Amaç: soru adımı silinirken (cascade) ve step_id ile yapılan birleştirmelerde tam tablo taraması olmasın.
-- Not: indeksler yazmaya küçük bir yük ekler (en çok responses'ta); bu yüzden yalnız öncelikli sütunlar eklenir. Kalan 11 sütun
-- (contributions.step_id, hoca_cevaplari.step_id, notlar.course_id, oyun_turlari.lesson_id, quiz_answers.*, quiz_questions.question_id,
-- session_players.ogrenci_id, sessions.aktif_adim / aktif_tur / lesson_id) danışman raporunda kalır. Kullanılmayan iki indeks
-- (courses_term_idx, etkinlikler_akis_idx) düşürülmedi, yalnız rapora yazıldı.
create index if not exists beceri_atislari_step_idx on public.beceri_atislari (step_id);
create index if not exists beceri_gunlugu_step_idx on public.beceri_gunlugu (step_id);
create index if not exists hedef_atislari_step_idx on public.hedef_atislari (step_id);
create index if not exists kale_hamleleri_step_idx on public.kale_hamleleri (step_id);
create index if not exists kavga_hamleleri_step_idx on public.kavga_hamleleri (step_id);
create index if not exists nisan_haklari_step_idx on public.nisan_haklari (step_id);
create index if not exists responses_step_idx on public.responses (step_id);
create index if not exists responses_question_idx on public.responses (question_id);
create index if not exists soru_jokerleri_step_idx on public.soru_jokerleri (step_id);

-- ===========================================================================
-- 0077_zombi_becerisi.sql
-- ===========================================================================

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

-- ===========================================================================
-- 0078_ejderha_zorluk.sql
-- ===========================================================================

-- 0078: Ejderha atışı zorlaştırıldı (v0.96)
-- Nişan yavaş ve öngörülebilirdi (12 saniyede göz %1,9, kalp hiç; ıska bile 0,4 hasar veriyordu). Yeni yol:
--   * hız yaklaşık 2 kat; süre ilerledikçe hızlanır (u = ms * (1 + ms / 30000))
--   * iki küçük ek salınım (x ve y) yolu ezberlenmez kılar; kalp bölgesine de uğrar
--   * ıska çarpanı 0,4 yerine 0,2 (ıskalamak gerçekten ceza olur)
-- src/lib/ejderhaVurus.ts ejderhaNisani ile aynı formül; uyum vektörleri src/lib/ejderhaUyum.json.
-- Fonksiyonların imzaları değişmedi; yalnız gövdeler. Geçmiş atış kayıtları (x, y, bölge) olduğu gibi kalır.

create or replace function ozel.ejderha_nisani(p_ms integer)
returns table (x double precision, y double precision)
language sql
immutable
set search_path = ''
as $$
  select 0.5 + 0.42 * sin(t.u / 500.0::double precision) * cos(t.u / 1800.0::double precision) + 0.06 * sin(t.u / 290.0::double precision),
         0.5 + 0.38 * sin(t.u / 700.0::double precision + 1.1::double precision) + 0.07 * sin(t.u / 380.0::double precision)
  from (select p_ms::double precision * (1::double precision + p_ms::double precision / 30000.0::double precision) as u) t
$$;

create or replace function ozel.ejderha_carpan(p_bolge text)
returns numeric
language sql
immutable
set search_path = ''
as $$ select case p_bolge when 'goz' then 3 when 'kalp' then 2.5 when 'kafa' then 2 when 'govde' then 1.25 when 'kanat' then 1 when 'kuyruk' then 0.75 else 0.2 end $$;

revoke all on function ozel.ejderha_nisani(integer) from public;
revoke all on function ozel.ejderha_carpan(text) from public;

-- ===========================================================================
-- 0079_otomatik_atis_dagilimi.sql
-- ===========================================================================

-- 0079: Ejderhada süresi dolan (otomatik) atışlar aynı noktaya yığılmasın (v0.96)
-- Otomatik atış süre sonundaki (12000. ms) nişan konumuna düşüyordu: dokunmayan herkesin oku ejderhada aynı noktaya saplanıyordu.
-- Artık otomatik atışın noktası cihaz kimliğinden türetilen sabit bir anda alınır (deterministik, kimseye avantaj vermez:
-- otomatik atışın çarpanı zaten 0,8 ile sınırlı ve tutmayan bölge ıska sayılır). Kaydedilen ms de bu andır.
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
select pg_temp.yama('public.beceri_at(uuid,uuid,text,integer,boolean)',
  'from ozel.ejderha_nisani(v_ms) n;',
  'from ozel.ejderha_nisani(case when v_oto then ((hashtext(p_cihaz)::bigint & 2147483647) % 12000)::integer else v_ms end) n;');

-- ===========================================================================
-- 0080_ejderha_rotalari.sql
-- ===========================================================================

-- 0080: Ejderha nişanı her atışta farklı rotada ve daha hızlı (v0.97)
-- Nişan herkes için ve her soruda aynı yolu izliyordu; yol ezberlenince kafadan vurmak kolaylaştı. Artık beceri_baslat atış kaydına
-- 0-12543 arası rastgele bir tohum (beceri_atislari.tohum) yazar ve telefona bildirir. Tohum yatay ve dikey salınım hızlarını,
-- başlangıç evrelerini ve yatay yönü değiştirir (12544 farklı rota). Hız da arttı: 1,4 kat ile başlar, 12. saniyede 2 kat.
-- Sunucu atış anını (ms) ve kaydın tohumunu kullanarak noktayı kendisi hesaplar; istemci yalnız ekranı çizer.
-- src/lib/ejderhaVurus.ts ejderhaNisani ile aynı formül; uyum vektörleri src/lib/ejderhaUyum.json.
-- Eski tek parametreli ozel.ejderha_nisani(integer) kaldırılır; beceri_at ve beceri_baslat gövdeleri yamayla güncellenir.
-- Süresi dolan (otomatik) atışın dağılımı 0079'daki gibi cihaz kimliğinden türer, yalnız artık kaydın tohumuyla birlikte kullanılır.

alter table public.beceri_atislari add column if not exists tohum integer;

create or replace function ozel.ejderha_nisani(p_ms integer, p_tohum integer)
returns table (x double precision, y double precision)
language sql
immutable
set search_path = ''
as $$
  select 0.5 + k.yon * (0.42 * sin(k.u / k.fx + k.px) * cos(k.u / 1800.0::double precision) + 0.06 * sin(k.u / k.fx2)),
         0.5 + 0.38 * sin(k.u / k.fy + k.py) + 0.07 * sin(k.u / k.fy2)
  from (
    select p_ms::double precision * (1.4::double precision + p_ms::double precision / 20000.0::double precision) as u,
           (420 + (s.s % 7) * 35)::double precision as fx,
           (600 + ((s.s / 7) % 7) * 50)::double precision as fy,
           (((s.s / 49) % 16)::double precision * 0.4::double precision) as px,
           (((s.s / 784) % 16)::double precision * 0.4::double precision) as py,
           (260 + (s.s % 5) * 25)::double precision as fx2,
           (340 + ((s.s / 5) % 5) * 25)::double precision as fy2,
           (case when s.s % 2 = 0 then 1 else -1 end)::double precision as yon
    from (select abs(coalesce(p_tohum, 0)) % 12544 as s) s
  ) k
$$;
revoke all on function ozel.ejderha_nisani(integer, integer) from public;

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

-- beceri_baslat: atış kaydı açılırken tohum seçilir ve telefona döner
select pg_temp.yama('public.beceri_baslat(uuid,text)', '(session_id, step_id, cihaz_id, oyun, beceri)', '(session_id, step_id, cihaz_id, oyun, beceri, tohum)');
select pg_temp.yama('public.beceri_baslat(uuid,text)', 'values (p_session, r.adim, p_cihaz, r.mod, v_beceri)', 'values (p_session, r.adim, p_cihaz, r.mod, v_beceri, floor(random() * 12544)::integer)');
select pg_temp.yama('public.beceri_baslat(uuid,text)', '''atildi'', v_a.atildi is not null,', '''tohum'', coalesce(v_a.tohum, 0), ''atildi'', v_a.atildi is not null,');

-- beceri_at: nokta kaydın tohumuyla hesaplanır
select pg_temp.yama('public.beceri_at(uuid,uuid,text,integer,boolean)',
  'else v_ms end) n;',
  'else v_ms end, coalesce(v_a.tohum, 0)) n;');

drop function ozel.ejderha_nisani(integer);

-- ===========================================================================
-- 0081_roket_zorlugu.sql
-- ===========================================================================

-- 0081: Roket yarışı daha zor ve daha çekişmeli (v0.97)
-- Sorun: bitiş çizgisi "doğru sayısı" olarak (soruların %70'i, en az 3) tanımlıydı, ama bir soruda 1 + 1 (hızlı) + 0,75 (turbo) = 2,75 itki
-- kazanılabildiği için iyi bir oyuncu 4 soruluk bir oyunda 2. soruda bitiriyordu. Değişiklikler:
--   * Pist itkiyle ölçülür ve uzundur: soru sayısı x 1,1 / 1,4 / 1,8 (kolay / orta / zor), en az 8. Bir soruda en çok 3,75 itki
--     kazanıldığından hiç kimse 2 soruda bitiremez; orta zorlukta en iyi oyuncu bile sorunun yarısından önce varamaz.
--   * Seri bonusu: arka arkaya 3. doğrudan itibaren +0,5, 5. doğrudan itibaren +1 (yanlış ya da cevapsız seriyi sıfırlar).
--   * Yanlış ya da cevapsız soru -0,5 itki götürür (0'ın altına inmez); motor arızası (ertesi doğru ilerletmez) aynen durur.
--   * Turbo ibresi zorlaştı: her atışın turu tohumdan 1000-1400 ms (eskiden sabit 1500), ibre süre ilerledikçe hızlanır
--     (w = ms + ms^2 / 24000) ve yeşil bölge merkezden +-7 (eskiden +-8; iyi +-16, hafif +-28).
-- src/lib/roket.ts ve src/lib/ejderhaVurus.ts ile aynı formüller; uyum vektörleri src/lib/ejderhaUyum.json.
-- 0080'deki beceri_atislari.tohum sütununa dayanır (turbo turu oradan seçilir).

create or replace function ozel.turbo_konumu(p_ms integer, p_tohum integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select ((case when k.k < k.yarim then k.k else k.tur - k.k end) * 100 + k.yarim / 2) / k.yarim
  from (
    select t.tur, t.tur / 2 as yarim, (p_ms + (p_ms::bigint * p_ms / 24000)::integer) % t.tur as k
    from (select 1000 + (abs(coalesce(p_tohum, 0)) % 5) * 100 as tur) t
  ) k
$$;
revoke all on function ozel.turbo_konumu(integer, integer) from public;

create or replace function ozel.turbo_gucu(p_konum integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when abs(least(100, greatest(0, p_konum)) - 50) <= 7 then 100
              when abs(least(100, greatest(0, p_konum)) - 50) <= 16 then 75
              when abs(least(100, greatest(0, p_konum)) - 50) <= 28 then 50 else 15 end
$$;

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

-- beceri_at: turbo gücü kaydın tohumuyla hesaplanır
select pg_temp.yama('public.beceri_at(uuid,uuid,text,integer,boolean)', 'ozel.turbo_konumu(v_ms)', 'ozel.turbo_konumu(v_ms, coalesce(v_a.tohum, 0))');
drop function ozel.turbo_konumu(integer);

create or replace function ozel.roket_ilerleme(p_session uuid, p_cihaz text, p_once uuid default null)
returns table (r_ilerleme numeric, r_bitirdi integer, r_hedef integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tur      uuid;
  v_aktif    uuid;
  v_durum    text;
  v_zor      text;
  v_toplam   integer;
  v_hedef    integer;
  v_ilerleme numeric := 0;
  v_bitirdi  integer := null;
  v_ariza    boolean := false;
  v_seri     integer := 0;
  v_k        integer := 0;
  r          record;
begin
  select s.aktif_tur, s.aktif_adim, s.soru_durum, s.oyun_zorluk into v_tur, v_aktif, v_durum, v_zor from public.sessions s where s.id = p_session;
  select count(*)::integer into v_toplam
  from public.lesson_steps st join public.sessions s on s.id = p_session
  where st.lesson_id = s.lesson_id and st.tur = 'soru' and st.tur_id is not distinct from v_tur;
  -- Pist: soru sayısı x yüzde / 100 (tam sayı hesabı, TS roketHedefi ile aynı), en az 8
  v_hedef := greatest(8, (v_toplam * (case v_zor when 'kolay' then 110 when 'zor' then 180 else 140 end) + 50) / 100);
  for r in
    select st.id, c.dogru, c.sure_ms, q.sure_sn, a.guc, a.otomatik, a.atildi
    from public.sessions s
    join public.lesson_steps st on st.lesson_id = s.lesson_id and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    join public.questions q on q.id = st.question_id
    left join public.responses c on c.session_id = p_session and c.step_id = st.id and c.cihaz_id = p_cihaz
    left join public.beceri_atislari a on a.session_id = p_session and a.step_id = st.id and a.cihaz_id = p_cihaz
    where s.id = p_session
      and (st.id is distinct from v_aktif or v_durum = 'sonuc')
      and exists (select 1 from public.responses x where x.session_id = p_session and x.step_id = st.id)
    order by st.sira, st.id
  loop
    exit when p_once is not null and r.id = p_once;
    v_k := v_k + 1;
    if v_bitirdi is not null then
      continue;
    end if;
    if r.dogru is true then
      if v_ariza then
        v_ariza := false;
      else
        v_seri := v_seri + 1;
        v_ilerleme := v_ilerleme + 1;
        v_ilerleme := v_ilerleme + case when v_seri >= 5 then 1 when v_seri >= 3 then 0.5 else 0 end;
        if r.sure_ms <= ozel.etkin_sure(p_session, r.sure_sn) * 1000 / 3 then
          v_ilerleme := v_ilerleme + 1;
        end if;
        if r.atildi is not null and not coalesce(r.otomatik, false) then
          v_ilerleme := v_ilerleme + case when r.guc >= 100 then 0.75 when r.guc >= 75 then 0.5 when r.guc >= 50 then 0.25 else 0 end;
        end if;
      end if;
    else
      v_ariza := true;
      v_seri := 0;
      v_ilerleme := greatest(0, v_ilerleme - 0.5);
    end if;
    v_ilerleme := round(v_ilerleme, 2);
    if v_ilerleme >= v_hedef then
      v_bitirdi := v_k;
    end if;
  end loop;
  return query select v_ilerleme, v_bitirdi, v_hedef;
end;
$$;
revoke all on function ozel.roket_ilerleme(uuid, text, uuid) from public;

-- ===========================================================================
-- 0082_roket_sprint_hiz.sql
-- ===========================================================================

-- 0082: Roket pisti simülasyonla ayarlandı, final sprint ve ejderha / roket hız ayarı (v0.98)
-- 1) Pist (itki): soru sayısı x 0,85 / 1,0 / 1,2 (kolay / orta / zor), en az 8 (0081'de 1,1 / 1,4 / 1,8 idi). scripts/roket-simulasyon.mjs:
--    sınıf doğruluğu %50, 20 soru, 40 öğrenci, 500 koşuda ilk 3 son sorudan önce bitirir: orta %73, zor %40, kolay %93.
-- 2) Final sprint: en az 6 soruluk oyunda son 3 soruda kazanılan itki (doğru, seri, hızlı, turbo) x1,5.
-- 3) Hız ayarı: oyun_turlari.hiz ('yavas' x0,7, 'normal' x1, 'hizli' x1,3). Ejderha nişan hızı ve roket turbo turu bu çarpanla ölçeklenir:
--    sunucu atış anı ms yerine ms * hiz / 100 ile noktayı ve turbo konumunu hesaplar (tam sayı hesabı, TS ile aynı).
--    Atış kaydı (beceri_atislari.hiz) hız yüzdesini beceri_baslat anında saklar; sonradan değişse de o atış tutarlı kalır.
--    etkinlikler.hiz boşsa (null) hız zorluğa göre önerilir (kolay yavaş, orta normal, zor hızlı).
-- 0080 (tohum) ve 0081 (roket_ilerleme) uygulanmış olmalıdır.

alter table public.oyun_turlari add column if not exists hiz text not null default 'normal';
alter table public.etkinlikler add column if not exists hiz text;
alter table public.beceri_atislari add column if not exists hiz integer not null default 100;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.oyun_turlari'::regclass and conname = 'oyun_turlari_hiz_check') then
    alter table public.oyun_turlari add constraint oyun_turlari_hiz_check check (hiz in ('yavas', 'normal', 'hizli'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.etkinlikler'::regclass and conname = 'etkinlikler_hiz_check') then
    alter table public.etkinlikler add constraint etkinlikler_hiz_check check (hiz is null or hiz in ('yavas', 'normal', 'hizli'));
  end if;
end $$;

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

-- beceri_baslat: hız yüzdesi atış kaydına yazılır ve telefona döner
select pg_temp.yama('public.beceri_baslat(uuid,text)', 't.mod, t.beceri_kapali,', 't.mod, t.beceri_kapali, t.hiz,');
select pg_temp.yama('public.beceri_baslat(uuid,text)', '(session_id, step_id, cihaz_id, oyun, beceri, tohum)', '(session_id, step_id, cihaz_id, oyun, beceri, tohum, hiz)');
select pg_temp.yama('public.beceri_baslat(uuid,text)', 'floor(random() * 12544)::integer)', 'floor(random() * 12544)::integer, case r.hiz when ''yavas'' then 70 when ''hizli'' then 130 else 100 end)');
select pg_temp.yama('public.beceri_baslat(uuid,text)', '''tohum'', coalesce(v_a.tohum, 0),', '''tohum'', coalesce(v_a.tohum, 0), ''hiz'', coalesce(v_a.hiz, 100),');

-- beceri_at: nişan ve turbo konumu ölçeklenmiş anla (ms * hiz / 100) hesaplanır
select pg_temp.yama('public.beceri_at(uuid,uuid,text,integer,boolean)', 'else v_ms end, coalesce(v_a.tohum, 0)) n;', 'else (v_ms::bigint * coalesce(v_a.hiz, 100) / 100)::integer end, coalesce(v_a.tohum, 0)) n;');
select pg_temp.yama('public.beceri_at(uuid,uuid,text,integer,boolean)', 'ozel.turbo_konumu(v_ms, coalesce(v_a.tohum, 0))', 'ozel.turbo_konumu((v_ms::bigint * coalesce(v_a.hiz, 100) / 100)::integer, coalesce(v_a.tohum, 0))');

create or replace function ozel.roket_ilerleme(p_session uuid, p_cihaz text, p_once uuid default null)
returns table (r_ilerleme numeric, r_bitirdi integer, r_hedef integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tur      uuid;
  v_aktif    uuid;
  v_durum    text;
  v_zor      text;
  v_toplam   integer;
  v_hedef    integer;
  v_ilerleme numeric := 0;
  v_bitirdi  integer := null;
  v_ariza    boolean := false;
  v_seri     integer := 0;
  v_k        integer := 0;
  v_kazanc   numeric;
  r          record;
begin
  select s.aktif_tur, s.aktif_adim, s.soru_durum, s.oyun_zorluk into v_tur, v_aktif, v_durum, v_zor from public.sessions s where s.id = p_session;
  select count(*)::integer into v_toplam
  from public.lesson_steps st join public.sessions s on s.id = p_session
  where st.lesson_id = s.lesson_id and st.tur = 'soru' and st.tur_id is not distinct from v_tur;
  -- Pist: soru sayısı x yüzde / 100 (tam sayı hesabı, TS roketHedefi ile aynı), en az 8
  v_hedef := greatest(8, (v_toplam * (case v_zor when 'kolay' then 85 when 'zor' then 120 else 100 end) + 50) / 100);
  for r in
    select st.id, c.dogru, c.sure_ms, q.sure_sn, a.guc, a.otomatik, a.atildi,
           (select count(*)::integer from public.lesson_steps x
             where x.lesson_id = s.lesson_id and x.tur = 'soru' and x.tur_id is not distinct from v_tur and (x.sira, x.id) <= (st.sira, st.id)) as soru_no
    from public.sessions s
    join public.lesson_steps st on st.lesson_id = s.lesson_id and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    join public.questions q on q.id = st.question_id
    left join public.responses c on c.session_id = p_session and c.step_id = st.id and c.cihaz_id = p_cihaz
    left join public.beceri_atislari a on a.session_id = p_session and a.step_id = st.id and a.cihaz_id = p_cihaz
    where s.id = p_session
      and (st.id is distinct from v_aktif or v_durum = 'sonuc')
      and exists (select 1 from public.responses x where x.session_id = p_session and x.step_id = st.id)
    order by st.sira, st.id
  loop
    exit when p_once is not null and r.id = p_once;
    v_k := v_k + 1;
    if v_bitirdi is not null then
      continue;
    end if;
    if r.dogru is true then
      if v_ariza then
        v_ariza := false;
      else
        v_seri := v_seri + 1;
        v_kazanc := 1 + case when v_seri >= 5 then 1 when v_seri >= 3 then 0.5 else 0 end;
        if r.sure_ms <= ozel.etkin_sure(p_session, r.sure_sn) * 1000 / 3 then
          v_kazanc := v_kazanc + 1;
        end if;
        if r.atildi is not null and not coalesce(r.otomatik, false) then
          v_kazanc := v_kazanc + case when r.guc >= 100 then 0.75 when r.guc >= 75 then 0.5 when r.guc >= 50 then 0.25 else 0 end;
        end if;
        -- Final sprint: en az 6 soruluk oyunda son 3 sorunun kazancı 1,5 katı
        if v_toplam >= 6 and r.soru_no > v_toplam - 3 then
          v_kazanc := v_kazanc * 1.5;
        end if;
        v_ilerleme := v_ilerleme + v_kazanc;
      end if;
    else
      v_ariza := true;
      v_seri := 0;
      v_ilerleme := greatest(0, v_ilerleme - 0.5);
    end if;
    v_ilerleme := round(v_ilerleme, 2);
    if v_ilerleme >= v_hedef then
      v_bitirdi := v_k;
    end if;
  end loop;
  return query select v_ilerleme, v_bitirdi, v_hedef;
end;
$$;
revoke all on function ozel.roket_ilerleme(uuid, text, uuid) from public;

-- ===========================================================================
-- 0083_oyuna_donus.sql
-- ===========================================================================

-- 0083: Çıkılan oyuna geri dönme
--
-- "Derse dön" takım kipini takim_ayarla(sayı = 0) ile kapatıyordu; bu çağrı takım üyeliklerini de siliyor, yarım kalan takım
-- oyununa aynı takımlarla dönülemiyordu. takim_beklet kipi kapatır, üyelikleri tutar. Dönüşte takim_ayarla(eski sayı) aynı
-- üyeleri geri açar; yeni bir oyun başlatılırken istemci takim_ayarla(0) ile bekleyen üyelikleri siler.
-- Mevcut tablo ve fonksiyonlar değişmez.

create function public.takim_beklet(p_session uuid, p_anahtar text default null)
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
  update public.takim_ayar set sayi = 0 where session_id = p_session;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function public.takim_beklet(uuid, text) from public;
grant execute on function public.takim_beklet(uuid, text) to anon, authenticated;

-- ===========================================================================
-- 0084_duraklatma.sql
-- ===========================================================================

-- 0084: Duraklatma. Hoca açık soruyu, beyin fırtınasını, oylamayı ve quizi durdurup kaldığı saniyeden sürdürür.
--   sessions.duraklatildi / quizzes.duraklatildi: duraklatma anı (null = sürüyor)
--   Duraklatılmışken kalan süre o ana göre hesaplanır; cevap, katkı ve joker kabul edilmez ('duraklatildi').
--   Devam edince soru_basladi (quizde başlamış denemelerin basladi'si) duraklama kadar ileri alınır: hız puanı etkilenmez.
--   public.oyun_duraklat(oturum, dur, anahtar): perde ve kumanda; açık soruyu ve şubenin açık quizini birlikte yönetir
--   public.quiz_duraklat(quiz, dur): hoca (ders oturumu olmadan açılan quiz)
--   public.quiz_nabiz(deneme, cihaz): quiz ekranı kalan süreyi ve duraklamayı sorar
-- Mevcut fonksiyonlar, canlı gövdeleri üzerinde küçük metin değişiklikleriyle yamanır (her yama eski metni bulamazsa hata verir).

alter table public.sessions add column duraklatildi timestamptz;
alter table public.quizzes add column duraklatildi timestamptz;

create or replace function pg_temp.yama(p_fn text, p_eski text, p_yeni text)
returns void
language plpgsql
as $$
declare
  v_tanim text;
begin
  v_tanim := pg_get_functiondef(p_fn::regprocedure);
  if position(p_eski in v_tanim) = 0 then
    raise exception 'yama: eski metin % icinde bulunamadi: %', p_fn, left(p_eski, 80);
  end if;
  execute replace(v_tanim, p_eski, p_yeni);
end;
$$;

-- Adım değişince, soru yeniden açılınca ve ders bitince duraklama kendiliğinden kalkar
create function ozel.duraklama_temizle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.aktif_adim is distinct from old.aktif_adim
     or new.bitti is not null
     or new.soru_durum is null
     or (new.soru_durum = 'acik' and old.soru_durum is distinct from 'acik') then
    new.duraklatildi := null;
  end if;
  return new;
end;
$$;

revoke all on function ozel.duraklama_temizle() from public;

-- Adı sessions_soru_durumu'ndan sonra gelir: o tetikleyicinin yazdığı soru_durum görülür
create trigger sessions_zz_duraklama
  before update on public.sessions
  for each row execute function ozel.duraklama_temizle();

-- Durum: kalan süre duraklama anında donar; telefonlar adim.duraklatildi alanından anlar
select pg_temp.yama('ozel.durum(uuid)', 'o.sure_ezme, o.adim_onbellek,', 'o.sure_ezme, o.duraklatildi, o.adim_onbellek,');
select pg_temp.yama('ozel.durum(uuid)', '- clock_timestamp()', '- coalesce(s.duraklatildi, clock_timestamp())');
select pg_temp.yama('ozel.durum(uuid)', '''adim'', v_adim);', '''adim'', case when s.duraklatildi is not null then v_adim || jsonb_build_object(''duraklatildi'', true) else v_adim end);');
select pg_temp.yama('ozel.etkinlik(uuid,uuid,boolean)', '- clock_timestamp()', '- coalesce(s.duraklatildi, clock_timestamp())');
select pg_temp.yama('ozel.durum_yayinla()', 'or new.sure_ezme is distinct from old.sure_ezme', 'or new.sure_ezme is distinct from old.sure_ezme or new.duraklatildi is distinct from old.duraklatildi');

-- Süre ayarı duraklamada da doğru kalanı korur
select pg_temp.yama('public.sure_ezme_ayarla(uuid,integer,boolean,text)', 'clock_timestamp() - s.soru_basladi', 'coalesce(s.duraklatildi, clock_timestamp()) - s.soru_basladi');
select pg_temp.yama('public.sure_ezme_ayarla(uuid,integer,boolean,text)', 'set soru_basladi = clock_timestamp() - make_interval', 'set soru_basladi = coalesce(duraklatildi, clock_timestamp()) - make_interval');

-- Duraklatılmışken cevap, katkı ve joker alınmaz
select pg_temp.yama(
  'public.cevap_ver(uuid,text,integer)',
  'v_ms := floor(',
  'if exists (select 1 from public.sessions d where d.id = p_session and d.duraklatildi is not null) then return jsonb_build_object(''hata'', ''duraklatildi''); end if;
  v_ms := floor(');
select pg_temp.yama(
  'public.katki_gonder(uuid,text,text,integer)',
  'v_kisi := ozel.katki_kisi(p_session, p_cihaz);',
  'if exists (select 1 from public.sessions d where d.id = p_session and d.duraklatildi is not null) then return jsonb_build_object(''hata'', ''duraklatildi''); end if;
  v_kisi := ozel.katki_kisi(p_session, p_cihaz);');
select pg_temp.yama(
  'public.joker_kullan(uuid,text,text)',
  'v_secenek := ozel.secenekler(p_session, s.soru);',
  'if exists (select 1 from public.sessions d where d.id = p_session and d.duraklatildi is not null) then return jsonb_build_object(''hata'', ''duraklatildi''); end if;
  v_secenek := ozel.secenekler(p_session, s.soru);');

-- Quiz: kalan süre donar, cevap alınmaz
select pg_temp.yama('ozel.quiz_paket(uuid)', 'clock_timestamp() - a.basladi', 'greatest(coalesce(z.duraklatildi, clock_timestamp()), a.basladi) - a.basladi');
select pg_temp.yama('ozel.quiz_paket(uuid)', '''bitti'', a.bitti is not null,', '''quiz'', z.id, ''duraklatildi'', z.duraklatildi is not null, ''bitti'', a.bitti is not null,');
select pg_temp.yama(
  'public.quiz_cevapla(uuid,text,uuid,integer)',
  'if extract(epoch from (clock_timestamp() - r.basladi))',
  'if exists (select 1 from public.quizzes d where d.id = r.quiz_id and d.duraklatildi is not null) then return jsonb_build_object(''hata'', ''duraklatildi''); end if;
  if extract(epoch from (clock_timestamp() - r.basladi))');

create function ozel.quiz_duraklat(p_quiz uuid, p_dur boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_an timestamptz;
begin
  select q.duraklatildi into v_an from public.quizzes q where q.id = p_quiz and q.durum = 'acik' for update;
  if not found or p_dur = (v_an is not null) then
    return;
  end if;
  if p_dur then
    update public.quizzes set duraklatildi = clock_timestamp() where id = p_quiz;
  else
    -- Duraklamada başlayan deneme hiç süre harcamamış sayılır
    update public.quiz_attempts a set basladi = a.basladi + (clock_timestamp() - greatest(a.basladi, v_an))
     where a.quiz_id = p_quiz and a.bitti is null;
    update public.quizzes set basladi = basladi + (clock_timestamp() - v_an), duraklatildi = null where id = p_quiz;
  end if;
  begin
    perform realtime.send(jsonb_build_object('duraklatildi', p_dur), 'duraklat', 'quiz:' || p_quiz::text, false);
  exception when others then
    null;
  end;
end;
$$;

revoke all on function ozel.quiz_duraklat(uuid, boolean) from public;

create function public.quiz_duraklat(p_quiz uuid, p_dur boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.quiz_benim(p_quiz) then
    raise exception 'quiz bulunamadi' using errcode = 'P0002';
  end if;
  perform ozel.quiz_duraklat(p_quiz, coalesce(p_dur, false));
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function public.quiz_duraklat(uuid, boolean) from public;
revoke all on function public.quiz_duraklat(uuid, boolean) from anon;
grant execute on function public.quiz_duraklat(uuid, boolean) to authenticated;

create function public.oyun_duraklat(p_session uuid, p_dur boolean, p_anahtar text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s record;
  q record;
  v_quiz boolean := false;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select o.course_id, o.soru_durum, o.duraklatildi, o.bitti into s from public.sessions o where o.id = p_session for update;
  if not found or s.bitti is not null then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  for q in select z.id from public.quizzes z where z.course_id = s.course_id and z.durum = 'acik' loop
    perform ozel.quiz_duraklat(q.id, coalesce(p_dur, false));
    v_quiz := true;
  end loop;
  if coalesce(p_dur, false) then
    if s.soru_durum is null and not v_quiz then
      return jsonb_build_object('hata', 'durdurulacak_yok');
    end if;
    if s.soru_durum is not null and s.duraklatildi is null then
      update public.sessions set duraklatildi = clock_timestamp() where id = p_session;
    end if;
  elsif s.duraklatildi is not null then
    update public.sessions
       set soru_basladi = soru_basladi + (clock_timestamp() - duraklatildi), duraklatildi = null
     where id = p_session;
  end if;
  return jsonb_build_object('durum', 'tamam', 'duraklatildi', coalesce(p_dur, false), 'quiz', v_quiz);
end;
$$;

revoke all on function public.oyun_duraklat(uuid, boolean, text) from public;
grant execute on function public.oyun_duraklat(uuid, boolean, text) to anon, authenticated;

create function public.quiz_nabiz(p_attempt uuid, p_cihaz text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r record;
begin
  select a.cihaz_id, a.bitti, a.basladi, z.durum, z.sure_dk, z.duraklatildi into r
  from public.quiz_attempts a
  join public.quizzes z on z.id = a.quiz_id
  where a.id = p_attempt;
  if not found or p_cihaz is null or r.cihaz_id <> p_cihaz then
    return jsonb_build_object('hata', 'kimlik_yok');
  end if;
  return jsonb_build_object(
    'duraklatildi', r.duraklatildi is not null,
    'kapali', r.durum <> 'acik' or r.bitti is not null,
    'kalan_ms', greatest(0, r.sure_dk * 60000 - floor(extract(epoch from (greatest(coalesce(r.duraklatildi, clock_timestamp()), r.basladi) - r.basladi)) * 1000))::integer);
end;
$$;

revoke all on function public.quiz_nabiz(uuid, text) from public;
grant execute on function public.quiz_nabiz(uuid, text) to anon, authenticated;

-- Kumanda açık quizi ve duraklamasını görür
select pg_temp.yama(
  'public.kumanda_durumu(uuid,text)',
  '''hedef_adim'', case',
  '''quiz'', (select jsonb_build_object(''duraklatildi'', z.duraklatildi is not null) from public.quizzes z where z.course_id = v_course and z.durum = ''acik'' order by z.basladi desc limit 1),
''hedef_adim'', case');

-- ===========================================================================
-- 0085_duraklatma_atis_penceresi.sql
-- ===========================================================================

-- 0085: Duraklatma atış ve hamle pencerelerini de dondurur (v0.109)
-- Açık atış kayıtlarının (beceri, hedef, nişan, kale, kavga) başlangıç anı, devam edilince duraklama süresi kadar ileri alınır:
-- sunucudaki "ne kadar geçti" hesabı telefondaki donmuş saatle aynı kalır. Duraklamadan sonra açılan kayda dokunulmaz.
-- 0084 uygulanmış olmalıdır.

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

select pg_temp.yama('public.oyun_duraklat(uuid,boolean,text)', 'v_quiz boolean := false;', 'v_quiz boolean := false;
  v_fark interval;');
select pg_temp.yama(
  'public.oyun_duraklat(uuid,boolean,text)',
  'elsif s.duraklatildi is not null then
',
  'elsif s.duraklatildi is not null then
    v_fark := clock_timestamp() - s.duraklatildi;
    update public.beceri_atislari set basladi = basladi + v_fark where session_id = p_session and atildi is null and basladi < s.duraklatildi;
    update public.hedef_atislari set basladi = basladi + v_fark where session_id = p_session and atildi is null and basladi < s.duraklatildi;
    update public.kale_hamleleri set basladi = basladi + v_fark where session_id = p_session and atildi is null and basladi < s.duraklatildi;
    update public.kavga_hamleleri set basladi = basladi + v_fark where session_id = p_session and atildi is null and basladi < s.duraklatildi;
    update public.nisan_haklari set basladi = basladi + v_fark where session_id = p_session and bitti is null and basladi < s.duraklatildi;
');

-- ===========================================================================
-- 0086_dart_farki.sql
-- ===========================================================================

-- 0086: Dart, okçuluktan gerçekten ayrılır (v0.111)
-- 1) Nişan hızlanır: dartta yatay salınım 1700 -> 1350 ms, dikey 1300 -> 1000 ms (okçuluk ve rüzgâr aynı).
-- 2) Puan: okçuluk halka x 10 olarak kalır; dartta puan halkanın karesidir (kenar 1, 5. halka 25, tam isabet 100, altın nokta 121).
--    Dart az isabet edene cimri, merkeze vurana cömert; okçuluk daha dengelidir.
-- TS karşılığı: src/lib/hedef.ts (hedefKonumu, hedefPuani). 0055 ve 0056 uygulanmış olmalıdır.

create or replace function ozel.hedef_konumu(p_bicim text, p_tohum integer, p_ms integer, out x double precision, out y double precision)
returns record
language sql
immutable
set search_path = ''
as $$
  select
    0.85 * sin(2 * pi() * p_ms / case when p_bicim = 'dart' then 1350 else 2300 end + 2 * pi() * (p_tohum % 997) / 997.0)
      + case when p_bicim = 'dart' then 0 else ((p_tohum % 61) - 30) / 100.0 end,
    0.70 * sin(2 * pi() * p_ms / case when p_bicim = 'dart' then 1000 else 1700 end + 2 * pi() * (p_tohum % 991) / 991.0)
      + case when p_bicim = 'dart' then 0 else ((p_tohum % 37) - 18) / 200.0 end
$$;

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

select pg_temp.yama(
  'ozel.hedef_isle(uuid,uuid,text,integer,boolean)',
  'puan = round(h.halka * 10 * (case when a.zor',
  'puan = round((case when b.bicim = ''dart'' then h.halka * h.halka else h.halka * 10 end) * (case when a.zor');

-- ===========================================================================
-- 0087_sube_sirasi.sql
-- ===========================================================================

-- 0087: şubelerin elle sıralanabilmesi. courses.sira boşsa şubeler adlarına göre doğal sırada (A, B, 1, 2, 10) görünür;
-- dolduysa küçük sayı önce gelir. Mevcut satırlar ve RLS politikaları değişmez.
alter table public.courses add column sira integer check (sira between 0 and 1000);

-- ===========================================================================
-- 0088_gorselli_anket.sql
-- ===========================================================================

-- 0088: görselli anket. Mevcut "oylama" adımının iki yeni kipi (lesson_steps.ayar.mod), tablo ve şema değişmez:
--   gorsel_secim    : 2-6 seçenek (ayar.secenekler = [{ad, gorsel}]); öğrenci birini seçer (contributions.taraf = seçenek no).
--   gorsel_siralama : aynı seçenekler; öğrenci hepsini sıralar (contributions.metin = "2,0,1", taraf = 0).
-- ozel.etkinlik: sonuç açıklanınca sayilar (seçimde oy, sıralamada Borda puanı) ve siralamalar (dizilim ve kişi sayısı) döner.
-- katki_gonder: seçenek numarasını ve sıralamanın geçerliliğini (her seçenek bir kez) sunucuda denetler.

create function ozel.anket_sonucu(p_session uuid, p_step uuid, p_mod text, p_n integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when p_mod = 'gorsel_secim' then jsonb_build_object('sayilar', (
      select jsonb_agg(coalesce(g.n, 0) order by i.i)
      from generate_series(0, p_n - 1) as i(i)
      left join (select k.taraf::integer as secim, count(*)::integer as n from public.contributions k
                 where k.session_id = p_session and k.step_id = p_step group by k.taraf) g on g.secim = i.i))
    else jsonb_build_object(
      'sayilar', (
        select jsonb_agg(coalesce(b.puan, 0) order by i.i)
        from generate_series(0, p_n - 1) as i(i)
        left join (
          select t.val::integer as secim, sum(p_n - t.pos)::integer as puan
          from public.contributions k
          cross join lateral regexp_split_to_table(k.metin, ',') with ordinality as t(val, pos)
          where k.session_id = p_session and k.step_id = p_step
          group by t.val::integer) b on b.secim = i.i),
      'siralamalar', coalesce((
        select jsonb_agg(jsonb_build_object('o', d.metin, 'n', d.n) order by d.n desc, d.metin)
        from (select k.metin, count(*)::integer as n from public.contributions k
              where k.session_id = p_session and k.step_id = p_step group by k.metin order by count(*) desc, k.metin limit 300) d
      ), '[]'::jsonb))
    end;
$$;
revoke all on function ozel.anket_sonucu(uuid, uuid, text, integer) from public, anon, authenticated;

create or replace function ozel.etkinlik(p_session uuid, p_adim uuid, p_hepsi boolean default false)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when st.tur = 'video' then jsonb_build_object('video', st.ayar ->> 'url', 'soru', st.ayar ->> 'baslik')
    else jsonb_build_object(
      'soru', st.ayar ->> 'soru',
      'soru_durum', s.soru_durum,
      'cevap_sayisi', (select count(distinct k.kisi) from public.contributions k where k.session_id = s.id and k.step_id = st.id),
      'sure_sn', case when (st.ayar ->> 'sure_sn') ~ '^[0-9]{1,3}$' and (st.ayar ->> 'sure_sn')::int between 5 and 600
                      then (st.ayar ->> 'sure_sn')::int end,
      'kalan_ms', case when s.soru_durum = 'acik' and (st.ayar ->> 'sure_sn') ~ '^[0-9]{1,3}$'
                            and (st.ayar ->> 'sure_sn')::int between 5 and 600
                       then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => (st.ayar ->> 'sure_sn')::int) - coalesce(s.duraklatildi, clock_timestamp()))) * 1000))::integer end
    ) || case
      when st.tur = 'fikir' then jsonb_build_object(
        'gizli_cevap', (st.ayar ->> 'mod' = 'acik' and not (p_hepsi or s.soru_durum = 'sonuc')),
        'fikirler', case
          when st.ayar ->> 'mod' = 'acik' and not (p_hepsi or s.soru_durum = 'sonuc') then '[]'::jsonb
          else coalesce((
            select jsonb_agg(jsonb_build_object('m', f.metin, 'n', f.sayi) order by f.sayi desc, f.ilk)
            from (
              select min(k.metin) as metin, count(*) as sayi, min(k.zaman) as ilk
              from public.contributions k
              where k.session_id = s.id and k.step_id = st.id and not k.gizli
              group by lower(k.metin)
              order by count(*) desc, min(k.zaman)
              limit case when st.ayar ->> 'mod' in ('acik', 'firtina') then 200 else 60 end
            ) f
          ), '[]'::jsonb)
        end,
        'mod', coalesce(st.ayar ->> 'mod', 'bulut')
      )
      else jsonb_build_object(
        'etiketler', case
          when jsonb_typeof(st.ayar -> 'etiketler') = 'array' and jsonb_array_length(st.ayar -> 'etiketler') = 2
            then st.ayar -> 'etiketler'
          else '["Katılıyorum", "Katılmıyorum"]'::jsonb
        end,
        'sayilar', case when p_hepsi or s.soru_durum = 'sonuc' then (
          select jsonb_build_array(count(*) filter (where k.taraf = 0), count(*) filter (where k.taraf = 1))
          from public.contributions k where k.session_id = s.id and k.step_id = st.id
        ) end,
        'gerekceler', case when p_hepsi or s.soru_durum = 'sonuc' then coalesce((
          select jsonb_agg(jsonb_build_object('t', g.taraf, 'm', g.metin) order by g.zaman desc)
          from (
            select k.taraf, k.metin, k.zaman
            from public.contributions k
            where k.session_id = s.id and k.step_id = st.id and not k.gizli and k.metin <> ''
            order by k.zaman desc
            limit 40
          ) g
        ), '[]'::jsonb) end
      )
    end
    || case
      when st.tur = 'oylama' and st.ayar ->> 'mod' in ('gorsel_secim', 'gorsel_siralama')
           and jsonb_typeof(st.ayar -> 'secenekler') = 'array' then
        jsonb_build_object('anket', replace(st.ayar ->> 'mod', 'gorsel_', ''), 'anket_secenekleri', st.ayar -> 'secenekler')
        || case when p_hepsi or s.soru_durum = 'sonuc'
                then ozel.anket_sonucu(s.id, st.id, st.ayar ->> 'mod', jsonb_array_length(st.ayar -> 'secenekler'))
                     || case when st.ayar ->> 'mod' = 'gorsel_siralama' then jsonb_build_object('gerekceler', '[]'::jsonb) else '{}'::jsonb end
                else '{}'::jsonb end
      else '{}'::jsonb
    end
  end
  from public.sessions s
  join public.lesson_steps st on st.id = p_adim
  where s.id = p_session;
$$;

create or replace function public.katki_gonder(p_session uuid, p_cihaz text, p_metin text, p_taraf integer default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r        record;
  v_kisi   text;
  v_metin  text := regexp_replace(btrim(coalesce(p_metin, '')), '\s+', ' ', 'g');
  v_sayi   integer;
  v_en     integer;
  v_hak    integer;
  v_taraf  integer := p_taraf;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;

  select s.aktif_adim, s.soru_durum, s.soru_basladi, s.sure_ezme, s.bitti, st.tur, st.ayar ->> 'mod' as mod,
         case when jsonb_typeof(st.ayar -> 'secenekler') = 'array' then jsonb_array_length(st.ayar -> 'secenekler') else 0 end as n,
         case when (st.ayar ->> 'sure_sn') ~ '^[0-9]{1,3}$' and (st.ayar ->> 'sure_sn')::int between 5 and 600
              then (st.ayar ->> 'sure_sn')::int end as sure
    into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur in ('fikir', 'oylama')
  where s.id = p_session;

  if not found then
    return jsonb_build_object('hata', 'etkinlik_yok');
  end if;
  if r.bitti is not null or r.soru_durum is distinct from 'acik' then
    return jsonb_build_object('hata', 'kapali');
  end if;
  if r.sure is not null and r.soru_basladi is not null
     and clock_timestamp() > r.soru_basladi + make_interval(secs => coalesce(r.sure_ezme, r.sure)) + interval '1.5 seconds' then
    return jsonb_build_object('hata', 'sure_bitti');
  end if;

  if exists (select 1 from public.sessions d where d.id = p_session and d.duraklatildi is not null) then return jsonb_build_object('hata', 'duraklatildi'); end if;
  v_kisi := ozel.katki_kisi(p_session, p_cihaz);
  perform pg_advisory_xact_lock(hashtext(v_kisi));

  if (select count(*) from public.contributions k where k.session_id = p_session and k.step_id = r.aktif_adim) >= 2000 then
    return jsonb_build_object('hata', 'dolu');
  end if;

  if r.tur = 'fikir' then
    v_en := case r.mod when 'acik' then 300 when 'firtina' then 120 else 40 end;
    v_hak := case r.mod when 'acik' then 1 else 3 end;
    if length(v_metin) < 2 then
      return jsonb_build_object('hata', 'metin_kisa');
    end if;
    if length(v_metin) > v_en then
      return jsonb_build_object('hata', 'metin_uzun');
    end if;
    select count(*) into v_sayi from public.contributions k
    where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi;
    if v_sayi >= v_hak then
      return jsonb_build_object('hata', 'sinir');
    end if;
    if exists (
      select 1 from public.contributions k
      where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi and lower(k.metin) = lower(v_metin)
    ) then
      return jsonb_build_object('hata', 'ayni');
    end if;
    insert into public.contributions (session_id, step_id, kisi, metin) values (p_session, r.aktif_adim, v_kisi, v_metin);
    return jsonb_build_object('durum', 'tamam', 'kalan', v_hak - 1 - v_sayi);
  end if;

  if r.mod = 'gorsel_siralama' and r.n between 2 and 6 then
    -- metin "2,0,1": her seçenek numarası bir kez geçmeli
    if v_metin !~ '^[0-5](,[0-5]){1,5}$' or (
         select count(distinct x::integer) <> r.n or max(x::integer) <> r.n - 1 or count(*) <> r.n
         from regexp_split_to_table(v_metin, ',') as x) then
      return jsonb_build_object('hata', 'siralama_gecersiz');
    end if;
    v_taraf := 0;
  elsif r.mod = 'gorsel_secim' and r.n between 2 and 6 then
    if v_taraf is null or v_taraf < 0 or v_taraf >= r.n then
      return jsonb_build_object('hata', 'taraf_gecersiz');
    end if;
  elsif v_taraf is null or v_taraf not in (0, 1) then
    return jsonb_build_object('hata', 'taraf_gecersiz');
  end if;
  if length(v_metin) > 200 then
    return jsonb_build_object('hata', 'metin_uzun');
  end if;
  insert into public.contributions as k (session_id, step_id, kisi, taraf, metin)
  values (p_session, r.aktif_adim, v_kisi, v_taraf, v_metin)
  on conflict (session_id, step_id, kisi) where taraf is not null
  do update set taraf = excluded.taraf,
                gizli = k.gizli and k.metin = excluded.metin,
                metin = excluded.metin,
                zaman = now();
  return jsonb_build_object('durum', 'tamam', 'kalan', 0);
end;
$$;

-- Seçenek numarası 0-5 olabilsin (eskiden yalnız 0 ve 1)
alter table public.contributions drop constraint contributions_taraf_check;
alter table public.contributions add constraint contributions_taraf_check check (taraf between 0 and 5);

-- ===========================================================================
-- 0089_sahne_notu.sql
-- ===========================================================================

-- 0089: hocanın sahne durumu oturuma da yazılır (podyumun açık olması ve Zapoot sonrası dönüş noktası).
-- Şimdiye kadar yalnız tarayıcıda (localStorage) duruyordu; sayfa başka cihazda ya da yeni sekmede açılınca kaybolurdu.
-- Sütunu yalnızca dersin hocası okur ve yazar (sessions üzerindeki mevcut RLS); öğrenci verisi ders_durumu() ile gelir, bu sütun oraya girmez.
alter table public.sessions
  add column sahne_notu jsonb not null default '{}'::jsonb
  check (jsonb_typeof(sahne_notu) = 'object' and pg_column_size(sahne_notu) <= 4096);

-- ===========================================================================
-- 0090_anket_on_secenek.sql
-- ===========================================================================

-- 0090: anket ve sıralama en çok 10 seçenek (eskiden 6). Şema aynı kalır; yalnız katki_gonder'in sınırları ve contributions.taraf kısıtı genişler:
--   * seçenek sayısı 2-10 (lesson_steps.ayar.secenekler), sıralamada metin "9,0,3,..." en çok 10 rakam, her seçenek tam bir kez;
--   * contributions.taraf 0-9 (seçimde seçenek numarası).
-- ozel.anket_sonucu ve ozel.etkinlik seçenek sayısına göre zaten değişkendir (generate_series(0, n-1)), onlara dokunulmaz.

create or replace function public.katki_gonder(p_session uuid, p_cihaz text, p_metin text, p_taraf integer default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r        record;
  v_kisi   text;
  v_metin  text := regexp_replace(btrim(coalesce(p_metin, '')), '\s+', ' ', 'g');
  v_sayi   integer;
  v_en     integer;
  v_hak    integer;
  v_taraf  integer := p_taraf;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;

  select s.aktif_adim, s.soru_durum, s.soru_basladi, s.sure_ezme, s.bitti, st.tur, st.ayar ->> 'mod' as mod,
         case when jsonb_typeof(st.ayar -> 'secenekler') = 'array' then jsonb_array_length(st.ayar -> 'secenekler') else 0 end as n,
         case when (st.ayar ->> 'sure_sn') ~ '^[0-9]{1,3}$' and (st.ayar ->> 'sure_sn')::int between 5 and 600
              then (st.ayar ->> 'sure_sn')::int end as sure
    into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur in ('fikir', 'oylama')
  where s.id = p_session;

  if not found then
    return jsonb_build_object('hata', 'etkinlik_yok');
  end if;
  if r.bitti is not null or r.soru_durum is distinct from 'acik' then
    return jsonb_build_object('hata', 'kapali');
  end if;
  if r.sure is not null and r.soru_basladi is not null
     and clock_timestamp() > r.soru_basladi + make_interval(secs => coalesce(r.sure_ezme, r.sure)) + interval '1.5 seconds' then
    return jsonb_build_object('hata', 'sure_bitti');
  end if;

  if exists (select 1 from public.sessions d where d.id = p_session and d.duraklatildi is not null) then return jsonb_build_object('hata', 'duraklatildi'); end if;
  v_kisi := ozel.katki_kisi(p_session, p_cihaz);
  perform pg_advisory_xact_lock(hashtext(v_kisi));

  if (select count(*) from public.contributions k where k.session_id = p_session and k.step_id = r.aktif_adim) >= 2000 then
    return jsonb_build_object('hata', 'dolu');
  end if;

  if r.tur = 'fikir' then
    v_en := case r.mod when 'acik' then 300 when 'firtina' then 120 else 40 end;
    v_hak := case r.mod when 'acik' then 1 else 3 end;
    if length(v_metin) < 2 then
      return jsonb_build_object('hata', 'metin_kisa');
    end if;
    if length(v_metin) > v_en then
      return jsonb_build_object('hata', 'metin_uzun');
    end if;
    select count(*) into v_sayi from public.contributions k
    where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi;
    if v_sayi >= v_hak then
      return jsonb_build_object('hata', 'sinir');
    end if;
    if exists (
      select 1 from public.contributions k
      where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi and lower(k.metin) = lower(v_metin)
    ) then
      return jsonb_build_object('hata', 'ayni');
    end if;
    insert into public.contributions (session_id, step_id, kisi, metin) values (p_session, r.aktif_adim, v_kisi, v_metin);
    return jsonb_build_object('durum', 'tamam', 'kalan', v_hak - 1 - v_sayi);
  end if;

  if r.mod = 'gorsel_siralama' and r.n between 2 and 10 then
    -- metin "2,0,1": her seçenek numarası bir kez geçmeli
    if v_metin !~ '^[0-9](,[0-9]){1,9}$' or (
         select count(distinct x::integer) <> r.n or max(x::integer) <> r.n - 1 or count(*) <> r.n
         from regexp_split_to_table(v_metin, ',') as x) then
      return jsonb_build_object('hata', 'siralama_gecersiz');
    end if;
    v_taraf := 0;
  elsif r.mod = 'gorsel_secim' and r.n between 2 and 10 then
    if v_taraf is null or v_taraf < 0 or v_taraf >= r.n then
      return jsonb_build_object('hata', 'taraf_gecersiz');
    end if;
  elsif v_taraf is null or v_taraf not in (0, 1) then
    return jsonb_build_object('hata', 'taraf_gecersiz');
  end if;
  if length(v_metin) > 200 then
    return jsonb_build_object('hata', 'metin_uzun');
  end if;
  insert into public.contributions as k (session_id, step_id, kisi, taraf, metin)
  values (p_session, r.aktif_adim, v_kisi, v_taraf, v_metin)
  on conflict (session_id, step_id, kisi) where taraf is not null
  do update set taraf = excluded.taraf,
                gizli = k.gizli and k.metin = excluded.metin,
                metin = excluded.metin,
                zaman = now();
  return jsonb_build_object('durum', 'tamam', 'kalan', 0);
end;
$$;

-- Seçenek numarası 0-9 olabilsin (0088'de 0-5 idi)
alter table public.contributions drop constraint contributions_taraf_check;
alter table public.contributions add constraint contributions_taraf_check check (taraf between 0 and 9);

-- ===========================================================================
-- 0091_slayt_gorseli_varsayilan.sql
-- ===========================================================================

-- 0091: slayt görseli varsayılan olarak öğrencinin telefonuna gider (telefon modu ön koşul değil).
--
-- Hoca kararı (15 Aralık 2026): öğrenci telefonunda slayt varsayılan olarak resim gösterilir. 0033 (14 Kasım) görseli yalnız telefon modunda
-- tutuyordu; depo trafiği (ücretsiz plan, ayda 5 GB) için bkz. CHANGELOG v0.128.0: görseller webp ve ortalama 38 KB, istemci önbelleği
-- aynı slaytı yeniden indirmez, veri tasarrufu anahtarı yazı gösterir.
--   * ozel.adim_statik: 'gorsel' yolu telefon modundan bağımsız (görseller hazırsa).
--   * gorsel_gorunur (depo okuma kuralı): açık dersin perdedeki slaytı ve aynı sunumun SONRAKİ sayfası okunabilir (istemci bir ileri slaytı
--     önceden indirir). Biten derste, başka sunumda, görseli hazır olmayan sunumda hiçbir şey okunmaz.
--   * Açık oturumlarda slayt adımının önbelleği yenilenir (eski önbellekte görsel yolu yok).

-- Adımın değişmeyen kısmı. Alt çizgili anahtarlar telefona gönderilmez.
create or replace function ozel.adim_statik(p_session uuid, p_lesson uuid, p_adim uuid, p_telefon boolean)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
      'id', a.id,
      'tur', a.tur,
      'sira', a.no,
      'toplam', a.toplam,
      'final_turu', (a.tur_id is not null and a.toplam >= 6 and a.no > a.toplam - 3),
      'sunum', p.ad,
      'sayfa_no', a.sayfa_no,
      'sayfa_sayisi', p.sayfa_sayisi,
      'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
      'gorsel', case when a.tur = 'slayt' and p.gorseller_hazir
        then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end,
      '_telefon', p_telefon
    ) || case when a.tur = 'soru' then (
      select jsonb_build_object(
        'soru', q.soru,
        'secenekler', to_jsonb(x.l),
        'sure_sn', q.sure_sn,
        '_dogru', array_position(x.l, q.dogru) - 1
      )
      from public.questions q, lateral (select ozel.secenekler(p_session, q.id) as l) x
      where q.id = a.question_id
    ) else '{}'::jsonb end
  from (
    select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
    from public.lesson_steps st
    where st.lesson_id = p_lesson
      -- Oyun turlarında sıra ve toplam yalnızca etkin turun adımlarını sayar (eski turların adımları saymaz)
      and st.tur_id is not distinct from (select x.tur_id from public.lesson_steps x where x.id = p_adim)
  ) a
  left join public.presentations p on p.id = a.presentation_id
  where a.id = p_adim;
$$;

create or replace function public.gorsel_gorunur(p_yol text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.sessions s
    join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'slayt'
    join public.presentations p on p.id = st.presentation_id
    where s.bitti is null
      and p.gorseller_hazir
      and split_part(p_yol, '/', 1) = p.subject_id::text
      and split_part(p_yol, '/', 2) = p.id::text
      and split_part(p_yol, '/', 3) ~ '^[0-9]{1,4}$'
      and split_part(p_yol, '/', 3)::integer in (st.sayfa_no, st.sayfa_no + 1)
      and split_part(p_yol, '/', 3)::integer <= coalesce(p.sayfa_sayisi, st.sayfa_no)
  );
$$;

-- Açık oturumlarda slayt adımının önbelleği yeni biçimle yazılır
update public.sessions s
   set adim_onbellek = ozel.adim_statik(s.id, s.lesson_id, s.aktif_adim, s.telefon_modu)
 where s.bitti is null and s.aktif_adim is not null and s.adim_onbellek ->> 'tur' = 'slayt';

-- ===========================================================================
-- 0092_eski_oturum_ve_icerik_silme.sql
-- ===========================================================================

-- 0092: Unutulan oturumların kapanması ve akışı kullanılmış içeriğin silinebilmesi
--
-- 1. ozel.eski_oturumlari_kapat(): 12 saatten uzun süredir açık olan ve son 2 saatte yoklama, cevap ya da katkı almamış
--    oturumları kapatır (yoklama_acik = false, bitti = now(), bitis_nedeni = 'sure'). Hiçbir kayıt silinmez; hoca dersi
--    oturum sayfasından yeniden açabilir. pg_cron ile saatte bir çalışır.
-- 2. ozel.oturum_akisi_denetle(): akış silinince sessions.lesson_id kendiliğinden null olur (on delete set null), ama
--    aktif_adim dolu kaldığı için denetim "adim bu akista yok" (23514) deyip silmeyi durduruyordu. Oturumun akışı
--    kaldırılınca adımı da boşaltılır. Denetimin geri kalanı 0067'deki gibidir.

create function ozel.eski_oturumlari_kapat()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  update public.sessions s
     set yoklama_acik = false, bitti = now(), bitis_nedeni = 'sure'
   where s.bitti is null
     and s.basladi < now() - interval '12 hours'
     and not exists (select 1 from public.attendance a where a.session_id = s.id and a.zaman > now() - interval '2 hours')
     and not exists (select 1 from public.responses r where r.session_id = s.id and r.zaman > now() - interval '2 hours')
     and not exists (select 1 from public.contributions k where k.session_id = s.id and k.zaman > now() - interval '2 hours');
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;
revoke all on function ozel.eski_oturumlari_kapat() from public;

create or replace function ozel.oturum_akisi_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.lesson_id is null and old.lesson_id is not null then
    new.aktif_adim := null;
  end if;
  if new.lesson_id is not null
     and (tg_op = 'INSERT' or new.lesson_id is distinct from old.lesson_id)
     and not exists (
       select 1 from public.lessons l
       join public.courses c on c.subject_id = l.subject_id
       where l.id = new.lesson_id and c.id = new.course_id
     )
     and not exists (
       select 1 from public.courses c
       join public.lessons l on l.id = new.lesson_id
       join public.subjects k on k.id = l.subject_id and k.teacher_id = c.teacher_id
       where c.id = new.course_id and c.kod = '__etkinlik_prova'
     ) then
    raise exception 'akis bu derse ait degil' using errcode = '23514';
  end if;
  if new.aktif_adim is not null
     and (tg_op = 'INSERT' or new.aktif_adim is distinct from old.aktif_adim or new.lesson_id is distinct from old.lesson_id)
     and not exists (select 1 from public.lesson_steps st where st.id = new.aktif_adim and st.lesson_id = new.lesson_id) then
    raise exception 'adim bu akista yok' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- Saatte bir (etkinlik temizliğinden 20 dakika sonra); yerel testte pg_cron yoktur
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('eski-oturum-kapatma', '37 * * * *', 'select ozel.eski_oturumlari_kapat()');
  end if;
end $$;

-- ===========================================================================
-- 0093_ders_saatleri.sql
-- ===========================================================================

-- 0093: Şubenin haftalık ders günü ve saati. Ana sayfa bugünkü dersi bununla öne çıkarır.
-- Biçim: "gün SS:DD" parçaları, virgülle (gün 1 Pazartesi, 7 Pazar): '2 10:00' ya da '2 10:00,4 14:00'. En çok 7 ders.
-- Boş bırakılabilir; mevcut satırlar, yetkiler ve RLS politikaları değişmez.
alter table public.courses add column ders_saatleri text
  check (ders_saatleri ~ '^[1-7] ([01][0-9]|2[0-3]):[0-5][0-9](,[1-7] ([01][0-9]|2[0-3]):[0-5][0-9]){0,6}$');

-- ===========================================================================
-- 0094_yoklama_var.sql
-- ===========================================================================

-- 0094: Dersten düşüp başka bir tarayıcıdan dönen öğrenci
--
-- numarayla_katil, yoklamanın yalnız bu cihazdan verilip verilmediğini söylüyordu ('yoklama'). Kamera uygulamasının içindeki
-- tarayıcıdan yoklama verip sonra Chrome'dan dönen öğrenci bu yüzden "yoklamaya gir" uyarısı görüyordu. Yanıta 'yoklama_var'
-- eklendi: öğrencinin bu oturumda, hangi cihazdan olursa olsun, yoklaması var mı. Yoklama yazma kuralı değişmez.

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
  return jsonb_build_object('durum', 'tamam', 'ad', v_ad, 'yoklama', v_yazildi,
    -- Yoklama başka bir tarayıcıdan verilmiş olabilir; telefon yoklamayı yeniden istemez
    'yoklama_var', exists (select 1 from public.attendance a where a.session_id = p_session and a.student_id = v_ogr.id));
end;
$$;

revoke all on function public.numarayla_katil(uuid, text, text) from public;
grant execute on function public.numarayla_katil(uuid, text, text) to anon, authenticated;

-- ===========================================================================
-- 0095_girisi_serbest_birak.sql
-- ===========================================================================

-- 0095: Numarası başka telefonda kayıtlı öğrenciyi hoca serbest bırakır
--
-- Aynı numarayla ikinci telefondan giriş reddediliyordu ('numara_kullanildi') ve hocanın elinden bir şey gelmiyordu.
-- Artık reddedilen deneme giris_denemeleri'ne yazılır, sinif_goster bunu 'engelli' olarak hocaya döndürür. Hoca izin verirse
-- girisi_yanitla eski telefonun kaydını (ad, cevaplar, puanlar, takım, yoklama) yalnız o denemeyi yapan telefona taşır.
-- Numara başkalarına açılmaz. Aynı ad ve soyad başlangıcını taşıyan üçüncü öğrenci de artık yanlışlıkla reddedilmez.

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
    -- Hoca görsün: bu telefona izin verirse kayıt buraya taşınır (girisi_yanitla)
    if (select count(*) from public.giris_denemeleri g where g.session_id = p_session) < 200 then
      insert into public.giris_denemeleri (session_id, cihaz_id, numara) values (p_session, p_cihaz, v_ogr.ogrenci_no)
      on conflict (session_id, cihaz_id) do update set numara = excluded.numara, zaman = now();
    end if;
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
      -- Adı ve soyadının ilk iki harfi aynı üçüncü öğrenci: numarasının son üç hanesiyle ayrılır
      v_ad := left(v_ilk, 17) || ' ' || left(v_soyad, 1) || '. ' || right(v_ogr.ogrenci_no, 3);
      insert into public.session_players (session_id, cihaz_id, takma_ad, ogrenci_id) values (p_session, p_cihaz, v_ad, v_ogr.id)
      on conflict (session_id, cihaz_id) do update set takma_ad = excluded.takma_ad, ogrenci_id = excluded.ogrenci_id;
    end;
  end;
  delete from public.giris_denemeleri g where g.session_id = p_session and g.cihaz_id = p_cihaz;
  if ozel.kod_yoklama_acik(p_session)
     and not exists (select 1 from public.attendance a where a.session_id = p_session and a.cihaz_id = p_cihaz and a.student_id <> v_ogr.id) then
    insert into public.attendance (session_id, student_id, cihaz_id, yontem) values (p_session, v_ogr.id, p_cihaz, 'kod')
    on conflict do nothing;
  end if;
  v_yazildi := exists (select 1 from public.attendance a where a.session_id = p_session and a.student_id = v_ogr.id and a.cihaz_id = p_cihaz);
  return jsonb_build_object('durum', 'tamam', 'ad', v_ad, 'yoklama', v_yazildi,
    -- Yoklama başka bir tarayıcıdan verilmiş olabilir; telefon yoklamayı yeniden istemez
    'yoklama_var', exists (select 1 from public.attendance a where a.session_id = p_session and a.student_id = v_ogr.id));
end;
$$;

revoke all on function public.numarayla_katil(uuid, text, text) from public;
grant execute on function public.numarayla_katil(uuid, text, text) to anon, authenticated;

create or replace function public.sinif_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  return jsonb_build_object(
    'olaylar', coalesce((
      select jsonb_agg(jsonb_build_object('id', o.id, 'tur', o.tur, 'ad', o.ad, 'metin', o.metin, 'durum', o.durum, 'zaman', o.zaman) order by o.zaman, o.id)
      from public.sinif_olaylari o
      where o.session_id = p_session and o.durum <> 'tamam'
    ), '[]'::jsonb),
    -- Numarası başka telefonda kayıtlı olduğu için giremeyenler (perdede görünür: ad ve soyadın baş harfi)
    'engelli', coalesce((
      select jsonb_agg(jsonb_build_object('id', g.cihaz_id, 'ad', p.takma_ad) order by g.zaman)
      from public.giris_denemeleri g
      join public.sessions s on s.id = g.session_id and s.bitti is null
      join public.students st on st.course_id = s.course_id and lower(st.ogrenci_no) = lower(g.numara)
      join public.session_players p on p.session_id = g.session_id and p.ogrenci_id = st.id and p.cihaz_id <> g.cihaz_id
      where g.session_id = p_session
    ), '[]'::jsonb),
    'mola', coalesce((select d.mola from public.sinif_durum d where d.session_id = p_session), false),
    'cekilis', coalesce((select d.cekilis from public.sinif_durum d where d.session_id = p_session), 0),
    'katilan', (select count(*) from public.attendance a where a.session_id = p_session)
               + (select count(*) from public.session_players p where p.session_id = p_session
                  and not exists (select 1 from public.attendance a where a.session_id = p_session and a.cihaz_id = p.cihaz_id))
  );
end;
$$;

create function public.girisi_yanitla(p_session uuid, p_cihaz text, p_izin boolean, p_anahtar text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ogr   uuid;
  v_eski  text;
  v_tablo text;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select st.id into v_ogr
  from public.giris_denemeleri g
  join public.sessions s on s.id = g.session_id and s.bitti is null
  join public.students st on st.course_id = s.course_id and lower(st.ogrenci_no) = lower(g.numara)
  where g.session_id = p_session and g.cihaz_id = p_cihaz;
  delete from public.giris_denemeleri g where g.session_id = p_session and g.cihaz_id = p_cihaz;
  if not coalesce(p_izin, false) then
    return jsonb_build_object('durum', 'tamam');
  end if;
  if v_ogr is null then
    return jsonb_build_object('hata', 'deneme_yok');
  end if;
  select p.cihaz_id into v_eski from public.session_players p
  where p.session_id = p_session and p.ogrenci_id = v_ogr and p.cihaz_id <> p_cihaz limit 1;
  if v_eski is null then
    return jsonb_build_object('durum', 'tamam');
  end if;
  delete from public.session_players p where p.session_id = p_session and p.cihaz_id = p_cihaz;
  update public.session_players p set cihaz_id = p_cihaz where p.session_id = p_session and p.cihaz_id = v_eski;
  -- Yeni telefonun aynı yerde kaydı varsa (telefon başka öğrencinin elindeyse) o tablo olduğu gibi kalır
  foreach v_tablo in array array['responses', 'takim_uyeleri', 'hedef_atislari', 'nisan_haklari', 'nisan_atislari', 'beceri_atislari',
    'beceri_gunlugu', 'beceri_anketi', 'kale_hamleleri', 'kavga_hamleleri', 'roket_bitirenler'] loop
    begin
      execute format('update public.%I set cihaz_id = $1 where session_id = $2 and cihaz_id = $3', v_tablo) using p_cihaz, p_session, v_eski;
    exception when unique_violation then null;
    end;
  end loop;
  begin
    update public.attendance a set cihaz_id = p_cihaz where a.session_id = p_session and a.student_id = v_ogr and a.cihaz_id = v_eski;
  exception when unique_violation then null;
  end;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function public.girisi_yanitla(uuid, text, boolean, text) from public;
grant execute on function public.girisi_yanitla(uuid, text, boolean, text) to anon, authenticated;

-- ===========================================================================
-- 0096_metin_karti.sql
-- ===========================================================================

-- 0096: Metin kartı akışa eklenebilsin
--
-- Metin kartı, adresi olmayan bir 'video' adımıdır (ayar.kart = true, metin ayar.baslik içinde). Adım kısıtı her videodan
-- https adresi istediği için kart hiç eklenemiyordu. Kart için adres yerine 1-1500 harflik metin aranır.

alter table public.lesson_steps drop constraint lesson_steps_etkinlik_check;
alter table public.lesson_steps
  add constraint lesson_steps_etkinlik_check check (
    case
      when tur in ('fikir', 'oylama') then length(btrim(coalesce(ayar ->> 'soru', ''))) between 1 and 300
      when tur = 'video' and coalesce(ayar ->> 'kart', '') = 'true' and not ayar ? 'url' then length(btrim(coalesce(ayar ->> 'baslik', ''))) between 1 and 1500
      when tur = 'video' then coalesce(ayar ->> 'url', '') ~ '^https://[^\s]{4,255}$'
      when tur = 'oyun' then coalesce(ayar ->> 'oyun', '') in ('takim', 'halat', 'hoca', 'merdiven')
        and length(coalesce(ayar ->> 'baslik', '')) <= 120
        and length(coalesce(ayar ->> 'aciklama', '')) <= 300
      else true
    end
  );

-- ===========================================================================
-- 0097_kumanda_sessizlik.sql
-- ===========================================================================

-- 0097: Kumandaya tek alan: sınıftan son ses geleli kaç saniye oldu
--
-- kumanda_durumu cevabına 'sessiz_sn' eklenir. Yalnız ekranda slayt varken hesaplanır, öbür adımlarda null'dır. Son cevap
-- (responses) ya da son katkı (contributions); derste ikisi de yoksa son yoklama kaydı, o da yoksa dersin başlangıcı.
-- Kumandanın zaten 5 saniyede bir sorduğu cevaba eklenir, yeni istek ve yeni tablo yoktur. Fonksiyonun geri kalanı değişmez.

create or replace function pg_temp.yama(p_fn text, p_eski text, p_yeni text) returns void language plpgsql as $$
declare
  v_tanim text := replace(pg_get_functiondef(p_fn::regprocedure), chr(13), '');
begin
  if (length(v_tanim) - length(replace(v_tanim, p_eski, ''))) / length(p_eski) <> 1 then
    raise exception 'yama yeri tek degil: %', p_fn;
  end if;
  execute replace(v_tanim, p_eski, p_yeni);
end;
$$;

select pg_temp.yama(
  'public.kumanda_durumu(uuid,text)',
  '''katilan'', (select count(*)',
  '''sessiz_sn'', case when v_durum -> ''adim'' ->> ''tur'' = ''slayt'' then (
      select floor(extract(epoch from clock_timestamp() - coalesce(
        greatest((select max(r.zaman) from public.responses r where r.session_id = s.id),
                 (select max(k.zaman) from public.contributions k where k.session_id = s.id)),
        greatest((select max(a.zaman) from public.attendance a where a.session_id = s.id), s.basladi))))::integer
      from public.sessions s where s.id = p_session) end,
    ''katilan'', (select count(*)');

-- ===========================================================================
-- 0098_ara_ekranda_biten_ders.sql
-- ===========================================================================

-- 0098: Ara ekran açıkken biten ders kaldığı adıma döner
--
-- Hızlı durak, çıkış sorusu ve "Geçen ders" oturumu tek adımlık gizli bir akışa geçirir; dönülecek yer sahne notundadır
-- (sahne_notu.donus). Dersi perde bitirirse dönüşü perde yapar. Sahne kapalıyken kumandadan ya da kendiliğinden biten ders ise
-- gizli akışta kalıyor, sonraki ders kaldığı adımı bulamıyordu. Oturum biterken dönüş burada yapılır.
-- Oyun akışlarına dokunulmaz (yarım oyun ders yeniden açılınca sürer). Dönüş yapılamazsa ders yine biter. Yeni tablo yoktur.

create function ozel.ara_adimi_geri_al() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_lesson uuid;
  v_adim   uuid;
begin
  if not exists (
    select 1 from public.lessons l
    where l.id = new.lesson_id and (l.ad like '⚡ Durak %' or l.ad like '⚡ Çıkış %' or l.ad like '⚡ Geçen ders %')
  ) then
    return null;
  end if;

  select k.lesson_id, k.id into v_lesson, v_adim
  from public.lesson_steps k
  join public.lessons l on l.id = k.lesson_id
  join public.courses c on c.id = new.course_id and c.subject_id = l.subject_id
  where k.id::text = new.sahne_notu -> 'donus' ->> 'aktif_adim'
    and k.lesson_id::text = new.sahne_notu -> 'donus' ->> 'lesson_id';
  if v_adim is null then
    return null;
  end if;

  update public.sessions
  set lesson_id = v_lesson, aktif_adim = v_adim, sure_ezme = (new.sahne_notu -> 'donus' ->> 'sure_ezme')::integer
  where id = new.id;
  -- Adım değişince soru kendiliğinden açılır; biten derste açık soru kalmaz
  update public.sessions set soru_durum = 'sonuc' where id = new.id and soru_durum = 'acik';
  return null;
exception when others then
  raise warning 'ara_adimi_geri_al: %', sqlerrm;
  return null;
end;
$$;

revoke all on function ozel.ara_adimi_geri_al() from public;

-- Adı en sonda: durum yayını, dönüşten sonraki hâli en son gönderir
create trigger zz_ara_adimi_geri_al after update of bitti on public.sessions
  for each row when (old.bitti is null and new.bitti is not null)
  execute function ozel.ara_adimi_geri_al();

-- ===========================================================================
-- 0099_deneme_kaldigi_yeri_belirlemez.sql
-- ===========================================================================

-- 0099: Kimsenin katılmadığı bitmiş oturum kumandada kaldığı yeri belirlemez
--
-- Kumandadaki "derse geç" şubenin bu akışta en son kaldığı adıma gider (kumanda_durumu, hedef_adim). Hocanın kendi denemesi de
-- sayıldığı için sıradaki ders denemenin bıraktığı adımdan açılıyordu. Bitmiş ve kimsenin katılmadığı oturum artık atlanır
-- (dersOnerisi.ts bosDeneme ile aynı kural); açık oturum deneme sayılmaz. Oturum kayıtlarına dokunulmaz.

create or replace function pg_temp.yama(p_fn text, p_eski text, p_yeni text) returns void language plpgsql as $$
declare
  v_tanim text := replace(pg_get_functiondef(p_fn::regprocedure), chr(13), '');
begin
  if (length(v_tanim) - length(replace(v_tanim, p_eski, ''))) / length(p_eski) <> 1 then
    raise exception 'yama yeri tek degil: %', p_fn;
  end if;
  execute replace(v_tanim, p_eski, p_yeni);
end;
$$;

select pg_temp.yama(
  'public.kumanda_durumu(uuid,text)',
  'p.id <> p_session',
  'p.id <> p_session
          and (p.bitti is null or exists (select 1 from public.attendance y where y.session_id = p.id)
            or exists (select 1 from public.session_players o where o.session_id = p.id))');

-- ===========================================================================
-- 0100_oyunda_biten_ders.sql
-- ===========================================================================

-- 0100: Oyun sürerken biten dersin kaldığı adım kumandada da bulunur
--
-- Oyun oturumu gizli (⚡) akışa geçirir; dersin yeri sahne notundadır (sahne_notu.donus). Ders oyun sürerken biterse oturum gizli
-- akışta kalır ve sonraki dersin hedef adımı (kumanda_durumu, hedef_adim) onu göremiyordu. Gizli akıştaki oturumda artık dönüş
-- noktasına bakılır (dersOnerisi.ts dersYeri ile aynı kural). Oturum kayıtları değişmez: yarım oyun ders açılınca yine sürer.

create or replace function pg_temp.yama(p_fn text, p_eski text, p_yeni text) returns void language plpgsql as $$
declare
  v_tanim text := replace(pg_get_functiondef(p_fn::regprocedure), chr(13), '');
begin
  if (length(v_tanim) - length(replace(v_tanim, p_eski, ''))) / length(p_eski) <> 1 then
    raise exception 'yama yeri tek degil: %', p_fn;
  end if;
  execute replace(v_tanim, p_eski, p_yeni);
end;
$$;

select pg_temp.yama(
  'public.kumanda_durumu(uuid,text)',
  '(select p.aktif_adim from public.sessions p',
  '(select k.id from public.sessions p
        left join public.lessons og on og.id = p.lesson_id and og.ad like ''⚡%'' and p.sahne_notu -> ''donus'' ->> ''aktif_adim'' is not null');
select pg_temp.yama(
  'public.kumanda_durumu(uuid,text)',
  'on k.id = p.aktif_adim and k.lesson_id = v_lesson',
  'on k.id::text = case when og.id is null then p.aktif_adim::text else p.sahne_notu -> ''donus'' ->> ''aktif_adim'' end and k.lesson_id = v_lesson');
select pg_temp.yama(
  'public.kumanda_durumu(uuid,text)',
  'and p.lesson_id = v_lesson and p.id <> p_session',
  'and (p.lesson_id = v_lesson or og.id is not null) and p.id <> p_session');

-- ===========================================================================
-- 0101_bulmaca_sonucu.sql
-- ===========================================================================

-- 0101: Kare bulmacada kim hangi kelimeyi bildi
--
-- Fikir adımlarının cevapları isimsizdir (contributions.kisi yalnız bir özettir) ve öyle kalır. Bulmaca kelimesi görüş değil,
-- doğrusu belli bir cevaptır: hoca kimin neyi bildiğini görmek ister. Bu fonksiyon yalnız ayar.bulmaca taşıyan adımların
-- cevaplarını adla verir, özeti (kisi) döndürmez; beyin fırtınası ve açık uçlu cevaplar adla eşleşmez. Yalnız dersin hocası okur.
create or replace function public.bulmaca_sonucu(p_session uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.oturum_benim(p_session) then
    raise exception 'oturum bulunamadi' using errcode = 'P0002';
  end if;
  return (
    with cevap as materialized (
      select k.kisi, k.step_id, k.metin, k.zaman, k.id
      from public.contributions k
      join public.lesson_steps st on st.id = k.step_id and st.tur = 'fikir' and jsonb_typeof(st.ayar -> 'bulmaca') = 'object'
      where k.session_id = p_session
    ),
    cihaz as (
      select a.cihaz_id, a.student_id from public.attendance a where a.session_id = p_session
      union
      select p.cihaz_id, p.ogrenci_id from public.session_players p
      where p.session_id = p_session
        and not exists (select 1 from public.attendance a where a.session_id = p_session and a.cihaz_id = p.cihaz_id)
    ),
    -- Aynı öğrencinin iki telefonu tek satırdır
    kisiler as (
      select coalesce(c.student_id::text, c.cihaz_id) as anahtar, min(c.student_id::text)::uuid as student_id,
             min(ozel.oyuncu_adi(p_session, c.cihaz_id)) as ad,
             array_agg(ozel.katki_kisi(p_session, c.cihaz_id)) as ozetler
      from cihaz c
      group by 1
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'ad', coalesce(k.ad, o.ad_soyad, 'Öğrenci'),
      'tam', o.ad_soyad,
      'no', o.ogrenci_no,
      'cevaplar', coalesce((
        select jsonb_agg(jsonb_build_object('a', c.step_id, 'm', c.metin, 'z', c.zaman) order by c.zaman, c.id)
        from cevap c where c.kisi = any (k.ozetler)
      ), '[]'::jsonb)
    ) order by coalesce(o.ad_soyad, k.ad), k.anahtar), '[]'::jsonb)
    from kisiler k
    left join public.students o on o.id = k.student_id
  );
end;
$$;
revoke all on function public.bulmaca_sonucu(uuid) from public, anon;
grant execute on function public.bulmaca_sonucu(uuid) to authenticated;

-- ===========================================================================
-- 0102_ders_bitis_saati.sql
-- ===========================================================================

-- 0102: Ders saatine bitiş eklenir: '2 10:00-11:30,3 14:00-15:20'. Perdedeki sayaç kalan süreyi bununla bulur.
-- Bitişsiz eski biçim ('2 10:00') geçerli kalır; mevcut satırlar, yetkiler ve RLS politikaları değişmez.
alter table public.courses drop constraint courses_ders_saatleri_check;
alter table public.courses add constraint courses_ders_saatleri_check
  check (ders_saatleri ~ '^[1-7] ([01][0-9]|2[0-3]):[0-5][0-9](-([01][0-9]|2[0-3]):[0-5][0-9])?(,[1-7] ([01][0-9]|2[0-3]):[0-5][0-9](-([01][0-9]|2[0-3]):[0-5][0-9])?){0,6}$');
