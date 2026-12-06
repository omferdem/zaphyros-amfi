-- 0076: Kapsayıcı indeksi olmayan yabancı anahtarlar (Supabase danışmanı, 6 Aralık 2026; öncelikli 9 sütun)
-- Amaç: soru adımı silinirken (cascade) ve step_id ile yapılan birleştirmelerde tam tablo taraması olmasın.
-- Not: indeksler yazmaya küçük bir yük ekler (en çok responses'ta); bu yüzden yalnız öncelikli sütunlar eklenir. Kalan 11 sütun
-- (contributions.step_id, hoca_cevaplari.step_id, notlar.course_id, oyun_turlari.lesson_id, quiz_answers.*, quiz_questions.question_id,
-- session_players.ogrenci_id, sessions.aktif_adim / aktif_tur / lesson_id) danışman raporunda kalır. Kullanılmayan iki indeks
-- (courses_term_idx, etkinlikler_akis_idx) düşürülmedi, yalnız rapora yazıldı.
create index if not exists beceri_atislari_step_idx on public.beceri_atislari (step_id);
create index if not exists beceri_gunlugu_step_idx on public.beceri_gunlugu (step_id);
create index if not exists hedef_atislari_step_idx on public.hedef_atislari (step_id);
create index if not exists kale_hamleleri_step_idx on public.kale_hamleleri (step_id);
create index if not exists kavga_hamleleri_step_idx on public.kavga_hamleleri (step_id);
create index if not exists nisan_haklari_step_idx on public.nisan_haklari (step_id);
create index if not exists responses_step_idx on public.responses (step_id);
create index if not exists responses_question_idx on public.responses (question_id);
create index if not exists soru_jokerleri_step_idx on public.soru_jokerleri (step_id);
