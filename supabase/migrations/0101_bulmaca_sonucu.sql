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
