-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0060 tamam" yazar.
-- Beklenen: mermi doğru cevaptan gelir ve en çok 3 birikir; isabet sunucuda hesaplanır; aynı hedefi ilk vuran tam,
-- sonraki yarım puan alır; fazla mermi, ileri zaman ve ikinci gönderi reddedilir; teselli çeyrek puanlıdır.

insert into auth.users (id, email) values ('c6060606-6060-6060-6060-606060606001', 'hoca60@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca60@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c6060606-6060-6060-6060-606060606001","email":"hoca60@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Nisan Dersi') returning id, subject_id) select set_config('t60.ders', id::text, false), set_config('t60.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t60.icerik')::uuid, 'Soru?', 'D', array['Y']) returning id) select set_config('t60.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t60.icerik')::uuid, 'Akis') returning id) select set_config('t60.akis', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t60.ders')::uuid, current_setting('t60.akis')::uuid) returning id) select set_config('t60.sid', id::text, false) from s;
with t as (insert into oyun_turlari (session_id, lesson_id, mod) values (current_setting('t60.sid')::uuid, current_setting('t60.akis')::uuid, 'nisan') returning id) select set_config('t60.tur', id::text, false) from t;
-- Adım kimlikleri sabittir: sahne tohumu (ve test edilen hedef) her koşuda aynı olur
insert into lesson_steps (id, lesson_id, sira, tur, question_id, tur_id)
select ('60606060-0000-4000-8000-00000000000' || n)::uuid, current_setting('t60.akis')::uuid, n, 'soru', current_setting('t60.soru')::uuid, current_setting('t60.tur')::uuid from generate_series(0, 4) n;
update sessions set aktif_tur = current_setting('t60.tur')::uuid,
  aktif_adim = (select id from lesson_steps where tur_id = current_setting('t60.tur')::uuid and sira = 0)
where id = current_setting('t60.sid')::uuid;
reset request.jwt.claims;
reset role;

select set_config('t60.a' || sira, id::text, false) from public.lesson_steps where tur_id = current_setting('t60.tur')::uuid;
insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
select current_setting('t60.sid')::uuid, current_setting('t60.a' || n)::uuid, current_setting('t60.soru')::uuid, c, case when d then 0 else 1 end, d, 0, 1000
from (values (0, 'nisan-birinci', true), (0, 'nisan-ikinci0', true), (0, 'nisan-yanlis0', false),
             (1, 'nisan-birinci', true), (2, 'nisan-birinci', true), (3, 'nisan-birinci', true), (4, 'nisan-birinci', true),
             (4, 'nisan-yanlis0', false)) v(n, c, d);
insert into public.takim_uyeleri (session_id, cihaz_id, takim) values
  (current_setting('t60.sid')::uuid, 'nisan-birinci', 1), (current_setting('t60.sid')::uuid, 'nisan-ikinci0', 2);

-- Hedef formülü: sayılar sınırda ve altın yalnız tohum % 4 = 0 iken
do $$
begin
  assert (select count(*) from ozel.nisan_hedefleri(1, 0)) = 6, 'HATA: alti hedef';
  assert (select count(*) from ozel.nisan_hedefleri(4, 0)) = 7, 'HATA: altin hedef';
  assert (select bool_and(x >= -10 and x < 170 and y between 0 and 90) from generate_series(0, 8000, 500) ms, lateral ozel.nisan_hedefleri(123456, ms)), 'HATA: hedef disarida';
end $$;

-- Sonuç açılmadan atış yok
update public.sessions set soru_durum = 'acik' where id = current_setting('t60.sid')::uuid;
set role anon;
do $$
begin
  assert nisan_baslat(current_setting('t60.sid')::uuid, 'nisan-birinci') ->> 'hata' = 'sonuc_bekleniyor', 'HATA: sonuctan once';
end $$;
reset role;
update public.sessions set soru_durum = 'sonuc' where id = current_setting('t60.sid')::uuid;

-- Birinci ve ikinci öğrenci aynı hedefi vurur: önce atan tam, sonraki yarım (0071 sonrası %70)
select set_config('t60.x', h.x::text, false), set_config('t60.y', h.y::text, false), set_config('t60.p', h.puan::text, false)
from ozel.nisan_hedefleri(ozel.nisan_tohumu(current_setting('t60.a0')::uuid), 100) h
where h.x between 0 and 160 order by h.puan desc, h.no limit 1;

set role anon;
do $$
declare sid uuid := current_setting('t60.sid')::uuid; v jsonb; at jsonb;
begin
  assert nisan_baslat(sid, 'nisan-yanlis0') ->> 'hata' = 'hak_yok', 'HATA: yanlisa hak';
  assert nisan_baslat(sid, 'nisan-yabanci') ->> 'hata' = 'cevap_yok', 'HATA: cevapsiz';
  v := nisan_baslat(sid, 'nisan-birinci');
  assert (v ->> 'mermi')::int = 1 and (v ->> 'bitti') = 'false', 'HATA: baslat ' || v::text;
  at := jsonb_build_object('ms', 100, 'x', current_setting('t60.x')::numeric, 'y', current_setting('t60.y')::numeric);
  assert nisan_gonder(sid, 'nisan-birinci', jsonb_build_array(at, at)) ->> 'hata' = 'atis_gecersiz', 'HATA: fazla mermi';
  assert nisan_gonder(sid, 'nisan-birinci', jsonb_build_array(jsonb_set(at, '{ms}', '7000'))) ->> 'hata' = 'zaman_gecersiz', 'HATA: ileri zaman';
  v := nisan_gonder(sid, 'nisan-birinci', jsonb_build_array(at));
  assert v ->> 'durum' = 'tamam' and (v -> 'atislar' -> 0 ->> 'puan')::int = current_setting('t60.p')::int, 'HATA: isabet ' || v::text;
  assert nisan_gonder(sid, 'nisan-birinci', jsonb_build_array(at)) ->> 'hata' = 'zaten_atildi', 'HATA: ikinci gonderi';
  assert nisan_gonder(sid, 'nisan-ikinci0', jsonb_build_array(at)) ->> 'hata' = 'atis_yok', 'HATA: baslatmadan';
  perform pg_sleep(0.05);
  perform nisan_baslat(sid, 'nisan-ikinci0');
  perform nisan_gonder(sid, 'nisan-ikinci0', jsonb_build_array(at));
  assert (nisan_benim(sid, 'nisan-birinci') ->> 'puan')::int = current_setting('t60.p')::int, 'HATA: ilk tam';
  assert (nisan_benim(sid, 'nisan-ikinci0') ->> 'puan')::int = round(current_setting('t60.p')::int * 0.7), 'HATA: sonraki yuzde 70 (0071) ' || nisan_benim(sid, 'nisan-ikinci0')::text;
  assert nisan_goster(sid) ->> 'hata' = 'yetki_yok', 'HATA: ogrenci perdeyi okudu';
end $$;
reset role;

-- Mermi birikir: 1., 2., 3. ve 4. sorularda atış aşaması açılmadı; 5. soruda en çok 3
update public.sessions set aktif_adim = current_setting('t60.a4')::uuid where id = current_setting('t60.sid')::uuid;
update public.sessions set soru_durum = 'sonuc' where id = current_setting('t60.sid')::uuid;
set role anon;
do $$
declare sid uuid := current_setting('t60.sid')::uuid; v jsonb;
begin
  v := nisan_baslat(sid, 'nisan-birinci');
  assert (v ->> 'mermi')::int = 3, 'HATA: en cok uc ' || v::text;
  -- Boşa atış: köşe, otomatik
  v := nisan_gonder(sid, 'nisan-birinci', '[{"ms":0,"x":0,"y":0,"otomatik":true}]');
  assert v ->> 'durum' = 'tamam' and jsonb_array_length(v -> 'atislar') = 1, 'HATA: tek atis ' || v::text;
end $$;
reset role;
do $$
begin
  assert (select harcanan from public.nisan_haklari where step_id = current_setting('t60.a4')::uuid and cihaz_id = 'nisan-birinci') = 1, 'HATA: harcanan';
end $$;

-- Teselli açıkken yanlış cevap tek mermi alır
update public.oyun_turlari set teselli = true where id = current_setting('t60.tur')::uuid;
set role anon;
do $$
declare sid uuid := current_setting('t60.sid')::uuid; v jsonb;
begin
  v := nisan_baslat(sid, 'nisan-yanlis0');
  assert (v ->> 'teselli') = 'true' and (v ->> 'mermi')::int = 1, 'HATA: teselli ' || v::text;
end $$;
reset role;

set role authenticated;
set request.jwt.claims = '{"sub":"c6060606-6060-6060-6060-606060606001","email":"hoca60@ornek.edu.tr"}';
do $$
declare sid uuid := current_setting('t60.sid')::uuid; v jsonb;
begin
  v := nisan_goster(sid);
  assert jsonb_array_length(v -> 'atislar') = 3, 'HATA: uc atis ' || v::text;
  assert jsonb_array_length(v -> 'takimlar') = 2, 'HATA: takim toplami';
  assert (v ->> 'tohum') is not null and (v ->> 'bekleyen')::int = 1, 'HATA: tohum ve bekleyen ' || v::text;
end $$;
reset request.jwt.claims;
reset role;

select '0060 tamam' as sonuc;
