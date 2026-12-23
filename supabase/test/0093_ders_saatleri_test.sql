-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır.
-- 0093: courses.ders_saatleri boş başlar, doğru biçim yazılır, bozuk biçim reddedilir, başka hoca yazamaz.
insert into auth.users (id, email) values ('c9393939-9393-9393-9393-939393939301', 'hocasaat@ornek.edu.tr'), ('c9393939-9393-9393-9393-939393939302', 'hocasaat2@ornek.edu.tr');
insert into public.teachers (eposta) values ('hocasaat@ornek.edu.tr'), ('hocasaat2@ornek.edu.tr') on conflict do nothing;
set role authenticated;
set request.jwt.claims = '{"sub":"c9393939-9393-9393-9393-939393939301","email":"hocasaat@ornek.edu.tr"}';
insert into courses (ad, sube) values ('Saat Dersi', 'A');
do $$
declare v text; b text;
begin
  assert (select count(*) from courses where ad = 'Saat Dersi' and ders_saatleri is null) = 1, 'HATA: saat bos baslamali';
  update courses set ders_saatleri = '2 10:00' where ad = 'Saat Dersi';
  update courses set ders_saatleri = '2 10:00,4 14:30' where ad = 'Saat Dersi';
  select ders_saatleri into v from courses where ad = 'Saat Dersi';
  assert v = '2 10:00,4 14:30', 'HATA: saat yazilamadi';
  foreach b in array array['', '8 10:00', '2 24:00', '2 10:60', '2 9:00', 'sali 10:00', '2 10:00,', '2 10:00;4 14:00'] loop
    begin
      update courses set ders_saatleri = b where ad = 'Saat Dersi';
      assert false, 'HATA: bozuk saat kabul edildi: ' || b;
    exception when check_violation then null;
    end;
  end loop;
end $$;
set request.jwt.claims = '{"sub":"c9393939-9393-9393-9393-939393939302","email":"hocasaat2@ornek.edu.tr"}';
do $$
declare n integer;
begin
  update courses set ders_saatleri = '1 08:00' where ad = 'Saat Dersi';
  get diagnostics n = row_count;
  assert n = 0, 'HATA: baska hocanin dersine saat yazildi';
end $$;
reset role;
