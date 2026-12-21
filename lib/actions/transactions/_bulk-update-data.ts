import type { BulkUpdateItem } from '../transaction'

/**
 * 일괄 수정 항목 → prisma update data 변환 (순수 함수).
 * 잔액은 건드리지 않음 — originalHash도 절대 포함 금지.
 */
export function buildBulkUpdateData(u: BulkUpdateItem): Record<string, unknown> {
  const data: Record<string, unknown> = {}
  if (u.category    !== undefined) data.category    = u.category
  if (u.categoryId  !== undefined) data.categoryId  = u.categoryId ?? null
  if (u.isExcluded  !== undefined) data.isExcluded  = u.isExcluded
  if (u.description !== undefined) data.description = u.description
  if (u.amount      !== undefined) data.amount      = u.amount
  return data
}
