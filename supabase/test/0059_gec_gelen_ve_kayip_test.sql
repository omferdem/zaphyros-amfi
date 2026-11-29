-- YALNIZCA YEREL TEST İÇİN. Düz SQL: hepsi geçerse son satırda "0059 tamam" yazar.
-- Beklenen: takımsız öğrenci en az kişili takıma yerleşir, takımı olan değişmez; listede olmayan numara denemesi yazılır,
-- listedeki numara yazılmaz, öğrenci listeyi okuyamaz.

insert into auth.users (id, email) values ('c5959595-5555-5555-5555-555555555901', 'hoca59@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca59@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c5959595-5555-5555-5555-555555555901","email":"hoca59@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Kayip Dersi 59') returning id) select set_config('t59.ders', id::text, false) from d;
insert into students (course_id, ogrenci_no, ad_soyad) values (current_setting('t59.ders')::uuid, '591', 'Deneme Bir');
with s as (insert into sessions (course_id) values (current_setting('t59.ders')::uuid) returning id) select set_config('t59.sid', id::text, false) from s;
reset request.jwt.claims;
reset role;
insert into public.takim_ayar (session_id, sayi) values (current_setting('t59.sid')::uuid, 3);
insert into public.session_players (session_id, cihaz_id, takma_ad)
  select current_setting('t59.sid')::uuid, 'cihaz-takim-0' || n, 'Oyuncu ' || n from generate_series(1, 4) n;
insert into public.takim_uyeleri (session_id, cihaz_id, takim) values
  (current_setting('t59.sid')::uuid, 'cihaz-takim-01', 1), (current_setting('t59.sid')::uuid, 'cihaz-takim-02', 1), (current_setting('t59.sid')::uuid, 'cihaz-takim-03', 3);

set role anon;
do $$
declare sid uuid := current_setting('t59.sid')::uuid; v jsonb;
begin
  v := takim_otomatik(sid, 'cihaz-takim-04');
  assert (v ->> 'takim')::int = 2 and v ->> 'yeni' = 'true', 'HATA: en az kisili takim ' || v::text;
  v := takim_otomatik(sid, 'cihaz-takim-01');
  assert (v ->> 'takim')::int = 1 and v ->> 'yeni' = 'false', 'HATA: takimli degisti';
  assert takim_otomatik(sid, 'cihaz-yabanci-9') ->> 'hata' = 'katilmadin', 'HATA: yabanci';
  perform giris_denemesi_yaz(sid, 'cihaz-takim-04', '999');
  perform giris_denemesi_yaz(sid, 'cihaz-takim-03', '591');
  begin
    perform 1 from giris_denemeleri;
    assert false, 'HATA: ogrenci denemeleri okuyabildi';
  exception when insufficient_privilege then
    null;
  end;
end $$;
reset role;

set role authenticated;
set request.jwt.claims = '{"sub":"c5959595-5555-5555-5555-555555555901","email":"hoca59@ornek.edu.tr"}';
do $$
begin
  assert (select count(*) = 1 and min(numara) = '999' from giris_denemeleri where session_id = current_setting('t59.sid')::uuid), 'HATA: deneme kaydi';
end $$;
reset request.jwt.claims;
reset role;

select '0059 tamam' as sonuc;
