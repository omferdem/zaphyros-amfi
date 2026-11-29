-- 0059: Geç gelen en az kişili takıma yerleşir; derste yanlış numara yazanlar hocaya listelenir ("kim kayıp?")

-- Takımı olmayan öğrenciyi en az üyeli takıma (eşitlikte küçük numaraya) yerleştirir. Takımı olan dokunulmaz.
create function public.takim_otomatik(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sayi   integer;
  v_takim  integer;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if not exists (select 1 from public.sessions s where s.id = p_session and s.bitti is null) then
    return jsonb_build_object('hata', 'ders_yok');
  end if;
  select a.sayi into v_sayi from public.takim_ayar a where a.session_id = p_session;
  if coalesce(v_sayi, 0) = 0 then
    return jsonb_build_object('hata', 'takim_modu_kapali');
  end if;
  if ozel.sinif_adi(p_session, p_cihaz) is null then
    return jsonb_build_object('hata', 'katilmadin');
  end if;
  -- Aynı anda gelenler sırayla yerleşsin
  perform pg_advisory_xact_lock(hashtext('takim-oto:' || p_session::text));
  select u.takim into v_takim from public.takim_uyeleri u where u.session_id = p_session and u.cihaz_id = p_cihaz and u.takim <= v_sayi;
  if v_takim is not null then
    return jsonb_build_object('durum', 'tamam', 'takim', v_takim, 'yeni', false);
  end if;
  select n into v_takim
  from generate_series(1, v_sayi) n
  order by (select count(*) from public.takim_uyeleri u where u.session_id = p_session and u.takim = n), n
  limit 1;
  insert into public.takim_uyeleri (session_id, cihaz_id, takim) values (p_session, p_cihaz, v_takim)
  on conflict (session_id, cihaz_id) do update set takim = excluded.takim;
  return jsonb_build_object('durum', 'tamam', 'takim', v_takim, 'yeni', true);
end;
$$;

-- Sınıf listesinde olmayan numarayla yapılan giriş denemeleri (cihaz başına sonuncusu)
create table public.giris_denemeleri (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  cihaz_id    text not null check (length(cihaz_id) between 8 and 64),
  numara      text not null check (length(numara) between 1 and 20),
  zaman       timestamptz not null default now(),
  primary key (session_id, cihaz_id)
);
alter table public.giris_denemeleri enable row level security;
create policy "hoca giris denemelerini yonetir" on public.giris_denemeleri
  for all to authenticated
  using (public.oturum_benim(session_id))
  with check (public.oturum_benim(session_id));
grant select, delete on public.giris_denemeleri to authenticated;

-- Telefon, "bu numara listede yok" yanıtını alınca çağırır. Yalnız açık ders oturumunda ve numara gerçekten listede yoksa yazar.
create function public.giris_denemesi_yaz(p_session uuid, p_cihaz text, p_numara text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_no   text := upper(regexp_replace(coalesce(p_numara, ''), '\s', '', 'g'));
  v_ders uuid;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' or v_no !~ '^[0-9A-Z]{1,20}$' then
    return;
  end if;
  select s.course_id into v_ders from public.sessions s where s.id = p_session and s.bitti is null and s.tur = 'ders';
  if v_ders is null or exists (select 1 from public.students st where st.course_id = v_ders and upper(st.ogrenci_no) = v_no) then
    return;
  end if;
  if (select count(*) from public.giris_denemeleri g where g.session_id = p_session) >= 200 then
    return;
  end if;
  insert into public.giris_denemeleri (session_id, cihaz_id, numara) values (p_session, p_cihaz, v_no)
  on conflict (session_id, cihaz_id) do update set numara = excluded.numara, zaman = now();
end;
$$;

revoke all on function public.takim_otomatik(uuid, text)               from public;
revoke all on function public.giris_denemesi_yaz(uuid, text, text)     from public;
grant execute on function public.takim_otomatik(uuid, text)           to anon, authenticated;
grant execute on function public.giris_denemesi_yaz(uuid, text, text) to anon, authenticated;
