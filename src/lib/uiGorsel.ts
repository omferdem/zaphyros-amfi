// Arayüz görselleri (public/gorseller/ui-*.webp) için tek harita. Her adın bir emoji yedeği vardır:
// dosya yüklenemezse ekranda o görünür, hiçbir yer boş kalmaz.
import type { OyunAnahtari } from './oyun'

export const UI_GORSEL = {
  zapoot: '⚡',
  oyunlar: '🎮',
  quiz: '📝',
  bulmaca: '🧩',
  podyum: '🏆',
  kupa: '🏆',
  yoklama: '📋',
  'bitti-ders': '🎉',
  'bitti-etkinlik': '🎉',
  'maskot-bekliyor': '⚡',
  'maskot-el': '✋',
  'maskot-dusunuyor': '🤔',
  'maskot-kutluyor': '🥳',
  'maskot-uzgun': '😕',
  'maskot-goz': '😉',
  'tepki-begen': '👍',
  'tepki-guluyor': '😂',
  'tepki-saskin': '😮',
  'tepki-dusunuyor': '🤔',
  'tepki-alkis': '👏',
  'tepki-kalp': '❤️',
  'dugme-parmak': '✋',
  'dugme-soru': '❓',
  'dugme-sikildim': '😮‍💨',
  'enerji-pil': '⚡',
  'enerji-kalp': '❤️',
  'enerji-yildiz': '⭐',
  'enerji-bos': '🪫',
  'madalya-altin': '🥇',
  'madalya-gumus': '🥈',
  'madalya-bronz': '🥉',
  'bos-akis': '🗂️',
  'bos-liste': '📋',
  'bos-baglanti': '📡',
  'rozet-ilk-dogru': '🥇',
  'rozet-seri': '🔥',
  'rozet-hizli': '⚡',
  'rozet-lider': '🛡️',
  'rozet-donus': '🔄',
  'rozet-sessiz': '🦸',
  'rozet-soru': '🔎',
  'rozet-yoklama': '🗓️',
} as const

export type UiAdi = keyof typeof UI_GORSEL

/** Tepki emojisi (yayında giden değer değişmez) -> görsel adı */
export const TEPKI_GORSELI: Record<string, UiAdi> = { '👍': 'tepki-begen', '😂': 'tepki-guluyor', '😮': 'tepki-saskin', '🤔': 'tepki-dusunuyor', '👏': 'tepki-alkis', '❤️': 'tepki-kalp' }

/** Oyun anahtarı -> kapak dosyasının adı (ui-kapak-*.webp) */
export const KAPAK_ADI: Record<OyunAnahtari, string> = {
  takim: 'takim', halat: 'halat', hoca: 'hoca', arena: 'sonkalan', roket: 'roket', zombi: 'zombi', merdiven: 'merdiven', ejderha: 'ejderha',
  kule: 'kule', kale: 'kale', orman: 'orman', okculuk: 'okculuk', dart: 'dart', nisan: 'nisan', kavga: 'kavga',
}
