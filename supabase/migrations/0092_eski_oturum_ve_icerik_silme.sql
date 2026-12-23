-- 0092: Unutulan oturumların kapanması ve akışı kullanılmış içeriğin silinebilmesi
--
-- 1. ozel.eski_oturumlari_kapat(): 12 saatten uzun süredir açık olan ve son 2 saatte yoklama, cevap ya da katkı almamış
--    oturumları kapatır (yoklama_acik = false, bitti = now(), bitis_nedeni = 'sure'). Hiçbir kayıt silinmez; hoca dersi
--    oturum sayfasından yeniden açabilir. pg_cron ile saatte bir çalışır.
-- 2. ozel.oturum_akisi_denetle(): akış silinince sessions.lesson_id kendiliğinden null olur (on delete set null), ama
--    aktif_adim dolu kaldığı için denetim "adim bu akista yok" (23514) deyip silmeyi durduruyordu. Oturumun akışı
--    kaldırılınca adımı da boşaltılır. Denetimin geri kalanı 0067'deki gibidir.

create function ozel.eski_oturumlari_kapat()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  update public.sessions s
     set yoklama_acik = false, bitti = now(), bitis_nedeni = 'sure'
   where s.bitti is null
     and s.basladi < now() - interval '12 hours'
     and not exists (select 1 from public.attendance a where a.session_id = s.id and a.zaman > now() - interval '2 hours')
     and not exists (select 1 from public.responses r where r.session_id = s.id and r.zaman > now() - interval '2 hours')
     and not exists (select 1 from public.contributions k where k.session_id = s.id and k.zaman > now() - interval '2 hours');
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;
revoke all on function ozel.eski_oturumlari_kapat() from public;

create or replace function ozel.oturum_akisi_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.lesson_id is null and old.lesson_id is not null then
    new.aktif_adim := null;
  end if;
  if new.lesson_id is not null
     and (tg_op = 'INSERT' or new.lesson_id is distinct from old.lesson_id)
     and not exists (
       select 1 from public.lessons l
       join public.courses c on c.subject_id = l.subject_id
       where l.id = new.lesson_id and c.id = new.course_id
     )
     and not exists (
       select 1 from public.courses c
       join public.lessons l on l.id = new.lesson_id
       join public.subjects k on k.id = l.subject_id and k.teacher_id = c.teacher_id
       where c.id = new.course_id and c.kod = '__etkinlik_prova'
     ) then
    raise exception 'akis bu derse ait degil' using errcode = '23514';
  end if;
  if new.aktif_adim is not null
     and (tg_op = 'INSERT' or new.aktif_adim is distinct from old.aktif_adim or new.lesson_id is distinct from old.lesson_id)
     and not exists (select 1 from public.lesson_steps st where st.id = new.aktif_adim and st.lesson_id = new.lesson_id) then
    raise exception 'adim bu akista yok' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- Saatte bir (etkinlik temizliğinden 20 dakika sonra); yerel testte pg_cron yoktur
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('eski-oturum-kapatma', '37 * * * *', 'select ozel.eski_oturumlari_kapat()');
  end if;
end $$;
