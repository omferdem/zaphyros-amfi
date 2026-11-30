-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0062 tamam" yazar.
-- Beklenen: neden belirtilmeden bitirilen oturum 'hoca'; belirtilen neden korunur; yeniden açılınca silinir;
-- bitmiş oturumun nedeni değişmez; tanınmayan neden reddedilir.

insert into auth.users (id, email) values ('c6262626-6262-6262-6262-626262626201', 'hoca62@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca62@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c6262626-6262-6262-6262-626262626201","email":"hoca62@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Neden Dersi') returning id) select set_config('t62.ders', id::text, false) from d;
with s as (insert into sessions (course_id) values (current_setting('t62.ders')::uuid) returning id) select set_config('t62.sid', id::text, false) from s;

do $$
declare sid uuid := current_setting('t62.sid')::uuid; v text;
begin
  update sessions set bitti = now() where id = sid;
  select bitis_nedeni into v from sessions where id = sid;
  assert v = 'hoca', 'HATA: varsayilan ' || coalesce(v, 'bos');
  update sessions set bitis_nedeni = 'hata' where id = sid;
  select bitis_nedeni into v from sessions where id = sid;
  assert v = 'hoca', 'HATA: bitmis oturumun nedeni degisti';
  update sessions set bitti = null where id = sid;
  select bitis_nedeni into v from sessions where id = sid;
  assert v is null, 'HATA: yeniden acilinca silinmedi';
  update sessions set bitti = now(), bitis_nedeni = 'yeni_etkinlik' where id = sid;
  select bitis_nedeni into v from sessions where id = sid;
  assert v = 'yeni_etkinlik', 'HATA: verilen neden korunmadi';
  update sessions set bitti = null where id = sid;
  begin
    update sessions set bitti = now(), bitis_nedeni = 'baska' where id = sid;
    raise exception 'HATA: taninmayan neden kabul edildi';
  exception when check_violation then null;
  end;
end $$;
reset request.jwt.claims;
reset role;

select '0062 tamam' as sonuc;
