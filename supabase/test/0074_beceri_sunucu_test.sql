-- YALNIZCA YEREL TEST İÇİN (scripts/beceri-uyum-uret.mjs ile üretilir). Düz SQL: hepsi geçerse son satırda "0074 tamam" yazar.
-- 1) TS ve SQL uyumu: aynı ms için ejderha bölgesi ile turbo konumu ve gücü, src/lib/ejderhaUyum.json vektörleriyle aynı.
-- 2) beceri_at: sunucu bölgeyi hesaplar; istemci ms'si 400 ms'den çok sapıyorsa sunucu süresi kullanılır; çift atış reddedilir.

do $$
declare v record; n integer := 0;
begin
  for v in select * from (values
  (7, 'govde', 1, 15),
  (66, 'govde', 9, 15),
  (125, 'iska', 17, 15),
  (184, 'iska', 25, 50),
  (243, 'iska', 32, 75),
  (302, 'iska', 40, 75),
  (361, 'iska', 48, 100),
  (420, 'iska', 56, 100),
  (479, 'iska', 64, 75),
  (538, 'iska', 72, 50),
  (597, 'iska', 80, 50),
  (656, 'iska', 87, 15),
  (715, 'iska', 95, 15),
  (774, 'iska', 97, 15),
  (833, 'iska', 89, 15),
  (892, 'iska', 81, 15),
  (951, 'kuyruk', 73, 50),
  (1010, 'kuyruk', 65, 75),
  (1069, 'kuyruk', 57, 100),
  (1128, 'iska', 50, 100),
  (1187, 'iska', 42, 100),
  (1246, 'govde', 34, 75),
  (1305, 'govde', 26, 50),
  (1364, 'kanat', 18, 15),
  (1423, 'kanat', 10, 15),
  (1482, 'kanat', 2, 15),
  (1541, 'kanat', 5, 15),
  (1600, 'iska', 13, 15),
  (1659, 'iska', 21, 50),
  (1718, 'iska', 29, 50),
  (1777, 'iska', 37, 75),
  (1836, 'iska', 45, 100),
  (1895, 'iska', 53, 100),
  (1954, 'iska', 61, 75),
  (2013, 'iska', 68, 75),
  (2072, 'iska', 76, 50),
  (2131, 'iska', 84, 15),
  (2190, 'iska', 92, 15),
  (2249, 'kanat', 100, 15),
  (2308, 'kanat', 92, 15),
  (2367, 'kanat', 84, 15),
  (2426, 'kanat', 77, 50),
  (2485, 'kanat', 69, 50),
  (2544, 'kanat', 61, 75),
  (2603, 'kanat', 53, 100),
  (2662, 'kanat', 45, 100),
  (2721, 'kanat', 37, 75),
  (2780, 'kanat', 29, 50),
  (2839, 'kanat', 21, 50),
  (2898, 'kanat', 14, 15),
  (2957, 'kanat', 6, 15),
  (3016, 'kanat', 2, 15),
  (3075, 'kanat', 10, 15),
  (3134, 'iska', 18, 15),
  (3193, 'govde', 26, 50),
  (3252, 'govde', 34, 75),
  (3311, 'govde', 41, 75),
  (3370, 'govde', 49, 100),
  (3429, 'govde', 57, 100),
  (3488, 'govde', 65, 75),
  (3547, 'govde', 73, 50),
  (3606, 'govde', 81, 15),
  (3665, 'govde', 89, 15),
  (3724, 'govde', 97, 15),
  (3783, 'govde', 96, 15),
  (3842, 'govde', 88, 15),
  (3901, 'govde', 80, 50),
  (3960, 'govde', 72, 50),
  (4019, 'govde', 64, 75),
  (4078, 'govde', 56, 100),
  (4137, 'govde', 48, 100),
  (4196, 'govde', 41, 75),
  (4255, 'govde', 33, 75),
  (4314, 'iska', 25, 50),
  (4373, 'iska', 17, 15),
  (4432, 'iska', 9, 15),
  (4491, 'iska', 1, 15),
  (4550, 'iska', 7, 15),
  (4609, 'iska', 15, 15),
  (4668, 'iska', 22, 50),
  (4727, 'iska', 30, 50),
  (4786, 'iska', 38, 75),
  (4845, 'iska', 46, 100),
  (4904, 'iska', 54, 100),
  (4963, 'iska', 62, 75),
  (5022, 'kuyruk', 70, 50),
  (5081, 'iska', 77, 50),
  (5140, 'iska', 85, 15),
  (5199, 'kanat', 93, 15),
  (5258, 'kanat', 99, 15),
  (5317, 'kanat', 91, 15),
  (5376, 'kanat', 83, 15),
  (5435, 'iska', 75, 50),
  (5494, 'kafa', 67, 75),
  (5553, 'kafa', 60, 75),
  (5612, 'kafa', 52, 100),
  (5671, 'kafa', 44, 100),
  (5730, 'kafa', 36, 75),
  (5789, 'kafa', 28, 50),
  (5848, 'kafa', 20, 50),
  (5907, 'kafa', 12, 15),
  (5966, 'goz', 5, 15),
  (6025, 'kafa', 3, 15),
  (6084, 'kafa', 11, 15),
  (6143, 'iska', 19, 15),
  (6202, 'iska', 27, 50),
  (6261, 'kanat', 35, 75),
  (6320, 'kanat', 43, 100),
  (6379, 'kanat', 51, 100),
  (6438, 'iska', 58, 100),
  (6497, 'govde', 66, 75),
  (6556, 'govde', 74, 50),
  (6615, 'govde', 82, 15),
  (6674, 'govde', 90, 15),
  (6733, 'govde', 98, 15),
  (6792, 'govde', 94, 15),
  (6851, 'govde', 87, 15),
  (6910, 'govde', 79, 50),
  (6969, 'govde', 71, 50),
  (7028, 'govde', 63, 75),
  (7087, 'govde', 55, 100),
  (7146, 'govde', 47, 100),
  (7205, 'govde', 39, 75),
  (7264, 'govde', 31, 50),
  (7323, 'govde', 24, 50),
  (7382, 'govde', 16, 15),
  (7441, 'govde', 8, 15),
  (7500, 'govde', 0, 15),
  (7559, 'govde', 8, 15),
  (7618, 'iska', 16, 15),
  (7677, 'iska', 24, 50),
  (7736, 'kuyruk', 31, 50),
  (7795, 'kuyruk', 39, 75),
  (7854, 'kuyruk', 47, 100),
  (7913, 'kuyruk', 55, 100),
  (7972, 'iska', 63, 75),
  (8031, 'iska', 71, 50),
  (8090, 'iska', 79, 50),
  (8149, 'iska', 87, 15),
  (8208, 'iska', 94, 15),
  (8267, 'kanat', 98, 15),
  (8326, 'kanat', 90, 15),
  (8385, 'kanat', 82, 15),
  (8444, 'kanat', 74, 50),
  (8503, 'kanat', 66, 75),
  (8562, 'kanat', 58, 100),
  (8621, 'iska', 51, 100),
  (8680, 'kafa', 43, 100),
  (8739, 'kafa', 35, 75),
  (8798, 'kafa', 27, 50),
  (8857, 'kafa', 19, 15),
  (8916, 'kafa', 11, 15),
  (8975, 'kafa', 3, 15),
  (9034, 'kafa', 5, 15),
  (9093, 'kafa', 12, 15),
  (9152, 'kafa', 20, 50),
  (9211, 'iska', 28, 50),
  (9270, 'govde', 36, 75),
  (9329, 'kalp', 44, 100),
  (9388, 'govde', 52, 100),
  (9447, 'govde', 60, 75),
  (9506, 'govde', 67, 75),
  (9565, 'govde', 75, 50),
  (9624, 'kuyruk', 83, 15),
  (9683, 'kuyruk', 91, 15),
  (9742, 'iska', 99, 15),
  (9801, 'iska', 93, 15),
  (9860, 'iska', 85, 15),
  (9919, 'iska', 77, 50),
  (9978, 'iska', 70, 50),
  (10037, 'iska', 62, 75),
  (10096, 'iska', 54, 100),
  (10155, 'iska', 46, 100),
  (10214, 'govde', 38, 75),
  (10273, 'govde', 30, 50),
  (10332, 'govde', 22, 50),
  (10391, 'govde', 15, 15),
  (10450, 'govde', 7, 15),
  (10509, 'govde', 1, 15),
  (10568, 'govde', 9, 15),
  (10627, 'govde', 17, 15),
  (10686, 'govde', 25, 50),
  (10745, 'govde', 33, 75),
  (10804, 'iska', 41, 75),
  (10863, 'iska', 48, 100),
  (10922, 'iska', 56, 100),
  (10981, 'kanat', 64, 75),
  (11040, 'kanat', 72, 50),
  (11099, 'kanat', 80, 50),
  (11158, 'kanat', 88, 15),
  (11217, 'kanat', 96, 15),
  (11276, 'kanat', 97, 15),
  (11335, 'kanat', 89, 15),
  (11394, 'iska', 81, 15),
  (11453, 'kafa', 73, 50),
  (11512, 'kafa', 65, 75),
  (11571, 'kafa', 57, 100),
  (11630, 'kafa', 49, 100),
  (11689, 'kafa', 41, 75),
  (11748, 'kafa', 34, 75),
  (11807, 'kafa', 26, 50),
  (11866, 'iska', 18, 15),
  (11925, 'govde', 10, 15),
  (11984, 'kalp', 2, 15),
  (12043, 'govde', 6, 15),
  (12102, 'govde', 14, 15),
  (12161, 'govde', 21, 50),
  (12220, 'govde', 29, 50),
  (12279, 'govde', 37, 75),
  (12338, 'iska', 45, 100),
  (12397, 'iska', 53, 100),
  (12456, 'iska', 61, 75),
  (12515, 'iska', 69, 50),
  (12574, 'iska', 77, 50),
  (12633, 'iska', 84, 15),
  (12692, 'iska', 92, 15),
  (12751, 'iska', 100, 15),
  (12810, 'kuyruk', 92, 15),
  (12869, 'kuyruk', 84, 15),
  (12928, 'kuyruk', 76, 50),
  (12987, 'iska', 68, 75),
  (13046, 'iska', 61, 75),
  (13105, 'govde', 53, 100),
  (13164, 'govde', 45, 100),
  (13223, 'govde', 37, 75),
  (13282, 'kanat', 29, 50),
  (13341, 'iska', 21, 50),
  (13400, 'iska', 13, 15),
  (13459, 'iska', 5, 15),
  (13518, 'iska', 2, 15),
  (13577, 'iska', 10, 15),
  (13636, 'kanat', 18, 15),
  (13695, 'kanat', 26, 50),
  (13754, 'kanat', 34, 75),
  (13813, 'kanat', 42, 100),
  (13872, 'kanat', 50, 100),
  (13931, 'kanat', 57, 100),
  (13990, 'kanat', 65, 75),
  (14049, 'kanat', 73, 50),
  (14108, 'iska', 81, 15)
  ) t(ms, bolge, konum, guc)
  loop
    assert ozel.ejderha_bolge((select x from ozel.ejderha_nisani(v.ms)), (select y from ozel.ejderha_nisani(v.ms))) = v.bolge, 'HATA: bolge uyumsuz ms=' || v.ms;
    assert ozel.turbo_konumu(v.ms) = v.konum, 'HATA: turbo konumu uyumsuz ms=' || v.ms;
    assert ozel.turbo_gucu(v.konum) = v.guc, 'HATA: turbo gucu uyumsuz ms=' || v.ms;
    n := n + 1;
  end loop;
  assert n >= 200, 'HATA: en az 200 ornek';
  assert ozel.ejderha_carpan('goz') = 3 and ozel.ejderha_carpan('iska') = 0.2 and ozel.ejderha_carpan('kuyruk') = 0.75, 'HATA: carpanlar';
end $$;

insert into auth.users (id, email) values ('c7474747-7474-7474-7474-747474747401', 'hoca74@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca74@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c7474747-7474-7474-7474-747474747401","email":"hoca74@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Beceri Dersi') returning id, subject_id) select set_config('t74.ders', id::text, false), set_config('t74.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t74.icerik')::uuid, 'Soru?', 'D', array['Y']) returning id) select set_config('t74.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t74.icerik')::uuid, 'Akis') returning id) select set_config('t74.akis', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t74.ders')::uuid, current_setting('t74.akis')::uuid) returning id) select set_config('t74.sid', id::text, false) from s;
with t as (insert into oyun_turlari (session_id, lesson_id, mod) values (current_setting('t74.sid')::uuid, current_setting('t74.akis')::uuid, 'ejderha') returning id) select set_config('t74.tur', id::text, false) from t;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t74.akis')::uuid, 0, 'soru', current_setting('t74.soru')::uuid, current_setting('t74.tur')::uuid) returning id) select set_config('t74.adim', id::text, false) from st;
update sessions set aktif_adim = current_setting('t74.adim')::uuid, aktif_tur = current_setting('t74.tur')::uuid where id = current_setting('t74.sid')::uuid;
reset request.jwt.claims;
reset role;

insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
select current_setting('t74.sid')::uuid, current_setting('t74.adim')::uuid, current_setting('t74.soru')::uuid, c, case when d then 0 else 1 end, d, 0, 1000
from (values ('beceri-dogru74', true), ('beceri-yanlis1', false)) v(c, d);

update public.sessions set soru_durum = 'sonuc' where id = current_setting('t74.sid')::uuid;


-- Hak aç, sonra beceri_at: sunucu bölgeyi ve noktayı hesaplar
set role anon;
do $$
declare v_sid uuid := current_setting('t74.sid')::uuid; v_ad uuid := current_setting('t74.adim')::uuid; v_r jsonb;
begin
  assert beceri_baslat(v_sid, 'beceri-dogru74') ->> 'oyun' = 'ejderha', 'HATA: baslat';
end $$;
reset role;
-- Süre sunucuda ölçülür: hakkı 3 saniye önce açılmış göster
update public.beceri_atislari set basladi = clock_timestamp() - interval '3 seconds' where session_id = current_setting('t74.sid')::uuid;
set role anon;
do $$
declare v_sid uuid := current_setting('t74.sid')::uuid; v_ad uuid := current_setting('t74.adim')::uuid; v_r jsonb;
begin
  -- İstemci 9000 ms diyor ama sunucu ~3000 ms ölçtü: fark 400'den büyük, sunucu süresi kullanılır
  v_r := beceri_at(v_sid, v_ad, 'beceri-dogru74', 9000, false);
  assert v_r ->> 'durum' = 'tamam', 'HATA: atis ' || v_r::text;
  assert (v_r ->> 'ms')::int between 2900 and 3600, 'HATA: sunucu suresi kullanilmali ' || v_r::text;
  perform set_config('t74.r', v_r::text, false);
  assert beceri_at(v_sid, v_ad, 'beceri-dogru74', 1000, false) ->> 'hata' = 'zaten_atildi', 'HATA: ikinci atis';
  assert beceri_at(v_sid, v_ad, 'beceri-yok74xx', 1000, false) ->> 'hata' = 'atis_yok', 'HATA: hak yokken atis';
  assert beceri_at(v_sid, gen_random_uuid(), 'beceri-dogru74', 1000, false) ->> 'hata' = 'atis_yok', 'HATA: yanlis adim';
end $$;
reset role;
do $$
declare v_r jsonb := current_setting('t74.r')::jsonb; v_e record;
begin
  select * into v_e from ozel.ejderha_nisani((v_r ->> 'ms')::int);
  assert abs((v_r ->> 'x')::float8 - v_e.x) < 0.0001 and abs((v_r ->> 'y')::float8 - v_e.y) < 0.0001, 'HATA: x y sunucu hesabi';
  assert v_r ->> 'bolge' = ozel.ejderha_bolge(v_e.x, v_e.y), 'HATA: bolge sunucu hesabi';
  assert (v_r ->> 'guc')::int = least(100, round(ozel.ejderha_carpan(v_r ->> 'bolge') * 33)), 'HATA: guc sunucu hesabi';
end $$;

-- İstemci ms'si sunucuya yakınsa aynen kabul edilir
update public.beceri_atislari set atildi = null, bolge = null, x = null, y = null, ms = null, basladi = clock_timestamp() - interval '5 seconds' where session_id = current_setting('t74.sid')::uuid;
set role anon;
do $$
declare v_r jsonb;
begin
  v_r := beceri_at(current_setting('t74.sid')::uuid, current_setting('t74.adim')::uuid, 'beceri-dogru74', 4800, false);
  assert (v_r ->> 'ms')::int = 4800, 'HATA: yakin istemci ms kabul edilmeli ' || v_r::text;
end $$;
reset role;


-- Roket: bitişe varan oyuncu turbo hakkı alamaz (hedef 3; her doğru hızlı olduğundan 2. soruda biter)
insert into auth.users (id, email) values ('c7474747-7474-7474-7474-747474747402', 'hoca74r@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca74r@ornek.edu.tr') on conflict do nothing;
set role authenticated;
set request.jwt.claims = '{"sub":"c7474747-7474-7474-7474-747474747402","email":"hoca74r@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Roket Dersi') returning id, subject_id) select set_config('t74.rders', id::text, false), set_config('t74.ricerik', subject_id::text, false) from d;
with a as (insert into lessons (subject_id, ad) values (current_setting('t74.ricerik')::uuid, 'RAkis') returning id) select set_config('t74.rakis', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id, oyun_zorluk) values (current_setting('t74.rders')::uuid, current_setting('t74.rakis')::uuid, 'orta') returning id) select set_config('t74.rsid', id::text, false) from s;
with t as (insert into oyun_turlari (session_id, lesson_id, mod) values (current_setting('t74.rsid')::uuid, current_setting('t74.rakis')::uuid, 'roket') returning id) select set_config('t74.rtur', id::text, false) from t;
do $$
declare i integer; q uuid; st uuid;
begin
  for i in 1..4 loop
    insert into questions (subject_id, soru, dogru, yanlislar, sure_sn) values (current_setting('t74.ricerik')::uuid, 'S' || i, 'D', array['Y'], 20) returning id into q;
    insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t74.rakis')::uuid, i, 'soru', q, current_setting('t74.rtur')::uuid) returning id into st;
    perform set_config('t74.radim' || i, st::text, false);
    perform set_config('t74.rsoru' || i, q::text, false);
  end loop;
end $$;
update sessions set aktif_tur = current_setting('t74.rtur')::uuid where id = current_setting('t74.rsid')::uuid;
reset request.jwt.claims;
reset role;
-- Oyuncu A her soruyu doğru ve hızlı bilir; B: 1 yanlış, 2 doğru (arıza, sayılmaz), 3 ve 4 doğru ama yavaş (+1, +1)
insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
select current_setting('t74.rsid')::uuid, current_setting('t74.radim' || v.no)::uuid, current_setting('t74.rsoru' || v.no)::uuid, v.c, 0, v.d, 0, v.ms
from (values ('roket-oyuncu-a1', 1, true, 1000), ('roket-oyuncu-a1', 2, true, 1000), ('roket-oyuncu-a1', 3, true, 1000), ('roket-oyuncu-a1', 4, true, 1000),
             ('roket-oyuncu-b1', 1, false, 15000), ('roket-oyuncu-b1', 2, true, 15000), ('roket-oyuncu-b1', 3, true, 15000), ('roket-oyuncu-b1', 4, true, 15000)) v(c, no, d, ms);
update public.sessions set aktif_adim = current_setting('t74.radim4')::uuid where id = current_setting('t74.rsid')::uuid;
update public.sessions set soru_durum = 'sonuc' where id = current_setting('t74.rsid')::uuid;
do $$
declare v_a record; v_b record;
begin
  select * into v_a from ozel.roket_ilerleme(current_setting('t74.rsid')::uuid, 'roket-oyuncu-a1');
  assert v_a.r_hedef = 3 and v_a.r_bitirdi = 2, 'HATA: A 2. soruda bitirmeli ' || v_a::text;
  select * into v_b from ozel.roket_ilerleme(current_setting('t74.rsid')::uuid, 'roket-oyuncu-b1');
  assert v_b.r_bitirdi is null and v_b.r_ilerleme = 2, 'HATA: B bitirmemeli ' || v_b::text || ' once3=' || (select r_ilerleme from ozel.roket_ilerleme(current_setting('t74.rsid')::uuid, 'roket-oyuncu-b1', current_setting('t74.radim3')::uuid)) || ' once4=' || (select r_ilerleme from ozel.roket_ilerleme(current_setting('t74.rsid')::uuid, 'roket-oyuncu-b1', current_setting('t74.radim4')::uuid)) || (select string_agg(st.sira::text || ':' || coalesce(c.dogru::text,'-'), ',') from lesson_steps st left join responses c on c.step_id = st.id and c.cihaz_id = 'roket-oyuncu-b1' where st.lesson_id = current_setting('t74.rakis')::uuid);
end $$;
set role anon;
do $$
declare v_sid uuid := current_setting('t74.rsid')::uuid; v_r jsonb;
begin
  v_r := beceri_baslat(v_sid, 'roket-oyuncu-a1');
  assert v_r ->> 'hata' = 'bitirdi' and (v_r ->> 'sira')::int = 1, 'HATA: bitiren oyuncuya turbo hakki verilmemeli ' || v_r::text;
  v_r := beceri_baslat(v_sid, 'roket-oyuncu-b1');
  assert v_r ->> 'oyun' = 'roket' and v_r ->> 'hata' is null, 'HATA: bitirmeyen oyuncu turbo alabilmeli ' || v_r::text;
end $$;
reset role;
-- B turbo atar: güç sunucuda hesaplanır (ibre ortasında 375 ms -> güç 100, +0,75); ilerleme 2,75 hedef 3'ün altında kalır
update public.beceri_atislari set basladi = clock_timestamp() - interval '375 milliseconds' where session_id = current_setting('t74.rsid')::uuid and cihaz_id = 'roket-oyuncu-b1';
set role anon;
do $$
declare v_r jsonb;
begin
  v_r := beceri_at(current_setting('t74.rsid')::uuid, current_setting('t74.radim4')::uuid, 'roket-oyuncu-b1', 375, false);
  assert v_r ->> 'durum' = 'tamam' and (v_r ->> 'guc')::int = 100, 'HATA: turbo gucu sunucuda 100 olmali ' || v_r::text;
  assert coalesce((v_r ->> 'bitirdi')::boolean, false) is false, 'HATA: 2,75 hedefin (3) altinda, bitirmemeli ' || v_r::text;
end $$;
reset role;

select '0074 tamam';
