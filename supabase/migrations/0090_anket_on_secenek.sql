-- 0090: anket ve sıralama en çok 10 seçenek (eskiden 6). Şema aynı kalır; yalnız katki_gonder'in sınırları ve contributions.taraf kısıtı genişler:
--   * seçenek sayısı 2-10 (lesson_steps.ayar.secenekler), sıralamada metin "9,0,3,..." en çok 10 rakam, her seçenek tam bir kez;
--   * contributions.taraf 0-9 (seçimde seçenek numarası).
-- ozel.anket_sonucu ve ozel.etkinlik seçenek sayısına göre zaten değişkendir (generate_series(0, n-1)), onlara dokunulmaz.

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

  if r.mod = 'gorsel_siralama' and r.n between 2 and 10 then
    -- metin "2,0,1": her seçenek numarası bir kez geçmeli
    if v_metin !~ '^[0-9](,[0-9]){1,9}$' or (
         select count(distinct x::integer) <> r.n or max(x::integer) <> r.n - 1 or count(*) <> r.n
         from regexp_split_to_table(v_metin, ',') as x) then
      return jsonb_build_object('hata', 'siralama_gecersiz');
    end if;
    v_taraf := 0;
  elsif r.mod = 'gorsel_secim' and r.n between 2 and 10 then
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

-- Seçenek numarası 0-9 olabilsin (0088'de 0-5 idi)
alter table public.contributions drop constraint contributions_taraf_check;
alter table public.contributions add constraint contributions_taraf_check check (taraf between 0 and 9);
