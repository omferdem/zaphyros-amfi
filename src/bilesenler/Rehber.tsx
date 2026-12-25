import { useEffect } from 'react'
import { useSahne } from '../lib/katmanlar'

const BOLUMLER: { baslik: string; maddeler: string[] }[] = [
  {
    baslik: '📅 Ders öncesi',
    maddeler: [
      'Ana sayfada şubenin “▶ Derse başla” düğmesi sıradaki akışı bugünün yoklama haftasına yazarak açar. Akışı, haftayı ya da yoklamayı “değiştir” ile seçersin.',
      'Akışa Zapoot, oyun, quiz ya da kare bulmaca eklemek için “+ Adım ekle”de türü ve soru paketini seç; akışta tek kart olur. Karta dokununca soruları ve ayarları açılır. “✨ Haftanın kartlarını ekle” hazır paketlerden hepsini bir dokunuşla koyar.',
      'Dersi önceden dene: akış sayfasındaki “👁 Önizle” dersi gerçek perde ve öğrenci telefonuyla, kendi sorularıyla açar. Soldaki listeden istediğin adıma atla. Yoklamaya ve öğrenci listene dokunmaz.',
      'Bir oyunu gerçek perde ve gerçek telefonla denemek için oyun kartındaki “Dene”ye bas: önce oyunu seç ve Dene, telefonda bir kez cevap verip atış katmanını gör, perdede sonuca bakıp Sıfırla.',
      '“🎮 Oyunları izle” (önizlemede) sunucuya bağlanmadan, örnek öğrencilerle sahneyi baştan sona oynatır.',
      'Slayt notunu slayda tıklayıp yaz; telefondaki kumandada o slayt açıkken görünür.',
    ],
  },
  {
    baslik: '🎓 Derste',
    maddeler: [
      'Yoklamayı aç, perdedeki karekodu öğrencilere okut (karekod 6 saniyede bir değişir). Geç gelen ders koduyla derse girer ama yoklamaya yazılmaz; istersen yoklamayı yeniden aç.',
      'Karekod gösteremiyorsan (projeksiyon yoksa) ⋯ menüsünün Yoklama bölümündeki “Kodla yoklama (yedek)” ile süreli aç; bu kayıtlar listede “⌨ kodla” görünür.',
      'Akışı yukarıdaki listeden seç. Önceki derste yarım kalan akışın başında ↺ durur; seçince kaldığın yerden açılır.',
      'Konu bitince “🎮 Etkinlik”e bas. Üç oyun önerisi çıkar (“Kale ile başla” gibi); birine dokununca haftanın paketiyle lobi açılır; soru sayısını lobide “Kaç soru?” satırından değiştirebilirsin. “🏁 Oyunu bitir” yalnız oyunu, “⏹ Dersi bitir” dersi kapatır. Ayar yapmak için aynı panelden Zapoot, Oyunlar ya da Quiz’i seç. Bitince “↩ Derse dön” kaldığın slayta götürür.',
      'Akıştaki etkinlik kartında → tuşu etkinliği başlatır; bitince karta dönülür, sonraki → derse devam eder. “Atla” kartı geçer.',
      'Kare bulmacada kimin hangi kelimeyi bildiği ders bitince oturum sayfasındaki “Kare bulmaca” bölümünde görünür.',
      'Uzun anlatımın arasında D tuşuna ya da “🎮 Etkinlik › Hızlı durak”a bas: tek soru sorulur, sonuçtan sonra aynı slayta dönülür. Kumandada da var. Durakları önceden koymak için akışı düzenlerken “+ Durak ekle”yi kullan.',
      '“⏹ Dersi bitir”e basınca son 2 dakika için çıkış sorusu önerilir. “Sor” dersen telefonlarda iki kısa alan açılır, “Bitir” dersi kapatır. Ders bitince oturum sayfasında ders sonu kartı çıkar; orada işaretlediğin “anlamadım” cevapları sonraki dersin ilk ekranı “Geçen ders”te görünür. İşaretlemezsen hiçbiri perdeye gitmez.',
      '“🧰 Araçlar”da not, tahta, kalem, lazer, puan tablosu ve kumanda karekodu durur. Açık olan araç çubukta renkli görünür, dokununca kapanır.',
      'Telefondan yönetmek için dersi başlatmadan önce Bugün sayfasındaki “📱 Kumandayı bağla” kodunu okut; ders başlayınca kumanda telefonda kendiliğinden açılır. Ders açıksa “🧰 Araçlar”daki karekod da olur; projeksiyon yoksa yoklamayı “telefondan yönet” seçeneğiyle aç.',
      'Ana sayfada dersin “Ders saatleri”ne başlangıç ve bitişi bir kez yaz: ders açılınca bitişe kalan süre perdede ve kumandada kendiliğinden sayar.',
      'Kumandadaki “🔀 Dersler” sekmesi sıradaki dersi başlatır ve şubeler arasında geçirir; bilgisayarda ZAPEDU sayfası açık olsun yeter, perde kendiliğinden değişir.',
      'Kumandada slayta çift dokun: tam ekran olur. Sağa dokun ya da sola kaydır ileri, tersi geri; yeniden çift dokununca kumandaya dönersin.',
      'Öğrenci listede yoksa ders sürerken ekle: kumandada yoklama kartındaki, sahnede “⋯ › Yoklama”daki “➕ Listeye öğrenci ekle”. Girmeyi deneyen numaralar orada hazır durur, yalnız adını yazarsın.',
    ],
  },
  {
    baslik: '🛟 Sorun olursa',
    maddeler: [
      'Öğrenci giremiyor: perdedeki 6 haneli kodu söyle; listede yoksa Sınıf listesi sekmesinden ekle ya da yoklamada “var yaz” de.',
      'Sayfayı yanlışlıkla kapattın ya da internet gitti: ders açık kalır. Ana sayfada “▶ Devam” ile sahneye dönersin.',
      'Dersi yanlışlıkla bitirdin: oturum sayfasından “Dersi yeniden aç”.',
      'Yoklama yanlış alındı: Yoklama haftası kartındaki “İptal et” haftayı sıfırlar, yeniden başlatabilirsin.',
      'Bütün sesleri kapatmak için araç şeridindeki 🔊 düğmesine dokun (yalnız ses açıkken görünür). Sesi açmak ve düzeyi ayarlamak için ⋯ menüsünde “Ses ve oyun ayarları”nı aç.',
      'Akışta bir adımı yanlışlıkla sildiysen alttaki “↶ Geri al” düğmesine bas; adım eski yerine gelir.',
      'Yanlış oyunu başlattıysan 5 saniye içinde çıkan “↶ Geri al” düğmesine bas.',
    ],
  },
  {
    baslik: '🔒 Kişisel veri',
    maddeler: [
      'Derste öğrenci numarası yalnızca yoklama ve ders içi kimlik için kullanılır; konum, fotoğraf ya da cihaz bilgisi alınmaz.',
      'Öğrencinin tekrar kartları (derste sorulan sorular) yalnız kendi telefonunda durur; sen görmezsin, sunucuya yazılmaz.',
      'Ders dışı etkinlikte ad ve numara istenmez; takma adlar ve cevaplar etkinlik bittikten 24 saat sonra silinir.',
    ],
  },
  {
    baslik: '⌨️ Kısayollar (sahne)',
    maddeler: [
      '→ / boşluk / PageDown: sonraki adım   ← / PageUp: önceki adım (sunum kumandası da aynı tuşları gönderir)',
      'D: hızlı durak (haftanın paketinden tek soru, 20 sn; sonra aynı slayta dönülür)',
      'K: kodu gizle/göster   F: tam ekran   P: süreyi duraklat/devam (quiz dahil)',
      'L: lazer işaretçi aç/kapat   S: sade görünüm (yalnız oyun alanı)   ?: bu rehberi aç/kapat   Esc: rehberi kapat',
      'Yazı yazılan bir kutudayken bu tuşlar çalışmaz; oyun lobisinde ve podyumda adım tuşları kapalıdır.',
    ],
  },
]

/** v0.133: üst çubuk sadeleşince yeri değişen düğmeler */
const YERLER: [dugme: string, eski: string, yeni: string][] = [
  ['Zapoot, Oyunlar, Quiz', 'Üst çubukta ayrı düğmeler', '🎮 Etkinlik'],
  ['Oyuna dön (yarım oyun)', 'Üst çubuk', '🎮 Etkinlik, en üstte'],
  ['Not, Tahta, Kalem, Lazer', 'Üst çubukta ayrı düğmeler', '🧰 Araçlar'],
  ['Puan tablosu, Kumanda karekodu', 'Üst çubuk (🏆, 📱)', '🧰 Araçlar'],
  ['Kaldığın yerden devam', 'Geniş ekranda düğme', 'Akış listesinde ↺ işaretli satır'],
  ['Baştan başla', 'Geniş ekranda düğme', 'Akış listesinde “↺ Akışa baştan başla”'],
  ['DERS / ETKİNLİK rozeti', 'Üst çubuğun başı', '⋯ menüsünün ilk satırı'],
  ['Bütün sesleri aç / kapat', 'Üst çubukta hep görünürdü', 'Ses açıkken üst çubukta 🔊; açmak için ⋯ › Ses ve oyun ayarları'],
  ['Yoklamayı aç/kapat, karekod, hâlâ buradayım, kodla yoklama, yoklama listesi', '⋯ menüsünde dağınık', '⋯ › Yoklama'],
  ['Kod, mevcut, sade görünüm, alt şerit, tam ekran', '⋯ menüsünde dağınık', '⋯ › Görünüm'],
  ['Ses, müzik, düzey, kendiliğinden geç, süre, oklar, emoji, ekran görüntüsü', '⋯ menüsünde dağınık', '⋯ › Ses ve oyun ayarları'],
  ['Hızlı prova, rehber, ana sayfa', '⋯ menüsünün altı', '⋯ menüsünün en alt satırı'],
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
        <div className="space-y-1.5" data-denetim="yer-tablosu">
          <h3 className="font-bold text-sm text-indigo-200">🧭 Hangi düğme nereye gitti? (Aralık 2026)</h3>
          <table className="w-full text-left text-sm text-slate-200">
            <thead className="text-xs text-slate-400">
              <tr>
                <th className="py-1 pr-3">Düğme</th>
                <th className="py-1 pr-3">Eski yeri</th>
                <th className="py-1">Yeni yeri</th>
              </tr>
            </thead>
            <tbody>
              {YERLER.map(([dugme, eski, yeni]) => (
                <tr key={dugme} className="border-t border-white/10 align-top">
                  <td className="py-1 pr-3 font-semibold">{dugme}</td>
                  <td className="py-1 pr-3 text-slate-400">{eski}</td>
                  <td className="py-1">{yeni}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
