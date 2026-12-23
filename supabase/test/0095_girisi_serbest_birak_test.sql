-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0095 tamam" yazar.
-- Beklenen: ikinci telefon reddedilir ve hocaya görünür; yetkisiz kişi izin veremez; izinle kayıt o telefona taşınır.

insert into auth.users (id, email) values ('c9595949-9595-9595-9595-959595959401', 'hoca95@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca95@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c9595949-9595-9595-9595-959595959401","email":"hoca95@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Dönüş Dersi') returning id) select set_config('t95.ders', id::text, false) from d;
insert into students (course_id, ogrenci_no, ad_soyad) values
  (current_setting('t95.ders')::uuid, '9501', 'Ahmet Yilmaz'),
  (current_setting('t95.ders')::uuid, '9502', 'Ahmet Yildiz'),
  (current_setting('t95.ders')::uuid, '9503', 'Ahmet Yigit');
with s as (insert into sessions (course_id, yoklama_acik) values (current_setting('t95.ders')::uuid, false) returning id) select set_config('t95.sid', id::text, false) from s;
reset request.jwt.claims;
reset role;
set role anon;
do $$
declare sid uuid := current_setting('t95.sid')::uuid; v jsonb;
begin
  v := numarayla_katil(sid, 'cihaz-9501-eski', '9501');
  assert v ->> 'durum' = 'tamam', 'HATA: ilk giris ' || v::text;
  v := numarayla_katil(sid, 'cihaz-9502-aaaa', '9502');
  assert v ->> 'durum' = 'tamam', 'HATA: ikinci ogrenci ' || v::text;
  v := numarayla_katil(sid, 'cihaz-9503-aaaa', '9503');
  assert v ->> 'durum' = 'tamam' and v ->> 'ad' = 'Ahmet Y. 503', 'HATA: benzer adli ucuncu ogrenci ' || v::text;
  v := numarayla_katil(sid, 'cihaz-9501-yeni', '9501');
  assert v ->> 'hata' = 'numara_kullanildi', 'HATA: ikinci telefon reddedilmeli ' || v::text;
  v := numarayla_katil(sid, 'cihaz-9501-kotu', '9501');
  assert v ->> 'hata' = 'numara_kullanildi', 'HATA: ucuncu telefon reddedilmeli ' || v::text;
  v := girisi_yanitla(sid, 'cihaz-9501-yeni', true);
  assert v ->> 'hata' = 'yetki_yok', 'HATA: ogrenci izin verememeli ' || v::text;
end $$;
reset role;
insert into public.attendance (session_id, student_id, cihaz_id, yontem)
select current_setting('t95.sid')::uuid, id, 'cihaz-9501-eski', 'qr' from public.students where course_id = current_setting('t95.ders')::uuid and ogrenci_no = '9501';
insert into public.takim_uyeleri (session_id, cihaz_id, takim) values (current_setting('t95.sid')::uuid, 'cihaz-9501-eski', 2);

set role authenticated;
set request.jwt.claims = '{"sub":"c9595949-9595-9595-9595-959595959401","email":"hoca95@ornek.edu.tr"}';
do $$
declare sid uuid := current_setting('t95.sid')::uuid; v jsonb;
begin
  v := sinif_goster(sid);
  assert jsonb_array_length(v -> 'engelli') = 2 and v -> 'engelli' -> 0 ->> 'ad' = 'Ahmet Y.', 'HATA: engelli listesi ' || v::text;
  v := girisi_yanitla(sid, 'cihaz-9501-kotu', false);
  assert v ->> 'durum' = 'tamam', 'HATA: yoksay ' || v::text;
  v := girisi_yanitla(sid, 'cihaz-9501-yeni', true);
  assert v ->> 'durum' = 'tamam', 'HATA: izin ' || v::text;
  v := sinif_goster(sid);
  assert v -> 'engelli' = '[]'::jsonb, 'HATA: liste bosalmali ' || v::text;
  v := girisi_yanitla(sid, 'cihaz-9501-kotu', true);
  assert v ->> 'hata' = 'deneme_yok', 'HATA: silinen deneme ' || v::text;
end $$;
reset request.jwt.claims;
reset role;
set role anon;
do $$
declare sid uuid := current_setting('t95.sid')::uuid; v jsonb;
begin
  v := numarayla_katil(sid, 'cihaz-9501-yeni', '9501');
  assert v ->> 'durum' = 'tamam' and (v ->> 'yoklama')::boolean, 'HATA: izinli telefon girmeli ' || v::text;
  v := numarayla_katil(sid, 'cihaz-9501-kotu', '9501');
  assert v ->> 'hata' = 'numara_kullanildi', 'HATA: baskasi hala girememeli ' || v::text;
end $$;
reset role;
do $$
declare sid uuid := current_setting('t95.sid')::uuid;
begin
  assert (select takim from takim_uyeleri where session_id = sid and cihaz_id = 'cihaz-9501-yeni') = 2, 'HATA: takim tasinmali';
  assert (select count(*) from session_players where session_id = sid) = 3, 'HATA: oyuncu sayisi';
  assert (select count(*) from attendance where session_id = sid) = 1, 'HATA: yoklama sayisi';
end $$;

select '0095 tamam' as sonuc;
