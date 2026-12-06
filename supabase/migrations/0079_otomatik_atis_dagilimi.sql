-- 0079: Ejderhada süresi dolan (otomatik) atışlar aynı noktaya yığılmasın (v0.96)
-- Otomatik atış süre sonundaki (12000. ms) nişan konumuna düşüyordu: dokunmayan herkesin oku ejderhada aynı noktaya saplanıyordu.
-- Artık otomatik atışın noktası cihaz kimliğinden türetilen sabit bir anda alınır (deterministik, kimseye avantaj vermez:
-- otomatik atışın çarpanı zaten 0,8 ile sınırlı ve tutmayan bölge ıska sayılır). Kaydedilen ms de bu andır.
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
select pg_temp.yama('public.beceri_at(uuid,uuid,text,integer,boolean)',
  'from ozel.ejderha_nisani(v_ms) n;',
  'from ozel.ejderha_nisani(case when v_oto then ((hashtext(p_cihaz)::bigint & 2147483647) % 12000)::integer else v_ms end) n;');
