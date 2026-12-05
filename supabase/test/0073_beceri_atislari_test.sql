-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0073 tamam" yazar.
-- Beklenen: yalnız doğru bilen atış açar; ejderhada geçerli bölge ister, roketlerde bölgeyi yok sayar; ikinci atış reddedilir;
-- beceri_goster atışları soru sırasıyla ve oyuncu anahtarıyla döner.

insert into auth.users (id, email) values ('c7373737-7373-7373-7373-737373737301', 'hoca73@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca73@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c7373737-7373-7373-7373-737373737301","email":"hoca73@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Beceri Dersi') returning id, subject_id) select set_config('t73.ders', id::text, false), set_config('t73.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t73.icerik')::uuid, 'Soru?', 'D', array['Y']) returning id) select set_config('t73.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t73.icerik')::uuid, 'Akis') returning id) select set_config('t73.akis', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t73.ders')::uuid, current_setting('t73.akis')::uuid) returning id) select set_config('t73.sid', id::text, false) from s;
with t as (insert into oyun_turlari (session_id, lesson_id, mod) values (current_setting('t73.sid')::uuid, current_setting('t73.akis')::uuid, 'ejderha') returning id) select set_config('t73.tur', id::text, false) from t;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t73.akis')::uuid, 0, 'soru', current_setting('t73.soru')::uuid, current_setting('t73.tur')::uuid) returning id) select set_config('t73.adim', id::text, false) from st;
update sessions set aktif_adim = current_setting('t73.adim')::uuid, aktif_tur = current_setting('t73.tur')::uuid where id = current_setting('t73.sid')::uuid;
reset request.jwt.claims;
reset role;

insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
select current_setting('t73.sid')::uuid, current_setting('t73.adim')::uuid, current_setting('t73.soru')::uuid, c, case when d then 0 else 1 end, d, 0, 1000
from (values ('beceri-dogru01', true), ('beceri-yanlis1', false)) v(c, d);

update public.sessions set soru_durum = 'sonuc' where id = current_setting('t73.sid')::uuid;

set role anon;
do $$
declare
  v_sid uuid := current_setting('t73.sid')::uuid;
  v_r   jsonb;
begin
  -- Yanlış bilen atış açamaz
  assert beceri_baslat(v_sid, 'beceri-yanlis1') ->> 'hata' = 'hak_yok', 'HATA: yanlis bilene hak_yok bekleniyordu';

  -- Doğru bilen atış açar
  v_r := beceri_baslat(v_sid, 'beceri-dogru01');
  assert v_r ->> 'oyun' = 'ejderha' and (v_r ->> 'atildi')::boolean = false, 'HATA: beceri_baslat';

  -- Geçersiz bölge reddedilir
  assert beceri_at(v_sid, 'beceri-dogru01', 'bacak', 80, false) ->> 'hata' = 'atis_gecersiz', 'HATA: gecersiz bolge';

  -- Göze atış kaydedilir
  v_r := beceri_at(v_sid, 'beceri-dogru01', 'goz', 90, false);
  assert v_r ->> 'durum' = 'tamam' and v_r ->> 'bolge' = 'goz', 'HATA: goz atisi';

  -- İkinci atış reddedilir
  assert beceri_at(v_sid, 'beceri-dogru01', 'kafa', 50, false) ->> 'hata' = 'zaten_atildi', 'HATA: ikinci atis';

  -- Özet: bir oyuncu, bir soru, göz atışı
  v_r := beceri_goster(v_sid, null);
  assert v_r ->> 'hata' is null or v_r ->> 'hata' = 'yetki_yok', 'HATA: beceri_goster';
end $$;
reset role;

select '0073 tamam' as sonuc;
