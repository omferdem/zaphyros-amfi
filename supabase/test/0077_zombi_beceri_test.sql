-- YALNIZCA YEREL TEST İÇİN (scripts/zombi-beceri-uyum-uret.mjs üretir). Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0077 tamam" yazar.
-- Beklenen: formüller TS ile aynı; zombi oyununda tek soru barikat, çift soru kurtarma verilir; sunucu başarıyı hesaplar;
-- otomatik atış tutmaz; hoca beceriyi kapatınca beceri_baslat oyun_degil döner; beceri_goster beceri adını b alanında verir.

do $$
declare
  r record;
begin
  for r in select * from (values
  (3, false, false),
  (53, false, false),
  (103, false, false),
  (153, false, false),
  (203, false, false),
  (253, false, false),
  (303, false, false),
  (353, false, false),
  (403, false, false),
  (453, false, false),
  (503, false, false),
  (553, true, false),
  (603, true, false),
  (653, true, false),
  (703, true, false),
  (753, true, false),
  (803, true, false),
  (853, true, false),
  (903, false, true),
  (953, false, true),
  (1003, false, true),
  (1053, false, false),
  (1103, false, false),
  (1153, false, false),
  (1203, false, false),
  (1253, false, false),
  (1303, false, false),
  (1353, false, false),
  (1403, false, false),
  (1453, false, false),
  (1503, false, false),
  (1553, false, false),
  (1603, false, false),
  (1653, false, true),
  (1703, false, true),
  (1753, false, true),
  (1803, false, true),
  (1853, false, true),
  (1903, false, true),
  (1953, true, false),
  (2003, true, false),
  (2053, true, false),
  (2103, true, false),
  (2153, true, false),
  (2203, true, false),
  (2253, true, false),
  (2303, false, false),
  (2353, false, false),
  (2403, false, false),
  (2453, false, false),
  (2503, false, false),
  (2553, false, true),
  (2603, false, true),
  (2653, false, true),
  (2703, false, true),
  (2753, false, true),
  (2803, false, true),
  (2853, false, false),
  (2903, false, false),
  (2953, false, false),
  (3003, false, false),
  (3053, false, false),
  (3103, false, false),
  (3153, false, false),
  (3203, false, false),
  (3253, false, false),
  (3303, false, false),
  (3353, true, false),
  (3403, true, false),
  (3453, true, true),
  (3503, true, true),
  (3553, true, true),
  (3603, true, true),
  (3653, true, true),
  (3703, false, true),
  (3753, false, false),
  (3803, false, false),
  (3853, false, false),
  (3903, false, false),
  (3953, false, false),
  (4003, false, false),
  (4053, false, false),
  (4103, false, false),
  (4153, false, false),
  (4203, false, false),
  (4253, false, false),
  (4303, false, false),
  (4353, false, true),
  (4403, false, true),
  (4453, false, true),
  (4503, false, true),
  (4553, false, true),
  (4603, false, true),
  (4653, false, false),
  (4703, false, false),
  (4753, true, false),
  (4803, true, false),
  (4853, true, false),
  (4903, true, false),
  (4953, true, false),
  (5003, true, false),
  (5053, true, false),
  (5103, false, false),
  (5153, false, false),
  (5203, false, false),
  (5253, false, true),
  (5303, false, true),
  (5353, false, true),
  (5403, false, true),
  (5453, false, true),
  (5503, false, true),
  (5553, false, false),
  (5603, false, false),
  (5653, false, false),
  (5703, false, false),
  (5753, false, false),
  (5803, false, false),
  (5853, false, false),
  (5903, false, false),
  (5953, false, false),
  (6003, false, false),
  (6053, false, false),
  (6103, false, false),
  (6153, true, true),
  (6203, true, true),
  (6253, true, true),
  (6303, true, true),
  (6353, true, true),
  (6403, true, true),
  (6453, true, false),
  (6503, false, false),
  (6553, false, false),
  (6603, false, false),
  (6653, false, false),
  (6703, false, false),
  (6753, false, false),
  (6803, false, false),
  (6853, false, false),
  (6903, false, false),
  (6953, false, false),
  (7003, false, false),
  (7053, false, true),
  (7103, false, true),
  (7153, false, true),
  (7203, false, true),
  (7253, false, true),
  (7303, false, true),
  (7353, false, false),
  (7403, false, false),
  (7453, false, false),
  (7503, false, false),
  (7553, true, false),
  (7603, true, false),
  (7653, true, false),
  (7703, true, false),
  (7753, true, false),
  (7803, true, false),
  (7853, true, false),
  (7903, false, false),
  (7953, false, true),
  (8003, false, true),
  (8053, false, true),
  (8103, false, true),
  (8153, false, true),
  (8203, false, true),
  (8253, false, false),
  (8303, false, false),
  (8353, false, false),
  (8403, false, false),
  (8453, false, false),
  (8503, false, false),
  (8553, false, false),
  (8603, false, false),
  (8653, false, false),
  (8703, false, false),
  (8753, false, false),
  (8803, false, false),
  (8853, false, true),
  (8903, false, true),
  (8953, true, true),
  (9003, true, true),
  (9053, true, true),
  (9103, true, true),
  (9153, true, false),
  (9203, true, false),
  (9253, true, false),
  (9303, false, false),
  (9353, false, false),
  (9403, false, false),
  (9453, false, false),
  (9503, false, false),
  (9553, false, false),
  (9603, false, false),
  (9653, false, false),
  (9703, false, false),
  (9753, false, true),
  (9803, false, true),
  (9853, false, true),
  (9903, false, true),
  (9953, false, true),
  (10003, false, true),
  (10053, false, false),
  (10103, false, false),
  (10153, false, false),
  (10203, false, false),
  (10253, false, false),
  (10303, false, false),
  (10353, true, false),
  (10403, true, false),
  (10453, true, false),
  (10503, true, false),
  (10553, true, false),
  (10603, true, false),
  (10653, true, true),
  (10703, false, true),
  (10753, false, true),
  (10803, false, true),
  (10853, false, true),
  (10903, false, true),
  (10953, false, false),
  (11003, false, false),
  (11053, false, false),
  (11103, false, false),
  (11153, false, false),
  (11203, false, false),
  (11253, false, false),
  (11303, false, false),
  (11353, false, false),
  (11403, false, false),
  (11453, false, false),
  (11503, false, false),
  (11553, false, true),
  (11603, false, true),
  (11653, false, true),
  (11703, false, true),
  (11753, true, true),
  (11803, true, true),
  (11853, true, false),
  (11903, true, false),
  (11953, true, false),
  (0, false, false),
  (531, false, false),
  (532, true, false),
  (868, true, false),
  (869, false, false),
  (899, false, false),
  (900, false, true),
  (750, true, false),
  (1050, false, true),
  (1051, false, false),
  (12000, true, false)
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

-- Hoca beceriyi kapatınca zombi eskisi gibi çalışır
update public.oyun_turlari set beceri_kapali = true where id = current_setting('t77.tur')::uuid;
set role anon;
do $$
begin
  assert beceri_baslat(current_setting('t77.sid')::uuid, 'zombi-dogru02') ->> 'hata' = 'oyun_degil', 'HATA: kapaliyken oyun_degil bekleniyordu';
end $$;
reset role;

select '0077 tamam' as sonuc;
