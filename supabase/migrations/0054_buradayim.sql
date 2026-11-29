-- 0054: "Hâlâ buradayım" ders ortası doğrulaması (isteğe bağlı, varsayılan kapalı)
--
-- Hoca ⋯ menüsünden tek dokunuşla öğrencilere 20 saniyelik bir pencere açar; telefonunda "Buradayım"a basan, yoklaması olan
-- öğrencinin kaydına doğrulama saati yazılır. Basmayanın yoklaması DEĞİŞMEZ; yalnızca raporda ayrı sütun olarak görünür.
-- * sessions.burada_istek: son pencerenin açıldığı an.
-- * attendance.ara_dogrulama: öğrencinin son doğrulama anı (boş: doğrulamadı).
-- * Pencere 20 saniyedir; ağ gecikmesi için sunucu 5 saniye pay tanır.

alter table public.sessions   add column burada_istek  timestamptz;
alter table public.attendance add column ara_dogrulama timestamptz;

create function public.burada_ac(p_session uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.oturum_benim(p_session) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  update public.sessions set burada_istek = clock_timestamp() where id = p_session and bitti is null;
  if not found then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  return jsonb_build_object('durum', 'tamam', 'sure_sn', 20);
end;
$$;

create function public.buradayim(p_session uuid, p_cihaz text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_istek timestamptz;
begin
  if p_cihaz is null or p_cihaz !~ '^[0-9A-Za-z-]{8,64}$' then
    return jsonb_build_object('hata', 'cihaz_gecersiz');
  end if;
  select s.burada_istek into v_istek from public.sessions s where s.id = p_session and s.bitti is null;
  if v_istek is null or clock_timestamp() > v_istek + interval '25 seconds' then
    return jsonb_build_object('hata', 'sure_doldu');
  end if;
  update public.attendance set ara_dogrulama = clock_timestamp() where session_id = p_session and cihaz_id = p_cihaz;
  if not found then
    return jsonb_build_object('hata', 'yoklama_yok');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function public.burada_ac(uuid)        from public, anon;
revoke all on function public.buradayim(uuid, text)  from public;
grant execute on function public.burada_ac(uuid)       to authenticated;
grant execute on function public.buradayim(uuid, text) to anon, authenticated;
