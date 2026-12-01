-- 0068: Ders durumu önbelleği, tek istekte sonuç, etkinlik kodu
--
-- 1 Aralık 2026'da kalabalık derste veritabanı yanıt veremez oldu. ders_durumu en çok çalışan sorgulardandı: her
-- çağrıda akışın bütün adımlarını sıralıyor, sunum metinlerini açıyor, seçenekleri iki kez karıştırıyordu.
-- 1. sessions.adim_onbellek: adımın değişmeyen kısmı adım, akış, soru başlangıcı ya da telefon modu değişince bir kez
--    hesaplanır. ozel.durum yalnız değişen kısmı (soru durumu, kalan süre, cevap sayısı, dağılım) ekler. Çıktı aynıdır.
--    Ders sürerken soru, sunum ya da akış adımı düzenlenirse önbellek boşaltılır ve bir sonraki adıma kadar canlı
--    hesaplanır. Önbelleği yalnız dersin hocası okuyabilir (sessions satır güvenliği).
-- 2. telefon_sonucum: sonuç açılınca telefonun ayrı ayrı sorduğu iki bilgi (puan durumu ve enerji) tek istekte döner
--    (mevcut fonksiyonları çağırır; hesaplar değişmez). Takım ve oyun bilgisi o an istenmediği için eklenmedi.
-- 3. etkinlik_kodu: yalnız süren etkinlik oturumunda ders kodunu verir; telefondan düşen öğrenci geri dönebilsin.
-- 4. kumanda_durumu yoklama ekranında derse geçilecek adımı da verir.
-- cevap_sayisi ve dagilim için ayrı indeks gerekmez: responses birincil anahtarı (session_id, step_id, cihaz_id).

alter table public.sessions add column adim_onbellek jsonb;

-- Adımın değişmeyen kısmı. Alt çizgili anahtarlar telefona gönderilmez.
create function ozel.adim_statik(p_session uuid, p_lesson uuid, p_adim uuid, p_telefon boolean)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
      'id', a.id,
      'tur', a.tur,
      'sira', a.no,
      'toplam', a.toplam,
      'final_turu', (a.tur_id is not null and a.toplam >= 6 and a.no > a.toplam - 3),
      'sunum', p.ad,
      'sayfa_no', a.sayfa_no,
      'sayfa_sayisi', p.sayfa_sayisi,
      'metin', case when a.tur = 'slayt' then p.metinler ->> (a.sayfa_no - 1) end,
      'gorsel', case when p_telefon and a.tur = 'slayt' and p.gorseller_hazir
        then p.subject_id::text || '/' || p.id::text || '/' || a.sayfa_no::text end,
      '_telefon', p_telefon
    ) || case when a.tur = 'soru' then (
      select jsonb_build_object(
        'soru', q.soru,
        'secenekler', to_jsonb(x.l),
        'sure_sn', q.sure_sn,
        '_dogru', array_position(x.l, q.dogru) - 1
      )
      from public.questions q, lateral (select ozel.secenekler(p_session, q.id) as l) x
      where q.id = a.question_id
    ) else '{}'::jsonb end
  from (
    select st.*, row_number() over (order by st.sira, st.id) as no, count(*) over () as toplam
    from public.lesson_steps st
    where st.lesson_id = p_lesson
      -- Oyun turlarında sıra ve toplam yalnızca etkin turun adımlarını sayar (eski turların adımları saymaz)
      and st.tur_id is not distinct from (select x.tur_id from public.lesson_steps x where x.id = p_adim)
  ) a
  left join public.presentations p on p.id = a.presentation_id
  where a.id = p_adim;
$$;

create function ozel.adim_onbellek_yaz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.adim_onbellek := case when new.aktif_adim is null then null
    else ozel.adim_statik(new.id, new.lesson_id, new.aktif_adim, new.telefon_modu) end;
  return new;
end;
$$;
-- Adı "zz" ile başlar: akış denetimi ve soru durumu tetiklerinden sonra çalışır
create trigger zz_adim_onbellek before insert or update of aktif_adim, lesson_id, telefon_modu, soru_basladi on public.sessions
  for each row execute function ozel.adim_onbellek_yaz();

-- İçerik ders sürerken değişirse önbellek boşaltılır
create function ozel.adim_onbellek_bosalt()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id     uuid := coalesce((to_jsonb(new) ->> 'id'), (to_jsonb(old) ->> 'id'))::uuid;
  v_akis   uuid := coalesce((to_jsonb(new) ->> 'lesson_id'), (to_jsonb(old) ->> 'lesson_id'))::uuid;
begin
  if tg_table_name = 'lesson_steps' then
    update public.sessions s set adim_onbellek = null
    where s.lesson_id = v_akis and s.bitti is null and s.adim_onbellek is not null;
  else
    update public.sessions s set adim_onbellek = null
    where s.bitti is null and s.adim_onbellek is not null and exists (
      select 1 from public.lesson_steps st where st.id = s.aktif_adim
        and case when tg_table_name = 'questions' then st.question_id = v_id else st.presentation_id = v_id end);
  end if;
  return null;
end;
$$;
create trigger adim_onbellek_adim after insert or update or delete on public.lesson_steps
  for each row execute function ozel.adim_onbellek_bosalt();
create trigger adim_onbellek_soru after update on public.questions
  for each row execute function ozel.adim_onbellek_bosalt();
create trigger adim_onbellek_sunum after update on public.presentations
  for each row execute function ozel.adim_onbellek_bosalt();

create or replace function ozel.durum(p_session uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  s        record;
  v_statik jsonb;
  v_adim   jsonb;
  v_sayi   integer;
  v_dagilim jsonb;
begin
  select o.id, o.baslik, o.bitti, o.yoklama_acik, o.telefon_modu, o.ekran_goruntusu, o.lesson_id, o.aktif_adim, o.soru_durum,
         o.soru_basladi, o.adim_onbellek, c.ad || coalesce(' · ' || nullif(btrim(c.sube), ''), '') as ders
    into s
  from public.sessions o join public.courses c on c.id = o.course_id
  where o.id = p_session;
  if not found then
    return null;
  end if;

  if s.aktif_adim is not null then
    if s.adim_onbellek ->> 'id' = s.aktif_adim::text and (s.adim_onbellek ->> '_telefon')::boolean = s.telefon_modu then
      v_statik := s.adim_onbellek;
    else
      v_statik := ozel.adim_statik(s.id, s.lesson_id, s.aktif_adim, s.telefon_modu);
    end if;
  end if;

  if v_statik is not null then
    v_adim := v_statik - '_telefon' - '_dogru';
    if v_statik ->> 'tur' = 'soru' then
      -- Cevap sayısı ve dağılım tek taramada
      select count(*)::integer,
             case when s.soru_durum = 'sonuc' then (
               select jsonb_agg(coalesce(g.n, 0) order by i.i)
               from generate_series(0, jsonb_array_length(v_statik -> 'secenekler') - 1) as i(i)
               left join (select r.secim, count(*)::integer as n from public.responses r
                          where r.session_id = s.id and r.step_id = s.aktif_adim group by r.secim) g on g.secim = i.i
             ) end
        into v_sayi, v_dagilim
      from public.responses r where r.session_id = s.id and r.step_id = s.aktif_adim;
      v_adim := v_adim || jsonb_build_object(
        'elenen', (select j.veri -> 'elenen' from public.soru_jokerleri j where j.session_id = s.id and j.step_id = s.aktif_adim and j.tur = 'yarim'),
        'soru_durum', s.soru_durum,
        'kalan_ms', case when s.soru_durum = 'acik'
          then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => (v_statik ->> 'sure_sn')::integer) - clock_timestamp())) * 1000))::integer
          end,
        'cevap_sayisi', v_sayi,
        'dogru_index', case when s.soru_durum = 'sonuc' then (v_statik ->> '_dogru')::integer end,
        'dagilim', v_dagilim);
    elsif v_statik ->> 'tur' in ('fikir', 'oylama', 'video') then
      v_adim := v_adim || ozel.etkinlik(s.id, s.aktif_adim);
    end if;
  end if;

  return jsonb_build_object(
    'ders', s.ders,
    'baslik', s.baslik,
    'bitti', s.bitti is not null,
    'yoklama_acik', s.yoklama_acik and s.bitti is null,
    'telefon_modu', s.telefon_modu,
    'ekran_goruntusu', s.ekran_goruntusu,
    'adim', v_adim);
end;
$$;

create function public.telefon_sonucum(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  return jsonb_build_object(
    'sonucum', public.benim_sonucum(p_session, p_cihaz),
    'enerji', public.benim_enerjim(p_session, p_cihaz));
end;
$$;

create function public.etkinlik_kodu(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select jsonb_build_object('kod', ozel.ders_kodu(g.anahtar,
             case when s.telefon_modu then floor(extract(epoch from clock_timestamp()) / 60)::bigint else 0 end))
    from public.sessions s
    join ozel.session_secrets g on g.session_id = s.id
    join public.courses c on c.id = s.course_id
    where s.id = p_session and s.tur = 'etkinlik' and s.bitti is null and c.kod is distinct from '__etkinlik_prova'
  ), '{}'::jsonb);
$$;

revoke all on function ozel.adim_statik(uuid, uuid, uuid, boolean) from public;
revoke all on function ozel.adim_onbellek_yaz()                    from public;
revoke all on function ozel.adim_onbellek_bosalt()                 from public;
revoke all on function public.telefon_sonucum(uuid, text)          from public;
revoke all on function public.etkinlik_kodu(uuid)                  from public;
grant execute on function public.telefon_sonucum(uuid, text) to anon, authenticated;
grant execute on function public.etkinlik_kodu(uuid)         to anon, authenticated;

create or replace function public.kumanda_durumu(p_session uuid, p_anahtar text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_course uuid;
  v_lesson uuid;
  v_adim   uuid;
  v_durum  jsonb;
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'anahtar_gecersiz');
  end if;
  select s.course_id, s.lesson_id, s.aktif_adim into v_course, v_lesson, v_adim from public.sessions s where s.id = p_session;

  v_durum := ozel.durum(p_session);
  if v_durum -> 'adim' ->> 'tur' in ('fikir', 'oylama') then
    v_durum := jsonb_set(v_durum, '{adim}', (v_durum -> 'adim') || ozel.etkinlik(p_session, v_adim, true));
  end if;

  return v_durum || jsonb_build_object(
    -- Yoklama ekranından derse geçilecek adım: bu şubede bu akışta en son kalınan, yoksa ilk adım
    'hedef_adim', case when v_adim is null then coalesce(
      (select p.aktif_adim from public.sessions p
        join public.lesson_steps k on k.id = p.aktif_adim and k.lesson_id = v_lesson and k.tur_id is null
        where p.course_id = v_course and p.lesson_id = v_lesson and p.id <> p_session
        order by p.basladi desc limit 1),
      (select k.id from public.lesson_steps k where k.lesson_id = v_lesson and k.tur_id is null order by k.sira, k.id limit 1)) end,
    'katilan', (select count(*) from public.attendance a where a.session_id = p_session),
    'mevcut', (select count(*) from public.students st where st.course_id = v_course),
    'kod', ozel.kod_bilgisi(p_session),
    'puanlar', ozel.puanlar(p_session, 5),
    'adimlar', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', st.id,
        'tur', st.tur,
        'sunum', p.ad,
        'sayfa_no', st.sayfa_no,
        'ozet', left(case
          when st.tur = 'slayt' then p.metinler ->> (st.sayfa_no - 1)
          when st.tur = 'soru' then q.soru
          when st.tur in ('fikir', 'oylama') then st.ayar ->> 'soru'
          when st.tur = 'video' then coalesce(nullif(st.ayar ->> 'baslik', ''), st.ayar ->> 'url')
        end, 140),
        'not', left(nullif(btrim(coalesce(st.ayar ->> 'not', '')), ''), 600)
      ) order by st.sira, st.id)
      from public.lesson_steps st
      left join public.presentations p on p.id = st.presentation_id
      left join public.questions q on q.id = st.question_id
      where st.lesson_id = v_lesson
    ), '[]'::jsonb)
  );
end;
$$;
