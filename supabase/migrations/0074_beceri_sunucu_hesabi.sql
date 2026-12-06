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

