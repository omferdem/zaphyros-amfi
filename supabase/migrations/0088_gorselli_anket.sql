-- 0088: görselli anket. Mevcut "oylama" adımının iki yeni kipi (lesson_steps.ayar.mod), tablo ve şema değişmez:
--   gorsel_secim    : 2-6 seçenek (ayar.secenekler = [{ad, gorsel}]); öğrenci birini seçer (contributions.taraf = seçenek no).
--   gorsel_siralama : aynı seçenekler; öğrenci hepsini sıralar (contributions.metin = "2,0,1", taraf = 0).
-- ozel.etkinlik: sonuç açıklanınca sayilar (seçimde oy, sıralamada Borda puanı) ve siralamalar (dizilim ve kişi sayısı) döner.
-- katki_gonder: seçenek numarasını ve sıralamanın geçerliliğini (her seçenek bir kez) sunucuda denetler.

create function ozel.anket_sonucu(p_session uuid, p_step uuid, p_mod text, p_n integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when p_mod = 'gorsel_secim' then jsonb_build_object('sayilar', (
      select jsonb_agg(coalesce(g.n, 0) order by i.i)
      from generate_series(0, p_n - 1) as i(i)
      left join (select k.taraf::integer as secim, count(*)::integer as n from public.contributions k
                 where k.session_id = p_session and k.step_id = p_step group by k.taraf) g on g.secim = i.i))
    else jsonb_build_object(
      'sayilar', (
        select jsonb_agg(coalesce(b.puan, 0) order by i.i)
        from generate_series(0, p_n - 1) as i(i)
        left join (
          select t.val::integer as secim, sum(p_n - t.pos)::integer as puan
          from public.contributions k
          cross join lateral regexp_split_to_table(k.metin, ',') with ordinality as t(val, pos)
          where k.session_id = p_session and k.step_id = p_step
          group by t.val::integer) b on b.secim = i.i),
      'siralamalar', coalesce((
        select jsonb_agg(jsonb_build_object('o', d.metin, 'n', d.n) order by d.n desc, d.metin)
        from (select k.metin, count(*)::integer as n from public.contributions k
              where k.session_id = p_session and k.step_id = p_step group by k.metin order by count(*) desc, k.metin limit 300) d
      ), '[]'::jsonb))
    end;
$$;
revoke all on function ozel.anket_sonucu(uuid, uuid, text, integer) from public, anon, authenticated;

create or replace function ozel.etkinlik(p_session uuid, p_adim uuid, p_hepsi boolean default false)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when st.tur = 'video' then jsonb_build_object('video', st.ayar ->> 'url', 'soru', st.ayar ->> 'baslik')
    else jsonb_build_object(
      'soru', st.ayar ->> 'soru',
      'soru_durum', s.soru_durum,
      'cevap_sayisi', (select count(distinct k.kisi) from public.contributions k where k.session_id = s.id and k.step_id = st.id),
      'sure_sn', case when (st.ayar ->> 'sure_sn') ~ '^[0-9]{1,3}$' and (st.ayar ->> 'sure_sn')::int between 5 and 600
                      then (st.ayar ->> 'sure_sn')::int end,
      'kalan_ms', case when s.soru_durum = 'acik' and (st.ayar ->> 'sure_sn') ~ '^[0-9]{1,3}$'
                            and (st.ayar ->> 'sure_sn')::int between 5 and 600
                       then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => (st.ayar ->> 'sure_sn')::int) - coalesce(s.duraklatildi, clock_timestamp()))) * 1000))::integer end
    ) || case
      when st.tur = 'fikir' then jsonb_build_object(
        'gizli_cevap', (st.ayar ->> 'mod' = 'acik' and not (p_hepsi or s.soru_durum = 'sonuc')),
        'fikirler', case
          when st.ayar ->> 'mod' = 'acik' and not (p_hepsi or s.soru_durum = 'sonuc') then '[]'::jsonb
          else coalesce((
            select jsonb_agg(jsonb_build_object('m', f.metin, 'n', f.sayi) order by f.sayi desc, f.ilk)
            from (
              select min(k.metin) as metin, count(*) as sayi, min(k.zaman) as ilk
              from public.contributions k
              where k.session_id = s.id and k.step_id = st.id and not k.gizli
              group by lower(k.metin)
              order by count(*) desc, min(k.zaman)
              limit case when st.ayar ->> 'mod' in ('acik', 'firtina') then 200 else 60 end
            ) f
          ), '[]'::jsonb)
        end,
        'mod', coalesce(st.ayar ->> 'mod', 'bulut')
      )
      else jsonb_build_object(
        'etiketler', case
          when jsonb_typeof(st.ayar -> 'etiketler') = 'array' and jsonb_array_length(st.ayar -> 'etiketler') = 2
            then st.ayar -> 'etiketler'
          else '["Katılıyorum", "Katılmıyorum"]'::jsonb
        end,
        'sayilar', case when p_hepsi or s.soru_durum = 'sonuc' then (
          select jsonb_build_array(count(*) filter (where k.taraf = 0), count(*) filter (where k.taraf = 1))
          from public.contributions k where k.session_id = s.id and k.step_id = st.id
        ) end,
        'gerekceler', case when p_hepsi or s.soru_durum = 'sonuc' then coalesce((
          select jsonb_agg(jsonb_build_object('t', g.taraf, 'm', g.metin) order by g.zaman desc)
          from (
            select k.taraf, k.metin, k.zaman
            from public.contributions k
            where k.session_id = s.id and k.step_id = st.id and not k.gizli and k.metin <> ''
            order by k.zaman desc
            limit 40
          ) g
        ), '[]'::jsonb) end
      )
    end
    || case
      when st.tur = 'oylama' and st.ayar ->> 'mod' in ('gorsel_secim', 'gorsel_siralama')
           and jsonb_typeof(st.ayar -> 'secenekler') = 'array' then
        jsonb_build_object('anket', replace(st.ayar ->> 'mod', 'gorsel_', ''), 'anket_secenekleri', st.ayar -> 'secenekler')
        || case when p_hepsi or s.soru_durum = 'sonuc'
                then ozel.anket_sonucu(s.id, st.id, st.ayar ->> 'mod', jsonb_array_length(st.ayar -> 'secenekler'))
                     || case when st.ayar ->> 'mod' = 'gorsel_siralama' then jsonb_build_object('gerekceler', '[]'::jsonb) else '{}'::jsonb end
                else '{}'::jsonb end
      else '{}'::jsonb
    end
  end
  from public.sessions s
  join public.lesson_steps st on st.id = p_adim
  where s.id = p_session;
$$;

create or replace function public.katki_gonder(p_session uuid, p_cihaz text, p_metin text, p_taraf integer default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r        record;
  v_kisi   text;
  v_metin  text := regexp_replace(btrim(coalesce(p_metin, '')), '\s+', ' ', 'g');
  v_sayi   integer;
  v_en     integer;
  v_hak    integer;
  v_taraf  integer := p_taraf;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;

  select s.aktif_adim, s.soru_durum, s.soru_basladi, s.sure_ezme, s.bitti, st.tur, st.ayar ->> 'mod' as mod,
         case when jsonb_typeof(st.ayar -> 'secenekler') = 'array' then jsonb_array_length(st.ayar -> 'secenekler') else 0 end as n,
         case when (st.ayar ->> 'sure_sn') ~ '^[0-9]{1,3}$' and (st.ayar ->> 'sure_sn')::int between 5 and 600
              then (st.ayar ->> 'sure_sn')::int end as sure
    into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur in ('fikir', 'oylama')
  where s.id = p_session;

  if not found then
    return jsonb_build_object('hata', 'etkinlik_yok');
  end if;
  if r.bitti is not null or r.soru_durum is distinct from 'acik' then
    return jsonb_build_object('hata', 'kapali');
  end if;
  if r.sure is not null and r.soru_basladi is not null
     and clock_timestamp() > r.soru_basladi + make_interval(secs => coalesce(r.sure_ezme, r.sure)) + interval '1.5 seconds' then
    return jsonb_build_object('hata', 'sure_bitti');
  end if;

  if exists (select 1 from public.sessions d where d.id = p_session and d.duraklatildi is not null) then return jsonb_build_object('hata', 'duraklatildi'); end if;
  v_kisi := ozel.katki_kisi(p_session, p_cihaz);
  perform pg_advisory_xact_lock(hashtext(v_kisi));

  if (select count(*) from public.contributions k where k.session_id = p_session and k.step_id = r.aktif_adim) >= 2000 then
    return jsonb_build_object('hata', 'dolu');
  end if;

  if r.tur = 'fikir' then
    v_en := case r.mod when 'acik' then 300 when 'firtina' then 120 else 40 end;
    v_hak := case r.mod when 'acik' then 1 else 3 end;
    if length(v_metin) < 2 then
      return jsonb_build_object('hata', 'metin_kisa');
    end if;
    if length(v_metin) > v_en then
      return jsonb_build_object('hata', 'metin_uzun');
    end if;
    select count(*) into v_sayi from public.contributions k
    where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi;
    if v_sayi >= v_hak then
      return jsonb_build_object('hata', 'sinir');
    end if;
    if exists (
      select 1 from public.contributions k
      where k.session_id = p_session and k.step_id = r.aktif_adim and k.kisi = v_kisi and lower(k.metin) = lower(v_metin)
    ) then
      return jsonb_build_object('hata', 'ayni');
    end if;
    insert into public.contributions (session_id, step_id, kisi, metin) values (p_session, r.aktif_adim, v_kisi, v_metin);
    return jsonb_build_object('durum', 'tamam', 'kalan', v_hak - 1 - v_sayi);
  end if;

  if r.mod = 'gorsel_siralama' and r.n between 2 and 6 then
    -- metin "2,0,1": her seçenek numarası bir kez geçmeli
    if v_metin !~ '^[0-5](,[0-5]){1,5}$' or (
         select count(distinct x::integer) <> r.n or max(x::integer) <> r.n - 1 or count(*) <> r.n
         from regexp_split_to_table(v_metin, ',') as x) then
      return jsonb_build_object('hata', 'siralama_gecersiz');
    end if;
    v_taraf := 0;
  elsif r.mod = 'gorsel_secim' and r.n between 2 and 6 then
    if v_taraf is null or v_taraf < 0 or v_taraf >= r.n then
      return jsonb_build_object('hata', 'taraf_gecersiz');
    end if;
  elsif v_taraf is null or v_taraf not in (0, 1) then
    return jsonb_build_object('hata', 'taraf_gecersiz');
  end if;
  if length(v_metin) > 200 then
    return jsonb_build_object('hata', 'metin_uzun');
  end if;
  insert into public.contributions as k (session_id, step_id, kisi, taraf, metin)
  values (p_session, r.aktif_adim, v_kisi, v_taraf, v_metin)
  on conflict (session_id, step_id, kisi) where taraf is not null
  do update set taraf = excluded.taraf,
                gizli = k.gizli and k.metin = excluded.metin,
                metin = excluded.metin,
                zaman = now();
  return jsonb_build_object('durum', 'tamam', 'kalan', 0);
end;
$$;

-- Seçenek numarası 0-5 olabilsin (eskiden yalnız 0 ve 1)
alter table public.contributions drop constraint contributions_taraf_check;
alter table public.contributions add constraint contributions_taraf_check check (taraf between 0 and 5);
