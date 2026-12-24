-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0068 tamam" yazar.
-- Beklenen: yeni ozel.durum, her adım türü ve durumda eskisiyle birebir aynı (kalan süre dışında; o en çok 2 saniye
-- farklı olabilir); önbellek adım değişince yazılır, içerik düzenlenince boşalır; birleşik sonuç eski fonksiyonlarla
-- aynı; etkinlik kodu yalnız süren etkinlikte; kumanda hedef adımı kalınan yerdir.

create function ozel.durum_eski(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ders', c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), ''),
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'ekran_goruntusu', s.ekran_goruntusu,
    'adim', (
      select jsonb_build_object(
        'id', a.id,
        'tur', a.tur,
        'sira', a.no,
        'toplam', a.toplam,
        'final_turu', (a.tur_id is not null and a.toplam >= 6 and a.no > a.toplam - 3),
        'sunum', p.ad,
        'sayfa_no', a.sayfa_no,
        'sayfa_sayisi', p.sayfa_sayisi,
        'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
        'gorsel', case when s.telefon_modu and a.tur = 'slayt' and p.gorseller_hazir
          then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end
      ) || case when a.tur = 'soru' then (
        select jsonb_build_object(
          'soru', q.soru,
          'secenekler', to_jsonb(ozel.secenekler(s.id, q.id)),
          'elenen', (select j.veri -> 'elenen' from public.soru_jokerleri j where j.session_id = s.id and j.step_id = a.id and j.tur = 'yarim'),
          'sure_sn', q.sure_sn,
          'soru_durum', s.soru_durum,
          'kalan_ms', case when s.soru_durum = 'acik'
            then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => q.sure_sn) - clock_timestamp())) * 1000))::integer
            end,
          'cevap_sayisi', (select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id),
          'dogru_index', case when s.soru_durum = 'sonuc' then array_position(ozel.secenekler(s.id, q.id), q.dogru) - 1 end,
          'dagilim', case when s.soru_durum = 'sonuc' then (
            select jsonb_agg((select count(*) from public.responses r where r.session_id = s.id and r.step_id = a.id and r.secim = i - 1) order by i)
            from generate_series(1, cardinality(ozel.secenekler(s.id, q.id))) as i
          ) end
        )
        from public.questions q where q.id = a.question_id
      )
      when a.tur in ('fikir', 'oylama', 'video') then ozel.etkinlik(s.id, a.id)
      else '{}'::jsonb end
      from (
        select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
        from public.lesson_steps st
        where st.lesson_id = s.lesson_id
          -- Oyun turlarında sıra ve toplam yalnızca etkin turun adımlarını sayar (eski turların adımları saymaz)
          and st.tur_id is not distinct from (select x.tur_id from public.lesson_steps x where x.id = s.aktif_adim)
      ) a
      left join public.presentations p on p.id = a.presentation_id
      where a.id = s.aktif_adim
    )
  )
  from public.sessions s
  join public.courses c on c.id = s.course_id
  where s.id = p_session;
$$;

insert into auth.users (id, email) values ('c6868686-6868-6868-6868-686868686801', 'hoca68@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca68@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c6868686-6868-6868-6868-686868686801","email":"hoca68@ornek.edu.tr"}';
with d as (insert into courses (ad, sube) values ('Onbellek Dersi', 'A') returning id, subject_id) select set_config('t68.ders', id::text, false), set_config('t68.icerik', subject_id::text, false) from d;
insert into students (course_id, ogrenci_no, ad_soyad) values (current_setting('t68.ders')::uuid, '681', 'Deneme Kisi');
with p as (insert into presentations (subject_id, ad, sayfa_sayisi, metinler) values (current_setting('t68.icerik')::uuid, 'Sunum', 2, '["Birinci sayfa","Ikinci sayfa"]') returning id) select set_config('t68.sunum', id::text, false) from p;
with q as (insert into questions (subject_id, soru, dogru, yanlislar, sure_sn) values (current_setting('t68.icerik')::uuid, 'Soru?', 'Dogru', array['A','B','C'], 120) returning id) select set_config('t68.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t68.icerik')::uuid, 'Akis') returning id) select set_config('t68.akis', id::text, false) from a;
with st as (insert into lesson_steps (lesson_id, sira, tur, presentation_id, sayfa_no) values (current_setting('t68.akis')::uuid, 0, 'slayt', current_setting('t68.sunum')::uuid, 1) returning id) select set_config('t68.a1', id::text, false) from st;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id) values (current_setting('t68.akis')::uuid, 1, 'soru', current_setting('t68.soru')::uuid) returning id) select set_config('t68.a2', id::text, false) from st;
with st as (insert into lesson_steps (lesson_id, sira, tur, ayar) values (current_setting('t68.akis')::uuid, 2, 'fikir', '{"soru":"Fikir?","mod":"acik"}') returning id) select set_config('t68.a3', id::text, false) from st;
with st as (insert into lesson_steps (lesson_id, sira, tur, ayar) values (current_setting('t68.akis')::uuid, 3, 'oylama', '{"soru":"Oy?","etiketler":["Evet","Hayir"]}') returning id) select set_config('t68.a4', id::text, false) from st;
with st as (insert into lesson_steps (lesson_id, sira, tur, ayar) values (current_setting('t68.akis')::uuid, 4, 'video', '{"url":"https://ornek.test/v","baslik":"Video"}') returning id) select set_config('t68.a5', id::text, false) from st;
with st as (insert into lesson_steps (lesson_id, sira, tur) values (current_setting('t68.akis')::uuid, 5, 'yoklama') returning id) select set_config('t68.a6', id::text, false) from st;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t68.ders')::uuid, current_setting('t68.akis')::uuid) returning id) select set_config('t68.sid', id::text, false) from s;
with t as (insert into oyun_turlari (session_id, lesson_id, mod) values (current_setting('t68.sid')::uuid, current_setting('t68.akis')::uuid, 'dart') returning id) select set_config('t68.tur', id::text, false) from t;
do $$ begin
  for i in 1..7 loop
    insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t68.akis')::uuid, 10 + i, 'soru', current_setting('t68.soru')::uuid, current_setting('t68.tur')::uuid);
  end loop;
end $$;
select set_config('t68.oyunson', id::text, false) from lesson_steps where tur_id = current_setting('t68.tur')::uuid order by sira desc limit 1;
reset request.jwt.claims;
reset role;

-- Karşılaştırma: kalan_ms dışında birebir aynı
create function ozel.t68_denk(p_sid uuid, p_ne text) returns void language plpgsql as $$
declare e jsonb := ozel.durum_eski(p_sid); y jsonb := ozel.durum(p_sid);
begin
  assert abs(coalesce((e -> 'adim' ->> 'kalan_ms')::int, 0) - coalesce((y -> 'adim' ->> 'kalan_ms')::int, 0)) < 2000, p_ne || ' kalan: ' || e::text || y::text;
  assert (e #- '{adim,kalan_ms}') = (y #- '{adim,kalan_ms}'), 'HATA ' || p_ne || E'\neski ' || e::text || E'\nyeni ' || y::text;
end $$;

do $$
declare sid uuid := current_setting('t68.sid')::uuid; a text; i int;
begin
  perform ozel.t68_denk(sid, 'adimsiz');
  foreach a in array array['t68.a1', 't68.a2', 't68.a3', 't68.a4', 't68.a5', 't68.a6', 't68.oyunson'] loop
    update sessions set aktif_adim = current_setting(a)::uuid where id = sid;
    assert (select adim_onbellek ->> 'id' from sessions where id = sid) = current_setting(a), 'HATA: onbellek yazilmadi ' || a;
    perform ozel.t68_denk(sid, a);
  end loop;
  update sessions set telefon_modu = true, aktif_adim = current_setting('t68.a1')::uuid where id = sid;
  perform ozel.t68_denk(sid, 'telefon modu');
  update sessions set telefon_modu = false, aktif_adim = current_setting('t68.a2')::uuid where id = sid;
  for i in 1..5 loop
    insert into responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
    values (sid, current_setting('t68.a2')::uuid, current_setting('t68.soru')::uuid, 'ob-kisi-00' || i, i % 3, i % 3 = 0, 0, 100);
  end loop;
  perform ozel.t68_denk(sid, 'cevaplar acik');
  insert into soru_jokerleri (session_id, step_id, tur, veri) values (sid, current_setting('t68.a2')::uuid, 'yarim', '{"elenen":[0,1]}');
  perform ozel.t68_denk(sid, 'yarim joker');
  update sessions set soru_durum = 'sonuc' where id = sid;
  perform ozel.t68_denk(sid, 'sonuc ve dagilim');
  assert ozel.durum(sid) -> 'adim' ? 'dogru_index' and not (ozel.durum(sid) -> 'adim') ?| array['_dogru', '_telefon'], 'HATA: ic anahtar sizdi';

  -- İçerik düzenlenince önbellek boşalır ve yeni metin görünür
  update questions set soru = 'Duzenlenmis soru?' where id = current_setting('t68.soru')::uuid;
  assert (select adim_onbellek from sessions where id = sid) is null and ozel.durum(sid) -> 'adim' ->> 'soru' = 'Duzenlenmis soru?', 'HATA: soru onbellegi';
  perform ozel.t68_denk(sid, 'duzenleme sonrasi');
  update sessions set aktif_adim = current_setting('t68.a1')::uuid where id = sid;
  update presentations set metinler = '["Yeni metin","Ikinci"]' where id = current_setting('t68.sunum')::uuid;
  assert ozel.durum(sid) -> 'adim' ->> 'metin' = 'Yeni metin', 'HATA: sunum onbellegi';
  update sessions set aktif_adim = current_setting('t68.a2')::uuid where id = sid;
  insert into lesson_steps (lesson_id, sira, tur) values (current_setting('t68.akis')::uuid, 7, 'yoklama');
  perform ozel.t68_denk(sid, 'adim eklenince toplam');
end $$;

insert into public.takim_ayar (session_id, sayi) values (current_setting('t68.sid')::uuid, 2) on conflict (session_id) do update set sayi = 2;
insert into public.takim_uyeleri (session_id, cihaz_id, takim) values (current_setting('t68.sid')::uuid, 'ob-kisi-001', 1);
set role anon;
do $$
declare sid uuid := current_setting('t68.sid')::uuid; v jsonb;
begin
  v := telefon_sonucum(sid, 'ob-kisi-001');
  assert v -> 'sonucum' = benim_sonucum(sid, 'ob-kisi-001') and v -> 'enerji' = benim_enerjim(sid, 'ob-kisi-001'), 'HATA: birlesik sonuc ' || v::text;
  assert telefon_sonucum(sid, 'x') ->> 'hata' = 'cihaz_gecersiz', 'HATA: gecersiz cihaz';
  assert etkinlik_kodu(sid) = '{}'::jsonb, 'HATA: derste kod verildi';
end $$;
reset role;

set role authenticated;
set request.jwt.claims = '{"sub":"c6868686-6868-6868-6868-686868686801","email":"hoca68@ornek.edu.tr"}';
with d as (insert into courses (ad, kod, donem) values ('Etkinlik: Kod', '__etkinlik_kod68', '__etkinlik') returning id) select set_config('t68.etk', id::text, false) from d;
with s as (insert into sessions (course_id) values (current_setting('t68.etk')::uuid) returning id) select set_config('t68.esid', id::text, false) from s;
reset request.jwt.claims;
reset role;
select set_config('t68.kod', ozel.ders_kodu(anahtar, 0), false) from ozel.session_secrets where session_id = current_setting('t68.esid')::uuid;
set role anon;
do $$
declare sid uuid := current_setting('t68.esid')::uuid;
begin
  assert etkinlik_kodu(sid) ->> 'kod' = current_setting('t68.kod'), 'HATA: etkinlik kodu';
  assert kodla_katil(etkinlik_kodu(sid) ->> 'kod', 'ob-donen-001') ->> 'oturum' = sid::text, 'HATA: kodla donus';
  -- Aynı telefon geri dönünce aynı oyuncu olur, ikinci kayıt açılmaz
  assert takma_ad_al(sid, 'ob-donen-001', 'Donen Kisi') ->> 'ad' = 'Donen Kisi', 'HATA: takma ad';
  assert takma_ad_al(sid, 'ob-donen-001', 'Donen Kisi') ->> 'ad' = 'Donen Kisi', 'HATA: ayni telefon adini geri alamadi';
end $$;
reset role;
do $$ begin
  assert (select count(*) from public.session_players where session_id = current_setting('t68.esid')::uuid and cihaz_id = 'ob-donen-001') = 1, 'HATA: cift oyuncu';
end $$;
update public.sessions set bitti = now() where id = current_setting('t68.esid')::uuid;
set role anon;
do $$ begin assert etkinlik_kodu(current_setting('t68.esid')::uuid) = '{}'::jsonb, 'HATA: biten etkinlik kodu'; end $$;
reset role;

-- Kumanda hedefi: bu şubede bu akışta son kalınan adım (katılımlı ders; katılımsız deneme 0099 testindedir)
insert into public.attendance (session_id, student_id, cihaz_id, yontem)
select current_setting('t68.sid')::uuid, id, 'cihaz-hedef', 'qr' from public.students where course_id = current_setting('t68.ders')::uuid limit 1
on conflict do nothing;
update public.sessions set aktif_adim = current_setting('t68.a3')::uuid, bitti = now() where id = current_setting('t68.sid')::uuid;
set role authenticated;
set request.jwt.claims = '{"sub":"c6868686-6868-6868-6868-686868686801","email":"hoca68@ornek.edu.tr"}';
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t68.ders')::uuid, current_setting('t68.akis')::uuid) returning id) select set_config('t68.yeni', id::text, false) from s;
select set_config('t68.anahtar', kumanda_anahtari(current_setting('t68.yeni')::uuid), false);
reset request.jwt.claims;
reset role;
set role anon;
do $$ begin
  assert kumanda_durumu(current_setting('t68.yeni')::uuid, current_setting('t68.anahtar')) ->> 'hedef_adim' = current_setting('t68.a3'), 'HATA: kumanda hedefi';
end $$;
reset role;

select '0068 tamam';
