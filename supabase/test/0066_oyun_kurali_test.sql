-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0066 tamam" yazar.
-- Beklenen: oyun yokken boş, tur açıkken modu, ders bitince yine boş; telefon (anon) çağırabilir.

insert into auth.users (id, email) values ('c6666666-6666-6666-6666-666666666601', 'hoca66@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca66@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c6666666-6666-6666-6666-666666666601","email":"hoca66@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Kural Dersi') returning id) select set_config('t66.ders', id::text, false) from d;
with s as (insert into sessions (course_id) values (current_setting('t66.ders')::uuid) returning id) select set_config('t66.sid', id::text, false) from s;
reset request.jwt.claims;
reset role;

set role anon;
do $$ begin assert oyun_kurali(current_setting('t66.sid')::uuid) = '{}'::jsonb, 'HATA: oyun yokken bos degil'; end $$;
reset role;

with t as (insert into public.oyun_turlari (session_id, mod) values (current_setting('t66.sid')::uuid, 'dart') returning id)
select set_config('t66.tur', id::text, false) from t;
update public.sessions set aktif_tur = current_setting('t66.tur')::uuid where id = current_setting('t66.sid')::uuid;

set role anon;
do $$ begin assert oyun_kurali(current_setting('t66.sid')::uuid) = '{"mod":"dart"}'::jsonb, 'HATA: tur modu'; end $$;
reset role;

-- Atışları durdurma: yalnız hoca; yalnız o soruda 'dur' görünür
with a as (insert into lessons (subject_id, ad) select subject_id, 'Akis' from courses where id = current_setting('t66.ders')::uuid returning id) select set_config('t66.akis', id::text, false) from a;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) select subject_id, 'Soru?', 'D', array['Y'] from courses where id = current_setting('t66.ders')::uuid returning id) select set_config('t66.soru', id::text, false) from q;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t66.akis')::uuid, 0, 'soru', current_setting('t66.soru')::uuid, current_setting('t66.tur')::uuid) returning id) select set_config('t66.adim', id::text, false) from st;
update public.sessions set lesson_id = current_setting('t66.akis')::uuid where id = current_setting('t66.sid')::uuid;
update public.sessions set aktif_adim = current_setting('t66.adim')::uuid where id = current_setting('t66.sid')::uuid;

set role anon;
do $$ begin
  assert atisi_durdur(current_setting('t66.sid')::uuid) ->> 'hata' = 'yetki_yok', 'HATA: ogrenci durdurdu';
  assert atisi_durdur(current_setting('t66.sid')::uuid, 'uydurma-anahtar') ->> 'hata' = 'yetki_yok', 'HATA: yanlis anahtar';
end $$;
reset role;
set role authenticated;
set request.jwt.claims = '{"sub":"c6666666-6666-6666-6666-666666666601","email":"hoca66@ornek.edu.tr"}';
do $$ begin assert atisi_durdur(current_setting('t66.sid')::uuid) ->> 'durum' = 'tamam', 'HATA: hoca durduramadi'; end $$;
reset request.jwt.claims;
reset role;
set role anon;
do $$ begin assert (oyun_kurali(current_setting('t66.sid')::uuid) ->> 'dur')::boolean, 'HATA: dur gorunmedi'; end $$;
reset role;
update public.sessions set aktif_adim = null where id = current_setting('t66.sid')::uuid;
set role anon;
do $$ begin assert oyun_kurali(current_setting('t66.sid')::uuid) -> 'dur' is null, 'HATA: dur sonraki adimda kaldi'; end $$;
reset role;

update public.sessions set bitti = now() where id = current_setting('t66.sid')::uuid;
set role anon;
do $$ begin assert oyun_kurali(current_setting('t66.sid')::uuid) = '{}'::jsonb, 'HATA: bitmis ders'; end $$;
reset role;

select '0066 tamam';
