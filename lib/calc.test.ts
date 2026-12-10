import { describe, expect, it } from "vitest";
import { loanOutstanding, paidSoFar, remainingFixed, reservedTotal, spendable, sumByType, totalBalance } from "./calc";
import { Account, Fixed, FixedPayment, Loan, Tx } from "./types";

const accounts: Account[] = [
  { id: "a1", name: "Bank", balance: 10000 },
  { id: "a2", name: "Cash", balance: 2500 },
];

const fixed: Fixed[] = [
  { id: "f1", name: "Room Vara", amount: 3000 },
  { id: "f2", name: "WiFi Bill", amount: 500 },
];

const payments: FixedPayment[] = [
  { fixedId: "f1", month: "2026-12", date: "2026-12-05", account: "Cash", amount: 1000 },
  { fixedId: "f1", month: "2026-11", date: "2026-11-05", account: "Cash", amount: 3000 },
  { fixedId: "f2", month: "2026-12", date: "2026-12-06", account: "Cash", amount: 500 },
];

describe("totalBalance", () => {
  it("sums account balances", () => {
    expect(totalBalance(accounts)).toBe(12500);
    expect(totalBalance([])).toBe(0);
  });
});

describe("sumByType", () => {
  it("sums only the requested type", () => {
    const txs: Tx[] = [
      { id: "t1", date: "2026-12-01", type: "income", category: "Others", account: "Cash", note: "", amount: 5000 },
      { id: "t2", date: "2026-12-02", type: "expense", category: "Food", account: "Cash", note: "", amount: 300 },
      { id: "t3", date: "2026-12-03", type: "expense", category: "Transport", account: "Cash", note: "", amount: 200 },
    ];
    expect(sumByType(txs, "income")).toBe(5000);
    expect(sumByType(txs, "expense")).toBe(500);
  });
});

describe("fixed expenses", () => {
  it("counts only payments from the given month", () => {
    expect(paidSoFar(payments, "f1", "2026-12")).toBe(1000);
  });

  it("remaining is amount minus paid, floored at zero", () => {
    expect(remainingFixed(payments, fixed[0], "2026-12")).toBe(2000);
    expect(remainingFixed(payments, fixed[1], "2026-12")).toBe(0);
  });

  it("reserved sums unpaid fixed amounts", () => {
    expect(reservedTotal(fixed, payments, "2026-12")).toBe(2000);
  });

  it("spendable is balance minus reserved", () => {
    expect(spendable(accounts, fixed, payments, "2026-12")).toBe(10500);
  });
});

describe("loanOutstanding", () => {
  const loans: Loan[] = [
    { id: "l1", person: "A", kind: "lent", amount: 2000, account: "Cash", date: "2026-12-01", note: "", repaid: 500, repayments: [] },
    { id: "l2", person: "B", kind: "lent", amount: 1000, account: "Cash", date: "2026-12-01", note: "", repaid: 1000, repayments: [] },
    { id: "l3", person: "C", kind: "borrowed", amount: 4000, account: "Cash", date: "2026-12-01", note: "", repaid: 1000, repayments: [] },
  ];

  it("sums unpaid lent amounts, ignoring settled loans", () => {
    expect(loanOutstanding(loans, "lent")).toBe(1500);
  });

  it("sums unpaid borrowed amounts", () => {
    expect(loanOutstanding(loans, "borrowed")).toBe(3000);
  });
});
