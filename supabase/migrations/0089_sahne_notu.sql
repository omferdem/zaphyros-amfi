-- 0089: hocanın sahne durumu oturuma da yazılır (podyumun açık olması ve Zapoot sonrası dönüş noktası).
-- Şimdiye kadar yalnız tarayıcıda (localStorage) duruyordu; sayfa başka cihazda ya da yeni sekmede açılınca kaybolurdu.
-- Sütunu yalnızca dersin hocası okur ve yazar (sessions üzerindeki mevcut RLS); öğrenci verisi ders_durumu() ile gelir, bu sütun oraya girmez.
alter table public.sessions
  add column sahne_notu jsonb not null default '{}'::jsonb
  check (jsonb_typeof(sahne_notu) = 'object' and pg_column_size(sahne_notu) <= 4096);
