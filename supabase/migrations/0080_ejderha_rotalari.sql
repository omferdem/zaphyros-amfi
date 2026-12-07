-- 0080: Ejderha nişanı her atışta farklı rotada ve daha hızlı (v0.97)
-- Nişan herkes için ve her soruda aynı yolu izliyordu; yol ezberlenince kafadan vurmak kolaylaştı. Artık beceri_baslat atış kaydına
-- 0-12543 arası rastgele bir tohum (beceri_atislari.tohum) yazar ve telefona bildirir. Tohum yatay ve dikey salınım hızlarını,
-- başlangıç evrelerini ve yatay yönü değiştirir (12544 farklı rota). Hız da arttı: 1,4 kat ile başlar, 12. saniyede 2 kat.
-- Sunucu atış anını (ms) ve kaydın tohumunu kullanarak noktayı kendisi hesaplar; istemci yalnız ekranı çizer.
-- src/lib/ejderhaVurus.ts ejderhaNisani ile aynı formül; uyum vektörleri src/lib/ejderhaUyum.json.
-- Eski tek parametreli ozel.ejderha_nisani(integer) kaldırılır; beceri_at ve beceri_baslat gövdeleri yamayla güncellenir.
-- Süresi dolan (otomatik) atışın dağılımı 0079'daki gibi cihaz kimliğinden türer, yalnız artık kaydın tohumuyla birlikte kullanılır.

alter table public.beceri_atislari add column if not exists tohum integer;

create or replace function ozel.ejderha_nisani(p_ms integer, p_tohum integer)
returns table (x double precision, y double precision)
language sql
immutable
set search_path = ''
as $$
  select 0.5 + k.yon * (0.42 * sin(k.u / k.fx + k.px) * cos(k.u / 1800.0::double precision) + 0.06 * sin(k.u / k.fx2)),
         0.5 + 0.38 * sin(k.u / k.fy + k.py) + 0.07 * sin(k.u / k.fy2)
  from (
    select p_ms::double precision * (1.4::double precision + p_ms::double precision / 20000.0::double precision) as u,
           (420 + (s.s % 7) * 35)::double precision as fx,
           (600 + ((s.s / 7) % 7) * 50)::double precision as fy,
           (((s.s / 49) % 16)::double precision * 0.4::double precision) as px,
           (((s.s / 784) % 16)::double precision * 0.4::double precision) as py,
           (260 + (s.s % 5) * 25)::double precision as fx2,
           (340 + ((s.s / 5) % 5) * 25)::double precision as fy2,
           (case when s.s % 2 = 0 then 1 else -1 end)::double precision as yon
    from (select abs(coalesce(p_tohum, 0)) % 12544 as s) s
  ) k
$$;
revoke all on function ozel.ejderha_nisani(integer, integer) from public;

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

-- beceri_baslat: atış kaydı açılırken tohum seçilir ve telefona döner
select pg_temp.yama('public.beceri_baslat(uuid,text)', '(session_id, step_id, cihaz_id, oyun, beceri)', '(session_id, step_id, cihaz_id, oyun, beceri, tohum)');
select pg_temp.yama('public.beceri_baslat(uuid,text)', 'values (p_session, r.adim, p_cihaz, r.mod, v_beceri)', 'values (p_session, r.adim, p_cihaz, r.mod, v_beceri, floor(random() * 12544)::integer)');
select pg_temp.yama('public.beceri_baslat(uuid,text)', '''atildi'', v_a.atildi is not null,', '''tohum'', coalesce(v_a.tohum, 0), ''atildi'', v_a.atildi is not null,');

-- beceri_at: nokta kaydın tohumuyla hesaplanır
select pg_temp.yama('public.beceri_at(uuid,uuid,text,integer,boolean)',
  'else v_ms end) n;',
  'else v_ms end, coalesce(v_a.tohum, 0)) n;');

drop function ozel.ejderha_nisani(integer);
