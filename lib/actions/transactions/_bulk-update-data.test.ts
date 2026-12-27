import { describe, it, expect } from 'vitest'
import { buildBulkUpdateData } from './_bulk-update-data'

describe('buildBulkUpdateData', () => {
  it('id만 있으면 빈 객체', () => {
    expect(buildBulkUpdateData({ id: 't1' })).toEqual({})
  })

  it('전달된 필드만 포함하고 id는 data에 넣지 않음', () => {
    expect(buildBulkUpdateData({ id: 't1', category: '식비', amount: -5000 })).toEqual({
      category: '식비',
      amount: -5000,
    })
  })

  it('falsy 값(false·빈 문자열·0)도 undefined가 아니면 반영', () => {
    expect(buildBulkUpdateData({ id: 't1', isExcluded: false, description: '', amount: 0 })).toEqual({
      isExcluded: false,
      description: '',
      amount: 0,
    })
  })

  it('잔액·originalHash 필드는 만들지 않음', () => {
    const data = buildBulkUpdateData({ id: 't1', category: 'a', categoryId: 'c1', isExcluded: true, description: 'd', amount: 1 })
    expect(Object.keys(data).sort()).toEqual(['amount', 'category', 'categoryId', 'description', 'isExcluded'])
    expect(data).not.toHaveProperty('originalHash')
    expect(data).not.toHaveProperty('balance')
  })
})
