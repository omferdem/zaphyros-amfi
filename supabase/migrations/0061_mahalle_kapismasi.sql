-- 0061: "Mahalle Kapışması" oyunu (2-3 takımlı çizgi film kapışması; kan yok, kimse elenmez)
--
-- Akış: sorunun sonucu açılınca doğru bilen öğrenci kavga_baslat() ile 8 saniyelik hamle aşamasını açar ve tek mesajla
-- (kavga_hamle) bir hareket (yumruk, tekme, salto) ve hedef takım seçer. Süre dolarsa telefon otomatik hamle yollar,
-- gücü yarımdır. Sunucu yalnız hakkı olanın, takımına göre ve süre içindeki hamlesini yazar; canlar ve kazanan bu
-- hamlelerden ortak kurallarla hesaplanır (src/lib/kavga.ts). Özet fonksiyonu ad içermez, telefonlar da okuyabilir.

create table public.kavga_hamleleri (
  session_id uuid not null references public.sessions (id) on delete cascade,
  step_id    uuid not null references public.lesson_steps (id) on delete cascade,
  cihaz_id   text not null check (length(cihaz_id) between 8 and 64),
  takim      smallint not null check (takim between 1 and 3),
  basladi    timestamptz not null default clock_timestamp(),
  teselli    boolean not null default false,
  hamle      text check (hamle in ('yumruk', 'tekme', 'salto')),
  hedef      smallint check (hedef between 1 and 3),
  otomatik   boolean not null default false,
  atildi     timestamptz,
  primary key (session_id, step_id, cihaz_id)
);
alter table public.kavga_hamleleri enable row level security;
create policy "hoca kavga hamlelerini gorur" on public.kavga_hamleleri for select to authenticated using (public.oturum_benim(session_id));
grant select on public.kavga_hamleleri to authenticated;

create function public.kavga_baslat(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r        record;
  v_dogru  boolean;
  v_takim  integer;
  v_sayi   integer;
  v_h      public.kavga_hamleleri;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select st.id as adim, t.mod, t.teselli, s.soru_durum into r
  from public.sessions s
  join public.lesson_steps st on st.id = s.aktif_adim and st.tur = 'soru'
  join public.oyun_turlari t on t.id = s.aktif_tur
  where s.id = p_session and s.bitti is null;
  if not found or r.mod is distinct from 'kavga' then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  if r.soru_durum is distinct from 'sonuc' then
    return jsonb_build_object('hata', 'sonuc_bekleniyor');
  end if;
  select least(a.sayi, 3) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  select u.takim into v_takim from public.takim_uyeleri u where u.session_id = p_session and u.cihaz_id = p_cihaz;
  if v_takim is null or coalesce(v_sayi, 0) < 2 or v_takim > v_sayi then
    return jsonb_build_object('hata', 'takim_yok');
  end if;
  select * into v_h from public.kavga_hamleleri h where h.session_id = p_session and h.step_id = r.adim and h.cihaz_id = p_cihaz;
  if not found then
    select c.dogru into v_dogru from public.responses c where c.session_id = p_session and c.step_id = r.adim and c.cihaz_id = p_cihaz;
    if v_dogru is null then
      return jsonb_build_object('hata', 'cevap_yok');
    end if;
    if not v_dogru and not r.teselli then
      return jsonb_build_object('hata', 'hak_yok');
    end if;
    insert into public.kavga_hamleleri (session_id, step_id, cihaz_id, takim, teselli)
    values (p_session, r.adim, p_cihaz, v_takim, not v_dogru)
    on conflict (session_id, step_id, cihaz_id) do nothing;
    select * into v_h from public.kavga_hamleleri h where h.session_id = p_session and h.step_id = r.adim and h.cihaz_id = p_cihaz;
  end if;
  return jsonb_build_object(
    'adim', v_h.step_id, 'takim', v_h.takim, 'takim_sayisi', v_sayi, 'teselli', v_h.teselli,
    'gecen_ms', least(8000, floor(extract(epoch from clock_timestamp() - v_h.basladi) * 1000))::integer,
    'atildi', v_h.atildi is not null, 'hamle', v_h.hamle, 'hedef', v_h.hedef
  );
end;
$$;

create function public.kavga_hamle(p_session uuid, p_cihaz text, p_hamle text, p_hedef integer, p_otomatik boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_h     public.kavga_hamleleri;
  v_sayi  integer;
  v_gecen integer;
begin
  select h.* into v_h
  from public.kavga_hamleleri h
  join public.sessions s on s.id = h.session_id and s.aktif_adim = h.step_id and s.bitti is null
  where h.session_id = p_session and h.cihaz_id = p_cihaz
  for update of h;
  if not found then
    return jsonb_build_object('hata', 'hamle_yok');
  end if;
  if v_h.atildi is not null then
    return jsonb_build_object('hata', 'zaten_atildi', 'hamle', v_h.hamle, 'hedef', v_h.hedef);
  end if;
  select least(a.sayi, 3) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  if p_hamle is null or p_hamle not in ('yumruk', 'tekme', 'salto') or p_hedef is null or p_hedef < 1 or p_hedef > coalesce(v_sayi, 0) or p_hedef = v_h.takim then
    return jsonb_build_object('hata', 'hamle_gecersiz');
  end if;
  v_gecen := floor(extract(epoch from clock_timestamp() - v_h.basladi) * 1000)::integer;
  if v_gecen > 14000 then
    return jsonb_build_object('hata', 'sure_doldu');
  end if;
  update public.kavga_hamleleri h
     set hamle = p_hamle, hedef = p_hedef, atildi = clock_timestamp(),
         otomatik = coalesce(p_otomatik, false) or v_gecen > 10000
   where h.session_id = p_session and h.step_id = v_h.step_id and h.cihaz_id = p_cihaz
  returning h.* into v_h;
  return jsonb_build_object('durum', 'tamam', 'hamle', v_h.hamle, 'hedef', v_h.hedef, 'otomatik', v_h.otomatik);
end;
$$;

-- Turun soru soru özeti: takım başına üye ve doğru sayısı, hamle sayıları. Ad ve cihaz içermez.
create function public.kavga_goster(p_session uuid)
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
begin
  select s.aktif_tur, s.lesson_id, s.aktif_adim, s.soru_durum into v_tur, v_lesson, v_aktif, v_durum
  from public.sessions s join public.oyun_turlari t on t.id = s.aktif_tur and t.mod = 'kavga'
  where s.id = p_session;
  if not found then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  select least(a.sayi, 3) into v_sayi from public.takim_ayar a where a.session_id = p_session;
  return jsonb_build_object(
    'takim_sayisi', coalesce(v_sayi, 0),
    'uyeler', (select coalesce(jsonb_object_agg(g.takim, g.n), '{}'::jsonb)
               from (select u.takim, count(*)::integer as n from public.takim_uyeleri u where u.session_id = p_session group by u.takim) g),
    'bekleyen', (select count(*) from public.kavga_hamleleri h where h.session_id = p_session and h.step_id = v_aktif and h.atildi is null and h.basladi > clock_timestamp() - interval '14 seconds'),
    'sorular', coalesce((
      select jsonb_agg(jsonb_build_object(
        'adim', st.id,
        'dogru', (select coalesce(jsonb_object_agg(g.takim, g.n), '{}'::jsonb)
                  from (select u.takim, count(*)::integer as n from public.responses r
                        join public.takim_uyeleri u on u.session_id = r.session_id and u.cihaz_id = r.cihaz_id
                        where r.session_id = p_session and r.step_id = st.id and r.dogru group by u.takim) g),
        'hamleler', (select coalesce(jsonb_agg(jsonb_build_object('takim', g.takim, 'hamle', g.hamle, 'hedef', g.hedef, 'otomatik', g.otomatik, 'teselli', g.teselli, 'sayi', g.n) order by g.takim, g.hamle, g.hedef, g.otomatik, g.teselli), '[]'::jsonb)
                     from (select h.takim, h.hamle, h.hedef, h.otomatik, h.teselli, count(*)::integer as n from public.kavga_hamleleri h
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

revoke all on function public.kavga_baslat(uuid, text)                          from public;
revoke all on function public.kavga_hamle(uuid, text, text, integer, boolean)   from public;
revoke all on function public.kavga_goster(uuid)                                from public;
grant execute on function public.kavga_baslat(uuid, text)                        to anon, authenticated;
grant execute on function public.kavga_hamle(uuid, text, text, integer, boolean) to anon, authenticated;
grant execute on function public.kavga_goster(uuid)                              to anon, authenticated;

-- Telefon kumandasından da başlatılabilir (0060 tanımının aynısı; yalnız oyun listesi genişledi)
create or replace function public.kumanda_istek(p_session uuid, p_anahtar text, p_istek jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_tur   text := p_istek ->> 'tur';
  v_paket text := left(btrim(coalesce(p_istek ->> 'paket', '')), 200);
  v_mod   text := coalesce(p_istek ->> 'mod', 'oneri');
  v_sure  integer;
  v_adet  integer;
  v_zorluk text := coalesce(p_istek ->> 'zorluk', 'orta');
begin
  if not ozel.kumanda_dogru(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if v_tur is null or v_tur not in ('kahoot', 'quiz', 'quiz_bitir', 'derse_don') then
    return jsonb_build_object('hata', 'istek_gecersiz');
  end if;
  if v_tur in ('kahoot', 'quiz') and v_paket = '' then
    return jsonb_build_object('hata', 'paket_yok');
  end if;
  if v_mod not in ('oneri', '', 'takim', 'halat', 'hoca', 'zombi', 'roket', 'ejderha', 'arena', 'kule', 'kale', 'merdiven', 'orman', 'okculuk', 'dart', 'nisan', 'kavga') then
    return jsonb_build_object('hata', 'istek_gecersiz');
  end if;
  if v_zorluk not in ('kolay', 'orta', 'zor') then
    return jsonb_build_object('hata', 'istek_gecersiz');
  end if;
  v_sure := least(240, greatest(1, coalesce((p_istek ->> 'sure')::integer, 10)));
  v_adet := least(100, greatest(5, coalesce((p_istek ->> 'adet')::integer, 20)));

  update public.sessions
     set kumanda_istek = jsonb_build_object('tur', v_tur, 'paket', v_paket, 'mod', v_mod, 'sure', v_sure, 'adet', v_adet, 'zorluk', v_zorluk,
                                            't', floor(extract(epoch from clock_timestamp()) * 1000)::bigint)
   where id = p_session and bitti is null;
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

-- Etkinlik temizliği kapışma kayıtlarını da siler (0060 tanımı, iki satır eklendi)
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
