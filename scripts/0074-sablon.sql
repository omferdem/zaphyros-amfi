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
@@BOLGE_CASE@@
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
@@ROKET_BITIRDI@@
