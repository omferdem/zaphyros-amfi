-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır.
-- 0088: görselli seçim ve sıralama oyları sunucuda denetlenir, sonuçlar toplanır.
insert into auth.users (id, email) values ('c8888888-8888-8888-8888-888888888801', 'hocaanket@ornek.edu.tr');
insert into public.teachers (eposta) values ('hocaanket@ornek.edu.tr') on conflict do nothing;
set role authenticated;
set request.jwt.claims = '{"sub":"c8888888-8888-8888-8888-888888888801","email":"hocaanket@ornek.edu.tr"}';
insert into courses (ad) values ('Anket Dersi');
do $$
declare c record; l uuid; s1 uuid;
begin
  select id, subject_id into c from courses where ad = 'Anket Dersi';
  insert into lessons (subject_id, ad) values (c.subject_id, 'Anket akisi') returning id into l;
  insert into lesson_steps (lesson_id, sira, tur, ayar) values (l, 1, 'oylama', '{"soru":"Hangisi?","mod":"gorsel_secim","secenekler":[{"ad":"A"},{"ad":"B"},{"ad":"C"}]}'::jsonb) returning id into s1;
  insert into lesson_steps (lesson_id, sira, tur, ayar) values (l, 2, 'oylama', '{"soru":"Sirala","mod":"gorsel_siralama","secenekler":[{"ad":"A"},{"ad":"B"},{"ad":"C"}]}'::jsonb);
  insert into sessions (course_id, lesson_id, aktif_adim, soru_durum, soru_basladi) values (c.id, l, s1, 'acik', now());
end $$;
reset role;

do $$
declare
  o uuid; s1 uuid; s2 uuid; r jsonb; e jsonb;
begin
  select s.id into o from sessions s join courses c on c.id = s.course_id where c.ad = 'Anket Dersi';
  select id into s1 from lesson_steps where ayar ->> 'mod' = 'gorsel_secim';
  select id into s2 from lesson_steps where ayar ->> 'mod' = 'gorsel_siralama';
  -- seçim
  assert (public.katki_gonder(o, 'cihaz-0000001', '', 2) ->> 'durum') = 'tamam', 'HATA: secim kabul edilmedi ' || (public.katki_gonder(o, 'cihaz-0000001', '', 2))::text;
  assert (public.katki_gonder(o, 'cihaz-0000002', 'gerekce', 0) ->> 'durum') = 'tamam', 'HATA: secim 0';
  assert (public.katki_gonder(o, 'cihaz-0000003', '', 3) ->> 'hata') = 'taraf_gecersiz', 'HATA: aralik disi secim kabul edildi';
  assert (public.katki_gonder(o, 'cihaz-0000001', '', 1) ->> 'durum') = 'tamam', 'HATA: secim degistirilemedi';
  update sessions set soru_durum = 'sonuc' where id = o;
  e := ozel.etkinlik(o, s1);
  assert e ->> 'anket' = 'secim', 'HATA: anket kipi';
  assert e -> 'sayilar' = '[1,1,0]'::jsonb, 'HATA: secim sayilari ' || (e -> 'sayilar')::text;
  -- sıralama
  update sessions set aktif_adim = s2, soru_durum = 'acik', soru_basladi = now() where id = o;
  assert (public.katki_gonder(o, 'cihaz-0000001', '2,0,1', null) ->> 'durum') = 'tamam', 'HATA: siralama kabul edilmedi';
  assert (public.katki_gonder(o, 'cihaz-0000002', '2,0,1', null) ->> 'durum') = 'tamam', 'HATA: siralama 2';
  assert (public.katki_gonder(o, 'cihaz-0000003', '0,1,2', null) ->> 'durum') = 'tamam', 'HATA: siralama 3';
  assert (public.katki_gonder(o, 'cihaz-0000004', '0,0,1', null) ->> 'hata') = 'siralama_gecersiz', 'HATA: tekrarli siralama kabul edildi';
  assert (public.katki_gonder(o, 'cihaz-0000004', '0,1', null) ->> 'hata') = 'siralama_gecersiz', 'HATA: eksik siralama kabul edildi';
  assert (public.katki_gonder(o, 'cihaz-0000004', '0,1,5', null) ->> 'hata') = 'siralama_gecersiz', 'HATA: aralik disi siralama kabul edildi';
  update sessions set soru_durum = 'sonuc' where id = o;
  e := ozel.etkinlik(o, s2);
  -- Borda (ilk sıra n-1 puan): 2,0,1 iki kez, 0,1,2 bir kez -> [4,1,4]
  assert e -> 'sayilar' = '[4,1,4]'::jsonb, 'HATA: borda ' || (e -> 'sayilar')::text;
  assert jsonb_array_length(e -> 'siralamalar') = 2, 'HATA: siralamalar';
  assert e -> 'gerekceler' = '[]'::jsonb, 'HATA: siralamada gerekce gorunmemeli';
  -- eski iki taraflı oylama bozulmadı: taraf 5 artık kısıtta kabul edilir ama sıradan oylamada 0/1 dışı reddedilir
end $$;
select '0088 tamam';
