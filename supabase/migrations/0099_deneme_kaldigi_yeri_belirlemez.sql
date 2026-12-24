-- 0099: Kimsenin katılmadığı bitmiş oturum kumandada kaldığı yeri belirlemez
--
-- Kumandadaki "derse geç" şubenin bu akışta en son kaldığı adıma gider (kumanda_durumu, hedef_adim). Hocanın kendi denemesi de
-- sayıldığı için sıradaki ders denemenin bıraktığı adımdan açılıyordu. Bitmiş ve kimsenin katılmadığı oturum artık atlanır
-- (dersOnerisi.ts bosDeneme ile aynı kural); açık oturum deneme sayılmaz. Oturum kayıtlarına dokunulmaz.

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
  'p.id <> p_session',
  'p.id <> p_session
          and (p.bitti is null or exists (select 1 from public.attendance y where y.session_id = p.id)
            or exists (select 1 from public.session_players o where o.session_id = p.id))');
