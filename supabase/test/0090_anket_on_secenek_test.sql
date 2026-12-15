-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır.
-- 0090: anket ve sıralama 10 seçeneğe kadar; 11 seçenek, tekrarlı ve eksik sıralama sunucuda reddedilir.
insert into auth.users (id, email) values ('c9090909-9090-9090-9090-909090909001', 'hocaon@ornek.edu.tr');
insert into public.teachers (eposta) values ('hocaon@ornek.edu.tr') on conflict do nothing;
set role authenticated;
set request.jwt.claims = '{"sub":"c9090909-9090-9090-9090-909090909001","email":"hocaon@ornek.edu.tr"}';
insert into courses (ad) values ('On Secenek Dersi');
do $$
declare c record; l uuid; s1 uuid; ad10 text; ad11 text;
begin
  select id, subject_id into c from courses where ad = 'On Secenek Dersi';
  select '[' || string_agg('{"ad":"S' || i || '"}', ',') || ']' into ad10 from generate_series(1, 10) i;
  select '[' || string_agg('{"ad":"S' || i || '"}', ',') || ']' into ad11 from generate_series(1, 11) i;
  insert into lessons (subject_id, ad) values (c.subject_id, 'On secenek akisi') returning id into l;
  insert into lesson_steps (lesson_id, sira, tur, ayar) values (l, 1, 'oylama', ('{"soru":"OnSec","mod":"gorsel_secim","secenekler":' || ad10 || '}')::jsonb) returning id into s1;
  insert into lesson_steps (lesson_id, sira, tur, ayar) values (l, 2, 'oylama', ('{"soru":"OnSirala","mod":"gorsel_siralama","secenekler":' || ad10 || '}')::jsonb);
  insert into lesson_steps (lesson_id, sira, tur, ayar) values (l, 3, 'oylama', ('{"soru":"OnSirala11","mod":"gorsel_siralama","secenekler":' || ad11 || '}')::jsonb);
  insert into sessions (course_id, lesson_id, aktif_adim, soru_durum, soru_basladi) values (c.id, l, s1, 'acik', now());
end $$;
reset role;

do $$
declare
  o uuid; s1 uuid; s2 uuid; s3 uuid; e jsonb; r jsonb;
begin
  select s.id into o from sessions s join courses c on c.id = s.course_id where c.ad = 'On Secenek Dersi';
  select id into s1 from lesson_steps where ayar ->> 'soru' = 'OnSec';
  select id into s2 from lesson_steps where ayar ->> 'soru' = 'OnSirala';
  select id into s3 from lesson_steps where ayar ->> 'soru' = 'OnSirala11';
  -- 10 seçenekli seçim: 9 numaralı seçenek kabul edilir, 10 reddedilir
  assert (public.katki_gonder(o, 'cihaz-1000001', '', 9) ->> 'durum') = 'tamam', 'HATA: 10. secenek kabul edilmedi ' || public.katki_gonder(o, 'cihaz-1000001', '', 9)::text;
  assert (public.katki_gonder(o, 'cihaz-1000002', '', 0) ->> 'durum') = 'tamam', 'HATA: secim 0';
  assert (public.katki_gonder(o, 'cihaz-1000003', '', 10) ->> 'hata') = 'taraf_gecersiz', 'HATA: aralik disi secim kabul edildi';
  update sessions set soru_durum = 'sonuc' where id = o;
  e := ozel.etkinlik(o, s1);
  assert jsonb_array_length(e -> 'sayilar') = 10 and e -> 'sayilar' = '[1,0,0,0,0,0,0,0,0,1]'::jsonb, 'HATA: 10 secenek sayilari ' || (e -> 'sayilar')::text;
  -- 10 seçenekli sıralama
  update sessions set aktif_adim = s2, soru_durum = 'acik', soru_basladi = now() where id = o;
  assert (public.katki_gonder(o, 'cihaz-1000001', '9,8,7,6,5,4,3,2,1,0', null) ->> 'durum') = 'tamam', 'HATA: 10 siralama kabul edilmedi ' || public.katki_gonder(o, 'cihaz-1000001', '9,8,7,6,5,4,3,2,1,0', null)::text;
  assert (public.katki_gonder(o, 'cihaz-1000002', '0,1,2,3,4,5,6,7,8,9', null) ->> 'durum') = 'tamam', 'HATA: siralama 2';
  assert (public.katki_gonder(o, 'cihaz-1000003', '0,1,2,3,4,5,6,7,8,8', null) ->> 'hata') = 'siralama_gecersiz', 'HATA: tekrarli siralama kabul edildi';
  assert (public.katki_gonder(o, 'cihaz-1000003', '0,1,2,3,4,5,6,7,8', null) ->> 'hata') = 'siralama_gecersiz', 'HATA: eksik siralama kabul edildi';
  assert (public.katki_gonder(o, 'cihaz-1000003', '0,1,2,3,4,5,6,7,8,9,10', null) ->> 'hata') = 'siralama_gecersiz', 'HATA: 11 elemanli siralama kabul edildi';
  update sessions set soru_durum = 'sonuc' where id = o;
  e := ozel.etkinlik(o, s2);
  -- Borda: ilk sıra 9 puan; 9..0 ve 0..9 birlikte her seçeneğe 9 puan
  assert e -> 'sayilar' = '[9,9,9,9,9,9,9,9,9,9]'::jsonb, 'HATA: borda ' || (e -> 'sayilar')::text;
  assert jsonb_array_length(e -> 'siralamalar') = 2, 'HATA: siralamalar';
  -- 11 seçenekli adım hâlâ reddedilir
  update sessions set aktif_adim = s3, soru_durum = 'acik', soru_basladi = now() where id = o;
  r := public.katki_gonder(o, 'cihaz-1000004', '0,1,2,3,4,5,6,7,8,9', null);
  assert r ? 'hata', 'HATA: 11 secenekli adim sirayi kabul etti ' || r::text;
end $$;
select '0090 tamam';
