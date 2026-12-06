-- YALNIZCA YEREL TEST İÇİN (scripts/zombi-beceri-uyum-uret.mjs üretir). Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0077 tamam" yazar.
-- Beklenen: formüller TS ile aynı; zombi oyununda tek soru barikat, çift soru kurtarma verilir; sunucu başarıyı hesaplar;
-- otomatik atış tutmaz; hoca beceriyi kapatınca beceri_baslat oyun_degil döner; beceri_goster beceri adını b alanında verir.

do $$
declare
  r record;
begin
  for r in select * from (values
  @@VEKTORLER@@
  ) v(ms, barikat, kurtarma) loop
    assert ozel.zombi_barikat_tuttu(r.ms) = r.barikat, 'HATA: barikat ' || r.ms;
    assert ozel.zombi_kurtarma_tuttu(r.ms) = r.kurtarma, 'HATA: kurtarma ' || r.ms;
  end loop;
end $$;

insert into auth.users (id, email) values ('c7777777-7777-7777-7777-777777777701', 'hoca77@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca77@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c7777777-7777-7777-7777-777777777701","email":"hoca77@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Zombi Dersi') returning id, subject_id) select set_config('t77.ders', id::text, false), set_config('t77.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t77.icerik')::uuid, 'Soru 1?', 'D', array['Y']) returning id) select set_config('t77.soru1', id::text, false) from q;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t77.icerik')::uuid, 'Soru 2?', 'D', array['Y']) returning id) select set_config('t77.soru2', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t77.icerik')::uuid, 'Akis') returning id) select set_config('t77.akis', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t77.ders')::uuid, current_setting('t77.akis')::uuid) returning id) select set_config('t77.sid', id::text, false) from s;
with t as (insert into oyun_turlari (session_id, lesson_id, mod) values (current_setting('t77.sid')::uuid, current_setting('t77.akis')::uuid, 'zombi') returning id) select set_config('t77.tur', id::text, false) from t;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t77.akis')::uuid, 0, 'soru', current_setting('t77.soru1')::uuid, current_setting('t77.tur')::uuid) returning id) select set_config('t77.adim1', id::text, false) from st;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t77.akis')::uuid, 1, 'soru', current_setting('t77.soru2')::uuid, current_setting('t77.tur')::uuid) returning id) select set_config('t77.adim2', id::text, false) from st;
update sessions set aktif_adim = current_setting('t77.adim1')::uuid, aktif_tur = current_setting('t77.tur')::uuid where id = current_setting('t77.sid')::uuid;
reset request.jwt.claims;
reset role;

insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
select current_setting('t77.sid')::uuid, current_setting('t77.adim1')::uuid, current_setting('t77.soru1')::uuid, c, case when d then 0 else 1 end, d, 0, 1000
from (values ('zombi-dogru01', true), ('zombi-dogru02', true), ('zombi-dogru03', true), ('zombi-yanlis1', false)) v(c, d);
update public.sessions set soru_durum = 'sonuc' where id = current_setting('t77.sid')::uuid;

set role anon;
do $$
declare
  v_sid uuid := current_setting('t77.sid')::uuid;
  v_r   jsonb;
begin
  assert beceri_baslat(v_sid, 'zombi-yanlis1') ->> 'hata' = 'hak_yok', 'HATA: yanlis bilene hak_yok bekleniyordu';
  v_r := beceri_baslat(v_sid, 'zombi-dogru01');
  assert v_r ->> 'oyun' = 'zombi' and v_r ->> 'beceri' = 'barikat' and (v_r ->> 'atildi')::boolean = false, 'HATA: 1. soru barikat vermeli: ' || v_r::text;
  v_r := beceri_baslat(v_sid, 'zombi-dogru02');
  assert v_r ->> 'beceri' = 'barikat', 'HATA: 2. cihaz barikat';
  v_r := beceri_baslat(v_sid, 'zombi-dogru03');
  assert v_r ->> 'beceri' = 'barikat', 'HATA: 3. cihaz barikat';
end $$;
reset role;

-- 1. cihaz: barikat çıtası açıkken (700 ms) dokunur; 2. cihaz erken dokunur; 3. cihaz otomatik
update public.beceri_atislari set basladi = clock_timestamp() - interval '700 ms' where session_id = current_setting('t77.sid')::uuid and cihaz_id = 'zombi-dogru01';
update public.beceri_atislari set basladi = clock_timestamp() - interval '100 ms' where session_id = current_setting('t77.sid')::uuid and cihaz_id = 'zombi-dogru02';

set role anon;
do $$
declare
  v_sid uuid := current_setting('t77.sid')::uuid;
  v_a1  uuid := current_setting('t77.adim1')::uuid;
  v_r   jsonb;
begin
  v_r := beceri_at(v_sid, v_a1, 'zombi-dogru01', 700, false);
  assert v_r ->> 'durum' = 'tamam' and (v_r ->> 'guc')::integer = 100 and v_r ->> 'bolge' = 'barikat', 'HATA: barikat tutmaliydi: ' || v_r::text;
  v_r := beceri_at(v_sid, v_a1, 'zombi-dogru02', 100, false);
  assert v_r ->> 'durum' = 'tamam' and (v_r ->> 'guc')::integer = 0, 'HATA: erken dokunus tutmamali: ' || v_r::text;
  v_r := beceri_at(v_sid, v_a1, 'zombi-dogru03', 700, true);
  assert (v_r ->> 'guc')::integer = 0 and (v_r ->> 'otomatik')::boolean, 'HATA: otomatik atis tutmamali: ' || v_r::text;
  assert beceri_at(v_sid, v_a1, 'zombi-dogru01', 700, false) ->> 'hata' = 'zaten_atildi', 'HATA: ikinci atis';
  -- Uydurma ms: sunucu ölçümünden 400 ms'den fazla saparsa sunucunun ölçtüğü kullanılır
  assert beceri_at(v_sid, v_a1, 'zombi-yok00001', 700, false) ->> 'hata' = 'atis_yok', 'HATA: hak yokken atis';
end $$;
reset role;

-- 2. soruya geçilir: çift soru kurtarma verir
update public.sessions set aktif_adim = current_setting('t77.adim2')::uuid where id = current_setting('t77.sid')::uuid;
insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
values (current_setting('t77.sid')::uuid, current_setting('t77.adim2')::uuid, current_setting('t77.soru2')::uuid, 'zombi-dogru01', 0, true, 0, 1000);
update public.sessions set soru_durum = 'sonuc' where id = current_setting('t77.sid')::uuid;

set role anon;
do $$
declare
  v_sid uuid := current_setting('t77.sid')::uuid;
  v_r   jsonb;
begin
  v_r := beceri_baslat(v_sid, 'zombi-dogru01');
  assert v_r ->> 'beceri' = 'kurtarma', 'HATA: 2. soru kurtarma vermeli: ' || v_r::text;
end $$;
reset role;
update public.beceri_atislari set basladi = clock_timestamp() - interval '900 ms' where session_id = current_setting('t77.sid')::uuid and cihaz_id = 'zombi-dogru01' and step_id = current_setting('t77.adim2')::uuid;
set role anon;
do $$
declare
  v_r jsonb;
begin
  v_r := beceri_at(current_setting('t77.sid')::uuid, current_setting('t77.adim2')::uuid, 'zombi-dogru01', 900, false);
  assert (v_r ->> 'guc')::integer = 100 and v_r ->> 'bolge' = 'kurtarma', 'HATA: kurtarma tutmaliydi: ' || v_r::text;
end $$;
reset role;

-- beceri_goster: hoca b alanında beceri adını görür
set role authenticated;
set request.jwt.claims = '{"sub":"c7777777-7777-7777-7777-777777777701","email":"hoca77@ornek.edu.tr"}';
do $$
declare
  v_r jsonb;
begin
  v_r := beceri_goster(current_setting('t77.sid')::uuid, null);
  assert v_r::text like '%"b": "barikat"%' and v_r::text like '%"b": "kurtarma"%', 'HATA: beceri_goster beceri adlarini vermeli: ' || v_r::text;
end $$;
reset request.jwt.claims;
reset role;

-- Telefon oyun_kurali'dan zombi becerisinin açık olduğunu öğrenir
set role anon;
do $
begin
  assert (oyun_kurali(current_setting('t77.sid')::uuid) ->> 'zb')::boolean, 'HATA: oyun_kurali zb vermeli';
end $;
reset role;

-- Hoca beceriyi kapatınca zombi eskisi gibi çalışır
update public.oyun_turlari set beceri_kapali = true where id = current_setting('t77.tur')::uuid;
set role anon;
do $$
begin
  assert beceri_baslat(current_setting('t77.sid')::uuid, 'zombi-dogru02') ->> 'hata' = 'oyun_degil', 'HATA: kapaliyken oyun_degil bekleniyordu';
  assert oyun_kurali(current_setting('t77.sid')::uuid) ->> 'zb' is null, 'HATA: kapaliyken zb olmamali';
end $;
reset role;

select '0077 tamam' as sonuc;
