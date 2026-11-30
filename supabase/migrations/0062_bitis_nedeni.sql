-- 0062: Oturumun neden bittiği
--
-- Canlıda bir kez sahne kendiliğinden kapandı; tekrarlarsa kimin bitirdiği görülebilsin diye bitiş nedeni yazılır.
-- 'hoca' (düğme ya da kumanda), 'yeni_etkinlik' (aynı şubede yeni oturum açılınca öncekinin kapanması),
-- 'sure' ve 'hata' (ileride süreyle ya da hatayla kapatan bir yol eklenirse). Neden belirtilmeden bitirilen oturum
-- 'hoca' sayılır; yeniden açılınca neden silinir. Kişisel veri yoktur.

alter table public.sessions add column bitis_nedeni text check (bitis_nedeni in ('hoca', 'yeni_etkinlik', 'sure', 'hata'));

create function ozel.bitis_nedeni_yaz()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.bitti is null then
    new.bitis_nedeni := null;
  elsif tg_op = 'UPDATE' and old.bitti is null then
    new.bitis_nedeni := coalesce(new.bitis_nedeni, 'hoca');
  elsif tg_op = 'UPDATE' then
    -- Bitmiş oturumun nedeni sonradan değişmez
    new.bitis_nedeni := old.bitis_nedeni;
  end if;
  return new;
end;
$$;
create trigger bitis_nedeni before insert or update on public.sessions
  for each row execute function ozel.bitis_nedeni_yaz();
