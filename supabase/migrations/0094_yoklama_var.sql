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
