-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0092 tamam" yazar.
-- Beklenen: 12 saatten eski ve sessiz oturum 'sure' ile kapanır, kaydı kalır; yeni oturum ve son 2 saatte yoklama, cevap ya da
-- katkı alan eski oturum açık kalır. Akışı kullanılmış (aktif_adim dolu) içerik silinebilir, oturum ve yoklama kalır.

insert into auth.users (id, email) values ('c9292929-9292-9292-9292-929292929201', 'hoca92@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca92@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c9292929-9292-9292-9292-929292929201","email":"hoca92@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Unutulan Ders') returning id, subject_id)
  select set_config('t92.ders', id::text, false), set_config('t92.icerik', subject_id::text, false) from d;
with a as (insert into lessons (subject_id, ad) values (current_setting('t92.icerik')::uuid, 'Akış 92') returning id) select set_config('t92.akis', id::text, false) from a;
with a as (insert into lesson_steps (lesson_id, sira, tur, ayar) values (current_setting('t92.akis')::uuid, 0, 'fikir', '{"soru":"Bir soru","mod":"acik"}') returning id)
  select set_config('t92.adim', id::text, false) from a;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t92.icerik')::uuid, 'Soru 92?', 'Evet', array['Bir','İki','Üç']) returning id) select set_config('t92.soru', id::text, false) from q;
with o as (insert into students (course_id, ogrenci_no, ad_soyad) values (current_setting('t92.ders')::uuid, '9201', 'Deneme Kişi') returning id) select set_config('t92.ogr', id::text, false) from o;
reset request.jwt.claims;
reset role;

do $$
declare
  d uuid := current_setting('t92.ders')::uuid; akis uuid := current_setting('t92.akis')::uuid; adim uuid := current_setting('t92.adim')::uuid; ogr uuid := current_setting('t92.ogr')::uuid;
  sessiz uuid; yeni uuid; yoklamali uuid; cevapli uuid; katkili uuid; eskiyoklama uuid; s record;
begin
  insert into sessions (course_id, lesson_id, aktif_adim, yoklama_acik, basladi) values (d, akis, adim, true, now() - interval '13 hours') returning id into sessiz;
  insert into sessions (course_id, basladi) values (d, now() - interval '11 hours') returning id into yeni;
  insert into sessions (course_id, basladi) values (d, now() - interval '13 hours') returning id into yoklamali;
  insert into sessions (course_id, basladi) values (d, now() - interval '13 hours') returning id into cevapli;
  insert into sessions (course_id, basladi) values (d, now() - interval '13 hours') returning id into katkili;
  insert into sessions (course_id, basladi) values (d, now() - interval '20 hours') returning id into eskiyoklama;
  insert into attendance (session_id, student_id, yontem, zaman) values (yoklamali, ogr, 'elle', now() - interval '1 hour');
  insert into attendance (session_id, student_id, yontem, zaman) values (eskiyoklama, ogr, 'elle', now() - interval '19 hours');
  insert into responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms, zaman) values (cevapli, adim, current_setting('t92.soru')::uuid, 'cihaz-92-aaaaaaaa', 0, true, 10, 1000, now() - interval '1 hour');
  insert into contributions (session_id, step_id, kisi, metin, zaman) values (katkili, adim, md5('kisi-92'), 'katkı', now() - interval '1 hour');

  perform ozel.eski_oturumlari_kapat();
  select * into s from sessions where id = sessiz;
  assert s.bitti is not null and s.yoklama_acik = false and s.bitis_nedeni = 'sure', 'HATA: sessiz eski oturum kapanmadi';
  assert (select bitti is not null and bitis_nedeni = 'sure' from sessions where id = eskiyoklama), 'HATA: eski yoklamali oturum kapanmadi';
  assert exists (select 1 from attendance where session_id = eskiyoklama), 'HATA: yoklama kaydi silindi';
  assert (select bitti is null from sessions where id = yeni), 'HATA: yeni oturum kapandi';
  assert (select bitti is null from sessions where id = yoklamali), 'HATA: yoklamasi suren oturum kapandi';
  assert (select bitti is null from sessions where id = cevapli), 'HATA: cevap alan oturum kapandi';
  assert (select bitti is null from sessions where id = katkili), 'HATA: katki alan oturum kapandi';

  -- Kapanan oturum akışta duruyor; akışı silmek artık hata vermez, oturum ve yoklama kalır
  assert s.aktif_adim = adim, 'HATA: kapanan oturumun kaldigi adim kayboldu';
  update sessions set lesson_id = akis, aktif_adim = adim where id = eskiyoklama;
  -- Denetim gevşemedi: akışsız oturuma adım yazılamaz
  begin
    update sessions set aktif_adim = adim where id = yeni;
    raise exception 'HATA: akissiz oturuma adim yazildi';
  exception when check_violation then null;
  end;
end $$;

-- Silme hocanın kendi yetkisiyle (site gibi): önce akışın kendisi, sonra bütün içerik
set role authenticated;
set request.jwt.claims = '{"sub":"c9292929-9292-9292-9292-929292929201","email":"hoca92@ornek.edu.tr"}';
delete from lessons where id = current_setting('t92.akis')::uuid;
reset request.jwt.claims;
reset role;
do $$
begin
  assert not exists (select 1 from lessons where id = current_setting('t92.akis')::uuid), 'HATA: akis silinmedi';
  assert not exists (select 1 from sessions where course_id = current_setting('t92.ders')::uuid and (lesson_id is not null or aktif_adim is not null)), 'HATA: oturumda silinen akisin izi kaldi';
  assert (select count(*) from sessions where course_id = current_setting('t92.ders')::uuid) = 6, 'HATA: oturum silindi';
  assert (select count(*) from attendance where student_id = current_setting('t92.ogr')::uuid) = 2, 'HATA: yoklama silindi';
  assert not has_function_privilege('authenticated', 'ozel.eski_oturumlari_kapat()', 'execute'), 'HATA: fonksiyon herkese acik';
end $$;

select '0092 tamam' as sonuc;
