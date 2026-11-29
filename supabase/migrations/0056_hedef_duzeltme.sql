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
