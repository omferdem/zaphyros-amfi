-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0098 tamam" yazar.
-- Beklenen: ara ekranda biten ders sahne notundaki adıma döner, soru açık kalmaz; oyun akışına ve dönüşü olmayan oturuma dokunulmaz.

insert into auth.users (id, email) values ('c9898989-9898-9898-9898-989898989801', 'hoca98@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca98@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c9898989-9898-9898-9898-989898989801","email":"hoca98@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Ara Ders') returning id, subject_id)
select set_config('t98.ders', id::text, false), set_config('t98.icerik', subject_id::text, false) from d;
with x as (insert into lessons (subject_id, ad) values (current_setting('t98.icerik')::uuid, 'Akis') returning id) select set_config('t98.akis', id::text, false) from x;
insert into lesson_steps (lesson_id, sira, tur, ayar) select current_setting('t98.akis')::uuid, i, 'fikir', '{"soru":"Ne dersin?"}' from generate_series(0, 2) i;
select set_config('t98.adim', id::text, false) from lesson_steps where lesson_id = current_setting('t98.akis')::uuid and sira = 1;
reset request.jwt.claims;
reset role;

-- p_ad adlı gizli akıştayken kumandadan bitirir; oturumun son hâlini verir
create function pg_temp.bitir(p_ad text, p_not jsonb) returns public.sessions language plpgsql as $$
declare l uuid; a uuid; s public.sessions;
begin
  insert into public.lessons (subject_id, ad, sira) values (current_setting('t98.icerik')::uuid, p_ad, -1) returning id into l;
  insert into public.lesson_steps (lesson_id, sira, tur, ayar) values (l, 0, 'fikir', '{"soru":"Gizli"}') returning id into a;
  insert into public.sessions (course_id, lesson_id, aktif_adim, yoklama_acik, sahne_notu) values (current_setting('t98.ders')::uuid, l, a, false, p_not) returning * into s;
  assert s.soru_durum = 'acik', 'HATA: gizli soru acik baslamali';
  assert public.kumanda_komut(s.id, (select k.kumanda from ozel.session_secrets k where k.session_id = s.id), 'ders_bitir', null) ->> 'durum' = 'tamam', 'HATA: kumandadan bitmeli';
  select * into s from public.sessions where id = s.id;
  assert s.bitti is not null, 'HATA: ders bitmeli';
  return s;
end $$;
do $$
declare
  v_not jsonb := jsonb_build_object('donus', jsonb_build_object('lesson_id', current_setting('t98.akis'), 'aktif_adim', current_setting('t98.adim'), 'sure_ezme', 45));
  s public.sessions;
  ad text;
begin
  foreach ad in array array['⚡ Çıkış x', '⚡ Durak x', '⚡ Geçen ders x'] loop
    s := pg_temp.bitir(ad, v_not);
    assert s.lesson_id = current_setting('t98.akis')::uuid and s.aktif_adim = current_setting('t98.adim')::uuid, 'HATA: kaldigi adima donmeli: ' || ad;
    assert s.sure_ezme = 45, 'HATA: sure ayari donmeli';
    assert s.soru_durum = 'sonuc', 'HATA: soru acik kalmamali ' || coalesce(s.soru_durum, 'null');
  end loop;
  s := pg_temp.bitir('⚡ Zapoot x', v_not);
  assert s.lesson_id <> current_setting('t98.akis')::uuid, 'HATA: oyun akisina dokunulmamali';
  s := pg_temp.bitir('⚡ Çıkış notsuz', '{}');
  assert s.lesson_id <> current_setting('t98.akis')::uuid, 'HATA: donus yoksa oldugu gibi kalmali';
  s := pg_temp.bitir('⚡ Çıkış silinmis', jsonb_set(v_not, '{donus,aktif_adim}', '"00000000-0000-0000-0000-000000000000"'));
  assert s.lesson_id <> current_setting('t98.akis')::uuid, 'HATA: silinmis adimda ders yine bitmeli';
  s := pg_temp.bitir('⚡ Çıkış bozuk', jsonb_set(v_not, '{donus,sure_ezme}', '"abc"'));
  assert s.bitti is not null, 'HATA: bozuk notta ders yine bitmeli';
end $$;
select '0098 tamam' as sonuc;
