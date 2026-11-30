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
