import { kavgaHesapla, type KavgaOzeti } from "../lib/kavga";
import { zombiGoster } from "../lib/zombiGoster";
import GirisEkrani, { Katilanlar } from "./GirisEkrani";
import QRCode from "qrcode";
import { TAKIMLAR, takimBilgisi } from "../lib/takim";
import { useEffect, useMemo, useRef, useState } from "react";
import { OYUNLAR, type OyunAnahtari } from "../lib/oyun";
import { GRUPLU_OYUNLAR } from "../lib/oyunAc";
import { ilkAd } from "../lib/oyunMotoru";
import { sesCal } from "../lib/ses";
import { supabase } from "../lib/supabase";
import type { PuanSatiri } from "../lib/tipler";
import Konfeti from "./Konfeti";
import type { HedefDurumu } from "../lib/hedef";
import { atisVerisi } from "../lib/atisVerisi";
import type { AtisTakimi } from "../lib/beceriPuani";
import { useSahne } from "../lib/katmanlar";
import { oyunOzeti, type OyunOzetiSonucu } from "../lib/oyunOzeti";
import { useMuzik } from "../lib/ses";
import { skorKartiOlustur } from "../lib/skorKarti";
import { kartiKaydet } from "../lib/slaytKarti";
import { RozetSeridi } from "./Rozetler";
import UiGorsel, { OyunKapagi, TakimAmblemi } from "./UiGorsel";
import { gorselAdresi } from "./Gorsel";
import { tazeleGonder } from "../lib/tazele";
import { skorBulucu, toplamaGoreSirala, useOyunSkoru } from "../lib/oyunSkoru";
import { finalKanali } from "./TelefonFinali";

const takimliMi = (mod: OyunAnahtari | null) =>
  mod === "halat" || (mod !== null && GRUPLU_OYUNLAR.includes(mod));
const TAKIM_RENKLERI = TAKIMLAR.map((t) => t.yazi);

/** Oyun başlamadan önceki bekleme ekranı: katılanlar, takımlar, dağıtma düğmeleri, 3-2-1 ve kural. */
export function Lobi({
  oturumId,
  mod,
  takimliAyar,
  paketAdi,
  soruSayisi,
  sureDk,
  cevrimici,
  adlar = [],
  kod,
  adres,
  girisAdresi,
  etkinlikMi,
  basla,
  iptal,
  ayarlar,
  soruAdedi,
  duraktaSorulan = 0,
  ornekTakimSayisi,
  quizMi = false,
  bulmacaMi = false,
  cengelMi = false,
}: {
  /** Quiz lobisi: başlık ve kural Zapoot değil quiz anlatır */
  quizMi?: boolean;
  /** Kare ya da çengel bulmaca etkinliğinin lobisi (quizMi ile birlikte gelir) */
  bulmacaMi?: boolean;
  /** Çengel bulmaca lobisi */
  cengelMi?: boolean;
  /** Hızlı prova: sunucu yok; verilirse adlar bu sayıda örnek takıma bölünür */
  ornekTakimSayisi?: number;
  /** Ders dışı etkinlik: oyuncu gelmeden başlamaz, bekleme müziği çalar. Verilmezse karekodlu lobi etkinlik sayılır */
  etkinlikMi?: boolean;
  oturumId: string;
  mod: OyunAnahtari | null;
  /** Verilirse mod'dan bağımsız takımlı olup olmadığını belirler (ejderha gibi her iki biçimde oynanan oyunlar) */
  takimliAyar?: boolean;
  paketAdi: string;
  soruSayisi: number;
  sureDk: number | null;
  cevrimici: number;
  /** Yoklamadan gelen katılımcı adları (bireysel modda balonlarda görünür) */
  adlar?: string[];
  /** Katılım kodu ve adresi (lobide büyük gösterilir) */
  kod?: string | null;
  adres?: string;
  /** Karekod için giriş adresi (yoklama yazmaz) */
  girisAdresi?: string;
  basla: () => Promise<void>;
  iptal: () => void;
  /** Oyuna özgü lobi ayarları (düğmelerin üstünde) */
  ayarlar?: React.ReactNode;
  /** Verilirse soru sayısı lobide değiştirilir; değişirken Başlat beklemededir */
  /** Seçili sorulardan kaçı durakta da var (yalnız bilgi; çıkarılmaz) */
  duraktaSorulan?: number;
  soruAdedi?: { havuz: number; mesgul: boolean; sec: (adet: number) => void };
}) {
  const katman = useSahne("lobi");
  const takimli = takimliAyar ?? takimliMi(mod);
  const [takimlar, setTakimlar] = useState<
    { takim: number; adlar: string[] }[]
  >([]);
  const [takimSayisi, setTakimSayisi] = useState(0);
  const [sayim, setSayim] = useState<number | null>(null);
  const [girisQr, setGirisQr] = useState<string | null>(null);
  useEffect(() => {
    if (!girisAdresi) return;
    let iptal = false;
    QRCode.toDataURL(girisAdresi, {
      margin: 1,
      width: 800,
      errorCorrectionLevel: "M",
    }).then((r) => !iptal && setGirisQr(r));
    return () => {
      iptal = true;
    };
  }, [girisAdresi]);
  const baslayabilirRef = useRef(false);
  // Etkinlikte Başlat'a basılana kadar ısınma müziği çalar (⋯ menüsündeki müzik ayarı ya da 🔊 ile kapatılır)
  useMuzik((etkinlikMi ?? !!girisAdresi) && sayim === null, undefined, "lobi");
  const baslaRef = useRef(basla);
  baslaRef.current = basla;

  /** Prova lobisi: katılanlar sırayla ya da karıştırılarak örnek takımlara dağıtılır */
  const [ornekKaristir, setOrnekKaristir] = useState(0);
  const ornekTakimlar = useMemo(() => {
    if (!ornekTakimSayisi) return null;
    const sira = adlar.map((ad, i) => ({
      ad,
      k: ornekKaristir
        ? Math.sin((i + 1) * 12.9898 + ornekKaristir * 78.233)
        : i,
    }));
    if (ornekKaristir) sira.sort((a, b) => a.k - b.k);
    return Array.from({ length: ornekTakimSayisi }, (_, t) => ({
      takim: t + 1,
      adlar: sira.filter((_, i) => i % ornekTakimSayisi === t).map((x) => x.ad),
    }));
  }, [ornekTakimSayisi, adlar, ornekKaristir]);

  async function yukle() {
    if (ornekTakimSayisi) return;
    const [l, g] = await Promise.all([
      supabase.rpc("takim_listesi", { p_session: oturumId, p_anahtar: null }),
      supabase.rpc("takim_goster", { p_session: oturumId, p_anahtar: null }),
    ]);
    const liste =
      (l.data as { takimlar?: { takim: number; adlar: string[] }[] } | null)
        ?.takimlar ?? [];
    setTakimlar(liste);
    setTakimSayisi((g.data as { sayi?: number } | null)?.sayi ?? 0);
  }
  useEffect(() => {
    if (!takimli) return;
    void yukle();
    const t = setInterval(() => void yukle(), 3000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [takimli, oturumId]);

  useEffect(() => {
    if (sayim === null) return;
    if (sayim === 0) {
      void baslaRef.current();
      return;
    }
    sesCal("tik");
    const t = setTimeout(() => setSayim(sayim - 1), 1000);
    return () => clearTimeout(t);
  }, [sayim]);

  // Klavye: boşluk tuşu ▶ Başlat gibi çalışır
  useEffect(() => {
    if (sayim !== null) return;
    const tus = (e: KeyboardEvent) => {
      if (
        e.code !== "Space" ||
        (e.target instanceof HTMLElement &&
          /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName))
      )
        return;
      e.preventDefault();
      if (!baslayabilirRef.current) return;
      setSayim(5);
    };
    window.addEventListener("keydown", tus);
    return () => window.removeEventListener("keydown", tus);
  }, [sayim]);

  async function dagit(yontem: "dengele" | "rastgele") {
    if (ornekTakimSayisi) {
      setOrnekKaristir(yontem === "rastgele" ? (Date.now() % 997) + 1 : 0);
      return;
    }
    await supabase.rpc("takim_dagit", {
      p_session: oturumId,
      p_anahtar: null,
      p_yontem: yontem,
    });
    tazeleGonder(oturumId, "sinif");
    await yukle();
  }

  // Geri sayımda tek cümlelik kural: öğrenci ne yapacağını bilsin
  const kuralCumlesi = mod
    ? OYUNLAR[mod].kural
    : bulmacaMi
      ? "İpucu perdede çıkar, kelimeyi telefonundan yaz. Bilenler çoğaldıkça harfler açılır."
    : quizMi
      ? "Telefonundan cevap ver; süre dolunca sonuçlar açıklanır."
      : "Telefonundan cevap ver; ne kadar hızlı ve doğru bilirsen o kadar çok puan alırsın.";
  const gorunenTakimlar = ornekTakimlar ?? takimlar;
  const takimSutunlari = Array.from(
    { length: ornekTakimlar ? ornekTakimlar.length : takimSayisi },
    (_, i) => ({
      takim: i + 1,
      adlar: gorunenTakimlar.find((t) => t.takim === i + 1)?.adlar ?? [],
    }),
  );
  const toplamUye = gorunenTakimlar.reduce((a, t) => a + t.adlar.length, 0);
  // Derste de etkinlikte de lobide karekod ve kod görünür: yoklamasız derste öğrenci ancak buradan katılır
  const etkinlik = etkinlikMi ?? !!girisAdresi;
  // Etkinlikte yalnız takma adını yazmış olanlar katılımcıdır: sayfayı açıp henüz ad yazmayan sayılmaz
  const katilanSayisi = etkinlik
    ? adlar.length
    : Math.max(cevrimici, adlar.length);
  // Etkinlikte oyun, oyuncu gelmeden başlamaz
  const baslayabilir = (!etkinlik || katilanSayisi > 0) && !soruAdedi?.mesgul;
  baslayabilirRef.current = baslayabilir;
  // takim_listesi adları sunucuda kısaltılmış olabilir; takma adlar etkinlikte olduğu gibi döner
  const takimdakiler = new Set(gorunenTakimlar.flatMap((t) => t.adlar));
  const takimsizlar = adlar.filter((ad) => !takimdakiler.has(ad));
  const takimKatilim = takimli ? (
    <div
      className="grid gap-3 w-full max-w-5xl shrink-0"
      style={{
        // Dört ve daha çok takım iki sıraya (üç sütun) dizilir: dar sütunda adlar kesilmesin
        gridTemplateColumns: `repeat(${Math.max(1, Math.min(takimSutunlari.length, 3))}, minmax(0, 1fr))`,
      }}
    >
      {takimSutunlari.map((t) => (
        <div
          key={t.takim}
          className={`glass-panel p-3 ${takimSutunlari.length > 3 ? "min-h-24" : "min-h-40"}`}
        >
          <p
            className={`font-display font-extrabold ${takimSutunlari.length > 3 ? "text-base flex flex-wrap items-center gap-x-1.5" : "text-lg"} ${TAKIM_RENKLERI[(t.takim - 1) % TAKIM_RENKLERI.length]}`}
          >
            <TakimAmblemi
              no={t.takim}
              boyut={takimSutunlari.length > 3 ? 24 : 32}
            />{" "}
            {takimBilgisi(t.takim).ad}{" "}
            <span className="text-slate-400 text-sm">({t.adlar.length})</span>
          </p>
          {takimSutunlari.length > 3 ? (
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs max-h-14 overflow-hidden">
              {t.adlar.slice(0, 8).map((a, i) => (
                <li key={i} className="truncate max-w-[8rem]">
                  {a}
                </li>
              ))}
              {t.adlar.length > 8 && (
                <li className="text-slate-400">+{t.adlar.length - 8}</li>
              )}
            </ul>
          ) : (
            <ul className="mt-2 space-y-1 text-sm max-h-48 overflow-hidden">
              {t.adlar.slice(0, 12).map((a, i) => (
                <li key={i} className="truncate">
                  {a}
                </li>
              ))}
              {t.adlar.length > 12 && (
                <li className="text-slate-400">
                  +{t.adlar.length - 12} kişi daha
                </li>
              )}
            </ul>
          )}
        </div>
      ))}
    </div>
  ) : (
    <div className="flex flex-wrap justify-center gap-3 max-w-4xl">
      {adlar.slice(0, 80).map((ad, i) => (
        <span
          key={`ad-${i}`}
          className="flex flex-col items-center gap-1 w-20 animate-breathe"
          style={{ animationDelay: `${(i % 7) * 120}ms` }}
        >
          <span className="w-12 h-12 rounded-full bg-linear-to-br from-ze-pink to-ze-purple flex items-center justify-center text-xl font-bold">
            {(ad.trim()[0] ?? "?").toLocaleUpperCase("tr")}
          </span>
          <span className="text-xs truncate w-full text-center text-slate-200">
            {ilkAd(ad)}
          </span>
        </span>
      ))}
      {Array.from(
        {
          length: Math.max(
            0,
            Math.min(cevrimici - adlar.length, 80 - adlar.length),
          ),
        },
        (_, i) => (
          <span
            key={`anon-${i}`}
            className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-xl animate-breathe"
            style={{ animationDelay: `${(i % 7) * 120}ms` }}
            title="Adı henüz görünmeyen katılımcı"
          >
            🙂
          </span>
        ),
      )}
      {cevrimici === 0 && adlar.length === 0 && (
        <p className="text-slate-400">
          Öğrenciler telefonundan katıldıkça burada görünür.
        </p>
      )}
    </div>
  );

  return (
    <div
      {...katman}
      className="perde-alan z-50 bg-slate-950 flex flex-col items-center justify-center-safe p-4 gap-4 overflow-y-auto"
      style={{
        backgroundImage: `linear-gradient(rgba(2,6,23,0.6), rgba(2,6,23,0.76)), url("${gorselAdresi("ui-arka-lobi.webp")}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {sayim !== null ? (
        <div className="text-center space-y-6 max-w-2xl">
          <p
            key={sayim}
            className="font-display font-extrabold text-[12rem] leading-none text-ze-yellow animate-pop"
          >
            {sayim > 0 ? sayim : "🚀"}
          </p>
          <p className="text-3xl text-slate-100 font-bold" data-denetim="kural">
            {kuralCumlesi}
          </p>
        </div>
      ) : (
        <>
          <div className="text-center space-y-1">
            <h2 className="font-display font-extrabold text-4xl flex items-center justify-center gap-3">
              {mod ? (
                <OyunKapagi oyun={mod} boyut={56} />
              ) : bulmacaMi ? (
                <span className="text-5xl leading-none" aria-hidden>{cengelMi ? '🗂️' : '🧩'}</span>
              ) : quizMi ? (
                <UiGorsel ad="quiz" boyut={56} />
              ) : (
                <UiGorsel ad="oyunlar" boyut={56} />
              )}
              {mod ? OYUNLAR[mod].ad : cengelMi ? "Çengel bulmaca" : bulmacaMi ? "Kare bulmaca" : quizMi ? "Quiz" : "Zapoot"}
            </h2>
            <p className="text-slate-300">
              {paketAdi} · {sureDk ? `${sureDk} dakika` : `${soruSayisi} ${bulmacaMi ? "kelime" : "soru"}`}
            </p>
            <p className="text-lg font-bold text-ze-lime">
              {takimli
                ? `${etkinlik ? `${katilanSayisi} kişi hazır · ` : ""}${toplamUye} kişi takımını seçti`
                : etkinlik
                  ? `${katilanSayisi} kişi hazır`
                  : `${katilanSayisi} öğrenci katıldı`}
            </p>
          </div>
          {takimli &&
            (() => {
              const n = takimSutunlari.map((t) => t.adlar.length);
              return n.length > 1 && Math.max(...n) - Math.min(...n) >= 2 ? (
                <p
                  className="text-center text-sm text-amber-200"
                  data-denetim="takim-fark"
                >
                  Takım sayıları farklı ({n.join(" / ")}). Puan üye başı
                  ortalamayla hesaplandığı için kalabalık takım avantajlı olmaz;
                  isterseniz "Takımları dengele" ile eşitleyin.
                </p>
              ) : null;
            })()}
          {girisAdresi ? (
            <GirisEkrani
              className={`max-w-6xl max-md:flex-none ${takimli ? "md:max-h-[68vh] flex-none" : "md:max-h-[62vh]"}`}
              sol={
                <div
                  className="flex flex-col items-center gap-3"
                  data-denetim="lobi-kod"
                >
                  {girisQr && (
                    <img
                      src={girisQr}
                      alt="Giriş karekodu"
                      className="rounded-2xl bg-white p-2 [image-rendering:pixelated]"
                      style={{
                        width: `min(${takimli ? 28 : 40}vh, 60vw, 420px)`,
                        height: `min(${takimli ? 28 : 40}vh, 60vw, 420px)`,
                      }}
                    />
                  )}
                  <p className="text-xl font-bold text-center">
                    <span className="text-slate-300">Katıl: </span>
                    <b className="font-mono text-sari tracking-widest text-4xl">
                      {kod}
                    </b>
                  </p>
                  {adres && (
                    <p className="text-cyan-200 font-mono text-lg">{adres}</p>
                  )}
                </div>
              }
              sag={
                takimli ? (
                  <>
                    {takimKatilim}
                    {/* Takım oyununda da herkes adını perdede görür: henüz takım seçmeyenler altta listelenir */}
                    {takimsizlar.length > 0 && (
                      <div data-denetim="takimsizlar" className="shrink-0">
                        <p className="text-sm font-mono uppercase tracking-widest text-emerald-300 mb-2">
                          Takım seçmedi ({takimsizlar.length})
                        </p>
                        <ul className="flex flex-wrap gap-2 max-h-28 overflow-hidden">
                          {takimsizlar.slice(0, 60).map((ad) => (
                            <li
                              key={ad}
                              className="rounded-full px-3 py-1 text-sm font-semibold bg-white/10 text-slate-200"
                            >
                              {ad}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                ) : etkinlik ? (
                  <Katilanlar
                    baslik="Katılanlar"
                    simgeli
                    sayi={katilanSayisi}
                    adlar={adlar}
                  />
                ) : (
                  // Derste yoklama alınmadıysa katılanlar yüzleri ve takma adlarıyla görünür
                  <Katilanlar
                    baslik="Katılanlar"
                    simgeli
                    sayi={katilanSayisi}
                    adlar={adlar}
                  />
                )
              }
            />
          ) : (
            takimKatilim
          )}
          {/* Ayarlar ve düğmeler altta sabit durur: oyuncu listesi uzasa da ▶ Başlat ekrandan taşmaz */}
          <div
            className="sticky bottom-0 z-10 w-full flex flex-col items-center gap-3 rounded-2xl bg-slate-950/85 backdrop-blur py-3 shrink-0"
            data-denetim="lobi-dugmeleri"
          >
            {ayarlar}
            <div className="flex flex-wrap items-center justify-center gap-3">
              {soruAdedi && soruAdedi.havuz > 10 && (
                <div
                  className="flex flex-wrap items-center justify-center gap-2 mr-3"
                  role="group"
                  aria-label="Soru sayısı"
                  data-denetim="lobi-adet"
                >
                  <span className="text-sm font-bold text-slate-300">
                    Kaç soru?
                  </span>
                  {[
                    ...[10, 20, 30, 40].filter((n) => n < soruAdedi.havuz),
                    soruAdedi.havuz,
                  ].map((n) => (
                    <button
                      key={n}
                      aria-pressed={soruSayisi === n}
                      disabled={soruAdedi.mesgul}
                      onClick={() => soruAdedi.sec(n)}
                      className={`rounded-full border px-4 py-1.5 ${soruSayisi === n ? "border-emerald-300 bg-emerald-500/25 font-bold" : "border-white/15 bg-white/5"}`}
                    >
                      {n === soruAdedi.havuz ? `Hepsi (${n})` : n}
                    </button>
                  ))}
                </div>
              )}
              {duraktaSorulan > 0 && (
                <span
                  className="text-sm text-amber-200"
                  data-denetim="lobi-durak"
                >
                  {duraktaSorulan} soru durakta kullanıldı
                </span>
              )}
              {takimli && (
                <>
                  <button
                    className="ikincil-buton"
                    onClick={() => void dagit("dengele")}
                  >
                    ⚖ Takımları dengele
                  </button>
                  <button
                    className="ikincil-buton"
                    onClick={() => void dagit("rastgele")}
                  >
                    🎲 Rastgele dağıt
                  </button>
                </>
              )}
              <button
                className="parlak-buton rounded-2xl px-8 py-3 font-display font-extrabold text-xl disabled:opacity-50"
                disabled={!baslayabilir}
                onClick={() => setSayim(5)}
              >
                {baslayabilir
                  ? "▶ Başlat"
                  : soruAdedi?.mesgul
                    ? "⏳ Sorular hazırlanıyor"
                    : "⏳ İlk oyuncu bekleniyor"}
              </button>
              <button className="ikincil-buton" onClick={iptal}>
                Vazgeç
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

interface TakimSatiri {
  takim: number;
  puan: number;
  ortalama: number;
  sira: number;
}

/** Oyun sonu özeti (yalnız hoca perdesinde): doğru oranı ve en çok gelişen. Cevaplar gelişim raporunda zaten saklanır. */
function OyunOzetKarti({ oturumId }: { oturumId: string }) {
  const [o, setO] = useState<OyunOzetiSonucu | null>(null);
  useEffect(() => {
    void zombiGoster(oturumId, null).then(({ data }) => {
      const l = (data as { oyuncular?: Parameters<typeof oyunOzeti>[0] } | null)
        ?.oyuncular;
      if (l) setO(oyunOzeti(l));
    });
  }, [oturumId]);
  if (!o) return null;
  return (
    <div
      className="glass-panel max-w-2xl mx-auto p-4 grid grid-cols-2 gap-3 text-center"
      data-denetim="ozet"
    >
      <p>
        <b className="block text-3xl font-display">%{o.dogruOrani}</b>
        <span className="text-xs text-slate-300">
          sınıfın doğru oranı ({o.oyuncu} kişi)
        </span>
      </p>
      <p>
        <b className="block text-2xl font-display truncate">
          {o.gelisen ? o.gelisen.ad : "-"}
        </b>
        <span className="text-xs text-slate-300">
          {o.gelisen
            ? `en çok gelişen: %${o.gelisen.once} → %${o.gelisen.sonra}`
            : "en çok gelişen için en az 4 soru gerekir"}
        </span>
      </p>
    </div>
  );
}

/** Finalde ilk açılışta görünen satır sayısı; gerisi "Tümünü göster" ile */
const ILK_SIRA = 10;

function SiraListesi({
  baslik,
  satirlar,
  hepsi,
  ad,
}: {
  baslik: string;
  satirlar: { sira?: number; ad: string; puan: string; ek: string }[];
  hepsi: boolean;
  ad: "soru" | "toplam";
}) {
  return (
    <section className="space-y-1 text-left min-w-0" data-final-liste={ad}>
      <h3
        className={`text-center font-display font-extrabold text-lg ${ad === "toplam" ? "text-cyan-200" : "text-amber-200"}`}
      >
        {baslik}
      </h3>
      <ol className="space-y-1">
        {(hepsi ? satirlar : satirlar.slice(0, ILK_SIRA)).map((p, i) => (
          <li
            key={i}
            className="glass-panel px-3 py-1 flex items-baseline gap-2 text-sm"
            data-final-satir
          >
            <span className="w-7 shrink-0 text-right text-slate-400">
              {p.sira ?? i + 1}.
            </span>
            <span className="min-w-0 flex-1 truncate font-semibold">
              {p.ad}
            </span>
            <span className="font-mono text-xs text-slate-400 shrink-0">
              {p.ek}
            </span>
            <span
              className={`font-mono font-extrabold w-14 shrink-0 text-right ${ad === "toplam" ? "text-cyan-200" : "text-amber-200"}`}
            >
              {p.puan}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Final töreni: 3. sonra 2. sonra 1. davul sesiyle ve konfetiyle; altta ilk on (beceri oyununda iki ayrı sıralama). Takım modunda önce kazanan takım. */
export function Final({
  oturumId,
  takimli,
  beceri = null,
  kavga = false,
  paylasim,
  kapat,
}: {
  oturumId: string;
  takimli: boolean;
  /** Mahalle Kapışması: takım sıralaması kalan cana göre */ kavga?: boolean;
  /** Atışlı oyunlar: nişancı ödülü verilir, takım puanı üye başı yetenek + soru */ beceri?:
    "hedef" | "nisan" | null;
  /** Ders dışı etkinlikte paylaşılabilir skor görselinin başlığı */ paylasim?: string;
  kapat: () => void;
}) {
  // Final açıkken zafer müziği çalar (alttaki oyunun müziği örtülü olduğu için susar)
  useMuzik(true, undefined, "final");
  const finalKatmani = useSahne("final");
  const [puanlar, setPuanlar] = useState<PuanSatiri[] | null>(null);
  const [takimlar, setTakimlar] = useState<TakimSatiri[]>([]);
  const [asama, setAsama] = useState(0);
  const [hepsi, setHepsi] = useState(false);
  // Podyumdan önce 2 saniyelik gerilim anı
  const [gerilim, setGerilim] = useState(true);
  // Soru puanı puan_tablosu'ndan, beceri puanı süren oyun sahnesinden gelir
  const skor = useOyunSkoru();
  const skorBul = skorBulucu(skor);
  const yetenekli = !!skor?.kisiler;

  useEffect(() => {
    void supabase
      .rpc("puan_tablosu", { p_session: oturumId, p_limit: 200 })
      .then(({ data }) => setPuanlar((data as PuanSatiri[] | null) ?? []));
    if (beceri) {
      if (takimli)
        void atisVerisi<HedefDurumu>(beceri, oturumId, null, 0).then((h) => {
          setTakimlar(
            (h?.takimlar as AtisTakimi[] | undefined)?.map((t) => ({
              takim: t.takim,
              puan: t.puan,
              ortalama: t.puan,
              sira: t.sira,
            })) ?? [],
          );
        });
    } else if (kavga) {
      void supabase
        .rpc("kavga_goster", { p_session: oturumId })
        .then(({ data }) => {
          const v = data as (KavgaOzeti & { hata?: string }) | null;
          if (v?.sorular)
            setTakimlar(
              kavgaHesapla(v).siralama.map((d, i) => ({
                takim: d.takim,
                puan: d.can,
                ortalama: d.can,
                sira: i + 1,
              })),
            );
        });
    } else if (takimli) {
      void supabase
        .rpc("takim_goster", { p_session: oturumId, p_anahtar: null })
        .then(({ data }) => {
          const t = (
            (data as { takimlar?: TakimSatiri[] } | null)?.takimlar ?? []
          )
            .slice()
            .sort((a, b) => a.sira - b.sira);
          setTakimlar(t);
        });
    }
  }, [oturumId, takimli, beceri, kavga]);

  useEffect(() => {
    if (!puanlar) return;
    const zamanlar = [2900, 4800, 6800, 9000];
    const perde = setTimeout(() => setGerilim(false), 2000);
    sesCal("baslat");
    const t = zamanlar.map((ms, i) =>
      setTimeout(() => {
        setAsama(i + 1);
        sesCal(i < 2 ? "alkis" : i === 2 ? "zafer" : "baslat");
      }, ms),
    );
    return () => [perde, ...t].forEach(clearTimeout);
  }, [puanlar]);

  // Podyum yetenek + soru toplamına göredir (beceri aşaması olmayan oyunda soru puanıdır)
  const liste = puanlar
    ? toplamaGoreSirala(puanlar, skor, (p) => p.puan)
    : null;
  // En yüksek beceri puanı: atışlı oyunlarda nişancı ödülü
  const nisanci = beceri
    ? [...(skor?.kisiler ?? [])].sort((a, b) => b.deger - a.deger)[0]
    : undefined;
  // Telefonlar da aynı sırayı görsün: yalnız oyuncu anahtarı, sıra ve toplam yayınlanır (ad gitmez)
  const telefonSirasi =
    yetenekli && liste
      ? JSON.stringify(
          liste.filter((p) => p.k).map((p) => [p.k, p.sira, String(p.toplam)]),
        )
      : "";
  useEffect(() => {
    if (!telefonSirasi) return;
    const kanal = supabase.channel(finalKanali(oturumId), {
      config: { broadcast: { self: false } },
    });
    const gonder = () =>
      void kanal
        .httpSend("sira", {
          baslik: "Yetenek + Soru",
          liste: JSON.parse(telefonSirasi),
        })
        .catch(() => {});
    // Telefon "final" haberinden sonra kendi sonucunu sorarken ilk gönderim kaçabilir: bir kez daha yollanır
    gonder();
    const t = setTimeout(gonder, 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [telefonSirasi, oturumId]);
  // Takım oyunlarında takımlar da oyundaki durumlarına göre sıralanır (kapışma ve atış kendi sırasıyla gelir)
  const oyunTakimi =
    !kavga && !beceri && skor?.takimlar?.length
      ? new Map(skor.takimlar.map((t) => [t.takim, t]))
      : null;
  const oyunOlcusu = (no: number) => oyunTakimi?.get(no)?.deger ?? 0;
  const takimListe = oyunTakimi
    ? [...takimlar]
        .sort(
          (a, b) =>
            oyunOlcusu(b.takim) - oyunOlcusu(a.takim) ||
            b.ortalama - a.ortalama,
        )
        .map((t, _, hepsi) => ({
          ...t,
          sira:
            hepsi.findIndex(
              (u) =>
                oyunOlcusu(u.takim) === oyunOlcusu(t.takim) &&
                u.ortalama === t.ortalama,
            ) + 1,
        }))
    : takimlar;
  const takimYazisi = (t: TakimSatiri) => {
    if (kavga) return `can ${t.ortalama}`;
    if (beceri) return `üye başı yetenek + soru ${t.ortalama}`;
    const o = oyunTakimi?.get(t.takim);
    return o && skor
      ? `${skor.baslik.toLocaleLowerCase("tr")} ${o.yazi} · soru ort. ${t.ortalama}`
      : `üye başı ${t.ortalama}`;
  };
  const ilk3 = liste?.slice(0, 3) ?? [];
  const duzen = [
    {
      p: ilk3[2],
      yer: 3,
      ac: asama >= 1,
      yukseklik: "h-20",
      renk: "from-orange-400 to-amber-700",
      madalya: "madalya-bronz" as const,
    },
    {
      p: ilk3[1],
      yer: 2,
      ac: asama >= 2,
      yukseklik: "h-32",
      renk: "from-slate-300 to-slate-500",
      madalya: "madalya-gumus" as const,
    },
    {
      p: ilk3[0],
      yer: 1,
      ac: asama >= 3,
      yukseklik: "h-44",
      renk: "from-amber-300 to-orange-500",
      madalya: "madalya-altin" as const,
    },
  ];
  const sirali = [duzen[1], duzen[2], duzen[0]];
  const kazananTakim = takimListe[0];
  // Eşit sırada birden çok takım varsa tek bir kazanan yazılmaz
  const berabere = takimListe.filter((t) => t.sira === 1);
  // Puan alan yoksa (cevap gelmediyse ya da hepsi yanlışsa) kazanan yazılmaz
  const puanVar = !!puanlar?.some((p) => p.puan > 0);
  // Takımların hiçbiri puan almadıysa (ör. oyuncular takımsız kaldıysa) kazanan ya da beraberlik yazılmaz
  const takimPuaniVar = puanVar && (kavga || (kazananTakim?.ortalama ?? 0) > 0);

  return (
    <div
      {...finalKatmani}
      className="fixed inset-0 z-[62] bg-slate-950/95 backdrop-blur overflow-y-auto p-6 pt-20 [@media(max-height:800px)]:pt-14"
    >
      {asama >= 3 && <Konfeti adet={90} />}
      {gerilim && (!puanlar || puanlar.some((p) => p.puan > 0)) && (
        <div
          className="fixed inset-0 z-10 grid place-items-center bg-slate-950"
          data-final-gerilim
          role="status"
        >
          <p className="final-gerilim font-display font-extrabold text-5xl sm:text-7xl text-center">
            🥁 Ve kazanan…
          </p>
        </div>
      )}
      <div className="mx-auto max-w-4xl space-y-6 [@media(max-height:800px)]:space-y-3 text-center">
        <h2 className="font-display font-extrabold text-5xl flex items-center justify-center gap-3">
          <UiGorsel ad="kupa" boyut={72} /> Final
        </h2>
        {nisanci && nisanci.deger > 0 && asama >= 3 && (
          <p className="text-3xl font-display font-extrabold text-ze-cyan animate-pop">
            🎯 Nişancı ödülü: {nisanci.ad}
          </p>
        )}
        {puanlar && puanlar.length > 0 && !puanVar && (
          <p className="text-xl font-bold text-slate-300">
            Bu turda doğru cevap gelmedi.
          </p>
        )}
        {kavga && puanVar && ilk3[0] && asama >= 3 && (
          <p className="text-3xl font-display font-extrabold text-ze-cyan animate-pop">
            🥋 Mahalle Kahramanı: {ilk3[0].ad}
          </p>
        )}
        {takimli && takimPuaniVar && berabere.length > 1 && (
          <p className="text-2xl font-bold text-ze-yellow animate-pop">
            Berabere: {berabere.map((t) => takimBilgisi(t.takim).ad).join(", ")}{" "}
            · {takimYazisi(berabere[0])}
          </p>
        )}
        {takimli && kazananTakim && takimPuaniVar && berabere.length <= 1 && (
          <p className="text-2xl font-bold text-ze-yellow animate-pop">
            Kazanan takım: <TakimAmblemi no={kazananTakim.takim} boyut={40} />{" "}
            {takimBilgisi(kazananTakim.takim).ad} · {takimYazisi(kazananTakim)}
          </p>
        )}
        {takimli && takimPuaniVar && takimlar.length > 1 && asama >= 3 && (
          <div
            className="relative mx-auto w-56 h-56"
            data-denetim="takim-podyumu"
          >
            <UiGorsel ad="podyum" boyut={224} />
            {/* Görseldeki basamakların üstü: ortada birinci, solda ikinci, sağda üçüncü */}
            {takimListe.slice(0, 3).map((t, i) => (
              <span
                key={t.takim}
                className="absolute -translate-x-1/2"
                style={{
                  left: ["50%", "19%", "81%"][i],
                  top: ["30%", "42%", "47%"][i],
                }}
              >
                <TakimAmblemi
                  no={t.takim}
                  boyut={[56, 46, 40][i]}
                  alt={`${i + 1}. ${takimBilgisi(t.takim).ad}`}
                />
              </span>
            ))}
          </div>
        )}
        {!puanlar && <p className="text-slate-400">Sonuçlar hazırlanıyor…</p>}
        {puanlar && puanlar.length === 0 && (
          <div className="space-y-2">
            <UiGorsel
              ad="maskot-dusunuyor"
              boyut={128}
              className="mx-auto !block"
            />
            <p className="text-slate-300">Bu turda cevap gelmedi.</p>
          </div>
        )}
        {puanlar && puanlar.length > 0 && (
          <div className="grid grid-cols-3 items-end gap-3 pt-4">
            {sirali.map((d) =>
              d.p ? (
                <div
                  key={d.yer}
                  className={`text-center transition-all duration-700 ${d.ac ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
                >
                  <p className="flex justify-center">
                    <UiGorsel ad={d.madalya} boyut={72} />
                  </p>
                  <p className="font-display font-extrabold text-2xl truncate px-1">
                    {d.p.ad}
                  </p>
                  {yetenekli && (
                    <p
                      className="font-mono font-extrabold text-xl text-cyan-200"
                      data-toplam-puan
                    >
                      {d.p.toplam} puan
                    </p>
                  )}
                  <p className="font-mono text-slate-300 mb-2">
                    soru {d.p.puan} · {d.p.dogru} doğru
                  </p>
                  <div
                    className={`${d.yukseklik} [@media(max-height:800px)]:[zoom:0.6] rounded-t-2xl bg-linear-to-b ${d.renk} shadow-lg`}
                  />
                </div>
              ) : (
                <div key={d.yer} />
              ),
            )}
          </div>
        )}
        {takimli && takimlar.length > 0 && asama >= 4 && (
          <ul className="space-y-1 text-left max-w-md mx-auto">
            {takimListe.map((t) => (
              <li
                key={t.takim}
                className="glass-panel px-4 py-2 flex justify-between"
              >
                <span className="font-bold">
                  {t.sira}. <TakimAmblemi no={t.takim} boyut={26} />{" "}
                  {takimBilgisi(t.takim).ad}
                </span>
                <span className="font-mono">{takimYazisi(t)}</span>
              </li>
            ))}
          </ul>
        )}
        {puanlar && puanlar.length > 0 && asama >= 4 && (
          <div
            className={
              yetenekli ? "grid gap-4 md:grid-cols-2" : "max-w-md mx-auto"
            }
          >
            <SiraListesi
              ad="soru"
              baslik="Soru sıralaması"
              hepsi={hepsi}
              satirlar={puanlar.map((p) => ({
                sira: p.sira,
                ad: p.ad,
                puan: String(p.puan),
                ek: `${p.dogru} doğru${p.seri && p.seri >= 3 ? ` · 🔥${p.seri}` : ""}`,
              }))}
            />
            {yetenekli && (
              <SiraListesi
                ad="toplam"
                baslik="Yetenek + Soru sıralaması"
                hepsi={hepsi}
                satirlar={liste!.map((p) => ({
                  sira: p.sira,
                  ad: p.ad,
                  puan: String(p.toplam),
                  ek: `${p.puan} + ${skorBul(p)?.deger ?? 0}`,
                }))}
              />
            )}
          </div>
        )}
        {asama >= 4 && <OyunOzetKarti oturumId={oturumId} />}
        {asama >= 4 && <RozetSeridi oturum={oturumId} hesapla />}
        {paylasim && asama >= 4 && puanlar && puanlar.length > 0 && (
          <button
            className="ikincil-buton"
            onClick={async () => {
              const blob = await skorKartiOlustur(
                paylasim,
                (liste ?? []).map((p) => ({
                  sira: p.sira,
                  ad: p.ad,
                  puan: p.toplam,
                })),
              );
              if (blob) await kartiKaydet(blob, "zapedu-skor.png");
            }}
          >
            🖼️ Skor tablosunu görsel olarak kaydet
          </button>
        )}
        {/* Liste uzasa da düğmeler ekranın altında kalır */}
        <div className="sticky -bottom-6 flex flex-wrap items-center justify-center gap-3 pt-2 pb-4 bg-slate-950">
          {puanlar && puanlar.length > ILK_SIRA && asama >= 4 && (
            <button
              className="ikincil-buton"
              onClick={() => setHepsi((h) => !h)}
            >
              {hepsi
                ? `İlk ${ILK_SIRA}`
                : `Tümünü göster (${puanlar.length} kişi)`}
            </button>
          )}
          <button
            className="parlak-buton rounded-2xl px-8 py-3 font-display font-extrabold"
            onClick={kapat}
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
}

export { takimliMi };
