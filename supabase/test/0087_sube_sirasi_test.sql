-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır.
-- 0087: courses.sira boş başlar, sayı yazılabilir, aralık dışı reddedilir.
insert into auth.users (id, email) values ('c8787878-8787-8787-8787-878787878701', 'hocasira@ornek.edu.tr');
insert into public.teachers (eposta) values ('hocasira@ornek.edu.tr') on conflict do nothing;
set role authenticated;
set request.jwt.claims = '{"sub":"c8787878-8787-8787-8787-878787878701","email":"hocasira@ornek.edu.tr"}';
insert into courses (ad, sube) values ('Sira Dersi', 'A');
do $$
declare v integer;
begin
  assert (select count(*) from courses where ad = 'Sira Dersi' and sira is null) = 1, 'HATA: sira bos baslamali';
  update courses set sira = 3 where ad = 'Sira Dersi';
  select sira into v from courses where ad = 'Sira Dersi';
  assert v = 3, 'HATA: sira yazilamadi';
  begin
    update courses set sira = 5000 where ad = 'Sira Dersi';
    assert false, 'HATA: aralik disi sira kabul edildi';
  exception when check_violation then null;
  end;
end $$;

reset role;
