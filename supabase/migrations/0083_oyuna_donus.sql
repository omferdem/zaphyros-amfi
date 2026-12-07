-- 0083: Çıkılan oyuna geri dönme
--
-- "Derse dön" takım kipini takim_ayarla(sayı = 0) ile kapatıyordu; bu çağrı takım üyeliklerini de siliyor, yarım kalan takım
-- oyununa aynı takımlarla dönülemiyordu. takim_beklet kipi kapatır, üyelikleri tutar. Dönüşte takim_ayarla(eski sayı) aynı
-- üyeleri geri açar; yeni bir oyun başlatılırken istemci takim_ayarla(0) ile bekleyen üyelikleri siler.
-- Mevcut tablo ve fonksiyonlar değişmez.

create function public.takim_beklet(p_session uuid, p_anahtar text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  update public.takim_ayar set sayi = 0 where session_id = p_session;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function public.takim_beklet(uuid, text) from public;
grant execute on function public.takim_beklet(uuid, text) to anon, authenticated;
