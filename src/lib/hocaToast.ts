// Hocanın eylemlerinden kısa geri bildirim (sessiz hata yok): başarıda yeşil, hatada kırmızı bir etiket birkaç saniye görünür.
export const TOAST_OLAYI = 'amfi-hoca-toast'

export interface ToastIstegi {
  metin: string
  tur: 'tamam' | 'hata'
  sureMs: number
}

export function toastGoster(metin: string, tur: ToastIstegi['tur'] = 'tamam', sureMs = tur === 'hata' ? 3500 : 1500): void {
  window.dispatchEvent(new CustomEvent<ToastIstegi>(TOAST_OLAYI, { detail: { metin, tur, sureMs } }))
}
