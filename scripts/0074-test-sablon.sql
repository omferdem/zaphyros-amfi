-- YALNIZCA YEREL TEST İÇİN (scripts/beceri-uyum-uret.mjs ile üretilir). Düz SQL: hepsi geçerse son satırda "0074 tamam" yazar.
-- 1) TS ve SQL uyumu: aynı ms için ejderha bölgesi ile turbo konumu ve gücü, src/lib/ejderhaUyum.json vektörleriyle aynı.
-- 2) beceri_at: sunucu bölgeyi hesaplar; istemci ms'si 400 ms'den çok sapıyorsa sunucu süresi kullanılır; çift atış reddedilir.

do $$
declare v record; n integer := 0;
begin
  for v in select * from (values
  @@VEKTORLER@@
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
