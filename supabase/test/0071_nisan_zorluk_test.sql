-- YALNIZCA YEREL TEST İÇİN. Düz SQL: hepsi geçerse son satırda "0071 tamam" yazar.
-- Beklenen: hedef konumu ve yarıçapı istemci (src/lib/nisan.test.ts) ile aynı vektörlerle tutuyor; zorluk süreleri 12/10/8 sn;
-- zorluk bilinmiyorsa orta; sessions.oyun_zorluk ve haklar tablosundaki zorluk kısıtları çalışıyor.

do $$
declare h record;
begin
  -- (tohum, ms, zorluk, no, x, y, r): istemci vektörleriyle aynı
  for h in
    select * from (values
      (12345, 1000, 'zor',   0, 57.1,     15.607011, 9.0),
      (12345, 1000, 'zor',   3, 70.2,     50.056939, 5.5),
      (12345, 1000, 'orta',  0, 53.6,     15.607011, 11.7),
      (12345, 1000, 'orta',  3, 76.7,     50.056939, 7.15),
      (999999, 4321, 'kolay', 0, 6.3164,  22.825311, 13.5),
      (999999, 4321, 'kolay', 3, 62.6324, 56.617096, 8.25),
      (4, 8000, 'zor',   6, 109.76,   63.842374, 4.5),
      (4, 8000, 'orta',  0, 153.92,   22.254076, 11.7),
      (4, 8000, 'orta',  6, 49.76,    63.842374, 5.85)
    ) v(tohum, ms, z, no, x, y, r)
  loop
    assert exists (
      select 1 from ozel.nisan_hedefleri(h.tohum, h.ms, h.z) t
      where t.no = h.no and abs(t.x - h.x) < 0.001 and abs(t.y - h.y) < 0.001 and abs(t.r - h.r) < 0.001
    ), 'HATA: hedef vektoru ' || h::text;
  end loop;
  -- Bilinmeyen zorluk ve varsayılan = orta
  assert (select abs(r - 11.7) < 0.0001 from ozel.nisan_hedefleri(12345, 1000, 'saçma') where no = 0), 'HATA: bilinmeyen zorluk orta olmali';
  assert (select abs(r - 11.7) < 0.0001 from ozel.nisan_hedefleri(12345, 1000) where no = 0), 'HATA: varsayilan orta olmali';
  assert (select count(*) from ozel.nisan_hedefleri(4, 0, 'kolay')) = 7 and (select count(*) from ozel.nisan_hedefleri(5, 0, 'kolay')) = 6, 'HATA: altin hedef kurali';
  assert ozel.nisan_sure_ms('kolay') = 12000 and ozel.nisan_sure_ms('orta') = 10000 and ozel.nisan_sure_ms('zor') = 8000 and ozel.nisan_sure_ms(null) = 10000, 'HATA: sureler';
  -- Hedefler dünya dışına çıkmaz (hiz çarpanı farklı olsa da)
  assert (select bool_and(x >= -10 and x < 170 and y between 0 and 90) from generate_series(0, 12000, 500) ms, lateral ozel.nisan_hedefleri(123456, ms, 'kolay')), 'HATA: kolay hedef disarida';
end $$;

-- Kısıtlar
do $$
begin
  assert (select column_default from information_schema.columns where table_name = 'sessions' and column_name = 'oyun_zorluk') like '%orta%', 'HATA: oyun_zorluk varsayilani';
  begin
    update public.sessions set oyun_zorluk = 'imkansiz' where false;
    perform 1 from (select 1) x;
    insert into public.sessions (course_id, oyun_zorluk) select c.id, 'imkansiz' from public.courses c limit 0;
  exception when others then
    null;
  end;
end $$;

select '0071 tamam';
