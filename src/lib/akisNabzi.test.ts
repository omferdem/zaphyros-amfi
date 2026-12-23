import { describe, expect, it } from 'vitest'
import { enUzunEtkilesimsiz, etkilesimsizBolumler, nabizMetni } from './akisNabzi'
import type { AdimTuru } from './tipler'

const HARF: Record<string, AdimTuru> = { s: 'slayt', q: 'soru', f: 'fikir', o: 'oylama', v: 'video', g: 'oyun', y: 'yoklama' }
const akis = (desen: string) => [...desen].map((h) => ({ tur: HARF[h] }))

describe('akış nabzı', () => {
  it('yoklamadan sonra 20 slaytlık akışta yeri adım numarasıyla verir', () => {
    expect(nabizMetni(akis('y' + 's'.repeat(20)))).toBe('En uzun etkileşimsiz bölüm: 20 slayt (2-21)')
  })
  it('video ve yoklama diziyi bölmez, slayt sayısına da girmez', () => {
    const b = enUzunEtkilesimsiz(akis('ssssvssss'))
    expect(b).toMatchObject({ bas: 1, son: 9 })
    expect(b?.slaytlar).toHaveLength(8)
  })
  it('soru, fikir, oylama ve oyun diziyi böler', () => {
    expect(etkilesimsizBolumler(akis('ssqsssfsosgss')).map((b) => b.slaytlar.length)).toEqual([2, 3, 1, 1, 2])
  })
  it('8 slaytın altında satır gösterilmez, 8 slaytta gösterilir', () => {
    expect(nabizMetni(akis('sssssssqsssssss'))).toBeNull()
    expect(nabizMetni(akis('ssssssss'))).toContain('8 slayt (1-8)')
  })
  it('eşitlikte ilk bölüm seçilir', () => {
    expect(enUzunEtkilesimsiz(akis('ssqss'))?.bas).toBe(1)
  })
  it('slaytsız ve boş akışta null döner', () => {
    expect(enUzunEtkilesimsiz([])).toBeNull()
    expect(enUzunEtkilesimsiz(akis('yqf'))).toBeNull()
  })
})
