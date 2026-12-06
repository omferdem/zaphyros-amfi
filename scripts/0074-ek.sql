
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
