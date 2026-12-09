-- 0084: Duraklatma. Hoca açık soruyu, beyin fırtınasını, oylamayı ve quizi durdurup kaldığı saniyeden sürdürür.
--   sessions.duraklatildi / quizzes.duraklatildi: duraklatma anı (null = sürüyor)
--   Duraklatılmışken kalan süre o ana göre hesaplanır; cevap, katkı ve joker kabul edilmez ('duraklatildi').
--   Devam edince soru_basladi (quizde başlamış denemelerin basladi'si) duraklama kadar ileri alınır: hız puanı etkilenmez.
--   public.oyun_duraklat(oturum, dur, anahtar): perde ve kumanda; açık soruyu ve şubenin açık quizini birlikte yönetir
--   public.quiz_duraklat(quiz, dur): hoca (ders oturumu olmadan açılan quiz)
--   public.quiz_nabiz(deneme, cihaz): quiz ekranı kalan süreyi ve duraklamayı sorar
-- Mevcut fonksiyonlar, canlı gövdeleri üzerinde küçük metin değişiklikleriyle yamanır (her yama eski metni bulamazsa hata verir).

alter table public.sessions add column duraklatildi timestamptz;
alter table public.quizzes add column duraklatildi timestamptz;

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

-- Adım değişince, soru yeniden açılınca ve ders bitince duraklama kendiliğinden kalkar
create function ozel.duraklama_temizle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.aktif_adim is distinct from old.aktif_adim
     or new.bitti is not null
     or new.soru_durum is null
     or (new.soru_durum = 'acik' and old.soru_durum is distinct from 'acik') then
    new.duraklatildi := null;
  end if;
  return new;
end;
$$;

revoke all on function ozel.duraklama_temizle() from public;

-- Adı sessions_soru_durumu'ndan sonra gelir: o tetikleyicinin yazdığı soru_durum görülür
create trigger sessions_zz_duraklama
  before update on public.sessions
  for each row execute function ozel.duraklama_temizle();

-- Durum: kalan süre duraklama anında donar; telefonlar adim.duraklatildi alanından anlar
select pg_temp.yama('ozel.durum(uuid)', 'o.sure_ezme, o.adim_onbellek,', 'o.sure_ezme, o.duraklatildi, o.adim_onbellek,');
select pg_temp.yama('ozel.durum(uuid)', '- clock_timestamp()', '- coalesce(s.duraklatildi, clock_timestamp())');
select pg_temp.yama('ozel.durum(uuid)', '''adim'', v_adim);', '''adim'', case when s.duraklatildi is not null then v_adim || jsonb_build_object(''duraklatildi'', true) else v_adim end);');
select pg_temp.yama('ozel.etkinlik(uuid,uuid,boolean)', '- clock_timestamp()', '- coalesce(s.duraklatildi, clock_timestamp())');
select pg_temp.yama('ozel.durum_yayinla()', 'or new.sure_ezme is distinct from old.sure_ezme', 'or new.sure_ezme is distinct from old.sure_ezme or new.duraklatildi is distinct from old.duraklatildi');

-- Süre ayarı duraklamada da doğru kalanı korur
select pg_temp.yama('public.sure_ezme_ayarla(uuid,integer,boolean,text)', 'clock_timestamp() - s.soru_basladi', 'coalesce(s.duraklatildi, clock_timestamp()) - s.soru_basladi');
select pg_temp.yama('public.sure_ezme_ayarla(uuid,integer,boolean,text)', 'set soru_basladi = clock_timestamp() - make_interval', 'set soru_basladi = coalesce(duraklatildi, clock_timestamp()) - make_interval');

-- Duraklatılmışken cevap, katkı ve joker alınmaz
select pg_temp.yama(
  'public.cevap_ver(uuid,text,integer)',
  'v_ms := floor(',
  'if exists (select 1 from public.sessions d where d.id = p_session and d.duraklatildi is not null) then return jsonb_build_object(''hata'', ''duraklatildi''); end if;
  v_ms := floor(');
select pg_temp.yama(
  'public.katki_gonder(uuid,text,text,integer)',
  'v_kisi := ozel.katki_kisi(p_session, p_cihaz);',
  'if exists (select 1 from public.sessions d where d.id = p_session and d.duraklatildi is not null) then return jsonb_build_object(''hata'', ''duraklatildi''); end if;
  v_kisi := ozel.katki_kisi(p_session, p_cihaz);');
select pg_temp.yama(
  'public.joker_kullan(uuid,text,text)',
  'v_secenek := ozel.secenekler(p_session, s.soru);',
  'if exists (select 1 from public.sessions d where d.id = p_session and d.duraklatildi is not null) then return jsonb_build_object(''hata'', ''duraklatildi''); end if;
  v_secenek := ozel.secenekler(p_session, s.soru);');

-- Quiz: kalan süre donar, cevap alınmaz
select pg_temp.yama('ozel.quiz_paket(uuid)', 'clock_timestamp() - a.basladi', 'greatest(coalesce(z.duraklatildi, clock_timestamp()), a.basladi) - a.basladi');
select pg_temp.yama('ozel.quiz_paket(uuid)', '''bitti'', a.bitti is not null,', '''quiz'', z.id, ''duraklatildi'', z.duraklatildi is not null, ''bitti'', a.bitti is not null,');
select pg_temp.yama(
  'public.quiz_cevapla(uuid,text,uuid,integer)',
  'if extract(epoch from (clock_timestamp() - r.basladi))',
  'if exists (select 1 from public.quizzes d where d.id = r.quiz_id and d.duraklatildi is not null) then return jsonb_build_object(''hata'', ''duraklatildi''); end if;
  if extract(epoch from (clock_timestamp() - r.basladi))');

create function ozel.quiz_duraklat(p_quiz uuid, p_dur boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_an timestamptz;
begin
  select q.duraklatildi into v_an from public.quizzes q where q.id = p_quiz and q.durum = 'acik' for update;
  if not found or p_dur = (v_an is not null) then
    return;
  end if;
  if p_dur then
    update public.quizzes set duraklatildi = clock_timestamp() where id = p_quiz;
  else
    -- Duraklamada başlayan deneme hiç süre harcamamış sayılır
    update public.quiz_attempts a set basladi = a.basladi + (clock_timestamp() - greatest(a.basladi, v_an))
     where a.quiz_id = p_quiz and a.bitti is null;
    update public.quizzes set basladi = basladi + (clock_timestamp() - v_an), duraklatildi = null where id = p_quiz;
  end if;
  begin
    perform realtime.send(jsonb_build_object('duraklatildi', p_dur), 'duraklat', 'quiz:' || p_quiz::text, false);
  exception when others then
    null;
  end;
end;
$$;

revoke all on function ozel.quiz_duraklat(uuid, boolean) from public;

create function public.quiz_duraklat(p_quiz uuid, p_dur boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.quiz_benim(p_quiz) then
    raise exception 'quiz bulunamadi' using errcode = 'P0002';
  end if;
  perform ozel.quiz_duraklat(p_quiz, coalesce(p_dur, false));
  return jsonb_build_object('durum', 'tamam');
end;
$$;

revoke all on function public.quiz_duraklat(uuid, boolean) from public;
revoke all on function public.quiz_duraklat(uuid, boolean) from anon;
grant execute on function public.quiz_duraklat(uuid, boolean) to authenticated;

create function public.oyun_duraklat(p_session uuid, p_dur boolean, p_anahtar text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s record;
  q record;
  v_quiz boolean := false;
begin
  if not ozel.sinif_yetki(p_session, p_anahtar) then
    return jsonb_build_object('hata', 'yetki_yok');
  end if;
  select o.course_id, o.soru_durum, o.duraklatildi, o.bitti into s from public.sessions o where o.id = p_session for update;
  if not found or s.bitti is not null then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  for q in select z.id from public.quizzes z where z.course_id = s.course_id and z.durum = 'acik' loop
    perform ozel.quiz_duraklat(q.id, coalesce(p_dur, false));
    v_quiz := true;
  end loop;
  if coalesce(p_dur, false) then
    if s.soru_durum is null and not v_quiz then
      return jsonb_build_object('hata', 'durdurulacak_yok');
    end if;
    if s.soru_durum is not null and s.duraklatildi is null then
      update public.sessions set duraklatildi = clock_timestamp() where id = p_session;
    end if;
  elsif s.duraklatildi is not null then
    update public.sessions
       set soru_basladi = soru_basladi + (clock_timestamp() - duraklatildi), duraklatildi = null
     where id = p_session;
  end if;
  return jsonb_build_object('durum', 'tamam', 'duraklatildi', coalesce(p_dur, false), 'quiz', v_quiz);
end;
$$;

revoke all on function public.oyun_duraklat(uuid, boolean, text) from public;
grant execute on function public.oyun_duraklat(uuid, boolean, text) to anon, authenticated;

create function public.quiz_nabiz(p_attempt uuid, p_cihaz text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r record;
begin
  select a.cihaz_id, a.bitti, a.basladi, z.durum, z.sure_dk, z.duraklatildi into r
  from public.quiz_attempts a
  join public.quizzes z on z.id = a.quiz_id
  where a.id = p_attempt;
  if not found or p_cihaz is null or r.cihaz_id <> p_cihaz then
    return jsonb_build_object('hata', 'kimlik_yok');
  end if;
  return jsonb_build_object(
    'duraklatildi', r.duraklatildi is not null,
    'kapali', r.durum <> 'acik' or r.bitti is not null,
    'kalan_ms', greatest(0, r.sure_dk * 60000 - floor(extract(epoch from (greatest(coalesce(r.duraklatildi, clock_timestamp()), r.basladi) - r.basladi)) * 1000))::integer);
end;
$$;

revoke all on function public.quiz_nabiz(uuid, text) from public;
grant execute on function public.quiz_nabiz(uuid, text) to anon, authenticated;

-- Kumanda açık quizi ve duraklamasını görür
select pg_temp.yama(
  'public.kumanda_durumu(uuid,text)',
  '''hedef_adim'', case',
  '''quiz'', (select jsonb_build_object(''duraklatildi'', z.duraklatildi is not null) from public.quizzes z where z.course_id = v_course and z.durum = ''acik'' order by z.basladi desc limit 1),
''hedef_adim'', case');
