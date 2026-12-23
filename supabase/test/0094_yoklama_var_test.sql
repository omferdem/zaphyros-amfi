-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0094 tamam" yazar.
-- Beklenen: yoklaması başka cihazdan alınmış öğrenci numarasıyla girince yoklama_var doğru gelir, yeni yoklama kaydı yazılmaz.

insert into auth.users (id, email) values ('c9494949-9494-9494-9494-949494949401', 'hoca94@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca94@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c9494949-9494-9494-9494-949494949401","email":"hoca94@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Dönüş Dersi') returning id) select set_config('t94.ders', id::text, false) from d;
insert into students (course_id, ogrenci_no, ad_soyad) values
  (current_setting('t94.ders')::uuid, '9401', 'Deneme Bir'),
  (current_setting('t94.ders')::uuid, '9402', 'Deneme İki');
with s as (insert into sessions (course_id, yoklama_acik) values (current_setting('t94.ders')::uuid, false) returning id) select set_config('t94.sid', id::text, false) from s;
reset request.jwt.claims;
reset role;
insert into public.attendance (session_id, student_id, cihaz_id, yontem)
select current_setting('t94.sid')::uuid, id, 'cihaz-9401-ilk', 'qr' from public.students where course_id = current_setting('t94.ders')::uuid and ogrenci_no = '9401';

set role anon;
do $$
declare sid uuid := current_setting('t94.sid')::uuid; v jsonb;
begin
  v := numarayla_katil(sid, 'cihaz-9401-yeni', '9401');
  assert v ->> 'durum' = 'tamam' and (v ->> 'yoklama_var')::boolean and not (v ->> 'yoklama')::boolean, 'HATA: baska cihazdan yoklama: ' || v::text;
  v := numarayla_katil(sid, 'cihaz-9402-aaaa', '9402');
  assert v ->> 'durum' = 'tamam' and not (v ->> 'yoklama_var')::boolean, 'HATA: yoklamasi olmayan: ' || v::text;
end $$;
reset role;

do $$
begin
  assert (select count(*) from attendance where session_id = current_setting('t94.sid')::uuid) = 1, 'HATA: yeni yoklama yazilmamali';
end $$;

select '0094 tamam' as sonuc;
