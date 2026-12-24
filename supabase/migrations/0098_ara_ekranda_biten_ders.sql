-- 0098: Ara ekran açıkken biten ders kaldığı adıma döner
--
-- Hızlı durak, çıkış sorusu ve "Geçen ders" oturumu tek adımlık gizli bir akışa geçirir; dönülecek yer sahne notundadır
-- (sahne_notu.donus). Dersi perde bitirirse dönüşü perde yapar. Sahne kapalıyken kumandadan ya da kendiliğinden biten ders ise
-- gizli akışta kalıyor, sonraki ders kaldığı adımı bulamıyordu. Oturum biterken dönüş burada yapılır.
-- Oyun akışlarına dokunulmaz (yarım oyun ders yeniden açılınca sürer). Dönüş yapılamazsa ders yine biter. Yeni tablo yoktur.

create function ozel.ara_adimi_geri_al() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_lesson uuid;
  v_adim   uuid;
begin
  if not exists (
    select 1 from public.lessons l
    where l.id = new.lesson_id and (l.ad like '⚡ Durak %' or l.ad like '⚡ Çıkış %' or l.ad like '⚡ Geçen ders %')
  ) then
    return null;
  end if;

  select k.lesson_id, k.id into v_lesson, v_adim
  from public.lesson_steps k
  join public.lessons l on l.id = k.lesson_id
  join public.courses c on c.id = new.course_id and c.subject_id = l.subject_id
  where k.id::text = new.sahne_notu -> 'donus' ->> 'aktif_adim'
    and k.lesson_id::text = new.sahne_notu -> 'donus' ->> 'lesson_id';
  if v_adim is null then
    return null;
  end if;

  update public.sessions
  set lesson_id = v_lesson, aktif_adim = v_adim, sure_ezme = (new.sahne_notu -> 'donus' ->> 'sure_ezme')::integer
  where id = new.id;
  -- Adım değişince soru kendiliğinden açılır; biten derste açık soru kalmaz
  update public.sessions set soru_durum = 'sonuc' where id = new.id and soru_durum = 'acik';
  return null;
exception when others then
  raise warning 'ara_adimi_geri_al: %', sqlerrm;
  return null;
end;
$$;

revoke all on function ozel.ara_adimi_geri_al() from public;

-- Adı en sonda: durum yayını, dönüşten sonraki hâli en son gönderir
create trigger zz_ara_adimi_geri_al after update of bitti on public.sessions
  for each row when (old.bitti is null and new.bitti is not null)
  execute function ozel.ara_adimi_geri_al();
