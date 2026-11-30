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
