import { describe, it, expect } from 'vitest'
import { buildMaskedTransactions, type DashboardTxInput } from './dashboard-tx-calc'

const base = (o: Partial<DashboardTxInput>): DashboardTxInput => ({
  id: 't', amount: -1000, date: new Date('2026-12-01T00:00:00Z'), description: '점심', category: '식비',
  visibility: 'PUBLIC', isExcluded: false, excludeFromBudget: false, userId: 'me', accountId: 'a',
  user: { name: '나' }, account: { shareLevel: 'PUBLIC' }, subItems: [], ...o,
})
const sub = (amount: number, o: Record<string, unknown> = {}) => ({
  id: 's', description: 'x', amount, category: '식비', categoryId: null, isExcluded: false, excludeFromBudget: false, ...o,
})

describe('buildMaskedTransactions — 대시보드 마스킹+합계', () => {
  it('본인 거래는 전체 공개, 합계에 반영', () => {
    const r = buildMaskedTransactions([base({ amount: 3000 }), base({ id: 'u', amount: -1000 })], 'me')
    expect(r.list).toHaveLength(2)
    expect(r.list[0]).toMatchObject({ isMasked: false, description: '점심', userName: '나' })
    expect(r.summary).toEqual({ income: 3000, expense: 1000, savings: 2000 })
  })

  it('타인 PRIVATE 계좌 거래는 목록·합계에서 모두 제외', () => {
    const r = buildMaskedTransactions([base({ userId: 'other', account: { shareLevel: 'PRIVATE' }, amount: -5000 })], 'me')
    expect(r.list).toHaveLength(0)
    expect(r.summary).toEqual({ income: 0, expense: 0, savings: 0 })
  })

  it('타인 BALANCE_ONLY 거래는 마스킹되지만 금액은 합계에 포함', () => {
    const r = buildMaskedTransactions([base({
      userId: 'other', account: { shareLevel: 'BALANCE_ONLY' }, amount: -5000, subItems: [sub(-5000)],
    })], 'me')
    expect(r.list[0]).toMatchObject({
      isMasked: true, description: '🔒 비공개 내역', category: '개인', userName: null, subItems: [],
    })
    expect(r.summary.expense).toBe(5000)
  })

  it('타인 PRIVATE visibility: 수입은 "개인 수입", 지출은 "개인 지출"', () => {
    const r = buildMaskedTransactions([
      base({ id: 'i', userId: 'other', visibility: 'PRIVATE', amount: 2000 }),
      base({ id: 'e', userId: 'other', visibility: 'PRIVATE', amount: -2000 }),
    ], 'me')
    expect(r.list.map(t => t.description)).toEqual(['🔒 개인 수입', '🔒 개인 지출'])
  })

  it('isExcluded / excludeFromBudget 거래는 목록엔 남고 합계에서 빠짐', () => {
    const r = buildMaskedTransactions([
      base({ id: 'a', isExcluded: true, amount: -1000 }),
      base({ id: 'b', excludeFromBudget: true, amount: 9000 }),
    ], 'me')
    expect(r.list).toHaveLength(2)
    expect(r.summary).toEqual({ income: 0, expense: 0, savings: 0 })
  })

  it('하위 항목이 있으면 제외 표시 안 된 하위 항목 금액으로 합산', () => {
    const r = buildMaskedTransactions([base({
      amount: -3000,
      subItems: [sub(-1000), sub(-2000, { isExcluded: true }), sub(500, { excludeFromBudget: true }), sub(400)],
    })], 'me')
    expect(r.summary).toEqual({ income: 400, expense: 1000, savings: -600 })
  })

  it('날짜는 ISO 문자열로 직렬화', () => {
    const r = buildMaskedTransactions([base({})], 'me')
    expect(r.list[0].date).toBe('2026-12-01T00:00:00.000Z')
  })
})
