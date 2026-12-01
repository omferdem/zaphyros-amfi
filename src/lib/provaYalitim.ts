// Canlı provadaki öğrenci telefonu, hocanın tarayıcısında açılan ayrı bir çerçevedir. Aynı adresten açıldığı için hocanın
// oturumunu, ayarlarını ve cihaz kimliğini görmemelidir: bu çerçevede depolama bellekte tutulur ve provayı açan sayfada
// saklanır (çerçeve yenilenince öğrenci aynı kalır, prova kapanınca her şey gider).
// Bu modül main.tsx'te herhangi bir depolama okunmadan önce, ilk içe aktarma olarak yüklenir.

export const PROVA_CERCEVE_ONEKI = 'amfi-prova-'
export const provaCercevesiMi = () => typeof window !== 'undefined' && window.name.startsWith(PROVA_CERCEVE_ONEKI)

/** Öğrenci provada sessiz başlar; düğmeyle açılır */
const ONCEDEN: Record<string, string> = { amfi_ses: '0', amfi_muzik: '0' }

function bellekDeposu(depo: Record<string, string>, on: string): Storage {
  const anahtarlar = () => Object.keys(depo).filter((k) => k.startsWith(on))
  return {
    getItem: (k) => (Object.hasOwn(depo, on + k) ? depo[on + k] : null),
    setItem: (k, v) => {
      depo[on + k] = String(v)
    },
    removeItem: (k) => {
      delete depo[on + k]
    },
    clear: () => anahtarlar().forEach((k) => delete depo[k]),
    key: (i) => anahtarlar()[i]?.slice(on.length) ?? null,
    get length() {
      return anahtarlar().length
    },
  }
}

if (provaCercevesiMi()) {
  let depo: Record<string, string> = {}
  try {
    const ust = window.parent as unknown as { __amfiProvaDepo?: Record<string, string> }
    ust.__amfiProvaDepo ??= {}
    depo = ust.__amfiProvaDepo
  } catch {
    /* üst sayfaya erişilemezse yalnız bu açılış boyunca saklanır */
  }
  const yerel = bellekDeposu(depo, `${window.name}|y|`)
  for (const [k, v] of Object.entries(ONCEDEN)) if (yerel.getItem(k) === null) yerel.setItem(k, v)
  // Telefon doğrudan prova oturumuna açılır (gerçek öğrencinin ders koduyla girmesinin yerine geçer)
  const oturum = window.name.slice(`${PROVA_CERCEVE_ONEKI}ogrenci-`.length)
  if (oturum && yerel.getItem(`amfi_ders_${oturum}`) === null) yerel.setItem(`amfi_ders_${oturum}`, JSON.stringify({ ders: 'Canlı prova' }))
  Object.defineProperty(window, 'localStorage', { configurable: true, get: () => yerel })
  const oturumluk = bellekDeposu(depo, `${window.name}|o|`)
  Object.defineProperty(window, 'sessionStorage', { configurable: true, get: () => oturumluk })
}
