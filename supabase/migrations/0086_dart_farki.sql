-- 0086: Dart, okçuluktan gerçekten ayrılır (v0.111)
-- 1) Nişan hızlanır: dartta yatay salınım 1700 -> 1350 ms, dikey 1300 -> 1000 ms (okçuluk ve rüzgâr aynı).
-- 2) Puan: okçuluk halka x 10 olarak kalır; dartta puan halkanın karesidir (kenar 1, 5. halka 25, tam isabet 100, altın nokta 121).
--    Dart az isabet edene cimri, merkeze vurana cömert; okçuluk daha dengelidir.
-- TS karşılığı: src/lib/hedef.ts (hedefKonumu, hedefPuani). 0055 ve 0056 uygulanmış olmalıdır.

create or replace function ozel.hedef_konumu(p_bicim text, p_tohum integer, p_ms integer, out x double precision, out y double precision)
returns record
language sql
immutable
set search_path = ''
as $$
  select
    0.85 * sin(2 * pi() * p_ms / case when p_bicim = 'dart' then 1350 else 2300 end + 2 * pi() * (p_tohum % 997) / 997.0)
      + case when p_bicim = 'dart' then 0 else ((p_tohum % 61) - 30) / 100.0 end,
    0.70 * sin(2 * pi() * p_ms / case when p_bicim = 'dart' then 1000 else 1700 end + 2 * pi() * (p_tohum % 991) / 991.0)
      + case when p_bicim = 'dart' then 0 else ((p_tohum % 37) - 18) / 200.0 end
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

select pg_temp.yama(
  'ozel.hedef_isle(uuid,uuid,text,integer,boolean)',
  'puan = round(h.halka * 10 * (case when a.zor',
  'puan = round((case when b.bicim = ''dart'' then h.halka * h.halka else h.halka * 10 end) * (case when a.zor');
