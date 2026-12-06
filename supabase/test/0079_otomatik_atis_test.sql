-- 0079: beceri_at otomatik ejderha atışında nişan anı cihaz kimliğinden türetilir (yama uygulanmış mı)
do $$
begin
  assert position('hashtext(p_cihaz)' in pg_get_functiondef('public.beceri_at(uuid,uuid,text,integer,boolean)'::regprocedure)) > 0, 'HATA: 0079 yamasi yok';
  assert (select count(distinct ((hashtext('cihaz-' || i)::bigint & 2147483647) % 12000)) from generate_series(1, 50) i) > 40, 'HATA: dagilim';
end $$;
select '0079 tamam';
