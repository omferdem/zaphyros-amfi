-- 0067: Puan tablosunda oyuncu anahtarı ve prova dersinde herhangi bir ders adımını deneyebilme
--
-- 1. puanlar artık her satırda 'k' (0065 oyuncu anahtarı) verir: aynı görünen adlı iki öğrencinin puanı kadro
--    şeridinde karışmaz. Puan hesabı ve sıralama değişmez.
-- 2. Gizli '__etkinlik_prova' dersinde açılan oturum, aynı hocanın başka içeriğindeki bir akışı kullanabilir ("Bu adımı
--    dene"). Başka hiçbir ders için kural gevşemez; başka hocanın akışı provada da açılamaz.
-- 3. Prova oturumunda rozet yazılmaz: sanal öğrencilerin rozeti birikmez, gerçek kayıtlar değişmez.

create or replace function ozel.puanlar(p_session uuid, p_limit integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('ad', t.ad, 'k', t.k, 'puan', t.puan, 'dogru', t.dogru, 'seri', t.seri, 'sira', t.sira) order by t.sira, t.ad), '[]'::jsonb)
  from (
    select coalesce(ozel.oyuncu_adi(p_session, o.cihaz_id), 'İsimsiz') as ad,
           ozel.oyuncu_anahtari(p_session, o.cihaz_id) as k,
           o.toplam as puan,
           o.dogru_say as dogru,
           o.en_seri as seri,
           rank() over (order by o.toplam desc)::integer as sira
    from ozel.oyuncu_puanlari(p_session) o
    order by o.toplam desc
    limit greatest(1, least(p_limit, 1000))
  ) t;
$$;

create or replace function ozel.oturum_akisi_denetle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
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

create function ozel.prova_rozeti_yazma()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.sessions s join public.courses c on c.id = s.course_id
             where s.id = new.session_id and c.kod = '__etkinlik_prova') then
    return null;
  end if;
  return new;
end;
$$;
create trigger prova_rozeti before insert on public.rozetler
  for each row execute function ozel.prova_rozeti_yazma();
revoke all on function ozel.prova_rozeti_yazma() from public;

