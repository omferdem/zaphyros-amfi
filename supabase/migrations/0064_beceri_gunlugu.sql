-- 0064: Beceri denemesi kaydı (Faz 0)
--
-- Kullanıcı kararı (30 Kasım 2026, v0.78 Bölüm 0): Hedefi Vur, Keskin Nişancı ve Mahalle Kapışması'nın 8 saniyelik
-- beceri aşaması gerçek telefonlarda ölçülecek. Oyun kuralları değişmez. Yalnız etkinlik oturumlarında kayıt tutulur;
-- kişisel veri yoktur (cihazın rastgele kimliği, tarayıcı ailesi, ekran genişliği); etkinlik verisiyle 24 saatte silinir.
-- Atışın zamanı, otomatik olup olmadığı ve sonucu zaten oyun tablolarındadır; telefon yalnız cihaz bilgisini ve ilk
-- dokunma anını ekler.

create table public.beceri_gunlugu (
  session_id       uuid not null references public.sessions (id) on delete cascade,
  step_id          uuid not null references public.lesson_steps (id) on delete cascade,
  cihaz_id         text not null check (length(cihaz_id) between 8 and 64),
  oyun             text not null check (oyun in ('hedef', 'nisan', 'kavga')),
  ilk_dokunma_ms   integer check (ilk_dokunma_ms between 0 and 20000),
  tarayici         text not null check (tarayici in ('android', 'iphone', 'diger')),
  genislik         integer not null check (genislik between 100 and 10000),
  zaman            timestamptz not null default now(),
  primary key (session_id, step_id, cihaz_id, oyun)
);
alter table public.beceri_gunlugu enable row level security;

create table public.beceri_anketi (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  cihaz_id    text not null check (length(cihaz_id) between 8 and 64),
  aciklik     smallint not null check (aciklik between 1 and 5),
  sure        smallint not null check (sure between 1 and 5),
  haksizlik   smallint not null check (haksizlik between 1 and 5),
  zaman       timestamptz not null default now(),
  primary key (session_id, cihaz_id)
);
alter table public.beceri_anketi enable row level security;

-- Oturumdaki bütün beceri hakları tek biçimde: süre (ms, ekran açılışından), otomatik mi (hiç gönderilmeyen de sayılır)
create function ozel.beceri_haklari(p_session uuid)
returns table (oyun text, step_id uuid, cihaz_id text, otomatik boolean, ms integer)
language sql
stable
security definer
set search_path = ''
as $$
  select 'hedef'::text, h.step_id, h.cihaz_id, h.otomatik or h.atildi is null, case when h.otomatik or h.atildi is null then null else h.ms end
  from public.hedef_atislari h where h.session_id = p_session
  union all
  select 'nisan', n.step_id, n.cihaz_id,
         n.bitti is null or not exists (select 1 from public.nisan_atislari a where a.session_id = n.session_id and a.step_id = n.step_id and a.cihaz_id = n.cihaz_id and not a.otomatik),
         (select min(a.ms) from public.nisan_atislari a where a.session_id = n.session_id and a.step_id = n.step_id and a.cihaz_id = n.cihaz_id and not a.otomatik)
  from public.nisan_haklari n where n.session_id = p_session
  union all
  select 'kavga', k.step_id, k.cihaz_id, k.otomatik or k.atildi is null,
         case when k.otomatik or k.atildi is null then null else least(20000, (extract(epoch from (k.atildi - k.basladi)) * 1000)::integer) end
  from public.kavga_hamleleri k where k.session_id = p_session;
$$;

-- Telefon: son hakkına cihaz bilgisini ekler
create function public.beceri_kaydet(p_session uuid, p_cihaz text, p_oyun text, p_ilk_ms integer, p_tarayici text, p_genislik integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare v_adim uuid;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  if not exists (select 1 from public.sessions s where s.id = p_session and s.tur = 'etkinlik') then
    return jsonb_build_object('hata', 'etkinlik_degil');
  end if;
  if p_oyun not in ('hedef', 'nisan', 'kavga') or p_tarayici not in ('android', 'iphone', 'diger') or p_genislik is null or p_genislik not between 100 and 10000 then
    return jsonb_build_object('hata', 'gecersiz');
  end if;
  select h.step_id into v_adim
  from ozel.beceri_haklari(p_session) h
  join public.sessions s on s.id = p_session and s.aktif_adim = h.step_id
  where h.cihaz_id = p_cihaz and h.oyun = p_oyun;
  if v_adim is null then
    return jsonb_build_object('hata', 'hak_yok');
  end if;
  insert into public.beceri_gunlugu (session_id, step_id, cihaz_id, oyun, ilk_dokunma_ms, tarayici, genislik)
  values (p_session, v_adim, p_cihaz, p_oyun, case when p_ilk_ms between 0 and 20000 then p_ilk_ms end, p_tarayici, p_genislik)
  on conflict do nothing;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Telefon, etkinlik bitince: bu cihaz beceri aşaması oynadı mı ve anketi doldurmadı mı
create function public.beceri_anketi_durumu(p_session uuid, p_cihaz text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('goster',
    exists (select 1 from public.sessions s where s.id = p_session and s.tur = 'etkinlik' and s.bitti is not null and s.bitti > now() - interval '6 hours')
    and exists (select 1 from ozel.beceri_haklari(p_session) h where h.cihaz_id = p_cihaz)
    and not exists (select 1 from public.beceri_anketi a where a.session_id = p_session and a.cihaz_id = p_cihaz));
$$;

create function public.beceri_anketi_yaz(p_session uuid, p_cihaz text, p_aciklik integer, p_sure integer, p_haksizlik integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not (public.beceri_anketi_durumu(p_session, p_cihaz) ->> 'goster')::boolean then
    return jsonb_build_object('hata', 'anket_yok');
  end if;
  if p_aciklik not between 1 and 5 or p_sure not between 1 and 5 or p_haksizlik not between 1 and 5 or p_aciklik is null or p_sure is null or p_haksizlik is null then
    return jsonb_build_object('hata', 'gecersiz');
  end if;
  insert into public.beceri_anketi (session_id, cihaz_id, aciklik, sure, haksizlik) values (p_session, p_cihaz, p_aciklik, p_sure, p_haksizlik)
  on conflict do nothing;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Hoca: kendi etkinliklerinin (silinmemiş) beceri denemesi özeti
create function public.beceri_ozeti()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with oturum as (
    select s.id, s.baslik, s.basladi, s.bitti from public.sessions s
    where auth.uid() is not null and s.tur = 'etkinlik' and public.oturum_benim(s.id)
  ),
  hak as (
    select o.id as sid, h.*, g.tarayici, g.genislik, g.ilk_dokunma_ms
    from oturum o
    cross join lateral ozel.beceri_haklari(o.id) h
    left join public.beceri_gunlugu g on g.session_id = o.id and g.step_id = h.step_id and g.cihaz_id = h.cihaz_id and g.oyun = h.oyun
  ),
  oyun as (
    select sid, oyun, jsonb_build_object(
      'oyun', oyun, 'hak', count(*), 'otomatik', count(*) filter (where otomatik),
      'soru', count(distinct step_id), 'kisi', count(distinct cihaz_id),
      'ort_ms', round(avg(ms)), 'ort_ilk_ms', round(avg(ilk_dokunma_ms)),
      'hizli', count(*) filter (where ms < 3000), 'orta', count(*) filter (where ms >= 3000 and ms < 6000), 'sinirda', count(*) filter (where ms >= 6000)) as j
    from hak group by sid, oyun
  ),
  cihaz as (
    select sid, jsonb_agg(jsonb_build_object('tarayici', tarayici, 'dar', dar, 'hak', n, 'otomatik', oto) order by tarayici, dar) as j
    from (
      select sid, coalesce(tarayici, 'bilinmiyor') as tarayici, coalesce(genislik < 380, false) as dar, count(*) as n, count(*) filter (where otomatik) as oto
      from hak group by 1, 2, 3
    ) x group by sid
  ),
  anket as (
    select a.session_id as sid, jsonb_build_object('sayi', count(*), 'aciklik', round(avg(a.aciklik), 1), 'sure', round(avg(a.sure), 1), 'haksizlik', round(avg(a.haksizlik), 1)) as j
    from public.beceri_anketi a join oturum o on o.id = a.session_id group by a.session_id
  )
  select jsonb_build_object('oturumlar', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', o.id, 'baslik', o.baslik, 'basladi', o.basladi, 'bitti', o.bitti,
      'oyunlar', (select jsonb_agg(y.j order by y.oyun) from oyun y where y.sid = o.id),
      'cihazlar', (select c.j from cihaz c where c.sid = o.id),
      'anket', (select a.j from anket a where a.sid = o.id)) order by o.basladi desc)
    from oturum o where exists (select 1 from oyun y where y.sid = o.id)), '[]'::jsonb));
$$;

revoke all on function ozel.beceri_haklari(uuid) from public;
revoke all on function public.beceri_kaydet(uuid, text, text, integer, text, integer) from public;
revoke all on function public.beceri_anketi_durumu(uuid, text) from public;
revoke all on function public.beceri_anketi_yaz(uuid, text, integer, integer, integer) from public;
revoke all on function public.beceri_ozeti() from public;
grant execute on function public.beceri_kaydet(uuid, text, text, integer, text, integer) to anon, authenticated;
grant execute on function public.beceri_anketi_durumu(uuid, text) to anon, authenticated;
grant execute on function public.beceri_anketi_yaz(uuid, text, integer, integer, integer) to anon, authenticated;
grant execute on function public.beceri_ozeti() to authenticated;

-- ---------------------------------------------------------------------------
-- Etkinlik temizliği yeni tabloları da siler
create or replace function ozel.etkinlik_temizle()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_oturumlar uuid[];
  v_silinen   integer := 0;
  v_n         integer;
begin
  select coalesce(array_agg(s.id), '{}') into v_oturumlar
  from public.sessions s
  where s.tur = 'etkinlik'
    and (s.bitti < now() - interval '24 hours' or (s.bitti is null and s.basladi < now() - interval '36 hours'));
  delete from public.beceri_gunlugu where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.beceri_anketi where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.rozetler where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.hedef_atislari where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.nisan_haklari where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.kavga_hamleleri where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.responses where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.takim_uyeleri where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.sinif_olaylari where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  delete from public.session_players where session_id = any (v_oturumlar);
  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;
  return v_silinen;
end;
$$;
