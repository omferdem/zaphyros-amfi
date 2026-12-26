import { describe, expect, it } from 'vitest'
import { calismaPaketiCoz, calismaPaketiKodla, zorlanilanSorularSec } from './calismaPaketi'
import type { Soru } from './tipler'
import type { ZorlukKaydi } from './soruZorlugu'

describe('calismaPaketi', () => {
  it('çalışma paketini sıkıştırıp kayıpsız geri çözer', async () => {
    const kod = await calismaPaketiKodla({
      baslik: '3. Hafta: Din Felsefesi Tekrarı',
      sorular: [
        { soru: 'Ontolojik kanıtı ilk sistemleştiren düşünür kimdir?', dogru: 'Anselmus', yanlislar: ['Descartes', 'Kant', 'Hume'] },
        { soru: 'Tehafütül Felasife kimin eseridir?', dogru: 'Gazali', yanlislar: ['İbn Rüşd', 'Farabi', 'Kindi'] },
      ],
    })
    expect(kod.length).toBeGreaterThan(10)
    const cozulmus = await calismaPaketiCoz(kod)
    expect(cozulmus).toEqual({
      baslik: '3. Hafta: Din Felsefesi Tekrarı',
      sorular: [
        { soru: 'Ontolojik kanıtı ilk sistemleştiren düşünür kimdir?', dogru: 'Anselmus', yanlislar: ['Descartes', 'Kant', 'Hume'] },
        { soru: 'Tehafütül Felasife kimin eseridir?', dogru: 'Gazali', yanlislar: ['İbn Rüşd', 'Farabi', 'Kindi'] },
      ],
    })
    expect(await calismaPaketiCoz('bozuk-veri')).toBeNull()
  })

  it('geçmiş cevaplardan yanlış oranı yüksek soruları zordan kolaya ve tekilleştirerek seçer', () => {
    const taban = { subject_id: 'sub1', sure_sn: 20, ek: {}, olusturuldu: '2026-12-01' }
    const sorular: Soru[] = [
      { ...taban, id: 'q1', soru: 'Çok kolay soru', dogru: 'A', yanlislar: ['B'] },
      { ...taban, id: 'q2', soru: 'En çok yanıltan soru', dogru: 'C', yanlislar: ['D'] },
      { ...taban, id: 'q3', soru: 'en çok yanıltan soru', dogru: 'C', yanlislar: ['D'] }, // kopya
      { ...taban, id: 'q4', soru: 'Orta zor soru', dogru: 'E', yanlislar: ['F'] },
      { ...taban, id: 'q5', soru: 'Az cevaplanmış soru', dogru: 'G', yanlislar: ['H'] },
    ]
    const zorluk = new Map<string, ZorlukKaydi>([
      ['q1', { n: 20, oran: 85 }],
      ['q2', { n: 18, oran: 25 }],
      ['q3', { n: 10, oran: 30 }],
      ['q4', { n: 15, oran: 48 }],
      ['q5', { n: 2, oran: 0 }],
    ])
    const secilen = zorlanilanSorularSec(sorular, zorluk)
    expect(secilen.map((s) => s.id)).toEqual(['q2', 'q4'])
    expect(secilen[0].dogruOrani).toBe(25)
  })
})
