import { computeTransactionMask } from '@/lib/transaction-mask'

/**
 * 대시보드 월별 거래 마스킹 + 수입/지출 합계.
 * `app/api/dashboard/route.ts`의 인라인 루프를 추출 (동작 동일, 테스트 가능하게).
 *
 * - 마스킹으로 제외(PRIVATE 계좌·타인)된 거래는 목록·합계 모두에서 빠진다.
 * - 합계는 isExcluded/excludeFromBudget 아닌 거래만. 하위 항목이 있으면 하위 항목 금액으로 센다.
 * - 마스킹된 거래도 금액은 합계에 포함된다(금액만 공개 규칙).
 */

export interface DashboardTxSubItem {
  id: string
  description: string
  amount: number
  category: string
  categoryId: string | null
  isExcluded: boolean
  excludeFromBudget: boolean
}

export interface DashboardTxInput {
  id: string
  amount: number
  date: Date
  description: string
  category: string
  visibility: string
  isExcluded: boolean
  excludeFromBudget: boolean
  userId: string
  accountId: string
  user: { name: string | null }
  account: { shareLevel: string }
  subItems: DashboardTxSubItem[]
}

export function buildMaskedTransactions(transactions: DashboardTxInput[], viewerId: string) {
  let income = 0
  let expense = 0

  const list = transactions.map((tx) => {
    const isOwner = tx.userId === viewerId
    const mask = computeTransactionMask({
      isOwner,
      shareLevel: tx.account.shareLevel,
      visibility: tx.visibility,
      amount: tx.amount,
    })

    if (mask.excluded) return null

    if (!tx.isExcluded && !tx.excludeFromBudget) {
      const amounts = tx.subItems.length > 0
        ? tx.subItems.filter(s => !s.isExcluded && !s.excludeFromBudget).map(s => s.amount)
        : [tx.amount]
      for (const amt of amounts) {
        if (amt > 0) income += amt
        else expense += Math.abs(amt)
      }
    }

    return {
      id: tx.id, amount: tx.amount,
      date: tx.date.toISOString(),
      description: mask.shouldMask ? mask.maskedDescription : tx.description,
      category: mask.shouldMask ? '개인' : tx.category,
      visibility: tx.visibility,
      isExcluded: tx.isExcluded,
      excludeFromBudget: tx.excludeFromBudget,
      userId: tx.userId,
      userName: mask.shouldMask ? null : tx.user.name,
      isMasked: mask.shouldMask,
      accountId: tx.accountId,
      subItems: mask.shouldMask ? [] : tx.subItems,
    }
  }).filter(<T>(t: T | null): t is T => t !== null)

  return { list, summary: { income, expense, savings: income - expense } }
}
