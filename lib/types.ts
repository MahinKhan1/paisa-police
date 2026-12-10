export type TxType = "income" | "expense" | "transfer" | "loan";
export type LoanKind = "lent" | "borrowed" | "lent_returned" | "borrowed_repaid" | "returned";
export interface Account { id: string; name: string; balance: number }
export interface Tx { id: string; date: string; type: TxType; category: string; account: string; toAccount?: string; note: string; amount: number; person?: string; loanKind?: LoanKind; loanId?: string }
export interface LoanRepayment { date: string; amount: number; account: string }
export interface Loan { id: string; person: string; kind: "lent" | "borrowed"; amount: number; account: string; date: string; dueDate?: string; note: string; repaid: number; repayments: LoanRepayment[] }
export interface Fixed { id: string; name: string; amount: number; dueDay?: number; totalBill?: number; people?: number }
export interface FixedPayment { fixedId: string; month: string; date: string; account: string; amount: number }
export interface AppState { accounts: Account[]; txs: Tx[]; fixed: Fixed[]; payments: FixedPayment[]; budgets: Record<string, number>; loans: Loan[] }
export const EXPENSE_CATS = ["Food", "Transport", "Shopping", "Bills", "Education", "Health", "Rent", "Meal", "Utilities", "Entertainment", "Others"];
export const INCOME_CATS = ["Salary/Home Money", "Freelance", "Business", "Taka Add", "Others"];
export const FIXED_TEMPLATES = ["Room Vara", "Utilities", "WiFi Bill", "Bua Bill", "Meal"];
export const DEFAULT_ACCOUNTS = ["DBBL", "bKash", "Cash"];
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const fmt = (n: number) => "৳" + Math.round(n).toLocaleString("en-IN");
export const monthKey = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
export const monthLabel = (k: string) => { const [y, m] = k.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" }); };
export const emptyState = (): AppState => ({ accounts: DEFAULT_ACCOUNTS.map((n) => ({ id: uid(), name: n, balance: 0 })), txs: [], fixed: [], payments: [], budgets: {}, loans: [] });
