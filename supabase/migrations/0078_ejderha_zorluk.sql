-- 0078: Ejderha atışı zorlaştırıldı (v0.96)
-- Nişan yavaş ve öngörülebilirdi (12 saniyede göz %1,9, kalp hiç; ıska bile 0,4 hasar veriyordu). Yeni yol:
--   * hız yaklaşık 2 kat; süre ilerledikçe hızlanır (u = ms * (1 + ms / 30000))
--   * iki küçük ek salınım (x ve y) yolu ezberlenmez kılar; kalp bölgesine de uğrar
--   * ıska çarpanı 0,4 yerine 0,2 (ıskalamak gerçekten ceza olur)
-- src/lib/ejderhaVurus.ts ejderhaNisani ile aynı formül; uyum vektörleri src/lib/ejderhaUyum.json.
-- Fonksiyonların imzaları değişmedi; yalnız gövdeler. Geçmiş atış kayıtları (x, y, bölge) olduğu gibi kalır.

create or replace function ozel.ejderha_nisani(p_ms integer)
returns table (x double precision, y double precision)
language sql
immutable
set search_path = ''
as $$
  select 0.5 + 0.42 * sin(t.u / 500.0::double precision) * cos(t.u / 1800.0::double precision) + 0.06 * sin(t.u / 290.0::double precision),
         0.5 + 0.38 * sin(t.u / 700.0::double precision + 1.1::double precision) + 0.07 * sin(t.u / 380.0::double precision)
  from (select p_ms::double precision * (1::double precision + p_ms::double precision / 30000.0::double precision) as u) t
$$;

create or replace function ozel.ejderha_carpan(p_bolge text)
returns numeric
language sql
immutable
set search_path = ''
as $$ select case p_bolge when 'goz' then 3 when 'kalp' then 2.5 when 'kafa' then 2 when 'govde' then 1.25 when 'kanat' then 1 when 'kuyruk' then 0.75 else 0.2 end $$;

revoke all on function ozel.ejderha_nisani(integer) from public;
revoke all on function ozel.ejderha_carpan(text) from public;
