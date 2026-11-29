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
