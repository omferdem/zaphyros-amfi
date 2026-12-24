-- 0100: Oyun sürerken biten dersin kaldığı adım kumandada da bulunur
--
-- Oyun oturumu gizli (⚡) akışa geçirir; dersin yeri sahne notundadır (sahne_notu.donus). Ders oyun sürerken biterse oturum gizli
-- akışta kalır ve sonraki dersin hedef adımı (kumanda_durumu, hedef_adim) onu göremiyordu. Gizli akıştaki oturumda artık dönüş
-- noktasına bakılır (dersOnerisi.ts dersYeri ile aynı kural). Oturum kayıtları değişmez: yarım oyun ders açılınca yine sürer.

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
  '(select p.aktif_adim from public.sessions p',
  '(select k.id from public.sessions p
        left join public.lessons og on og.id = p.lesson_id and og.ad like ''⚡%'' and p.sahne_notu -> ''donus'' ->> ''aktif_adim'' is not null');
select pg_temp.yama(
  'public.kumanda_durumu(uuid,text)',
  'on k.id = p.aktif_adim and k.lesson_id = v_lesson',
  'on k.id::text = case when og.id is null then p.aktif_adim::text else p.sahne_notu -> ''donus'' ->> ''aktif_adim'' end and k.lesson_id = v_lesson');
select pg_temp.yama(
  'public.kumanda_durumu(uuid,text)',
  'and p.lesson_id = v_lesson and p.id <> p_session',
  'and (p.lesson_id = v_lesson or og.id is not null) and p.id <> p_session');
