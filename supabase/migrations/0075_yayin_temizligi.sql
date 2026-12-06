-- 0075: Realtime yayın temizliği (v0.94)
-- İstemci (src) hiçbir yerde postgres_changes dinlemiyor: canlı akış yalnız Broadcast kanallarıyla (oturum:<id>, atis:<id>,
-- tazele, tepki, lazer) ve `sessions` üzerindeki tetikleyicinin realtime.send() çağrısıyla yürür. Canlıda realtime.subscription
-- tablosu boş (6 Aralık 2026). Buna rağmen her yazma WAL'a gidip Realtime tarafından çözümleniyordu (en çok süre alan sorgu).
-- Bu tablolar yayından çıkarılır; tablolar ve verileri aynen durur, yalnız postgres_changes olayı üretmezler.
-- Geri dönmek için: alter publication supabase_realtime add table public.<tablo>;
do $$
declare
  t text;
begin
  foreach t in array array['attendance', 'sessions', 'responses', 'contributions', 'sinif_olaylari', 'sinif_durum'] loop
    if exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime drop table public.%I', t);
    end if;
  end loop;
end $$;
