-- 0080: her atışın kendi rotası var; tohum atış kaydına yazılır, beceri_baslat telefona bildirir, beceri_at kayıtlı tohumla hesaplar
do $$
declare v_farkli integer; v_x double precision; v_y double precision; v_sinir boolean;
begin
  -- Aynı ms, farklı tohum: rotalar ayrışmalı
  select count(distinct (round(x::numeric, 3), round(y::numeric, 3))) into v_farkli
  from generate_series(0, 49) s, lateral ozel.ejderha_nisani(5000, s * 251);
  assert v_farkli >= 45, 'HATA: tohumlar rota farklilastirmiyor ' || v_farkli;
  -- Aynı tohum aynı ms aynı nokta (deterministik)
  assert (select x from ozel.ejderha_nisani(7000, 321)) = (select x from ozel.ejderha_nisani(7000, 321)), 'HATA: deterministik degil';
  -- Her tohum ve zamanda nokta 0-1 sınırlarına yakın kalır
  select bool_and(x between -0.05 and 1.05 and y between -0.05 and 1.05) into v_sinir
  from generate_series(0, 12000, 400) m, generate_series(0, 12543, 313) s, lateral ozel.ejderha_nisani(m, s);
  assert v_sinir, 'HATA: nisan ekrandan tasiyor';
  assert not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'ozel' and p.proname = 'ejderha_nisani' and p.pronargs = 1), 'HATA: eski tek parametreli fonksiyon duruyor';
end $$;

-- beceri_baslat tohum yazar ve döndürür; beceri_at o tohumla noktayı hesaplar
do $$
declare v_sid uuid := current_setting('t74.sid')::uuid; v_ad uuid := current_setting('t74.adim')::uuid; v_r jsonb; v_t integer; v_e record;
begin
  delete from public.beceri_atislari where session_id = v_sid;
  v_r := public.beceri_baslat(v_sid, 'beceri-dogru74');
  select a.tohum into v_t from public.beceri_atislari a where a.session_id = v_sid and a.cihaz_id = 'beceri-dogru74';
  assert v_t between 0 and 12543, 'HATA: tohum yazilmadi ' || coalesce(v_t::text, 'null');
  assert (v_r ->> 'tohum')::int = v_t, 'HATA: tohum telefona donmedi ' || v_r::text;
  update public.beceri_atislari set basladi = clock_timestamp() - interval '4 seconds' where session_id = v_sid;
  v_r := public.beceri_at(v_sid, v_ad, 'beceri-dogru74', 4000, false);
  select * into v_e from ozel.ejderha_nisani((v_r ->> 'ms')::int, v_t);
  assert abs((v_r ->> 'x')::float8 - v_e.x) < 0.0001 and abs((v_r ->> 'y')::float8 - v_e.y) < 0.0001, 'HATA: nokta kayitli tohumla hesaplanmali ' || v_r::text;
end $$;
select '0080 tamam';
