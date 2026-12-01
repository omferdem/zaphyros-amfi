-- 0066: Telefon hangi oyunun oynandığını öğrenir; hoca atışları durdurabilir
--
-- oyun_kurali: öğrenci telefonu "Doğru bil, atış kazan" şeridini doğru oyunda gösterebilsin diye perdedeki turun modunu
-- okur. Salt okunur; kişisel veri döndürmez. Oyun yoksa, tur modsuzsa ya da ders bittiyse boş nesne döner. Hoca o sorudaki
-- atışları durdurduysa 'dur': true da döner.
-- atisi_durdur: yalnız hoca (perde) ya da kumanda anahtarı. Durdurma o soruya yazılır; sonraki soruda kendiliğinden kalkar.
-- Puan hesabı değişmez: atış yapmayanlar süre dolmuş gibi tamamlanır. ders_durumu'na dokunulmaz.

alter table public.oyun_turlari add column atis_durdurulan uuid;

create function public.oyun_kurali(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('mod', t.mod)
       || case when t.atis_durdurulan = s.aktif_adim then jsonb_build_object('dur', true) else '{}'::jsonb end
     from public.sessions s
     join public.oyun_turlari t on t.id = s.aktif_tur
     where s.id = p_session and s.bitti is null and t.mod is not null),
    '{}'::jsonb);
$$;

revoke all on function public.oyun_kurali(uuid) from public;
grant execute on function public.oyun_kurali(uuid) to anon, authenticated;

create function public.atisi_durdur(p_session uuid, p_anahtar text default null)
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
  update public.oyun_turlari t set atis_durdurulan = s.aktif_adim
  from public.sessions s
  where s.id = p_session and t.id = s.aktif_tur and s.bitti is null and s.aktif_adim is not null;
  if not found then
    return jsonb_build_object('hata', 'oyun_degil');
  end if;
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function public.atisi_durdur(uuid, text) from public;
grant execute on function public.atisi_durdur(uuid, text) to anon, authenticated;

