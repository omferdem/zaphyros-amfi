-- 0087: şubelerin elle sıralanabilmesi. courses.sira boşsa şubeler adlarına göre doğal sırada (A, B, 1, 2, 10) görünür;
-- dolduysa küçük sayı önce gelir. Mevcut satırlar ve RLS politikaları değişmez.
alter table public.courses add column sira integer check (sira between 0 and 1000);
