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
