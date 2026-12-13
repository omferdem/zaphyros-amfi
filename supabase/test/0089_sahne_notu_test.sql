-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır.
-- 0089: sahne_notu boş nesne başlar, hoca yazar, nesne olmayan değer ve çok büyük değer reddedilir, öğrenci okuyamaz.
insert into auth.users (id, email) values ('c8989898-8989-8989-8989-898989898901', 'hocanot@ornek.edu.tr');
insert into public.teachers (eposta) values ('hocanot@ornek.edu.tr') on conflict do nothing;
set role authenticated;
set request.jwt.claims = '{"sub":"c8989898-8989-8989-8989-898989898901","email":"hocanot@ornek.edu.tr"}';
insert into courses (ad, sube) values ('Not Dersi', 'A');
insert into sessions (course_id, baslik) select id, 'Not Oturumu' from courses where ad = 'Not Dersi';
do $$
begin
  assert (select sahne_notu from sessions where baslik = 'Not Oturumu') = '{}'::jsonb, 'HATA: sahne_notu bos nesne baslamali';
  update sessions set sahne_notu = '{"final":"tur-1","donus":{"ad":"3. hafta"}}'::jsonb where baslik = 'Not Oturumu';
  assert (select sahne_notu->>'final' from sessions where baslik = 'Not Oturumu') = 'tur-1', 'HATA: sahne_notu yazilamadi';
  begin
    update sessions set sahne_notu = '[1,2]'::jsonb where baslik = 'Not Oturumu';
    assert false, 'HATA: dizi kabul edildi';
  exception when check_violation then null;
  end;
  begin
    update sessions set sahne_notu = jsonb_build_object('x', repeat('a', 5000)) where baslik = 'Not Oturumu';
    assert false, 'HATA: cok buyuk deger kabul edildi';
  exception when check_violation then null;
  end;
end $$;
reset role;
set role anon;
do $$
begin
  begin
    perform sahne_notu from sessions limit 1;
    assert false, 'HATA: anon sessions okuyabildi';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
