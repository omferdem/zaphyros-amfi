# ZAPEDU

Üniversite dersleri için canlı ders sistemi. Hoca derse projeksiyondan başlar, öğrenciler QR kodu okutup telefonlarının tarayıcısından katılır. Yoklama, slayt, quiz, tartışma ve oyunlar tek akışta, hocanın kontrolünde ilerler.

**Durum:** Derslerde kullanılıyor. Güncel sürüm ve yapılan değişiklikler `CHANGELOG.md` içinde. Canlı adres: https://zapedu.app/

## Başka hocalar
ZAPEDU ortak bir sistemdir: tek site ve tek Supabase projesi. Başka bir hoca, kurulumun sahibinin gönderdiği davetle e-posta adresiyle katılır; her hocanın dersleri, öğrencileri ve yoklamaları kendisine özel kalır.

## Kendi kopyanı kurmak (isteğe bağlı)
Ayrı ve bağımsız bir kopya isteyen hoca onu kendisi kurabilir; o durumda veriler yalnızca kendi Supabase projesinde durur. Adım adım anlatım: `docs/KURULUM.md`.

## Yerelde çalıştırma
```
npm install
npm run dev
npm test
```

## Masaüstü uygulaması
Windows için kurulabilir bir uygulama da vardır (`masaustu/`): aynı siteyi kendi penceresinde açar, şifreyle girişi hatırlar. Ayrıntı: `docs/MASAUSTU.md`.

## Belgeler
- `CLAUDE.md`: Projede çalışırken uyulacak kurallar ve bağlayıcı kararlar
- `docs/MIMARI.md`: Mimari, veri modeli, yoklama ve gerçek zaman tasarımı
- `docs/YOL-HARITASI.md`: Fazlar ve sürümler
- `docs/PROTOTIP-INCELEME.md`: İlk Gemini prototipinin değerlendirmesi

## Teknoloji
Vite, React, TypeScript, Tailwind, Supabase, GitHub Pages.

© Ömer Faruk Erdem
