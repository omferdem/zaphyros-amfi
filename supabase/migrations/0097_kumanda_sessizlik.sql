-- 0097: Kumandaya tek alan: sınıftan son ses geleli kaç saniye oldu
--
-- kumanda_durumu cevabına 'sessiz_sn' eklenir. Yalnız ekranda slayt varken hesaplanır, öbür adımlarda null'dır. Son cevap
-- (responses) ya da son katkı (contributions); derste ikisi de yoksa son yoklama kaydı, o da yoksa dersin başlangıcı.
-- Kumandanın zaten 5 saniyede bir sorduğu cevaba eklenir, yeni istek ve yeni tablo yoktur. Fonksiyonun geri kalanı değişmez.

create or replace function pg_temp.yama(p_fn text, p_eski text, p_yeni text) returns void language plpgsql as $$
declare
  v_tanim text := replace(pg_get_functiondef(p_fn::regprocedure), chr(13), '');
begin
  if (length(v_tanim) - length(replace(v_tanim, p_eski, ''))) / length(p_eski) <> 1 then
    raise exception 'yama yeri tek degil: %', p_fn;
  end if;
  execute replace(v_tanim, p_eski, p_yeni);
end;
$$;

select pg_temp.yama(
  'public.kumanda_durumu(uuid,text)',
  '''katilan'', (select count(*)',
  '''sessiz_sn'', case when v_durum -> ''adim'' ->> ''tur'' = ''slayt'' then (
      select floor(extract(epoch from clock_timestamp() - coalesce(
        greatest((select max(r.zaman) from public.responses r where r.session_id = s.id),
                 (select max(k.zaman) from public.contributions k where k.session_id = s.id)),
        greatest((select max(a.zaman) from public.attendance a where a.session_id = s.id), s.basladi))))::integer
      from public.sessions s where s.id = p_session) end,
    ''katilan'', (select count(*)');
