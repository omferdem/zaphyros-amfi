-- 0082: Roket pisti simülasyonla ayarlandı, final sprint ve ejderha / roket hız ayarı (v0.98)
-- 1) Pist (itki): soru sayısı x 0,85 / 1,0 / 1,2 (kolay / orta / zor), en az 8 (0081'de 1,1 / 1,4 / 1,8 idi). scripts/roket-simulasyon.mjs:
--    sınıf doğruluğu %50, 20 soru, 40 öğrenci, 500 koşuda ilk 3 son sorudan önce bitirir: orta %73, zor %40, kolay %93.
-- 2) Final sprint: en az 6 soruluk oyunda son 3 soruda kazanılan itki (doğru, seri, hızlı, turbo) x1,5.
-- 3) Hız ayarı: oyun_turlari.hiz ('yavas' x0,7, 'normal' x1, 'hizli' x1,3). Ejderha nişan hızı ve roket turbo turu bu çarpanla ölçeklenir:
--    sunucu atış anı ms yerine ms * hiz / 100 ile noktayı ve turbo konumunu hesaplar (tam sayı hesabı, TS ile aynı).
--    Atış kaydı (beceri_atislari.hiz) hız yüzdesini beceri_baslat anında saklar; sonradan değişse de o atış tutarlı kalır.
--    etkinlikler.hiz boşsa (null) hız zorluğa göre önerilir (kolay yavaş, orta normal, zor hızlı).
-- 0080 (tohum) ve 0081 (roket_ilerleme) uygulanmış olmalıdır.

alter table public.oyun_turlari add column if not exists hiz text not null default 'normal';
alter table public.etkinlikler add column if not exists hiz text;
alter table public.beceri_atislari add column if not exists hiz integer not null default 100;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.oyun_turlari'::regclass and conname = 'oyun_turlari_hiz_check') then
    alter table public.oyun_turlari add constraint oyun_turlari_hiz_check check (hiz in ('yavas', 'normal', 'hizli'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.etkinlikler'::regclass and conname = 'etkinlikler_hiz_check') then
    alter table public.etkinlikler add constraint etkinlikler_hiz_check check (hiz is null or hiz in ('yavas', 'normal', 'hizli'));
  end if;
end $$;

create or replace function pg_temp.yama(p_fn text, p_eski text, p_yeni text)
returns void
language plpgsql
as $$
declare
  v_tanim text;
begin
  v_tanim := pg_get_functiondef(p_fn::regprocedure);
  if position(p_yeni in v_tanim) > 0 then
    return;
  end if;
  if position(p_eski in v_tanim) = 0 then
    raise exception 'yama: eski metin % icinde bulunamadi: %', p_fn, left(p_eski, 80);
  end if;
  execute replace(v_tanim, p_eski, p_yeni);
end;
$$;

-- beceri_baslat: hız yüzdesi atış kaydına yazılır ve telefona döner
select pg_temp.yama('public.beceri_baslat(uuid,text)', 't.mod, t.beceri_kapali,', 't.mod, t.beceri_kapali, t.hiz,');
select pg_temp.yama('public.beceri_baslat(uuid,text)', '(session_id, step_id, cihaz_id, oyun, beceri, tohum)', '(session_id, step_id, cihaz_id, oyun, beceri, tohum, hiz)');
select pg_temp.yama('public.beceri_baslat(uuid,text)', 'floor(random() * 12544)::integer)', 'floor(random() * 12544)::integer, case r.hiz when ''yavas'' then 70 when ''hizli'' then 130 else 100 end)');
select pg_temp.yama('public.beceri_baslat(uuid,text)', '''tohum'', coalesce(v_a.tohum, 0),', '''tohum'', coalesce(v_a.tohum, 0), ''hiz'', coalesce(v_a.hiz, 100),');

-- beceri_at: nişan ve turbo konumu ölçeklenmiş anla (ms * hiz / 100) hesaplanır
select pg_temp.yama('public.beceri_at(uuid,uuid,text,integer,boolean)', 'else v_ms end, coalesce(v_a.tohum, 0)) n;', 'else (v_ms::bigint * coalesce(v_a.hiz, 100) / 100)::integer end, coalesce(v_a.tohum, 0)) n;');
select pg_temp.yama('public.beceri_at(uuid,uuid,text,integer,boolean)', 'ozel.turbo_konumu(v_ms, coalesce(v_a.tohum, 0))', 'ozel.turbo_konumu((v_ms::bigint * coalesce(v_a.hiz, 100) / 100)::integer, coalesce(v_a.tohum, 0))');

create or replace function ozel.roket_ilerleme(p_session uuid, p_cihaz text, p_once uuid default null)
returns table (r_ilerleme numeric, r_bitirdi integer, r_hedef integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tur      uuid;
  v_aktif    uuid;
  v_durum    text;
  v_zor      text;
  v_toplam   integer;
  v_hedef    integer;
  v_ilerleme numeric := 0;
  v_bitirdi  integer := null;
  v_ariza    boolean := false;
  v_seri     integer := 0;
  v_k        integer := 0;
  v_kazanc   numeric;
  r          record;
begin
  select s.aktif_tur, s.aktif_adim, s.soru_durum, s.oyun_zorluk into v_tur, v_aktif, v_durum, v_zor from public.sessions s where s.id = p_session;
  select count(*)::integer into v_toplam
  from public.lesson_steps st join public.sessions s on s.id = p_session
  where st.lesson_id = s.lesson_id and st.tur = 'soru' and st.tur_id is not distinct from v_tur;
  -- Pist: soru sayısı x yüzde / 100 (tam sayı hesabı, TS roketHedefi ile aynı), en az 8
  v_hedef := greatest(8, (v_toplam * (case v_zor when 'kolay' then 85 when 'zor' then 120 else 100 end) + 50) / 100);
  for r in
    select st.id, c.dogru, c.sure_ms, q.sure_sn, a.guc, a.otomatik, a.atildi,
           (select count(*)::integer from public.lesson_steps x
             where x.lesson_id = s.lesson_id and x.tur = 'soru' and x.tur_id is not distinct from v_tur and (x.sira, x.id) <= (st.sira, st.id)) as soru_no
    from public.sessions s
    join public.lesson_steps st on st.lesson_id = s.lesson_id and st.tur = 'soru' and st.tur_id is not distinct from v_tur
    join public.questions q on q.id = st.question_id
    left join public.responses c on c.session_id = p_session and c.step_id = st.id and c.cihaz_id = p_cihaz
    left join public.beceri_atislari a on a.session_id = p_session and a.step_id = st.id and a.cihaz_id = p_cihaz
    where s.id = p_session
      and (st.id is distinct from v_aktif or v_durum = 'sonuc')
      and exists (select 1 from public.responses x where x.session_id = p_session and x.step_id = st.id)
    order by st.sira, st.id
  loop
    exit when p_once is not null and r.id = p_once;
    v_k := v_k + 1;
    if v_bitirdi is not null then
      continue;
    end if;
    if r.dogru is true then
      if v_ariza then
        v_ariza := false;
      else
        v_seri := v_seri + 1;
        v_kazanc := 1 + case when v_seri >= 5 then 1 when v_seri >= 3 then 0.5 else 0 end;
        if r.sure_ms <= ozel.etkin_sure(p_session, r.sure_sn) * 1000 / 3 then
          v_kazanc := v_kazanc + 1;
        end if;
        if r.atildi is not null and not coalesce(r.otomatik, false) then
          v_kazanc := v_kazanc + case when r.guc >= 100 then 0.75 when r.guc >= 75 then 0.5 when r.guc >= 50 then 0.25 else 0 end;
        end if;
        -- Final sprint: en az 6 soruluk oyunda son 3 sorunun kazancı 1,5 katı
        if v_toplam >= 6 and r.soru_no > v_toplam - 3 then
          v_kazanc := v_kazanc * 1.5;
        end if;
        v_ilerleme := v_ilerleme + v_kazanc;
      end if;
    else
      v_ariza := true;
      v_seri := 0;
      v_ilerleme := greatest(0, v_ilerleme - 0.5);
    end if;
    v_ilerleme := round(v_ilerleme, 2);
    if v_ilerleme >= v_hedef then
      v_bitirdi := v_k;
    end if;
  end loop;
  return query select v_ilerleme, v_bitirdi, v_hedef;
end;
$$;
revoke all on function ozel.roket_ilerleme(uuid, text, uuid) from public;
