-- 0083: takim_beklet kipi kapatır ama üyelikleri silmez; yetkisiz çağrı reddedilir
do $$
declare v text := pg_get_functiondef('public.takim_beklet(uuid,text)'::regprocedure);
begin
  assert position('sinif_yetki' in v) > 0, 'HATA: takim_beklet yetki denetimi';
  assert position('delete' in lower(v)) = 0, 'HATA: takim_beklet silmemeli';
  assert (public.takim_beklet(gen_random_uuid(), 'yanlis') ->> 'hata') = 'yetki_yok', 'HATA: yetkisiz cagri';
end $$;
select '0083 tamam';
