-- 0096: Metin kartı akışa eklenebilsin
--
-- Metin kartı, adresi olmayan bir 'video' adımıdır (ayar.kart = true, metin ayar.baslik içinde). Adım kısıtı her videodan
-- https adresi istediği için kart hiç eklenemiyordu. Kart için adres yerine 1-1500 harflik metin aranır.

alter table public.lesson_steps drop constraint lesson_steps_etkinlik_check;
alter table public.lesson_steps
  add constraint lesson_steps_etkinlik_check check (
    case
      when tur in ('fikir', 'oylama') then length(btrim(coalesce(ayar ->> 'soru', ''))) between 1 and 300
      when tur = 'video' and coalesce(ayar ->> 'kart', '') = 'true' and not ayar ? 'url' then length(btrim(coalesce(ayar ->> 'baslik', ''))) between 1 and 1500
      when tur = 'video' then coalesce(ayar ->> 'url', '') ~ '^https://[^\s]{4,255}$'
      when tur = 'oyun' then coalesce(ayar ->> 'oyun', '') in ('takim', 'halat', 'hoca', 'merdiven')
        and length(coalesce(ayar ->> 'baslik', '')) <= 120
        and length(coalesce(ayar ->> 'aciklama', '')) <= 300
      else true
    end
  );
