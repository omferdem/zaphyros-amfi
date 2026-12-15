-- 0091: slayt görseli varsayılan olarak öğrencinin telefonuna gider (telefon modu ön koşul değil).
--
-- Hoca kararı (15 Aralık 2026): öğrenci telefonunda slayt varsayılan olarak resim gösterilir. 0033 (14 Kasım) görseli yalnız telefon modunda
-- tutuyordu; depo trafiği (ücretsiz plan, ayda 5 GB) için bkz. CHANGELOG v0.128.0: görseller webp ve ortalama 38 KB, istemci önbelleği
-- aynı slaytı yeniden indirmez, veri tasarrufu anahtarı yazı gösterir.
--   * ozel.adim_statik: 'gorsel' yolu telefon modundan bağımsız (görseller hazırsa).
--   * gorsel_gorunur (depo okuma kuralı): açık dersin perdedeki slaytı ve aynı sunumun SONRAKİ sayfası okunabilir (istemci bir ileri slaytı
--     önceden indirir). Biten derste, başka sunumda, görseli hazır olmayan sunumda hiçbir şey okunmaz.
--   * Açık oturumlarda slayt adımının önbelleği yenilenir (eski önbellekte görsel yolu yok).

-- Adımın değişmeyen kısmı. Alt çizgili anahtarlar telefona gönderilmez.
create or replace function ozel.adim_statik(p_session uuid, p_lesson uuid, p_adim uuid, p_telefon boolean)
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
      'gorsel', case when a.tur = 'slayt' and p.gorseller_hazir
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

create or replace function public.gorsel_gorunur(p_yol text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.sessions s
    join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'slayt'
    join public.presentations p on p.id = st.presentation_id
    where s.bitti is null
      and p.gorseller_hazir
      and split_part(p_yol, '/', 1) = p.subject_id::text
      and split_part(p_yol, '/', 2) = p.id::text
      and split_part(p_yol, '/', 3) ~ '^[0-9]{1,4}$'
      and split_part(p_yol, '/', 3)::integer in (st.sayfa_no, st.sayfa_no + 1)
      and split_part(p_yol, '/', 3)::integer <= coalesce(p.sayfa_sayisi, st.sayfa_no)
  );
$$;

-- Açık oturumlarda slayt adımının önbelleği yeni biçimle yazılır
update public.sessions s
   set adim_onbellek = ozel.adim_statik(s.id, s.lesson_id, s.aktif_adim, s.telefon_modu)
 where s.bitti is null and s.aktif_adim is not null and s.adim_onbellek ->> 'tur' = 'slayt';
