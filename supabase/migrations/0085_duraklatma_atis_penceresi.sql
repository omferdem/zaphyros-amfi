-- 0085: Duraklatma atış ve hamle pencerelerini de dondurur (v0.109)
-- Açık atış kayıtlarının (beceri, hedef, nişan, kale, kavga) başlangıç anı, devam edilince duraklama süresi kadar ileri alınır:
-- sunucudaki "ne kadar geçti" hesabı telefondaki donmuş saatle aynı kalır. Duraklamadan sonra açılan kayda dokunulmaz.
-- 0084 uygulanmış olmalıdır.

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

select pg_temp.yama('public.oyun_duraklat(uuid,boolean,text)', 'v_quiz boolean := false;', 'v_quiz boolean := false;
  v_fark interval;');
select pg_temp.yama(
  'public.oyun_duraklat(uuid,boolean,text)',
  'elsif s.duraklatildi is not null then
',
  'elsif s.duraklatildi is not null then
    v_fark := clock_timestamp() - s.duraklatildi;
    update public.beceri_atislari set basladi = basladi + v_fark where session_id = p_session and atildi is null and basladi < s.duraklatildi;
    update public.hedef_atislari set basladi = basladi + v_fark where session_id = p_session and atildi is null and basladi < s.duraklatildi;
    update public.kale_hamleleri set basladi = basladi + v_fark where session_id = p_session and atildi is null and basladi < s.duraklatildi;
    update public.kavga_hamleleri set basladi = basladi + v_fark where session_id = p_session and atildi is null and basladi < s.duraklatildi;
    update public.nisan_haklari set basladi = basladi + v_fark where session_id = p_session and bitti is null and basladi < s.duraklatildi;
');
