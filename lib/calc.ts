import { Account, Fixed, FixedPayment, Loan, Tx } from "./types";

export const totalBalance = (accounts: Account[]) => accounts.reduce((s, a) => s + a.balance, 0);

export const sumByType = (txs: Tx[], type: Tx["type"]) => txs.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);

export const paidSoFar = (payments: FixedPayment[], fixedId: string, month: string) =>
  payments.filter((p) => p.fixedId === fixedId && p.month === month).reduce((s, p) => s + p.amount, 0);

export const remainingFixed = (payments: FixedPayment[], fixed: Fixed, month: string) =>
  Math.max(0, fixed.amount - paidSoFar(payments, fixed.id, month));

export const reservedTotal = (fixed: Fixed[], payments: FixedPayment[], month: string) =>
  fixed.reduce((s, f) => s + remainingFixed(payments, f, month), 0);

export const spendable = (accounts: Account[], fixed: Fixed[], payments: FixedPayment[], month: string) =>
  totalBalance(accounts) - reservedTotal(fixed, payments, month);

export const loanOutstanding = (loans: Loan[], kind: Loan["kind"]) =>
  loans.filter((l) => l.kind === kind && l.repaid < l.amount).reduce((s, l) => s + (l.amount - l.repaid), 0);
