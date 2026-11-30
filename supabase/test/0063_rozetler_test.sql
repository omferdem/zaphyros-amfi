-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0063 tamam" yazar.
-- Beklenen: her kural kendi örüntüsünde tetiklenir; eşitlikte hepsi alır; 2 katılımcıda ya da 5 sorudan azda lider,
-- sessiz ve soru verilmez; hiç yanlışı olmayana dönüş yok; takımsız oyunda lider yok; soru ve yoklama yalnız oturum
-- bitince; etkinlikte yoklama rozeti yok; aynı rozet bir kez; temizlik etkinlik rozetlerini siler; öğrenci yalnız
-- kendininkini görür.

insert into auth.users (id, email) values ('c6363636-6363-6363-6363-636363636301', 'hoca63@ornek.edu.tr'), ('c6363636-6363-6363-6363-636363636302', 'baska63@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca63@ornek.edu.tr'), ('baska63@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c6363636-6363-6363-6363-636363636301","email":"hoca63@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Rozet Dersi') returning id, subject_id) select set_config('t63.ders', id::text, false), set_config('t63.icerik', subject_id::text, false) from d;
with d as (insert into courses (ad, kod, donem) values ('Etkinlik: Rozet', '__etkinlik_rozet63', '__etkinlik') returning id, subject_id) select set_config('t63.eders', id::text, false), set_config('t63.eicerik', subject_id::text, false) from d;
insert into students (course_id, ogrenci_no, ad_soyad) select current_setting('t63.ders')::uuid, '63' || n, 'Ogrenci ' || n || ' Deneme' from generate_series(1, 5) n;
reset request.jwt.claims;
reset role;

-- Bir oturum kurar: p_soru kadar soru adımı, her biri 20 saniyelik
create function pg_temp.oturum63(p_ders uuid, p_icerik uuid, p_soru integer) returns uuid language plpgsql as $$
declare v_akis uuid; v_sid uuid; v_q uuid; n integer;
begin
  insert into public.lessons (subject_id, ad) values (p_icerik, 'Akis ' || gen_random_uuid()) returning id into v_akis;
  insert into public.sessions (course_id, lesson_id, yoklama_acik) values (p_ders, v_akis, false) returning id into v_sid;
  for n in 1..p_soru loop
    insert into public.questions (subject_id, soru, dogru, yanlislar, sure_sn) values (p_icerik, 'S' || n, 'D', array['Y'], 20) returning id into v_q;
    insert into public.lesson_steps (id, lesson_id, sira, tur, question_id) values (md5(v_sid::text || n)::uuid, v_akis, n, 'soru', v_q);
  end loop;
  return v_sid;
end $$;
-- Örüntü: D doğru (yavaş), H hızlı doğru, Y yanlış, - cevapsız
create function pg_temp.cevap63(p_sid uuid, p_cihaz text, p_oruntu text, p_kayma integer) returns void language plpgsql as $$
declare n integer; h text;
begin
  for n in 1..length(p_oruntu) loop
    h := substr(p_oruntu, n, 1);
    continue when h = '-';
    insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms, zaman)
    select p_sid, st.id, st.question_id, p_cihaz, 0, h <> 'Y', case h when 'H' then 950 when 'D' then 600 else 0 end,
           case h when 'H' then 2000 else 12000 end, timestamptz '2026-11-30 10:00' + (n * 100 + p_kayma) * interval '1 second'
    from public.lesson_steps st where st.id = md5(p_sid::text || n)::uuid;
  end loop;
end $$;
create function pg_temp.rozet63(p_sid uuid, p_rozet text) returns text language sql as $$
  select coalesce(string_agg(kimlik, ',' order by kimlik), '') from public.rozetler where session_id = p_sid and rozet = p_rozet
$$;

-- 1) Etkinlik: 2 takım, 6 kişi, 6 soru
do $$
declare sid uuid;
begin
  sid := pg_temp.oturum63(current_setting('t63.eders')::uuid, current_setting('t63.eicerik')::uuid, 6);
  perform set_config('t63.e', sid::text, false);
  insert into public.session_players (session_id, cihaz_id, takma_ad) select sid, 'rz-kisi-00' || n, 'Takma' || n from generate_series(1, 6) n;
  insert into public.takim_uyeleri (session_id, cihaz_id, takim) select sid, 'rz-kisi-00' || n, case when n <= 3 then 1 else 2 end from generate_series(1, 6) n;
  perform pg_temp.cevap63(sid, 'rz-kisi-001', 'HHHHHH', 1);   -- ilk doğru, seri, hızlı, 1. takım lideri
  perform pg_temp.cevap63(sid, 'rz-kisi-002', 'YDDDYY', 2);   -- geri dönüş
  perform pg_temp.cevap63(sid, 'rz-kisi-003', 'DD-DDD', 3);   -- cevapsız soru seriyi bozar
  perform pg_temp.cevap63(sid, 'rz-kisi-004', 'HHHHHY', 4);   -- seri, hızlı
  perform pg_temp.cevap63(sid, 'rz-kisi-005', 'HHHHYH', 5);
  perform pg_temp.cevap63(sid, 'rz-kisi-006', 'DDDDDY', 6);   -- 2. takımda eşit lider (5 doğru): 4, 5, 6; puanda 4. ve sonrası: sessiz
  insert into public.sinif_olaylari (session_id, kisi, ad, tur, metin, durum)
  select sid, ozel.katki_kisi(sid, c), 'x', 'soru', 'neden?', 'tamam' from unnest(array['rz-kisi-003', 'rz-kisi-003', 'rz-kisi-002', 'rz-kisi-002', 'rz-kisi-001']) c;
end $$;

set role authenticated;
set request.jwt.claims = '{"sub":"c6363636-6363-6363-6363-636363636302","email":"baska63@ornek.edu.tr"}';
do $$ begin assert rozetleri_hesapla(current_setting('t63.e')::uuid) ->> 'hata' = 'yetki_yok', 'HATA: baska hoca hesapladi'; end $$;
set request.jwt.claims = '{"sub":"c6363636-6363-6363-6363-636363636301","email":"hoca63@ornek.edu.tr"}';
do $$
declare sid uuid := current_setting('t63.e')::uuid;
begin
  assert (rozetleri_hesapla(sid) ->> 'yeni')::int > 0, 'HATA: hesap bos';
  assert (rozetleri_hesapla(sid) ->> 'yeni')::int = 0, 'HATA: ikinci hesap yeni rozet yazdi';
end $$;
reset request.jwt.claims;
reset role;
do $$
declare sid uuid := current_setting('t63.e')::uuid; v jsonb;
begin
  assert pg_temp.rozet63(sid, 'ilk-dogru') = 'rz-kisi-001', 'HATA: ilk dogru ' || pg_temp.rozet63(sid, 'ilk-dogru');
  assert pg_temp.rozet63(sid, 'seri') = 'rz-kisi-001,rz-kisi-004,rz-kisi-006', 'HATA: seri ' || pg_temp.rozet63(sid, 'seri');
  assert pg_temp.rozet63(sid, 'hizli') = 'rz-kisi-001,rz-kisi-004,rz-kisi-005', 'HATA: hizli ' || pg_temp.rozet63(sid, 'hizli');
  assert pg_temp.rozet63(sid, 'donus') = 'rz-kisi-002', 'HATA: donus ' || pg_temp.rozet63(sid, 'donus');
  assert pg_temp.rozet63(sid, 'lider') = 'rz-kisi-001,rz-kisi-004,rz-kisi-005,rz-kisi-006', 'HATA: lider ' || pg_temp.rozet63(sid, 'lider');
  -- Puan sırası: 1 (5700), 5 (4750), 4 (4750) ... 6 (3000) ve 3 (3000) ilk üçün dışında
  assert pg_temp.rozet63(sid, 'sessiz') = 'rz-kisi-006', 'HATA: sessiz ' || pg_temp.rozet63(sid, 'sessiz');
  assert pg_temp.rozet63(sid, 'soru') = '', 'HATA: soru rozeti bitmeden verildi';
  update public.sessions set bitti = now() where id = sid;
  assert pg_temp.rozet63(sid, 'soru') = 'rz-kisi-002,rz-kisi-003', 'HATA: soru ' || pg_temp.rozet63(sid, 'soru');
  assert pg_temp.rozet63(sid, 'yoklama') = '', 'HATA: etkinlikte yoklama rozeti';
  v := rozetlerim(sid, 'rz-kisi-002');
  assert v -> 'oturum' = '["donus", "soru"]'::jsonb and v -> 'birikmis' = '[]'::jsonb, 'HATA: rozetlerim ' || v::text;
end $$;

-- 2) Ders: 2 katılımcı (lider, sessiz, soru yok), hiç yanlışı olmayana dönüş yok, yoklama turları
do $$
declare sid uuid; o1 uuid; o2 uuid; o3 uuid; o4 uuid; v jsonb;
begin
  sid := pg_temp.oturum63(current_setting('t63.ders')::uuid, current_setting('t63.icerik')::uuid, 5);
  perform set_config('t63.d', sid::text, false);
  select id into o1 from public.students where ogrenci_no = '631';
  select id into o2 from public.students where ogrenci_no = '632';
  select id into o3 from public.students where ogrenci_no = '633';
  select id into o4 from public.students where ogrenci_no = '634';
  update public.sessions set yoklama_acik = true where id = sid;  -- 1. tur
  insert into public.attendance (session_id, student_id, cihaz_id, yontem) values (sid, o1, 'rz-ders-001', 'qr'), (sid, o2, 'rz-ders-002', 'qr');
  insert into public.attendance (session_id, student_id, yontem) values (sid, o3, 'elle');
  update public.sessions set yoklama_acik = false where id = sid;
  update public.sessions set yoklama_acik = true where id = sid;  -- 2. tur
  insert into public.attendance (session_id, student_id, cihaz_id, yontem) values (sid, o4, 'rz-ders-004', 'qr');  -- yalnız 2. tur
  assert (select turlar from public.attendance where session_id = sid and student_id = o1) = array[1]::smallint[], 'HATA: ilk tur yazilmadi';
  update public.attendance set turlar = array[1, 2]::smallint[] where session_id = sid and student_id = o1;
  insert into public.takim_uyeleri (session_id, cihaz_id, takim) values (sid, 'rz-ders-001', 1), (sid, 'rz-ders-002', 2);
  perform pg_temp.cevap63(sid, 'rz-ders-001', 'DDDDD', 1);
  perform pg_temp.cevap63(sid, 'rz-ders-002', 'YYDDD', 2);
  insert into public.sinif_olaylari (session_id, kisi, ad, tur, metin, durum)
  select sid, ozel.katki_kisi(sid, 'rz-ders-001'), 'x', 'soru', 'neden?', 'tamam' from generate_series(1, 3);
  update public.sessions set bitti = now() where id = sid;
  assert pg_temp.rozet63(sid, 'lider') = '' and pg_temp.rozet63(sid, 'sessiz') = '' and pg_temp.rozet63(sid, 'soru') = '', 'HATA: 2 katilimcida takim/soru rozeti';
  assert pg_temp.rozet63(sid, 'donus') = o2::text, 'HATA: ders donus ' || pg_temp.rozet63(sid, 'donus');
  assert pg_temp.rozet63(sid, 'seri') = o1::text, 'HATA: ders seri';
  assert (select count(*) from public.rozetler where session_id = sid and rozet = 'yoklama') = 2
     and exists (select 1 from public.rozetler where session_id = sid and rozet = 'yoklama' and student_id = o1)
     and exists (select 1 from public.rozetler where session_id = sid and rozet = 'yoklama' and student_id = o3), 'HATA: yoklama rozeti ' || pg_temp.rozet63(sid, 'yoklama');
  assert not exists (select 1 from public.rozetler where session_id = sid and student_id is null), 'HATA: derste ogrencisiz rozet';
  v := rozetlerim(sid, 'rz-ders-001');
  assert v -> 'oturum' ? 'yoklama' and jsonb_array_length(v -> 'birikmis') >= 3, 'HATA: ders rozetlerim ' || v::text;
  assert rozetlerim(sid, 'rz-yabanci-1') -> 'oturum' = '[]'::jsonb and rozetlerim(sid, 'rz-yabanci-1') -> 'birikmis' = '[]'::jsonb, 'HATA: yabanciya rozet';
end $$;

-- 3) Takımsız oyun ve 4 soru: lider yok
do $$
declare sid uuid;
begin
  sid := pg_temp.oturum63(current_setting('t63.eders')::uuid, current_setting('t63.eicerik')::uuid, 6);
  perform pg_temp.cevap63(sid, 'rz-solo-001', 'DDDDDD', 1);
  perform pg_temp.cevap63(sid, 'rz-solo-002', 'DDDDDD', 2);
  perform pg_temp.cevap63(sid, 'rz-solo-003', 'DDDDDD', 3);
  perform ozel.rozet_hesapla(sid);
  assert pg_temp.rozet63(sid, 'lider') = '', 'HATA: takimsiz oyunda lider';
  assert pg_temp.rozet63(sid, 'donus') = '', 'HATA: hic yanlisi olmayana donus';
  sid := pg_temp.oturum63(current_setting('t63.eders')::uuid, current_setting('t63.eicerik')::uuid, 4);
  insert into public.takim_uyeleri (session_id, cihaz_id, takim) select sid, 'rz-az-00' || n, 1 from generate_series(1, 3) n;
  perform pg_temp.cevap63(sid, 'rz-az-001', 'DDDD', 1);
  perform pg_temp.cevap63(sid, 'rz-az-002', 'DDDY', 2);
  perform pg_temp.cevap63(sid, 'rz-az-003', 'DDYY', 3);
  perform ozel.rozet_hesapla(sid);
  assert pg_temp.rozet63(sid, 'lider') = '', 'HATA: 4 soruda lider';
end $$;

-- 4) Temizlik: 24 saati geçen etkinliğin rozetleri silinir, ders rozetleri kalır
do $$
declare e uuid := current_setting('t63.e')::uuid; d uuid := current_setting('t63.d')::uuid;
begin
  update public.sessions set basladi = now() - interval '30 hours' where id = e;
  alter table public.sessions disable trigger user;
  update public.sessions set bitti = now() - interval '25 hours' where id = e;
  alter table public.sessions enable trigger user;
  perform ozel.etkinlik_temizle();
  assert not exists (select 1 from public.rozetler where session_id = e), 'HATA: etkinlik rozeti silinmedi';
  assert exists (select 1 from public.rozetler where session_id = d), 'HATA: ders rozeti silindi';
end $$;

select '0063 tamam' as sonuc;
