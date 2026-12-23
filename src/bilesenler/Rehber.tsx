import { useEffect } from 'react'
import { useSahne } from '../lib/katmanlar'

const BOLUMLER: { baslik: string; maddeler: string[] }[] = [
  {
    baslik: '📅 Ders öncesi',
    maddeler: [
      'Ana sayfada şubenin “▶ Derse başla” düğmesi sıradaki akışı bugünün yoklama haftasına yazarak açar. Akışı, haftayı ya da yoklamayı “değiştir” ile seçersin.',
      'Akışı önceden dene: akış sayfasında “👁 Önizle” perdeyi ve öğrenci telefonunu yan yana gösterir.',
      'Bir oyunu gerçek perde ve gerçek telefonla denemek için oyun kartındaki “Dene”ye bas: önce oyunu seç ve Dene, telefonda bir kez cevap verip atış katmanını gör, perdede sonuca bakıp Sıfırla.',
      '“🧪 Hızlı prova” (önizlemede oyun adımı dışında “🎮 Oyunları izle”) sunucuya bağlanmadan, örnek öğrencilerle sahneyi baştan sona oynatır.',
      'Slayt notunu slayda tıklayıp yaz; telefondaki kumandada o slayt açıkken görünür.',
    ],
  },
  {
    baslik: '🎓 Derste',
    maddeler: [
      'Yoklamayı aç, perdedeki karekodu öğrencilere okut (karekod 6 saniyede bir değişir). Geç gelen ders koduyla derse girer ama yoklamaya yazılmaz; istersen yoklamayı yeniden aç.',
      'Karekod gösteremiyorsan (projeksiyon yoksa) “⋯ Kodla yoklama (yedek)” ile süreli aç; bu kayıtlar listede “⌨ kodla” görünür.',
      'Akışı yukarıdaki listeden seç. Önceki derste yarım kaldıysa “↺ Kaldığın yerden devam” çıkar.',
      'Konu bitince “🎮 Zapoot’a git” (seri sorular, oyunlar) ya da “📝 Quize git” (ciddi quiz, sonuç perdede). Bitince “↩ Derse dön” kaldığın slayta götürür.',
      'Telefondan yönetmek için “📱 Kumanda” karekodunu okut; projeksiyon yoksa yoklamayı “telefondan yönet” seçeneğiyle aç.',
    ],
  },
  {
    baslik: '🛟 Sorun olursa',
    maddeler: [
      'Öğrenci giremiyor: perdedeki 6 haneli kodu söyle; listede yoksa Sınıf listesi sekmesinden ekle ya da yoklamada “var yaz” de.',
      'Sayfayı yanlışlıkla kapattın ya da internet gitti: ders açık kalır. Ana sayfada “▶ Devam” ile sahneye dönersin.',
      'Dersi yanlışlıkla bitirdin: oturum sayfasından “Dersi yeniden aç”.',
      'Yoklama yanlış alındı: Yoklama haftası kartındaki “İptal et” haftayı sıfırlar, yeniden başlatabilirsin.',
      'Bütün sesleri tek dokunuşla kapatmak için araç şeridindeki 🔊 düğmesini kullan; ses düzeyi ⋯ menüsündedir.',
      'Yanlış oyunu başlattıysan 5 saniye içinde çıkan “↶ Geri al” düğmesine bas.',
    ],
  },
  {
    baslik: '🔒 Kişisel veri',
    maddeler: [
      'Derste öğrenci numarası yalnızca yoklama ve ders içi kimlik için kullanılır; konum, fotoğraf ya da cihaz bilgisi alınmaz.',
      'Ders dışı etkinlikte ad ve numara istenmez; takma adlar ve cevaplar etkinlik bittikten 24 saat sonra silinir.',
    ],
  },
  {
    baslik: '⌨️ Kısayollar (sahne)',
    maddeler: [
      '→ / boşluk / PageDown: sonraki adım   ← / PageUp: önceki adım (sunum kumandası da aynı tuşları gönderir)',
      'K: kodu gizle/göster   F: tam ekran   P: süreyi duraklat/devam (quiz dahil)',
      'L: lazer işaretçi aç/kapat   S: sade görünüm (yalnız oyun alanı)   ?: bu rehberi aç/kapat   Esc: rehberi kapat',
      'Yazı yazılan bir kutudayken bu tuşlar çalışmaz; oyun lobisinde ve podyumda adım tuşları kapalıdır.',
    ],
  },
]

/** Ders günü için kısa rehber: ders öncesi, derste, sorun olursa ve kısayollar. */
export default function Rehber({ kapat }: { kapat: () => void }) {
  const katman = useSahne('yardim')
  useEffect(() => {
    const tus = (e: KeyboardEvent) => e.key === 'Escape' && kapat()
    window.addEventListener('keydown', tus)
    return () => window.removeEventListener('keydown', tus)
  }, [kapat])
  return (
    <div {...katman} className="fixed inset-0 z-[80] bg-slate-950/90 backdrop-blur flex items-center justify-center p-3" onClick={kapat}>
      <section className="cam-panel rounded-3xl p-5 w-full max-w-3xl max-h-[92vh] overflow-y-auto space-y-4" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Ders günü rehberi">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-display font-extrabold flex-1">❓ Ders günü rehberi</h2>
          <button className="ikincil-buton !py-1" onClick={kapat}>
            Kapat (Esc)
          </button>
        </div>
        {BOLUMLER.map((b) => (
          <div key={b.baslik} className="space-y-1.5">
            <h3 className="font-bold text-sm text-indigo-200">{b.baslik}</h3>
            <ul className="space-y-1 text-sm text-slate-200 list-disc pl-5">
              {b.maddeler.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  )
}
