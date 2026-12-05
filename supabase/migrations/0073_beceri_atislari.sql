-- 0073: Ejderha savaşı ve Roket yarışı için beceri aşaması
--
-- Akış: sorunun sonucu açılınca doğru bilen öğrenci beceri_baslat() ile 12 saniyelik atış aşamasını açar ve tek atış yapar
-- (beceri_at). Ejderhada nişan gezinir, öğrenci ejderhanın bir bölgesine (göz, kalp, kafa, gövde, kanat, kuyruk ya da ıska)
-- ok atar; roketlerde turbo ibresini yeşil bölgede durdurur (güç 0-100). Sunucu yalnız hakkı olanın ve süresi içindeki atışını
-- yazar; hasar ve ek itki ortak kurallarla hesaplanır (src/lib/ejderhaVurus.ts). Atış yapmayan oyuncu eskisi gibi sayılır.
-- beceri_goster, perdenin ve kumandanın oyuncu başına atış listesini (soru sırasıyla) okumasını sağlar; ad yerine zombi_goster
-- ile aynı oyuncu anahtarını (k) döndürür.

create table public.beceri_atislari (
  session_id uuid not null references public.sessions (id) on delete cascade,
  step_id    uuid not null references public.lesson_steps (id) on delete cascade,
  cihaz_id   text not null check (length(cihaz_id) between 8 and 64),
  oyun       text not null check (oyun in ('ejderha', 'roket')),
  basladi    timestamptz not null default clock_timestamp(),
  bolge      text check (bolge in ('goz', 'kalp', 'kafa', 'govde', 'kanat', 'kuyruk', 'iska')),
  guc        smallint not null default 0 check (guc between 0 and 100),
  otomatik   boolean not null default false,
  atildi     timestamptz,
  primary key (session_id, step_id, cihaz_id)
);
alter table public.beceri_atislari enable row level security;
create policy "hoca beceri atislarini gorur" on public.beceri_atislari for select to authenticated using (public.oturum_benim(session_id));
grant select on public.beceri_atislari to authenticated;

create function public.beceri_baslat(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r       record;
  v_dogru boolean;
  v_a     public.beceri_atislari;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select st.id as adim, t.mod, s.soru_durum into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.oyun_turlari t on t.id = s.aktif_tur
  where s.id = p_session and s.bitti is null;
  if not found or r.mod is null or r.mod not in ('ejderha', 'roket') then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  if r.soru_durum is distinct from 'sonuc' then
    return jsonb_build_object('hata', 'sonuc_bekleniyor');
  end if;
  select * into v_a from public.beceri_atislari a where a.session_id = p_session and a.step_id = r.adim and a.cihaz_id = p_cihaz;
  if not found then
    select c.dogru into v_dogru from public.responses c where c.session_id = p_session and c.step_id = r.adim and c.cihaz_id = p_cihaz;
    if v_dogru is null then
      return jsonb_build_object('hata', 'cevap_yok');
    end if;
    if not v_dogru then
      return jsonb_build_object('hata', 'hak_yok');
    end if;
    insert into public.beceri_atislari (session_id, step_id, cihaz_id, oyun)
    values (p_session, r.adim, p_cihaz, r.mod)
    on conflict (session_id, step_id, cihaz_id) do nothing;
    select * into v_a from public.beceri_atislari a where a.session_id = p_session and a.step_id = r.adim and a.cihaz_id = p_cihaz;
  end if;
  return jsonb_build_object(
    'adim', v_a.step_id, 'oyun', v_a.oyun,
    'gecen_ms', least(12000, floor(extract(epoch from clock_timestamp() - v_a.basladi) * 1000))::integer,
    'atildi', v_a.atildi is not null, 'bolge', v_a.bolge, 'guc', v_a.guc, 'otomatik', v_a.otomatik
  );
end;
$$;

create function public.beceri_at(p_session uuid, p_cihaz text, p_bolge text, p_guc integer default 0, p_otomatik boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_a     public.beceri_atislari;
  v_bolge text;
  v_guc   integer;
  v_gecen integer;
begin
  select a.* into v_a
  from public.beceri_atislari a
  join public.sessions s on s.id = a.session_id and s.aktif_adim = a.step_id and s.bitti is null
  where a.session_id = p_session and a.cihaz_id = p_cihaz
  for update of a;
  if not found then
    return jsonb_build_object('hata', 'atis_yok');
  end if;
  if v_a.atildi is not null then
    return jsonb_build_object('hata', 'zaten_atildi', 'bolge', v_a.bolge, 'guc', v_a.guc);
  end if;
  if v_a.oyun = 'ejderha' then
    if p_bolge is null or p_bolge not in ('goz', 'kalp', 'kafa', 'govde', 'kanat', 'kuyruk', 'iska') then
      return jsonb_build_object('hata', 'atis_gecersiz');
    end if;
    v_bolge := p_bolge;
  else
    v_bolge := null;
  end if;
  v_guc := least(100, greatest(0, coalesce(p_guc, 0)));
  v_gecen := floor(extract(epoch from clock_timestamp() - v_a.basladi) * 1000)::integer;
  if v_gecen > 16000 then
    return jsonb_build_object('hata', 'sure_doldu');
  end if;
  update public.beceri_atislari a
     set bolge = v_bolge, guc = v_guc, atildi = clock_timestamp(),
         otomatik = coalesce(p_otomatik, false) or v_gecen > 13500
   where a.session_id = p_session and a.step_id = v_a.step_id and a.cihaz_id = p_cihaz
  returning a.* into v_a;
  return jsonb_build_object('durum', 'tamam', 'bolge', v_a.bolge, 'guc', v_a.guc, 'otomatik', v_a.otomatik);
end;
$$;

-- Oyuncu başına, turun sorularıyla aynı sırada atış listesi (atış yoksa null). Yetki zombi_goster ile aynıdır.
create function public.beceri_goster(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson uuid;
  v_tur    uuid;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select s.lesson_id, s.aktif_tur into v_lesson, v_tur from public.sessions s where s.id = p_session;
  return (
    with sorular as (
      select st.id, row_number() over (order by st.sira, st.id)::integer as n
      from public.lesson_steps st
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    ),
    atanlar as (
      select distinct a.cihaz_id from public.beceri_atislari a where a.session_id = p_session and a.atildi is not null and a.step_id in (select x.id from sorular x)
    )
    select jsonb_build_object(
      'oyuncular', coalesce((
        select jsonb_agg(jsonb_build_object(
          'k', ozel.oyuncu_anahtari(p_session, t.cihaz_id),
          'atis', (
            select jsonb_agg(case when a.atildi is null then null else jsonb_build_object('b', a.bolge, 'g', a.guc, 'o', a.otomatik) end order by x.n)
            from sorular x
            left join public.beceri_atislari a on a.session_id = p_session and a.step_id = x.id and a.cihaz_id = t.cihaz_id
          )
        ))
        from atanlar t
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.beceri_baslat(uuid, text)                              from public;
revoke all on function public.beceri_at(uuid, text, text, integer, boolean)         from public;
revoke all on function public.beceri_goster(uuid, text)                              from public;
grant execute on function public.beceri_baslat(uuid, text)                           to anon, authenticated;
grant execute on function public.beceri_at(uuid, text, text, integer, boolean)      to anon, authenticated;
grant execute on function public.beceri_goster(uuid, text)                           to anon, authenticated;

-- Etkinlik temizliği beceri atışlarını da siler
do $$
declare
  v_tanim text;
begin
  v_tanim := pg_get_functiondef('ozel.etkinlik_temizle()'::regprocedure);
  if position('public.beceri_atislari' in v_tanim) = 0 then
    execute replace(
      v_tanim,
      'delete from public.kale_hamleleri where session_id = any (v_oturumlar);',
      'delete from public.kale_hamleleri where session_id = any (v_oturumlar);' || E'\n' ||
      '  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;' || E'\n' ||
      '  delete from public.beceri_atislari where session_id = any (v_oturumlar);'
    );
  end if;
end;
$$;
