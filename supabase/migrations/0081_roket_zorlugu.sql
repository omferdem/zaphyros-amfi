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
