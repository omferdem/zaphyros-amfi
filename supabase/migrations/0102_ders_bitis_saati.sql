-- 0102: Ders saatine bitiş eklenir: '2 10:00-11:30,3 14:00-15:20'. Perdedeki sayaç kalan süreyi bununla bulur.
-- Bitişsiz eski biçim ('2 10:00') geçerli kalır; mevcut satırlar, yetkiler ve RLS politikaları değişmez.
alter table public.courses drop constraint courses_ders_saatleri_check;
alter table public.courses add constraint courses_ders_saatleri_check
  check (ders_saatleri ~ '^[1-7] ([01][0-9]|2[0-3]):[0-5][0-9](-([01][0-9]|2[0-3]):[0-5][0-9])?(,[1-7] ([01][0-9]|2[0-3]):[0-5][0-9](-([01][0-9]|2[0-3]):[0-5][0-9])?){0,6}$');
