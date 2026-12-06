import type { PaymentStatus } from "@/lib/constants";

export function calculateActivityPax(input: {
  btgKkgZrbgPax: number;
  ziplinePax: number;
  shortRaftPax: number;
  midRaftPax: number;
}): number {
  return (
    (input.btgKkgZrbgPax || 0) +
    (input.ziplinePax || 0) +
    (input.shortRaftPax || 0) +
    (input.midRaftPax || 0)
  );
}

export function isPaxMatching(
  totalPax: number,
  breakdown: {
    btgKkgZrbgPax: number;
    ziplinePax: number;
    shortRaftPax: number;
    midRaftPax: number;
  }
): boolean {
  return calculateActivityPax(breakdown) === totalPax;
}

export function calculateBalance(amount: number, paidAmount: number): number {
  return Math.max(0, (amount || 0) - (paidAmount || 0));
}

export function calculatePaymentStatus(
  amount: number,
  paidAmount: number
): PaymentStatus {
  const balance = calculateBalance(amount, paidAmount);
  if (balance === 0 && amount > 0) return "paid";
  if (paidAmount > 0 && balance > 0) return "partial";
  return "pending";
}

export function sumPaymentHistory(
  history: Array<{ amount: number }> | undefined
): number {
  return (history || []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
}

export function calculateTotalExpenses(
  expenses: Array<{ amount: number }>
): number {
  return (expenses || []).reduce((sum, e) => sum + (e.amount || 0), 0);
}

export function calculateNetAmount(
  amount: number,
  expenses: Array<{ amount: number }>
): number {
  return (amount || 0) - calculateTotalExpenses(expenses);
}
