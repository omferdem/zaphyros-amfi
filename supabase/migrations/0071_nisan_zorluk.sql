-- 0071: Keskin Nişancı zorluğu ve dengesi (gerçek veri: 168 atış, isabet %28, otomatik atış %17, ortalama 3,9 sn).
--   sessions.oyun_zorluk (kolay | orta | zor): hoca oyunu başlatırken seçer, nisan_baslat atış hakkına kopyalar.
--   Hedef yarıçapı çarpanı 1,5 / 1,3 / 1,0, hedef hızı çarpanı 0,6 / 0,75 / 1,0, atış aşaması 12 / 10 / 8 sn.
--   Altın hedefin hızı 42 -> 30; aynı hedefi sonradan vuranın puanı yarım yerine %70.
-- Formüller src/lib/nisan.ts ile birebir aynıdır (NISAN_ZORLUK ve nisanHedefleri); isabet yarıçapı hem çizimde hem sunucuda aynı.
-- Mevcut fonksiyonlar canlı gövdeleri üzerinde küçük metin yamasıyla değişir (eski metin bulunamazsa hata verir).

alter table public.sessions add column oyun_zorluk text not null default 'orta' check (oyun_zorluk in ('kolay', 'orta', 'zor'));
alter table public.nisan_haklari add column zorluk text not null default 'orta' check (zorluk in ('kolay', 'orta', 'zor'));
alter table public.nisan_atislari drop constraint nisan_atislari_ms_check;
alter table public.nisan_atislari add constraint nisan_atislari_ms_check check (ms between 0 and 12000);

create function ozel.nisan_sure_ms(p_zorluk text)
returns integer
language sql
immutable
set search_path = ''
as $$ select case p_zorluk when 'kolay' then 12000 when 'zor' then 8000 else 10000 end $$;

-- 3 bağımsız değişkenli yeni sürüm eskisinin yerine geçer (varsayılan 'orta')
drop function ozel.nisan_hedefleri(integer, integer);
create function ozel.nisan_hedefleri(p_tohum integer, p_ms integer, p_zorluk text default 'orta')
returns table (no integer, puan integer, r double precision, x double precision, y double precision)
language sql
immutable
set search_path = ''
as $$
  select h.no, h.puan, (h.r * z.rk)::double precision,
         (m.ham - 180 * floor(m.ham / 180)) - 10,
         h.taban + 6 * sin(2 * pi() * p_ms / (1500 + h.no * 170) + 2 * pi() * (p_tohum % (97 + h.no)) / (97 + h.no)::double precision)
  from (values (0, 30, 9.0, 14, 18), (1, 30, 9.0, 14, 34), (2, 40, 7.0, 8, 74), (3, 60, 5.5, 26, 52),
               (4, 70, 6.5, 34, 14), (5, 40, 7.0, 8, 76), (6, 150, 4.5, 30, 58)) as h(no, puan, r, hiz, taban)
  cross join (select case p_zorluk when 'kolay' then 1.5 when 'zor' then 1.0 else 1.3 end::double precision as rk,
                     case p_zorluk when 'kolay' then 0.6 when 'zor' then 1.0 else 0.75 end::double precision as hk) z
  cross join lateral (
    select ((p_tohum * (h.no + 3) * 37) % 1000) / 1000.0::double precision * 180
           + (case when h.no % 2 = 1 then -1 else 1 end) * h.hiz * z.hk * p_ms / 1000.0::double precision as ham
  ) m
  where h.no < 6 or p_tohum % 4 = 0
$$;
revoke all on function ozel.nisan_hedefleri(integer, integer, text) from public;
revoke all on function ozel.nisan_sure_ms(text) from public;

create or replace function pg_temp.yama(p_fn text, p_eski text, p_yeni text)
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

-- Aynı hedefi sonradan vuran: yarım yerine %70
select pg_temp.yama('ozel.nisan_sonuclari(uuid,uuid)', 'round(s.puan / 2.0)::integer', 'round(s.puan * 0.7)::integer');
-- Atış hakkı JSON'u: zorluk ve atış süresi
select pg_temp.yama('ozel.nisan_hak_json(public.nisan_haklari)', '''adim'', p_hak.step_id,', '''adim'', p_hak.step_id, ''zorluk'', p_hak.zorluk, ''sure_ms'', ozel.nisan_sure_ms(p_hak.zorluk),');
select pg_temp.yama('ozel.nisan_hak_json(public.nisan_haklari)', 'least(8000, floor(', 'least(ozel.nisan_sure_ms(p_hak.zorluk), floor(');
-- Hak açılırken oturumun zorluğu kopyalanır
select pg_temp.yama('public.nisan_baslat(uuid,text)', 'insert into public.nisan_haklari (session_id, step_id, cihaz_id, mermi, teselli, zor)', 'insert into public.nisan_haklari (session_id, step_id, cihaz_id, mermi, teselli, zor, zorluk)');
select pg_temp.yama('public.nisan_baslat(uuid,text)', 'values (p_session, r.adim, p_cihaz, v_mermi, v_tes, r.zor)', 'values (p_session, r.adim, p_cihaz, v_mermi, v_tes, r.zor, (select s.oyun_zorluk from public.sessions s where s.id = p_session))');
-- Gönderim: süre sınırı ve isabet hesabı zorluğa göre
select pg_temp.yama('public.nisan_gonder(uuid,text,jsonb)', '(v_atis ->> ''ms'')::numeric > 8000', '(v_atis ->> ''ms'')::numeric > ozel.nisan_sure_ms(v_hak.zorluk)');
select pg_temp.yama('public.nisan_gonder(uuid,text,jsonb)', 'if v_gecen > 14000 then', 'if v_gecen > ozel.nisan_sure_ms(v_hak.zorluk) + 6000 then');
select pg_temp.yama('public.nisan_gonder(uuid,text,jsonb)', 'ozel.nisan_hedefleri(ozel.nisan_tohumu(v_hak.step_id), v_ms) h', 'ozel.nisan_hedefleri(ozel.nisan_tohumu(v_hak.step_id), v_ms, v_hak.zorluk) h');
-- Perde: zorluk ve bekleyen atıcı penceresi
select pg_temp.yama('public.nisan_goster(uuid,text)', '''adim'', v_adim, ''tohum'',', '''adim'', v_adim, ''zorluk'', (select s.oyun_zorluk from public.sessions s where s.id = p_session), ''tohum'',');
select pg_temp.yama('public.nisan_goster(uuid,text)', 'interval ''14 seconds''', 'interval ''18 seconds''');
