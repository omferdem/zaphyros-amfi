import { describe, expect, it } from 'vitest'
import { adimTusu } from './tuslar'

describe('adimTusu', () => {
  it('klavye okları ve sunum kumandası tuşları', () => {
    for (const key of ['ArrowRight', 'PageDown', ' ', 'ArrowDown']) expect(adimTusu({ key })).toBe('ileri')
    for (const key of ['ArrowLeft', 'PageUp', 'ArrowUp']) expect(adimTusu({ key })).toBe('geri')
    expect(adimTusu({ key: 'a' })).toBeNull()
  })
  it('yazı alanında slayt kaymaz', () => {
    expect(adimTusu({ key: ' ', target: { tagName: 'TEXTAREA' } })).toBeNull()
    expect(adimTusu({ key: 'ArrowLeft', target: { tagName: 'INPUT', type: 'text' } })).toBeNull()
    expect(adimTusu({ key: ' ', target: { tagName: 'DIV', isContentEditable: true } })).toBeNull()
  })
  it('onay kutusu odaktayken kumanda çalışır; tarayıcı kısayolları karışmaz', () => {
    expect(adimTusu({ key: 'PageDown', target: { tagName: 'INPUT', type: 'checkbox' } })).toBe('ileri')
    expect(adimTusu({ key: 'ArrowLeft', altKey: true })).toBeNull()
  })
})
