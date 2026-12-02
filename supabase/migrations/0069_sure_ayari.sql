-- 0069: Soru süresini uzatma düğmesi çalışsın
--
-- Sorun: perdedeki "+10 sn" yalnız sessions.soru_basladi alanını ileri alıyordu. Durum yayını (ozel.durum_yayinla) bu alanın
-- değişimini dinlemediği için telefonlara hiçbir şey gitmiyor, telefondaki geri sayım eski bitişe göre akıp soruyu
-- kapatıyordu. İstemci ayrıca önce okuyup sonra yazıyordu (iki basışta yarış) ve hata görmüyordu.
-- 1. Durum yayını, soru açıkken soru_basladi değişince de gider (soru_durum değişimi zaten yayınlıyor, çift yayın olmaz).
-- 2. Önbellek tetikleyicisi soru_basladi'ye bağlı değil (adım içeriği başlama anından bağımsız); her uzatmada boşuna
--    çalışmasın diye sütun listesinden çıkarıldı.
-- 3. public.soru_suresi_uzat: yalnız hoca (ya da kumanda anahtarı), tek UPDATE, yeni kalan süreyi döndürür.

create or replace function ozel.durum_yayinla()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.aktif_adim is distinct from old.aktif_adim
     or new.lesson_id is distinct from old.lesson_id
     or new.yoklama_acik is distinct from old.yoklama_acik
     or new.bitti is distinct from old.bitti
     or new.soru_durum is distinct from old.soru_durum
     or new.telefon_modu is distinct from old.telefon_modu
     -- Süre uzatıldı ya da kısaltıldı: telefonlar yeni kalan süreyi hemen alsın
     or (new.soru_durum = 'acik' and new.soru_basladi is distinct from old.soru_basladi) then
    begin
      perform realtime.send(ozel.durum(new.id), 'durum', 'oturum:' || new.id::text, false);
    exception when others then
      null;
    end;
  end if;
  return new;
end;
$$;

drop trigger zz_adim_onbellek on public.sessions;
create trigger zz_adim_onbellek before insert or update of aktif_adim, lesson_id, telefon_modu on public.sessions
  for each row execute function ozel.adim_onbellek_yaz();

-- p_anahtar: kumandadan çağrılırsa kumanda anahtarı, perdeden (hoca girişiyle) çağrılırsa boş
create function public.soru_suresi_uzat(p_session uuid, p_sn integer, p_anahtar text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_kalan integer;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  if p_sn is null or p_sn < 1 or p_sn > 300 then
    return jsonb_build_object('hata', 'sn_gecersiz');
  end if;
  update public.sessions s
     set soru_basladi = s.soru_basladi + make_interval(secs => p_sn)
   where s.id = p_session and s.soru_durum = 'acik' and s.bitti is null and s.aktif_adim is not null;
  if not found then
    return jsonb_build_object('hata', 'soru_acik_degil');
  end if;
  v_kalan := (ozel.durum(p_session) -> 'adim' ->> 'kalan_ms')::integer;
  return jsonb_build_object('durum', 'tamam', 'sn', p_sn, 'kalan_ms', v_kalan);
end;
$$;

revoke all on function public.soru_suresi_uzat(uuid, integer, text) from public;
grant execute on function public.soru_suresi_uzat(uuid, integer, text) to anon, authenticated;
