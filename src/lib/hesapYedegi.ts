// Hesap yedeği: bütün şubeleri tek dosyaya indirir. Son yedeğin tarihi hocanın hesabına yazılır, böylece hatırlatma
// başka bilgisayarda ya da telefonda yanlış çıkmaz; tarayıcıdaki kayıt eski yedekler ve bağlantı sorunu için durur.
import { supabase } from './supabase'
import { subeleriYedekle, yedegiIndir } from './subeYedegi'
import { oku, sakla } from './cihaz'
import { yedekYasi, yeniOlan } from './yedekYasi'

const ANAHTAR = 'zapedu_hesap_yedegi'

export async function sonYedek(): Promise<string | null> {
  const tarihi = (u: { user_metadata?: Record<string, unknown> } | null | undefined) => (typeof u?.user_metadata?.son_yedek === 'string' ? u.user_metadata.son_yedek : null)
  const { data } = await supabase.auth.getSession()
  const son = yeniOlan(oku(ANAHTAR), tarihi(data.session?.user))
  const yas = yedekYasi(son)
  if (yas !== null && yas <= 30) return son
  // Tarayıcıdaki oturum bilgisi eski olabilir (yedek başka bilgisayarda alınmış): hatırlatmadan önce hesaba sorulur
  const { data: guncel, error } = await supabase.auth.getUser()
  if (error) throw error
  return yeniOlan(son, tarihi(guncel.user))
}

/** Yedeği indirir; yedeklenen şube sayısını verir (0 ise dosya inmez). */
export async function hesapYedegiAl(): Promise<number> {
  const { data, error } = await supabase.from('courses').select('id')
  if (error) throw error
  const idler = ((data ?? []) as { id: string }[]).map((d) => d.id)
  if (idler.length === 0) return 0
  const yedek = await subeleriYedekle(idler)
  yedegiIndir(yedek, 'tum-subeler')
  const simdi = new Date().toISOString()
  sakla(ANAHTAR, simdi)
  void supabase.auth.updateUser({ data: { son_yedek: simdi } }).catch(() => {})
  return yedek.subeler.length
}
