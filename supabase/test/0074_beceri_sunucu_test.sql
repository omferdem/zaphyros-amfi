-- YALNIZCA YEREL TEST İÇİN (scripts/beceri-uyum-uret.mjs ile üretilir). Düz SQL: hepsi geçerse son satırda "0074 tamam" yazar.
-- 1) TS ve SQL uyumu: aynı ms için ejderha bölgesi ile turbo konumu ve gücü, src/lib/ejderhaUyum.json vektörleriyle aynı.
-- 2) beceri_at: sunucu bölgeyi hesaplar; istemci ms'si 400 ms'den çok sapıyorsa sunucu süresi kullanılır; çift atış reddedilir.

do $$
declare v record; n integer := 0;
begin
  for v in select * from (values
  (7, 13, 'govde', 1, 15),
  (66, 990, 'iska', 13, 15),
  (125, 1967, 'iska', 21, 15),
  (184, 2944, 'iska', 26, 50),
  (243, 3921, 'iska', 45, 100),
  (302, 4898, 'iska', 47, 100),
  (361, 5875, 'iska', 73, 50),
  (420, 6852, 'kafa', 71, 50),
  (479, 7829, 'kafa', 70, 50),
  (538, 8806, 'kanat', 100, 15),
  (597, 9783, 'iska', 94, 15),
  (656, 10760, 'govde', 65, 75),
  (715, 11737, 'iska', 77, 50),
  (774, 170, 'govde', 40, 75),
  (833, 1147, 'iska', 57, 100),
  (892, 2124, 'kuyruk', 68, 50),
  (951, 3101, 'kanat', 20, 15),
  (1010, 4078, 'kafa', 38, 75),
  (1069, 5055, 'iska', 23, 50),
  (1128, 6032, 'kanat', 3, 15),
  (1187, 7009, 'kanat', 22, 50),
  (1246, 7986, 'iska', 38, 75),
  (1305, 8963, 'govde', 12, 15),
  (1364, 9940, 'kuyruk', 88, 15),
  (1423, 10917, 'govde', 51, 100),
  (1482, 11894, 'govde', 25, 50),
  (1541, 327, 'govde', 73, 50),
  (1600, 1304, 'iska', 44, 100),
  (1659, 2281, 'kanat', 78, 50),
  (1718, 3258, 'kanat', 83, 15),
  (1777, 4235, 'kanat', 18, 15),
  (1836, 5212, 'govde', 71, 50),
  (1895, 6189, 'govde', 92, 15),
  (1954, 7166, 'govde', 16, 15),
  (2013, 8143, 'govde', 64, 75),
  (2072, 9120, 'govde', 50, 100),
  (2131, 10097, 'kanat', 13, 15),
  (2190, 11074, 'iska', 59, 75),
  (2249, 12051, 'kanat', 47, 100),
  (2308, 484, 'kanat', 39, 75),
  (2367, 1461, 'kafa', 73, 50),
  (2426, 2438, 'kafa', 11, 15),
  (2485, 3415, 'iska', 52, 100),
  (2544, 4392, 'kuyruk', 69, 50),
  (2603, 5369, 'iska', 12, 15),
  (2662, 6346, 'govde', 62, 75),
  (2721, 7323, 'govde', 66, 75),
  (2780, 8300, 'kanat', 20, 15),
  (2839, 9277, 'kanat', 71, 50),
  (2898, 10254, 'govde', 64, 75),
  (2957, 11231, 'kalp', 4, 15),
  (3016, 12208, 'govde', 78, 50),
  (3075, 641, 'iska', 31, 50),
  (3134, 1618, 'iska', 55, 100),
  (3193, 2595, 'govde', 77, 50),
  (3252, 3572, 'iska', 15, 15),
  (3311, 4549, 'iska', 62, 75),
  (3370, 5526, 'iska', 99, 15),
  (3429, 6503, 'kuyruk', 3, 15),
  (3488, 7480, 'iska', 1, 15),
  (3547, 8457, 'kafa', 79, 15),
  (3606, 9434, 'kanat', 8, 15),
  (3665, 10411, 'kuyruk', 32, 50),
  (3724, 11388, 'govde', 62, 75),
  (3783, 12365, 'govde', 76, 50),
  (3842, 798, 'iska', 86, 15),
  (3901, 1775, 'kanat', 93, 15),
  (3960, 2752, 'iska', 31, 50),
  (4019, 3729, 'kanat', 70, 50),
  (4078, 4706, 'govde', 67, 50),
  (4137, 5683, 'goz', 54, 100),
  (4196, 6660, 'kanat', 14, 15),
  (4255, 7637, 'iska', 35, 75),
  (4314, 8614, 'kanat', 73, 50),
  (4373, 9591, 'govde', 60, 75),
  (4432, 10568, 'govde', 8, 15),
  (4491, 11545, 'iska', 66, 75),
  (4550, 12522, 'kanat', 98, 15),
  (4609, 955, 'kanat', 99, 15),
  (4668, 1932, 'kafa', 71, 50),
  (4727, 2909, 'govde', 8, 15),
  (4786, 3886, 'iska', 44, 100),
  (4845, 4863, 'iska', 96, 15),
  (4904, 5840, 'govde', 19, 15),
  (4963, 6817, 'iska', 2, 15),
  (5022, 7794, 'iska', 67, 50),
  (5081, 8771, 'kanat', 81, 15),
  (5140, 9748, 'govde', 40, 75),
  (5199, 10725, 'govde', 65, 75),
  (5258, 11702, 'iska', 68, 50),
  (5317, 135, 'kanat', 99, 15),
  (5376, 1112, 'kafa', 97, 15),
  (5435, 2089, 'iska', 48, 100),
  (5494, 3066, 'iska', 27, 50),
  (5553, 4043, 'iska', 52, 100),
  (5612, 5020, 'govde', 15, 15),
  (5671, 5997, 'iska', 32, 50),
  (5730, 6974, 'kanat', 14, 15),
  (5789, 7951, 'iska', 94, 15),
  (5848, 8928, 'kuyruk', 81, 15),
  (5907, 9905, 'govde', 72, 50),
  (5966, 10882, 'kalp', 42, 75),
  (6025, 11859, 'kanat', 77, 50),
  (6084, 292, 'kanat', 71, 50),
  (6143, 1269, 'kanat', 98, 15),
  (6202, 2246, 'govde', 19, 15),
  (6261, 3223, 'iska', 14, 15),
  (6320, 4200, 'iska', 3, 15),
  (6379, 5177, 'iska', 54, 100),
  (6438, 6154, 'kafa', 34, 75),
  (6497, 7131, 'govde', 99, 15),
  (6556, 8108, 'govde', 84, 15),
  (6615, 9085, 'govde', 88, 15),
  (6674, 10062, 'kuyruk', 22, 50),
  (6733, 11039, 'kanat', 32, 50),
  (6792, 12016, 'kafa', 16, 15),
  (6851, 449, 'iska', 58, 75),
  (6910, 1426, 'govde', 18, 15),
  (6969, 2403, 'govde', 17, 15),
  (7028, 3380, 'kuyruk', 17, 15),
  (7087, 4357, 'iska', 70, 50),
  (7146, 5334, 'iska', 75, 50),
  (7205, 6311, 'kanat', 97, 15),
  (7264, 7288, 'govde', 56, 100),
  (7323, 8265, 'iska', 89, 15),
  (7382, 9242, 'govde', 9, 15),
  (7441, 10219, 'iska', 7, 15),
  (7500, 11196, 'kanat', 10, 15),
  (7559, 12173, 'kanat', 71, 50),
  (7618, 606, 'govde', 25, 50),
  (7677, 1583, 'iska', 41, 75),
  (7736, 2560, 'kanat', 46, 100),
  (7795, 3537, 'iska', 79, 15),
  (7854, 4514, 'govde', 89, 15),
  (7913, 5491, 'govde', 87, 15),
  (7972, 6468, 'govde', 34, 75),
  (8031, 7445, 'govde', 56, 100),
  (8090, 8422, 'iska', 3, 15),
  (8149, 9399, 'govde', 41, 75),
  (8208, 10376, 'kanat', 3, 15),
  (8267, 11353, 'kanat', 90, 15),
  (8326, 12330, 'iska', 43, 100),
  (8385, 763, 'govde', 59, 75),
  (8444, 1740, 'kuyruk', 83, 15),
  (8503, 2717, 'govde', 81, 15),
  (8562, 3694, 'kanat', 59, 75),
  (8621, 4671, 'kanat', 70, 50),
  (8680, 5648, 'iska', 18, 15),
  (8739, 6625, 'iska', 16, 15),
  (8798, 7602, 'iska', 4, 15),
  (8857, 8579, 'govde', 68, 50),
  (8916, 9556, 'iska', 23, 50),
  (8975, 10533, 'goz', 97, 15),
  (9034, 11510, 'kafa', 87, 15),
  (9093, 12487, 'iska', 90, 15),
  (9152, 920, 'iska', 72, 50),
  (9211, 1897, 'govde', 76, 50),
  (9270, 2874, 'kanat', 36, 75),
  (9329, 3851, 'kanat', 45, 100),
  (9388, 4828, 'iska', 9, 15),
  (9447, 5805, 'iska', 33, 50),
  (9506, 6782, 'kafa', 12, 15),
  (9565, 7759, 'kanat', 89, 15),
  (9624, 8736, 'kanat', 51, 100),
  (9683, 9713, 'govde', 91, 15),
  (9742, 10690, 'govde', 61, 75),
  (9801, 11667, 'kafa', 100, 15),
  (9860, 100, 'iska', 18, 15),
  (9919, 1077, 'kuyruk', 64, 75),
  (9978, 2054, 'govde', 18, 15),
  (10037, 3031, 'kanat', 12, 15),
  (10096, 4008, 'kanat', 7, 15),
  (10155, 4985, 'iska', 90, 15),
  (10214, 5962, 'govde', 27, 50),
  (10273, 6939, 'kuyruk', 96, 15),
  (10332, 7916, 'kanat', 87, 15),
  (10391, 8893, 'kanat', 91, 15),
  (10450, 9870, 'kuyruk', 0, 15),
  (10509, 10847, 'govde', 82, 15),
  (10568, 11824, 'kanat', 26, 50),
  (10627, 257, 'iska', 45, 100),
  (10686, 1234, 'kuyruk', 6, 15),
  (10745, 2211, 'iska', 28, 50),
  (10804, 3188, 'kanat', 10, 15),
  (10863, 4165, 'govde', 44, 100),
  (10922, 5142, 'govde', 49, 100),
  (10981, 6119, 'iska', 86, 15),
  (11040, 7096, 'goz', 69, 50),
  (11099, 8073, 'iska', 97, 15),
  (11158, 9050, 'kuyruk', 69, 50),
  (11217, 10027, 'govde', 57, 100),
  (11276, 11004, 'iska', 32, 50),
  (11335, 11981, 'kanat', 34, 75),
  (11394, 414, 'kanat', 0, 15),
  (11453, 1391, 'iska', 76, 50),
  (11512, 2368, 'kuyruk', 20, 15),
  (11571, 3345, 'iska', 30, 50),
  (11630, 4322, 'kanat', 78, 50),
  (11689, 5299, 'govde', 83, 15),
  (11748, 6276, 'kafa', 19, 15),
  (11807, 7253, 'iska', 90, 15),
  (11866, 8230, 'kafa', 54, 100),
  (11925, 9207, 'govde', 25, 50),
  (11984, 10184, 'govde', 33, 50),
  (12043, 11161, 'govde', 88, 15),
  (12102, 12138, 'govde', 1, 15),
  (12161, 571, 'kanat', 69, 50),
  (12220, 1548, 'iska', 37, 75),
  (12279, 2525, 'govde', 88, 15),
  (12338, 3502, 'kanat', 87, 15),
  (12397, 4479, 'kanat', 86, 15),
  (12456, 5456, 'govde', 40, 75),
  (12515, 6433, 'govde', 71, 50),
  (12574, 7410, 'kanat', 32, 50),
  (12633, 8387, 'iska', 14, 15),
  (12692, 9364, 'kanat', 28, 50),
  (12751, 10341, 'kafa', 50, 100),
  (12810, 11318, 'govde', 23, 50),
  (12869, 12295, 'iska', 46, 100),
  (12928, 728, 'kanat', 60, 75),
  (12987, 1705, 'govde', 3, 15),
  (13046, 2682, 'iska', 44, 100),
  (13105, 3659, 'kafa', 94, 15),
  (13164, 4636, 'kanat', 94, 15),
  (13223, 5613, 'iska', 45, 100),
  (13282, 6590, 'iska', 74, 50),
  (13341, 7567, 'iska', 59, 75),
  (13400, 8544, 'iska', 17, 15),
  (13459, 9521, 'govde', 19, 15),
  (13518, 10498, 'kanat', 51, 100),
  (13577, 11475, 'kafa', 51, 100),
  (13636, 12452, 'govde', 36, 75),
  (13695, 885, 'kafa', 98, 15),
  (13754, 1862, 'iska', 6, 15),
  (13813, 2839, 'iska', 91, 15),
  (13872, 3816, 'iska', 20, 15),
  (13931, 4793, 'kafa', 13, 15),
  (13990, 5770, 'kanat', 29, 50),
  (14049, 6747, 'govde', 88, 15),
  (14108, 7724, 'iska', 0, 15)
  ) t(ms, tohum, bolge, konum, guc)
  loop
    assert ozel.ejderha_bolge((select x from ozel.ejderha_nisani(v.ms, v.tohum)), (select y from ozel.ejderha_nisani(v.ms, v.tohum))) = v.bolge, 'HATA: bolge uyumsuz ms=' || v.ms;
    assert ozel.turbo_konumu(v.ms, v.tohum) = v.konum, 'HATA: turbo konumu uyumsuz ms=' || v.ms;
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
  select * into v_e from ozel.ejderha_nisani((v_r ->> 'ms')::int, (select a.tohum from public.beceri_atislari a where a.session_id = current_setting('t74.sid')::uuid and a.cihaz_id = 'beceri-dogru74'));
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


-- Roket (0081/0082 kuralları, orta zorluk): 10 soruda pist 10 itki. A her soruyu doğru ve hızlı bilir (2, 4, 6,5, 9, 11,5: 5. soruda biter, 2. soruda asla).
-- B: 1 yanlış, 2 doğru (arıza), 3-7 doğru ama yavaş (0, 0, 1, 2, 3,5, 5, 7): 7. soruya kadar bitiremez. Yalnız 7 soru cevaplanmıştır (sonraki sorularda cevap yoktur).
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
  for i in 1..10 loop
    insert into questions (subject_id, soru, dogru, yanlislar, sure_sn) values (current_setting('t74.ricerik')::uuid, 'S' || i, 'D', array['Y'], 20) returning id into q;
    insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t74.rakis')::uuid, i, 'soru', q, current_setting('t74.rtur')::uuid) returning id into st;
    perform set_config('t74.radim' || i, st::text, false);
    perform set_config('t74.rsoru' || i, q::text, false);
  end loop;
end $$;
update sessions set aktif_tur = current_setting('t74.rtur')::uuid where id = current_setting('t74.rsid')::uuid;
reset request.jwt.claims;
reset role;
insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
select current_setting('t74.rsid')::uuid, current_setting('t74.radim' || n)::uuid, current_setting('t74.rsoru' || n)::uuid, 'roket-oyuncu-a1', 0, true, 0, 1000
from generate_series(1, 7) n;
insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
select current_setting('t74.rsid')::uuid, current_setting('t74.radim' || n)::uuid, current_setting('t74.rsoru' || n)::uuid, 'roket-oyuncu-b1', 0, n <> 1, 0, 15000
from generate_series(1, 7) n;
update public.sessions set aktif_adim = current_setting('t74.radim7')::uuid where id = current_setting('t74.rsid')::uuid;
update public.sessions set soru_durum = 'sonuc' where id = current_setting('t74.rsid')::uuid;
do $$
declare v_a record; v_b record; v_i integer;
begin
  select * into v_a from ozel.roket_ilerleme(current_setting('t74.rsid')::uuid, 'roket-oyuncu-a1');
  assert v_a.r_hedef = 10, 'HATA: 10 soruda orta pist 10 olmali ' || v_a::text;
  assert v_a.r_bitirdi = 5, 'HATA: A 5. soruda bitirmeli ' || v_a::text;
  -- Hiç kimse 2 soruda bitiremez: A'nın ilk 2 sorudaki en iyi ilerlemesi
  select r_ilerleme into v_i from ozel.roket_ilerleme(current_setting('t74.rsid')::uuid, 'roket-oyuncu-a1', current_setting('t74.radim3')::uuid);
  assert v_i = 4, 'HATA: A 2 soruda 4 itki yapmali ' || v_i;
  select r_ilerleme into v_i from ozel.roket_ilerleme(current_setting('t74.rsid')::uuid, 'roket-oyuncu-a1', current_setting('t74.radim5')::uuid);
  assert v_i = 9, 'HATA: A 4 soruda 9 itki yapmali (seri bonusu) ' || v_i;
  select * into v_b from ozel.roket_ilerleme(current_setting('t74.rsid')::uuid, 'roket-oyuncu-b1');
  assert v_b.r_bitirdi is null and v_b.r_ilerleme = 7, 'HATA: B bitirmemeli, 7 itki olmali ' || v_b::text;
  select r_ilerleme into v_i from ozel.roket_ilerleme(current_setting('t74.rsid')::uuid, 'roket-oyuncu-b1', current_setting('t74.radim2')::uuid);
  assert v_i = 0, 'HATA: ilk soruda yanlis: ilerleme 0 kalir ' || v_i;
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
-- B turbo atar. Tur 1000 ms olsun (tohum 0): 248. ms'de ibre w = 248 + 2 = 250, tam ortada (konum 50): güç 100, +0,75
update public.beceri_atislari set tohum = 0, basladi = clock_timestamp() - interval '248 milliseconds' where session_id = current_setting('t74.rsid')::uuid and cihaz_id = 'roket-oyuncu-b1';
set role anon;
do $$
declare v_r jsonb;
begin
  v_r := beceri_at(current_setting('t74.rsid')::uuid, current_setting('t74.radim7')::uuid, 'roket-oyuncu-b1', 248, false);
  assert v_r ->> 'durum' = 'tamam' and (v_r ->> 'guc')::int = 100, 'HATA: turbo gucu sunucuda 100 olmali ' || v_r::text;
  assert coalesce((v_r ->> 'bitirdi')::boolean, false) is false, 'HATA: 7,75 pistin (10) altinda, bitirmemeli ' || v_r::text;
end $$;
reset role;
do $$
begin
  assert (select r_ilerleme from ozel.roket_ilerleme(current_setting('t74.rsid')::uuid, 'roket-oyuncu-b1')) = 7.75, 'HATA: B turbodan sonra 7,75';
  -- Turbo ibresi: tur 1000-1400 ms tohumdan, ms ile hizlanir, hep 0-100
  assert ozel.turbo_konumu(0, 0) = 0 and ozel.turbo_konumu(248, 0) = 50 and ozel.turbo_konumu(0, 4) = 0, 'HATA: turbo konumu';
  assert (select count(distinct ozel.turbo_konumu(3000, s)) from generate_series(0, 4) s) >= 4, 'HATA: tohum turlari ayirmali';
  assert (select bool_and(ozel.turbo_konumu(m, s) between 0 and 100) from generate_series(0, 12000, 37) m, generate_series(0, 12543, 997) s), 'HATA: konum 0-100';
  assert ozel.turbo_gucu(50) = 100 and ozel.turbo_gucu(43) = 100 and ozel.turbo_gucu(42) = 75 and ozel.turbo_gucu(34) = 75 and ozel.turbo_gucu(33) = 50 and ozel.turbo_gucu(22) = 50 and ozel.turbo_gucu(21) = 15, 'HATA: turbo gucu esikleri';
end $$;

select '0074 tamam';
