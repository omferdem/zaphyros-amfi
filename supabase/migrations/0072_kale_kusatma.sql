-- 0072: "Kale Kuşatması" strateji + beceri hamleleri (2-10 takımlı karşılıklı kale kuşatması)
--
-- Akış: sorunun sonucu açılınca doğru bilen öğrenci kale_baslat() ile 10 saniyelik komuta aşamasını açar ve tek mesajla
-- (kale_hamle) stratejisini seçer: 'mancinik' (zamanlama barı gücü 0-100 + hedef kale), 'hucum' (hedef kale) ya da
-- 'savunma' (kendi kalesine kalkan + sur onarımı). Süre dolarsa telefon otomatik hamle yollar, gücü yarımdır.
-- Sunucu yalnız hakkı olanın, takımına göre ve süre içindeki hamlesini yazar; sur, iç kale ve kazanan ortak kurallarla
-- hesaplanır (src/lib/kaleKusatma.ts). Özet fonksiyonu ad ve cihaz içermez, telefonlar da okuyabilir.

create table public.kale_hamleleri (
  session_id uuid not null references public.sessions (id) on delete cascade,
  step_id    uuid not null references public.lesson_steps (id) on delete cascade,
  cihaz_id   text not null check (length(cihaz_id) between 8 and 64),
  takim      smallint not null check (takim between 1 and 10),
  basladi    timestamptz not null default clock_timestamp(),
  teselli    boolean not null default false,
  hamle      text check (hamle in ('mancinik', 'hucum', 'savunma')),
  hedef      smallint check (hedef between 1 and 10),
  guc        smallint not null default 70 check (guc between 0 and 100),
  otomatik   boolean not null default false,
  atildi     timestamptz,
  primary key (session_id, step_id, cihaz_id)
);
alter table public.kale_hamleleri enable row level security;
create policy "hoca kale hamlelerini gorur" on public.kale_hamleleri for select to authenticated using (public.oturum_benim(session_id));
grant select on public.kale_hamleleri to authenticated;

create function public.kale_baslat(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r       record;
  v_dogru boolean;
  v_takim integer;
  v_sayi  integer;
  v_h     public.kale_hamleleri;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select st.id as adim, t.mod, t.teselli, s.soru_durum into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.oyun_turlari t on t.id = s.aktif_tur
  where s.id = p_session and s.bitti is null;
  if not found or r.mod is distinct from 'kale' then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  if r.soru_durum is distinct from 'sonuc' then
    return jsonb_build_object('hata', 'sonuc_bekleniyor');
  end if;
  select least(a.sayi, 10) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  select u.takim into v_takim from public.takim_uyeleri u where u.session_id = p_session and u.cihaz_id = p_cihaz;
  if v_takim is null or coalesce(v_sayi, 0) < 2 or v_takim > v_sayi then
    return jsonb_build_object('hata', 'takim_yok');
  end if;
  select * into v_h from public.kale_hamleleri h where h.session_id = p_session and h.step_id = r.adim and h.cihaz_id = p_cihaz;
  if not found then
    select c.dogru into v_dogru from public.responses c where c.session_id = p_session and c.step_id = r.adim and c.cihaz_id = p_cihaz;
    if v_dogru is null then
      return jsonb_build_object('hata', 'cevap_yok');
    end if;
    if not v_dogru and not r.teselli then
      return jsonb_build_object('hata', 'hak_yok');
    end if;
    insert into public.kale_hamleleri (session_id, step_id, cihaz_id, takim, teselli)
    values (p_session, r.adim, p_cihaz, v_takim, not v_dogru)
    on conflict (session_id, step_id, cihaz_id) do nothing;
    select * into v_h from public.kale_hamleleri h where h.session_id = p_session and h.step_id = r.adim and h.cihaz_id = p_cihaz;
  end if;
  return jsonb_build_object(
    'adim', v_h.step_id, 'takim', v_h.takim, 'takim_sayisi', v_sayi, 'teselli', v_h.teselli,
    'gecen_ms', least(10000, floor(extract(epoch from clock_timestamp() - v_h.basladi) * 1000))::integer,
    'atildi', v_h.atildi is not null, 'hamle', v_h.hamle, 'hedef', v_h.hedef, 'guc', v_h.guc
  );
end;
$$;

create function public.kale_hamle(
  p_session  uuid,
  p_cihaz    text,
  p_hamle    text,
  p_hedef    integer,
  p_guc      integer default 70,
  p_otomatik boolean default false
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_h     public.kale_hamleleri;
  v_sayi  integer;
  v_hedef integer;
  v_guc   integer;
  v_gecen integer;
begin
  select h.* into v_h
  from public.kale_hamleleri h
  join public.sessions s on s.id = h.session_id and s.aktif_adim = h.step_id and s.bitti is null
  where h.session_id = p_session and h.cihaz_id = p_cihaz
  for update of h;
  if not found then
    return jsonb_build_object('hata', 'hamle_yok');
  end if;
  if v_h.atildi is not null then
    return jsonb_build_object('hata', 'zaten_atildi', 'hamle', v_h.hamle, 'hedef', v_h.hedef, 'guc', v_h.guc);
  end if;
  select least(a.sayi, 10) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  if p_hamle is null or p_hamle not in ('mancinik', 'hucum', 'savunma') then
    return jsonb_build_object('hata', 'hamle_gecersiz');
  end if;
  if p_hamle = 'savunma' then
    v_hedef := v_h.takim;
  else
    if p_hedef is null or p_hedef < 1 or p_hedef > coalesce(v_sayi, 0) or p_hedef = v_h.takim then
      return jsonb_build_object('hata', 'hamle_gecersiz');
    end if;
    v_hedef := p_hedef;
  end if;
  v_guc := least(100, greatest(0, coalesce(p_guc, 70)));
  v_gecen := floor(extract(epoch from clock_timestamp() - v_h.basladi) * 1000)::integer;
  if v_gecen > 16000 then
    return jsonb_build_object('hata', 'sure_doldu');
  end if;
  update public.kale_hamleleri h
     set hamle = p_hamle, hedef = v_hedef, guc = v_guc, atildi = clock_timestamp(),
         otomatik = coalesce(p_otomatik, false) or v_gecen > 12000
   where h.session_id = p_session and h.step_id = v_h.step_id and h.cihaz_id = p_cihaz
  returning h.* into v_h;
  return jsonb_build_object('durum', 'tamam', 'hamle', v_h.hamle, 'hedef', v_h.hedef, 'guc', v_h.guc, 'otomatik', v_h.otomatik);
end;
$$;

-- Turun soru soru özeti: takım başına üye ve doğru sayısı, hamle ve güç özetleri. Ad ve cihaz içermez.
create function public.kale_goster(p_session uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tur    uuid;
  v_lesson uuid;
  v_aktif  uuid;
  v_durum  text;
  v_sayi   integer;
  v_toplam integer;
begin
  select s.aktif_tur, s.lesson_id, s.aktif_adim, s.soru_durum into v_tur, v_lesson, v_aktif, v_durum
  from public.sessions s join public.oyun_turlari t on t.id = s.aktif_tur and t.mod = 'kale'
  where s.id = p_session;
  if not found then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  select least(a.sayi, 10) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  select count(*)::integer into v_toplam
  from public.lesson_steps st
  where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id = v_tur;
  return jsonb_build_object(
    'takim_sayisi', coalesce(v_sayi, 0),
    'toplam_soru', coalesce(v_toplam, 0),
    'uyeler', (select coalesce(jsonb_object_agg(g.takim, g.n), '{}'::jsonb)
               from (select u.takim, count(*)::integer as n from public.takim_uyeleri u where u.session_id = p_session group by u.takim) g),
    'bekleyen', (select count(*) from public.kale_hamleleri h where h.session_id = p_session and h.step_id = v_aktif and h.atildi is null and h.basladi > clock_timestamp() - interval '16 seconds'),
    'sorular', coalesce((
      select jsonb_agg(jsonb_build_object(
        'adim', st.id,
        'dogru', (select coalesce(jsonb_object_agg(g.takim, g.n), '{}'::jsonb)
                  from (select u.takim, count(*)::integer as n from public.responses r
                        join public.takim_uyeleri u on u.session_id = r.session_id and u.cihaz_id = r.cihaz_id
                        where r.session_id = p_session and r.step_id = st.id and r.dogru group by u.takim) g),
        'hamleler', (select coalesce(jsonb_agg(jsonb_build_object(
                       'takim', g.takim, 'hamle', g.hamle, 'hedef', g.hedef,
                       'guc_ort', g.guc_ort, 'kritik', g.kritik,
                       'otomatik', g.otomatik, 'teselli', g.teselli, 'sayi', g.n
                     ) order by g.takim, g.hamle, g.hedef, g.otomatik, g.teselli), '[]'::jsonb)
                     from (select h.takim, h.hamle, h.hedef, h.otomatik, h.teselli,
                                  round(avg(h.guc))::integer as guc_ort,
                                  count(*) filter (where h.hamle = 'mancinik' and h.guc >= 85 and not h.otomatik)::integer as kritik,
                                  count(*)::integer as n
                           from public.kale_hamleleri h
                           where h.session_id = p_session and h.step_id = st.id and h.atildi is not null
                           group by h.takim, h.hamle, h.hedef, h.otomatik, h.teselli) g)
      ) order by st.sira, st.id)
      from public.lesson_steps st
      where st.lesson_id = v_lesson and st.tur = 'soru' and st.tur_id = v_tur
        and (st.id is distinct from v_aktif or v_durum = 'sonuc')
        and exists (select 1 from public.responses r where r.session_id = p_session and r.step_id = st.id)
    ), '[]'::jsonb),
    'aktif', v_aktif
  );
end;
$$;

revoke all on function public.kale_baslat(uuid, text)                                    from public;
revoke all on function public.kale_hamle(uuid, text, text, integer, integer, boolean)    from public;
revoke all on function public.kale_goster(uuid)                                          from public;
grant execute on function public.kale_baslat(uuid, text)                                 to anon, authenticated;
grant execute on function public.kale_hamle(uuid, text, text, integer, integer, boolean) to anon, authenticated;
grant execute on function public.kale_goster(uuid)                                       to anon, authenticated;

-- Etkinlik temizliği kale hamlelerini de siler
do $$
declare
  v_tanim text;
begin
  v_tanim := pg_get_functiondef('ozel.etkinlik_temizle()'::regprocedure);
  if position('public.kale_hamleleri' in v_tanim) = 0 then
    execute replace(
      v_tanim,
      'delete from public.kavga_hamleleri where session_id = any (v_oturumlar);',
      'delete from public.kavga_hamleleri where session_id = any (v_oturumlar);' || E'\n' ||
      '  get diagnostics v_n = row_count; v_silinen := v_silinen + v_n;' || E'\n' ||
      '  delete from public.kale_hamleleri where session_id = any (v_oturumlar);'
    );
  end if;
end;
$$;
