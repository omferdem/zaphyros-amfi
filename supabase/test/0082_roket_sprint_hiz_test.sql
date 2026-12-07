-- 0082: hız sütunları, beceri_baslat / beceri_at yamaları ve roket final sprinti
do $$
declare v_b text := pg_get_functiondef('public.beceri_baslat(uuid,text)'::regprocedure); v_a text := pg_get_functiondef('public.beceri_at(uuid,uuid,text,integer,boolean)'::regprocedure);
begin
  assert position('t.hiz' in v_b) > 0 and position('''hiz'', coalesce(v_a.hiz, 100)' in v_b) > 0, 'HATA: beceri_baslat hiz yamasi';
  assert position('coalesce(v_a.hiz, 100) / 100' in v_a) > 0, 'HATA: beceri_at hiz yamasi';
  assert (select count(*) from information_schema.columns where column_name = 'hiz' and table_name in ('oyun_turlari', 'etkinlikler', 'beceri_atislari')) = 3, 'HATA: hiz sutunlari';
  assert position('1.5' in pg_get_functiondef('ozel.roket_ilerleme(uuid,text,uuid)'::regprocedure)) > 0, 'HATA: sprint';
end $$;
select '0082 tamam';
