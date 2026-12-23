// Oturuma yazılan iki oyun ayarı (telefonda ekran görüntüsü düğmesi, toplu soru süresi) her derste baştan ayarlanmasın diye bu
// bilgisayarda da saklanır; yeni bir ders perdede ilk açıldığında bir kez uygulanır. Ses, müzik, düzey, emoji, kendiliğinden
// geçiş ve ok süresi zaten kendi anahtarlarıyla saklanıyordu.
import { oku, sakla } from './cihaz'

const ANAHTAR = 'amfi_ders_tercihi'
const UYGULANDI = 'amfi_ders_tercihi_uygulandi'

export interface DersTercihi {
  ekranGoruntusu?: boolean
  /** Toplu soru süresi (sn); null: soruların kendi süresi */
  sure?: number | null
}

export function tercihCoz(ham: string | null): DersTercihi {
  try {
    const v = JSON.parse(ham ?? '{}') as DersTercihi | null
    if (!v || typeof v !== 'object') return {}
    return {
      ...(typeof v.ekranGoruntusu === 'boolean' ? { ekranGoruntusu: v.ekranGoruntusu } : {}),
      ...(v.sure === null || (typeof v.sure === 'number' && v.sure >= 5 && v.sure <= 600) ? { sure: v.sure } : {}),
    }
  } catch {
    return {}
  }
}

export const tercihOku = () => tercihCoz(oku(ANAHTAR))
export const tercihYaz = (parca: DersTercihi) => sakla(ANAHTAR, JSON.stringify({ ...tercihOku(), ...parca }))

/** Oturumda değişmesi gerekenler: yalnız varsayılanda duran ayar değişir, o derste elle (ya da kumandadan) seçilmiş olana dokunulmaz */
export function uygulanacakTercih(t: DersTercihi, oturum: { ekran_goruntusu?: boolean; sure_ezme?: number | null }): { ekranGoruntusu?: false; sure?: number } {
  return {
    ...(t.ekranGoruntusu === false && oturum.ekran_goruntusu !== false ? { ekranGoruntusu: false as const } : {}),
    ...(t.sure && !oturum.sure_ezme ? { sure: t.sure } : {}),
  }
}

/** Bu oturum için ilk çağrıda true: tercih bir oturuma en çok bir kez uygulanır, hocanın derste yaptığı değişiklik ezilmez */
export function ilkUygulamaMi(oturumId: string): boolean {
  let liste: string[] = []
  try {
    liste = JSON.parse(oku(UYGULANDI) ?? '[]') as string[]
  } catch {
    /* bozuk kayıt sıfırlanır */
  }
  if (liste.includes(oturumId)) return false
  sakla(UYGULANDI, JSON.stringify([...liste, oturumId].slice(-50)))
  return true
}
