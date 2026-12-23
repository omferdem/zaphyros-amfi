-- YALNIZCA YEREL TEST İÇİN. Hepsi geçerse son satırda "0096 tamam" yazar.
insert into public.subjects (id, teacher_id, ad) select '96969696-9696-9696-9696-969696969601', 'c9595949-9595-9595-9595-959595959401', 'Kart Dersi';
insert into public.lessons (id, subject_id, ad) values ('96969696-9696-9696-9696-969696969602', '96969696-9696-9696-9696-969696969601', 'Kart akisi');
insert into public.lesson_steps (lesson_id, sira, tur, ayar) values
  ('96969696-9696-9696-9696-969696969602', 1, 'video', '{"kart": true, "baslik": "Kart metni"}'),
  ('96969696-9696-9696-9696-969696969602', 2, 'video', '{"url": "https://ornek.com/a"}');
do $$
declare a jsonb;
begin
  foreach a in array array['{"kart": true, "baslik": " "}', '{"baslik": "adressiz"}', '{"kart": true, "baslik": "x", "url": "http://a"}']::jsonb[] loop
    begin
      insert into public.lesson_steps (lesson_id, sira, tur, ayar) values ('96969696-9696-9696-9696-969696969602', 9, 'video', a);
      raise exception 'HATA: reddedilmeliydi %', a;
    exception when check_violation then null;
    end;
  end loop;
end $$;
select '0096 tamam' as sonuc;
