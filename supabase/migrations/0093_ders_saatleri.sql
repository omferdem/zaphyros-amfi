-- 0093: Şubenin haftalık ders günü ve saati. Ana sayfa bugünkü dersi bununla öne çıkarır.
-- Biçim: "gün SS:DD" parçaları, virgülle (gün 1 Pazartesi, 7 Pazar): '2 10:00' ya da '2 10:00,4 14:00'. En çok 7 ders.
-- Boş bırakılabilir; mevcut satırlar, yetkiler ve RLS politikaları değişmez.
alter table public.courses add column ders_saatleri text
  check (ders_saatleri ~ '^[1-7] ([01][0-9]|2[0-3]):[0-5][0-9](,[1-7] ([01][0-9]|2[0-3]):[0-5][0-9]){0,6}$');
