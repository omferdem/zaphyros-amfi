-- YALNIZCA YEREL TEST İÇİN (scripts/beceri-uyum-uret.mjs ile üretilir). Düz SQL: hepsi geçerse son satırda "0074 tamam" yazar.
-- 1) TS ve SQL uyumu: aynı ms için ejderha bölgesi ile turbo konumu ve gücü, src/lib/ejderhaUyum.json vektörleriyle aynı.
-- 2) beceri_at: sunucu bölgeyi hesaplar; istemci ms'si 400 ms'den çok sapıyorsa sunucu süresi kullanılır; çift atış reddedilir.

do $$
declare v record; n integer := 0;
begin
  for v in select * from (values
  @@VEKTORLER@@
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
