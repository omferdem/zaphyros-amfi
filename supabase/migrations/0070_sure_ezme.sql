-- 0070: Toplu süre ezme. Hoca, o ders oturumundaki bütün soruların (ve süreli etkinliklerin) süresini tek ayarla değiştirir
-- (örn. 30 sn); sorunun kendi süresi dokunulmaz kalır, ayar kalkınca eski süre geri gelir.
--   sessions.sure_ezme (5-300 sn, null = soruların kendi süresi)
--   ozel.etkin_sure(oturum, sorunun_suresi): geçerli süre = coalesce(sure_ezme, sorunun süresi)
--   durum, cevap_ver, katki_gonder, benim_enerjim, zombi_goster, rozet_hesapla geçerli süreyi kullanır
--   public.sure_ezme_ayarla(oturum, sn, simdiki, anahtar): ayarı koyar/kaldırır; "şimdiki soruya da uygula" açıksa geçen süre
--   korunur, kalan = yeni süre - geçen (en az 3 sn); kapalıysa şimdiki sorunun kalan süresi aynen kalır.
-- Atış pencereleri (hedef, nişan, kavga) ve "hâlâ buradayım" (20 sn) bu ayardan etkilenmez.
-- Mevcut fonksiyonlar, canlı gövdeleri üzerinde küçük metin değişiklikleriyle yamanır (her yama eski metni bulamazsa hata verir).

alter table public.sessions add column sure_ezme integer check (sure_ezme is null or (sure_ezme between 5 and 300));

create function ozel.etkin_sure(p_session uuid, p_sure integer)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.sure_ezme from public.sessions s where s.id = p_session), p_sure)
$$;

revoke all on function ozel.etkin_sure(uuid, integer) from public;

create function pg_temp.yama(p_fn text, p_eski text, p_yeni text)
returns void
language plpgsql
as $$
declare
  v_tanim text;
begin
  v_tanim := pg_get_functiondef(p_fn::regprocedure);
  if position(p_eski in v_tanim) = 0 then
    raise exception 'yama: eski metin % icinde bulunamadi: %', p_fn, left(p_eski, 80);
  end if;
  execute replace(v_tanim, p_eski, p_yeni);
end;
$$;

-- Durum: geçerli süre hem kalan_ms'te hem sure_sn'de; etkinlikte de (yalnız zaten süreli olanlarda) geçerli
select pg_temp.yama('ozel.durum(uuid)', 'o.soru_basladi, o.adim_onbellek,', 'o.soru_basladi, o.sure_ezme, o.adim_onbellek,');
select pg_temp.yama('ozel.durum(uuid)', 'make_interval(secs => (v_statik ->> ''sure_sn'')::integer)', 'make_interval(secs => ozel.etkin_sure(s.id, (v_statik ->> ''sure_sn'')::integer))');
select pg_temp.yama('ozel.durum(uuid)', '''cevap_sayisi'', v_sayi,', '''sure_sn'', ozel.etkin_sure(s.id, (v_statik ->> ''sure_sn'')::integer), ''cevap_sayisi'', v_sayi,');
-- Ayar yokken durum çıktısı eskisiyle birebir aynı kalır (sure_ezme anahtarı yalnız ayar varken eklenir)
select pg_temp.yama('ozel.durum(uuid)', '''dagilim'', v_dagilim);', '''dagilim'', v_dagilim) || case when s.sure_ezme is not null then jsonb_build_object(''sure_ezme'', s.sure_ezme) else ''{}''::jsonb end;');
select pg_temp.yama(
  'ozel.durum(uuid)',
  'v_adim := v_adim || ozel.etkinlik(s.id, s.aktif_adim);',
  'v_adim := v_adim || ozel.etkinlik(s.id, s.aktif_adim);
if s.sure_ezme is not null and (v_adim ->> ''sure_sn'') is not null then
v_adim := v_adim || jsonb_build_object(''sure_sn'', s.sure_ezme, ''sure_ezme'', s.sure_ezme,
''kalan_ms'', case when s.soru_durum = ''acik'' then greatest(0, ceil(extract(epoch from (s.soru_basladi + make_interval(secs => s.sure_ezme) - clock_timestamp())) * 1000))::integer end);
end if;');

-- Cevap: pencere ve puan ölçeği geçerli süreye göre
select pg_temp.yama('public.cevap_ver(uuid,text,integer)', 'q.id as soru, q.dogru, q.sure_sn', 'q.id as soru, q.dogru, coalesce(s.sure_ezme, q.sure_sn) as sure_sn');

-- Katkı (beyin fırtınası, oylama): süreli etkinlikte son kabul anı geçerli süreye göre
select pg_temp.yama('public.katki_gonder(uuid,text,text,integer)', 's.soru_basladi, s.bitti, st.tur,', 's.soru_basladi, s.sure_ezme, s.bitti, st.tur,');
select pg_temp.yama('public.katki_gonder(uuid,text,text,integer)', 'make_interval(secs => r.sure)', 'make_interval(secs => coalesce(r.sure_ezme, r.sure))');

-- Hızlı bonusu ve hızlı rozeti: süre ne kadar gösterildiyse ona göre
select pg_temp.yama('public.benim_enerjim(uuid,text)', 'select st.id, q.sure_sn,', 'select st.id, coalesce((select z.sure_ezme from public.sessions z where z.id = p_session), q.sure_sn) as sure_sn,');
select pg_temp.yama('public.zombi_goster(uuid,text)', 'select st.id, q.sure_sn,', 'select st.id, coalesce((select z.sure_ezme from public.sessions z where z.id = p_session), q.sure_sn) as sure_sn,');
select pg_temp.yama('ozel.rozet_hesapla(uuid)', 'q.sure_sn, r.puan', 'coalesce((select z.sure_ezme from public.sessions z where z.id = p_session), q.sure_sn) as sure_sn, r.puan');

-- Ayar değişince telefonlara da durum gitsin
select pg_temp.yama('ozel.durum_yayinla()', 'or new.telefon_modu is distinct from old.telefon_modu', 'or new.telefon_modu is distinct from old.telefon_modu
     or new.sure_ezme is distinct from old.sure_ezme');

create function public.sure_ezme_ayarla(p_session uuid, p_sn integer, p_simdiki boolean default true, p_anahtar text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_acik   boolean;
  v_kalan  integer;
  v_toplam integer;
  v_gecen  numeric;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if p_sn is not null and (p_sn < 5 or p_sn > 300) then
    return jsonb_build_object('hata', 'sn_gecersiz');
  end if;
  select s.soru_durum = 'acik' and s.bitti is null and s.aktif_adim is not null
    into v_acik
  from public.sessions s where s.id = p_session for update;
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  -- Ayardan önceki geçerli kalan süre (süresiz adımda null)
  v_kalan := case when v_acik then (ozel.durum(p_session) -> 'adim' ->> 'kalan_ms')::integer end;
  update public.sessions set sure_ezme = p_sn where id = p_session;
  if v_kalan is not null then
    v_toplam := (ozel.durum(p_session) -> 'adim' ->> 'sure_sn')::integer;
    if v_toplam is not null then
      if p_simdiki then
        -- Geçen süre korunur; kalan = yeni süre - geçen, en az 3 sn
        select extract(epoch from (clock_timestamp() - s.soru_basladi)) into v_gecen from public.sessions s where s.id = p_session;
        if v_toplam - v_gecen < 3 then
          update public.sessions set soru_basladi = clock_timestamp() - make_interval(secs => greatest(v_toplam - 3, 0)) where id = p_session;
        end if;
      else
        -- Şimdiki soru eski kalan süresini sürdürür
        update public.sessions
           set soru_basladi = clock_timestamp() - make_interval(secs => greatest(v_toplam - v_kalan / 1000.0, 0))
         where id = p_session;
      end if;
    end if;
  end if;
  return jsonb_build_object('durum', 'tamam', 'sure_ezme', p_sn, 'kalan_ms', (ozel.durum(p_session) -> 'adim' ->> 'kalan_ms')::integer);
end;
$$;

revoke all on function public.sure_ezme_ayarla(uuid, integer, boolean, text) from public;
grant execute on function public.sure_ezme_ayarla(uuid, integer, boolean, text) to anon, authenticated;
