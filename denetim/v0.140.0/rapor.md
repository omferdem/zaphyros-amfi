# v0.140.0 denetim raporu (24 Aralık 2026)

## Koşulanlar
- Birim testleri 500, tip denetimi, derleme, `sql-test` (0098 ve 0099 dahil): geçti.
- Ders günü testinin bütün senaryoları: büyük koşuda 17, 41 ve 50 kaldı; 54'ün güncel hâliyle birlikte yeniden koşuda 77 denetimin hepsi geçti.
  - 41 ve 50: önceki senaryoların dersleri ve açık oturumları ekranda kalıyordu. Test artık her senaryodan sonra kurduğunu siler.
  - 17: birim testleriyle aynı anda, işlemci tam doluyken koştu; tek başına geçti.
- Senaryo 54: sahne kapalıyken kumandadan bitirilen ders de kaldığı adıma döner (canlıdaki 0098 ile).
- Kumanda 11, bitiş metni 12 denetim: geçti. Sahne geçişleri: ilk koşuda "halattan derse dönüş" anında iki sahne sayıldı, ikinci koşuda 16 geçişin hepsi temiz.
- Taşma denetimi 0 bulgu, tam görsel denetim ihlalsiz. Yeni ekranlara gözle bakıldı.
- 0098 ve 0099 canlıda: önce geri alınan deneme (12 oturumda başka fark yok), sonra tetikleyici, gövde ve yetkiler doğrulandı.

## Bilinen
- Oyun sürerken kumandadan bitirilen ders oyunun gizli akışında kalır; ders yeniden açılınca oyun sürsün diye bilerek dokunulmadı.
- Dönüş iki yazmayla yapılır: ders biterken telefon bir an eski soruyu görebilir.

## Yapılmadı
- Gerçek telefon ve gerçek sınıfla denenmedi.
