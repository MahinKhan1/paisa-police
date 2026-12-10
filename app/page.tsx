"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { EXPENSE_CATS, FIXED_TEMPLATES, INCOME_CATS, Account, AppState, Fixed, Loan, LoanKind, Tx, TxType, emptyState, fmt, monthKey, monthLabel, uid } from "../lib/types";
import { demoLogin, demoLogout, demoSession, demoSignup, loadDemoState, loadSupabaseState, saveDemoState, saveSupabaseState } from "../lib/store";
import { demoEmail, hasSupabase, supabase } from "../lib/supabase";

interface User { id: string; username: string; mode: "demo" | "supabase" }
const todayStr = () => new Date().toISOString().slice(0, 10);
const daysIn = (k: string) => { const [y, m] = k.split("-").map(Number); return new Date(y, m, 0).getDate(); };
const prevKey = (k: string) => { const [y, m] = k.split("-").map(Number); const d = new Date(y, m - 2, 1); return monthKey(d); };

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [state, setState] = useState<AppState | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authErr, setAuthErr] = useState("");
  const [month, setMonth] = useState("2026-12");
  const [view, setView] = useState<"hisab" | "report" | "account">("hisab");
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [account, setAccount] = useState("Cash");
  const [toAccount, setToAccount] = useState("bKash");
  const [date, setDate] = useState(todayStr());
  const [note, setNote] = useState("");
  const [person, setPerson] = useState("");
  const [loanKind, setLoanKind] = useState<"lent" | "borrowed">("lent");
  const [loanDue, setLoanDue] = useState("");
  const [repayAmt, setRepayAmt] = useState<Record<string, string>>({});
  const [repayAcc, setRepayAcc] = useState<Record<string, string>>({});
  const [fxPayAmt, setFxPayAmt] = useState<Record<string, string>>({});
  const [addAmt, setAddAmt] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [fAcc, setFAcc] = useState("all");
  const [fCat, setFCat] = useState("all");
  const [fxName, setFxName] = useState("");
  const [fxAmount, setFxAmount] = useState("");
  const [fxTotal, setFxTotal] = useState("");
  const [fxPeople, setFxPeople] = useState("4");
  const [fxDue, setFxDue] = useState("");
  const [newAcc, setNewAcc] = useState("");
  const [newAccBal, setNewAccBal] = useState("");
  const [budgetInput, setBudgetInput] = useState("");
  const [payAcc, setPayAcc] = useState("Cash");
  const loadedRef = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      if (hasSupabase && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) {
          const name = (data.session.user.user_metadata?.username as string) || data.session.user.email?.split("@")[0] || "user";
          setUser({ id: data.session.user.id, username: name, mode: "supabase" });
          setState(await loadSupabaseState(data.session.user.id));
          loadedRef.current = true;
        }
      } else {
        const s = demoSession();
        if (s) { setUser({ id: s, username: s, mode: "demo" }); setState(loadDemoState(s)); loadedRef.current = true; }
      }
    })();
  }, []);

  useEffect(() => {
    if (!user || !state || !loadedRef.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (user.mode === "demo") saveDemoState(user.username, state);
      else saveSupabaseState(user.id, state);
    }, 400);
  }, [state, user]);

  async function doAuth() {
    setAuthErr("");
    const u = username.trim();
    if (!u || !password) { setAuthErr("Username ar password dao"); return; }
    if (hasSupabase && supabase) {
      const email = demoEmail(u);
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username: u } } });
        if (error || !data.user) { setAuthErr(error?.message || "Sign up hoyni"); return; }
        await supabase.from("profiles").upsert({ id: data.user.id, username: u });
        const s = emptyState();
        await saveSupabaseState(data.user.id, s);
        setUser({ id: data.user.id, username: u, mode: "supabase" }); setState(s); loadedRef.current = true;
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error || !data.user) { setAuthErr("Username ba password bhul"); return; }
        setUser({ id: data.user.id, username: u, mode: "supabase" }); setState(await loadSupabaseState(data.user.id)); loadedRef.current = true;
      }
      return;
    }
    const err = authMode === "signup" ? demoSignup(u, password) : demoLogin(u, password);
    if (err) { setAuthErr(err); return; }
    setUser({ id: u, username: u, mode: "demo" }); setState(loadDemoState(u)); loadedRef.current = true;
  }

  async function logout() {
    if (hasSupabase && supabase) await supabase.auth.signOut();
    else demoLogout();
    setUser(null); setState(null); setPassword("");
  }

  const total = useMemo(() => (state?.accounts || []).reduce((s, a) => s + a.balance, 0), [state]);
  const monthTxs = useMemo(() => (state?.txs || []).filter((t) => t.date.startsWith(month)), [state, month]);
  const inc = monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const exp = monthTxs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const savings = inc - exp;
  const rate = inc > 0 ? Math.round((savings / inc) * 100) : 0;
  const dim = daysIn(month);
  const elapsed = month === monthKey(new Date()) ? new Date().getDate() : month < monthKey(new Date()) ? dim : 1;
  const dailyAvg = exp / elapsed;
  const projExp = dailyAvg * dim;
  const projSav = inc - projExp;
  const prevTxs = useMemo(() => (state?.txs || []).filter((t) => t.date.startsWith(prevKey(month))), [state, month]);
  const prevInc = prevTxs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const prevExp = prevTxs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const pct = (cur: number, prev: number) => prev === 0 ? (cur > 0 ? 100 : 0) : Math.round(((cur - prev) / prev) * 100);
  const paidSoFar = (f: Fixed) => (state?.payments || []).filter((p) => p.fixedId === f.id && p.month === month).reduce((s, p) => s + p.amount, 0);
  const remainingFixed = (f: Fixed) => Math.max(0, f.amount - paidSoFar(f));
  const unpaid = useMemo(() => (state?.fixed || []).filter((f) => remainingFixed(f) > 0), [state, month]);
  const reserved = (state?.fixed || []).reduce((s, f) => s + remainingFixed(f), 0);
  const spendable = total - reserved;
  const cats = useMemo(() => { const m: Record<string, number> = {}; monthTxs.filter((t) => t.type === "expense").forEach((t) => { m[t.category] = (m[t.category] || 0) + t.amount; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); }, [monthTxs]);
  const topCat = cats[0];
  const spentDays = new Set(monthTxs.filter((t) => t.type === "expense").map((t) => t.date)).size;
  const freeDays = Math.max(0, elapsed - spentDays);
  const todayExp = (state?.txs || []).filter((t) => t.type === "expense" && t.date === todayStr()).reduce((s, t) => s + t.amount, 0);
  const budget = state?.budgets[month] || 0;
  const openLoans = useMemo(() => (state?.loans || []).filter((l) => l.repaid < l.amount), [state]);
  const paidLoans = useMemo(() => (state?.loans || []).filter((l) => l.repaid >= l.amount), [state]);
  const lentOut = openLoans.filter((l) => l.kind === "lent").reduce((s, l) => s + (l.amount - l.repaid), 0);
  const borrowedOut = openLoans.filter((l) => l.kind === "borrowed").reduce((s, l) => s + (l.amount - l.repaid), 0);
  const legacyLoans = useMemo(() => { const m: Record<string, { lent: number; borrowed: number }> = {}; (state?.txs || []).filter((t) => t.type === "loan" && !t.loanId).forEach((t) => { const p = t.person || "Unknown"; if (!m[p]) m[p] = { lent: 0, borrowed: 0 }; if (t.loanKind === "lent") m[p].lent += t.amount; if (t.loanKind === "borrowed") m[p].borrowed += t.amount; if (t.loanKind === "lent_returned") m[p].lent = Math.max(0, m[p].lent - t.amount); if (t.loanKind === "borrowed_repaid") m[p].borrowed = Math.max(0, m[p].borrowed - t.amount); if (t.loanKind === "returned") m[p].lent = Math.max(0, m[p].lent - t.amount); }); return Object.entries(m); }, [state]);
  const dueLabel = (due?: string) => { if (!due) return ""; const d = Math.round((new Date(due).getTime() - new Date(todayStr()).getTime()) / 86400000); return d < 0 ? "Due hoye geche (" + due + ")" : d === 0 ? "Ajke due (" + due + ")" : d <= 3 ? "Due " + d + " din e (" + due + ")" : "Due " + due; };
  const sixMonths = useMemo(() => { const out: { k: string; inc: number; exp: number }[] = []; for (let i = 5; i >= 0; i--) { const d = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 - i, 1); const k = monthKey(d); const txs = (state?.txs || []).filter((t) => t.date.startsWith(k)); out.push({ k, inc: txs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0), exp: txs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0) }); } return out; }, [state, month]);
  const max6 = Math.max(1, ...sixMonths.flatMap((m) => [m.inc, m.exp]));
  const filtered = useMemo(() => monthTxs.filter((t) => (fAcc === "all" || t.account === fAcc || t.toAccount === fAcc) && (fCat === "all" || t.category === fCat) && (q === "" || (t.note + t.category + (t.person || "")).toLowerCase().includes(q.toLowerCase()))), [monthTxs, fAcc, fCat, q]);

  function adjust(accounts: Account[], tx: Tx, sign: number) {
    const next = accounts.map((a) => ({ ...a }));
    const hit = (name: string, d: number) => { const a = next.find((x) => x.name === name); if (a) a.balance += d; };
    if (tx.type === "income") hit(tx.account, sign * tx.amount);
    if (tx.type === "expense") hit(tx.account, -sign * tx.amount);
    if (tx.type === "transfer" && tx.toAccount) { hit(tx.account, -sign * tx.amount); hit(tx.toAccount, sign * tx.amount); }
    if (tx.type === "loan") { if (tx.loanKind === "lent") hit(tx.account, -sign * tx.amount); if (tx.loanKind === "borrowed") hit(tx.account, sign * tx.amount); if (tx.loanKind === "lent_returned") hit(tx.account, sign * tx.amount); if (tx.loanKind === "borrowed_repaid") hit(tx.account, -sign * tx.amount); if (tx.loanKind === "returned") hit(tx.account, sign * tx.amount); }
    return next;
  }

  function addTx() {
    if (!state) return;
    const amt = Number(amount);
    if (!amt || amt <= 0) return;
    if (type === "expense" && amt > spendable) {
      const ok = window.confirm("Spendable pray sesh! Matro " + fmt(spendable) + " ache. Er por fixed khoroch er takay hat porbe. Tobuo add korbo?");
      if (!ok) return;
    }
    if (type === "transfer" && (!toAccount || toAccount === account)) return;
    const loanId = type === "loan" && !editingId ? uid() : undefined;
    const tx: Tx = { id: editingId || uid(), date, type, category: type === "expense" ? category : type === "income" ? category : type === "transfer" ? "Transfer" : "Loan", account, toAccount: type === "transfer" ? toAccount : undefined, note, amount: amt, person: type === "loan" ? person : undefined, loanKind: type === "loan" ? loanKind : undefined, loanId };
    let accounts = state.accounts;
    let txs = state.txs;
    let loans = state.loans || [];
    if (editingId) { const old = state.txs.find((t) => t.id === editingId); if (old) { accounts = adjust(accounts, old, -1); if (old.loanId) loans = loans.map((l) => l.id === old.loanId ? { ...l, person: person || l.person, kind: loanKind, amount: amt, account, date, dueDate: loanDue || l.dueDate, repaid: Math.min(l.repaid, amt) } : l); } txs = txs.filter((t) => t.id !== editingId); }
    accounts = adjust(accounts, tx, 1);
    if (loanId) loans = [...loans, { id: loanId, person: person || "Unknown", kind: loanKind, amount: amt, account, date, dueDate: loanDue || undefined, note, repaid: 0, repayments: [] }];
    setState({ ...state, accounts, txs: [tx, ...txs], loans });
    setAmount(""); setNote(""); setPerson(""); setLoanDue(""); setEditingId(null);
  }

  function editTx(t: Tx) {
    setEditingId(t.id); setType(t.type); setAmount(String(t.amount)); setCategory(t.category); setAccount(t.account); setToAccount(t.toAccount || "bKash"); setDate(t.date); setNote(t.note); setPerson(t.person || ""); setLoanKind(t.loanKind === "borrowed" ? "borrowed" : "lent"); const ln = t.loanId ? (state?.loans || []).find((l) => l.id === t.loanId) : undefined; setLoanDue(ln?.dueDate || ""); setView("hisab"); window.scrollTo(0, 0);
  }

  function deleteTx(t: Tx) {
    if (!state || !window.confirm("Ei hisab ta delete korbo?")) return;
    let accounts = state.accounts;
    let loans = state.loans || [];
    let remove = [t];
    if (t.loanId) { remove = state.txs.filter((x) => x.loanId === t.loanId); loans = loans.filter((l) => l.id !== t.loanId); }
    remove.forEach((x) => { accounts = adjust(accounts, x, -1); });
    setState({ ...state, accounts, txs: state.txs.filter((x) => !remove.includes(x)), loans });
  }

  function addFixed() {
    if (!state || !fxName.trim()) return;
    const share = fxTotal ? Math.round(Number(fxTotal) / Math.max(1, Number(fxPeople) || 1)) : Number(fxAmount);
    if (!share || share <= 0) return;
    const f: Fixed = { id: uid(), name: fxName.trim(), amount: share, dueDay: fxDue ? Number(fxDue) : undefined, totalBill: fxTotal ? Number(fxTotal) : undefined, people: fxTotal ? Number(fxPeople) : undefined };
    setState({ ...state, fixed: [...state.fixed, f] });
    setFxName(""); setFxAmount(""); setFxTotal(""); setFxDue("");
  }

  function payFixed(f: Fixed, amtStr?: string) {
    if (!state) return;
    const rem = remainingFixed(f);
    const amt = Math.min(Number(amtStr) || rem, rem);
    if (amt <= 0) return;
    const tx: Tx = { id: uid(), date: todayStr(), type: "expense", category: "Bills", account: payAcc, note: "Fixed: " + f.name, amount: amt };
    setState({ ...state, accounts: adjust(state.accounts, tx, 1), txs: [tx, ...state.txs], payments: [...state.payments, { fixedId: f.id, month, date: todayStr(), account: payAcc, amount: amt }] });
    setFxPayAmt((m) => ({ ...m, [f.id]: "" }));
  }
  function repayLoan(l: Loan, full: boolean, amtStr?: string, acc?: string) {
    if (!state) return;
    const rem = l.amount - l.repaid;
    const amt = full || !amtStr ? rem : Math.min(Number(amtStr) || 0, rem);
    if (amt <= 0) return;
    const accountName = acc || l.account;
    const kind: LoanKind = l.kind === "lent" ? "lent_returned" : "borrowed_repaid";
    const tx: Tx = { id: uid(), date: todayStr(), type: "loan", category: "Loan", account: accountName, note: "Sodh: " + l.person, amount: amt, person: l.person, loanKind: kind, loanId: l.id };
    setState({ ...state, accounts: adjust(state.accounts, tx, 1), txs: [tx, ...state.txs], loans: (state.loans || []).map((x) => x.id === l.id ? { ...x, repaid: x.repaid + amt, repayments: [...x.repayments, { date: todayStr(), amount: amt, account: accountName }] } : x) });
    setRepayAmt((m) => ({ ...m, [l.id]: "" }));
  }
  function deleteLoan(l: Loan) {
    if (!state || !window.confirm("Ei loan ta delete korbo? Er sob sodh er hisab o muche jabe.")) return;
    let accounts = state.accounts;
    (state.txs || []).filter((t) => t.loanId === l.id).forEach((t) => { accounts = adjust(accounts, t, -1); });
    setState({ ...state, accounts, txs: state.txs.filter((t) => t.loanId !== l.id), loans: (state.loans || []).filter((x) => x.id !== l.id) });
  }
  function addMoney(accName: string, amtStr?: string) {
    if (!state) return;
    const amt = Number(amtStr) || 0;
    if (amt <= 0) return;
    const tx: Tx = { id: uid(), date: todayStr(), type: "income", category: "Taka Add", account: accName, note: "Taka add koro", amount: amt };
    setState({ ...state, accounts: adjust(state.accounts, tx, 1), txs: [tx, ...state.txs] });
    setAddAmt((m) => ({ ...m, [accName]: "" }));
  }

  function exportCsv() {
    if (!state) return;
    const rows = [["date", "type", "category", "account", "note", "amount", "toAccount", "person", "loanKind"], ...state.txs.map((t) => [t.date, t.type, t.category, t.account, (t.note || "").replace(/,/g, " "), t.amount, t.toAccount || "", t.person || "", t.loanKind || ""])];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "paisapolice-" + month + ".csv"; a.click();
  }

  function importCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !state) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || "").split("\n").slice(1).filter(Boolean);
      let accounts = state.accounts; const txs: Tx[] = [];
      lines.forEach((line) => { const c = line.split(","); if (c.length < 6) return; const tx: Tx = { id: uid(), date: c[0], type: c[1] as TxType, category: c[2], account: c[3], note: c[4] || "", amount: Number(c[5]) || 0, toAccount: c[6] || undefined, person: c[7] || undefined, loanKind: (c[8] as any) || undefined }; if (!tx.amount) return; accounts = adjust(accounts, tx, 1); txs.push(tx); });
      setState({ ...state, accounts, txs: [...txs, ...state.txs] });
    };
    reader.readAsText(file);
  }

  if (!user || !state) {
    return (
      <div className="wrap auth">
        <div className="logo">Paisa<span>Police</span></div>
        <p className="sub">Tomar taka, tomar niyom. Income, khoroch, fixed bill ar spendable hisab ek jaygay.</p>
        {!hasSupabase && <div className="warn">Demo mode: Supabase env var deya hoyni, tai data ei browser e save hobe. Vercel e env var dile server e save hobe.</div>}
        <div className="card">
          <div className="seg"><button className={authMode === "login" ? "on" : ""} onClick={() => setAuthMode("login")}>Login</button><button className={authMode === "signup" ? "on" : ""} onClick={() => setAuthMode("signup")}>Sign up</button></div>
          <input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") doAuth(); }} />
          {authErr && <p className="err">{authErr}</p>}
          <button style={{ width: "100%" }} onClick={doAuth}>{authMode === "signup" ? "Account khulo" : "Login koro"}</button>
          <p className="mut">Sign out na korle logged in thakbe. Prottek user er hisab alada thake.</p>
        </div>
      </div>
    );
  }

  const donutBg = cats.length ? "conic-gradient(" + cats.map((c, i) => { const cols = ["#047857", "#0f766e", "#1d4ed8", "#475569", "#64748b", "#94a3b8"]; const from = cats.slice(0, i).reduce((s, x) => s + x[1], 0) / Math.max(1, exp) * 360; const to = from + (c[1] / Math.max(1, exp)) * 360; return cols[i % cols.length] + " " + from + "deg " + to + "deg"; }).join(",") + ")" : "#e2e8f0";

  return (
    <div className="wrap">
      <div className="top"><div><div className="logo">Paisa<span>Police</span></div><div className="sub">Salam, {user.username} {user.mode === "demo" ? "(demo)" : ""}</div></div><button className="ghost small" onClick={logout}>Sign out</button></div>
      <div className="row" style={{ marginBottom: 12 }}><button className="ghost small" onClick={() => { const [y, m] = month.split("-").map(Number); setMonth(monthKey(new Date(y, m - 2, 1))); }}>← Ager mash</button><b style={{ flex: 1, textAlign: "center", alignSelf: "center" }}>{monthLabel(month)}</b><button className="ghost small" onClick={() => { const [y, m] = month.split("-").map(Number); setMonth(monthKey(new Date(y, m, 1))); }}>Porer mash →</button></div>

      {view === "hisab" && <>
        <div className="card hero"><div className="mut">Total Balance (sob account mile)</div><div className="big">{fmt(total)}</div><div className="row3"><div><span className="mut">Income</span><br /><b style={{ color: "#047857" }}>{fmt(inc)}</b></div><div><span className="mut">Expense</span><br /><b style={{ color: "#dc2626" }}>{fmt(exp)}</b></div><div><span className="mut">Savings</span><br /><b>{fmt(savings)}</b></div></div></div>
        <div className="card"><h2>Spendable — khoroch korar moto taka</h2><div className="row3"><div className="stat"><span>Total</span><b>{fmt(total)}</b></div><div className="stat"><span>Reserved (fixed baki)</span><b>{fmt(reserved)}</b></div><div className="stat"><span>Spendable</span><b style={{ color: spendable <= 500 ? "#dc2626" : "#047857" }}>{fmt(spendable)}</b></div></div><p className="mut">Ei mashe khoroch: {fmt(exp)} · Fixed baki: {unpaid.length} ta</p>{spendable <= 500 ? <div className="warn">Sabdhan! Spendable pray sesh — matro {fmt(Math.max(0, spendable))} ache. Er por fixed khoroch er takay hat porbe.</div> : <div className="ok">Fixed er taka alada rakha ache. Spendable {fmt(spendable)} diye nischinte khoroch koro.</div>}</div>
        <div className="card"><h2>{editingId ? "Hisab edit koro" : "Hisab add koro"}</h2><div className="seg">{(["expense", "income", "transfer", "loan"] as TxType[]).map((t) => <button key={t} className={type === t ? "on" : ""} onClick={() => { setType(t); setCategory(t === "income" ? "Salary/Home Money" : "Food"); }}>{t === "expense" ? "Khoroch" : t === "income" ? "Income" : t === "transfer" ? "Transfer" : "Loan"}</button>)}</div><input type="number" placeholder="Amount (৳)" value={amount} onChange={(e) => setAmount(e.target.value)} /><select value={category} onChange={(e) => setCategory(e.target.value)}>{(type === "income" ? INCOME_CATS : EXPENSE_CATS).map((c) => <option key={c}>{c}</option>)}</select><select value={account} onChange={(e) => setAccount(e.target.value)}>{state.accounts.map((a) => <option key={a.id} value={a.name}>{a.name} — {fmt(a.balance)}</option>)}</select>{type === "transfer" && <select value={toAccount} onChange={(e) => setToAccount(e.target.value)}>{state.accounts.filter((a) => a.name !== account).map((a) => <option key={a.id} value={a.name}>→ {a.name}</option>)}</select>}{type === "loan" && <><input placeholder="Kar sathe? (naam)" value={person} onChange={(e) => setPerson(e.target.value)} /><select value={loanKind} onChange={(e) => setLoanKind(e.target.value as any)}><option value="lent">Dhar dilam</option><option value="borrowed">Dhar nilam</option></select><input type="date" value={loanDue} onChange={(e) => setLoanDue(e.target.value)} /><p className="mut">{loanKind === "borrowed" ? "Dhar nile +" + fmt(Number(amount) || 0) + " balance e jog hobe, pore sodh korle kombe." : "Dhar dile -" + fmt(Number(amount) || 0) + " balance theke kombe, ferot pele abar jog hobe."} Sodh korar hisab Loan section e thakbe.</p></>}<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /><input placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} /><button style={{ width: "100%" }} onClick={addTx}>{editingId ? "Save koro" : "Add koro"}</button>{type === "income" && category === "Taka Add" && <p className="mut">Bashar theke taka ashle ba hate taka add korte ekhanei amount dao — oi account er balance e jog hobe.</p>}{type === "expense" && Number(amount) > spendable && <p className="err">Ei amount spendable ({fmt(spendable)}) er beshi — fixed er takay hat porbe.</p>}</div>
        <div className="card"><h2>Fixed khoroch — proti mash er</h2><p className="mut">Room vara, utilities, wifi, bua, meal — alada alada item. Dite hobe, diyechi, baki — sob dekha jabe.</p><div className="seg">{FIXED_TEMPLATES.map((t) => <button key={t} onClick={() => setFxName(t)}>{t}</button>)}</div>{state.fixed.map((f) => { const paid = paidSoFar(f); const rem = remainingFixed(f); const lastPay = [...(state.payments || [])].filter((p) => p.fixedId === f.id && p.month === month).pop(); return <div key={f.id} style={{ padding: "10px 0", borderBottom: "1px solid #e8edf2" }}><div className="tx" style={{ borderBottom: 0, padding: 0 }}><div><b>{f.name}</b><br /><span className="mut">Dite hobe {fmt(f.amount)} · Diyechi {fmt(paid)} · Baki {fmt(rem)}{f.totalBill ? " · mot " + fmt(f.totalBill) + " / " + f.people + " jon" : ""}{f.dueDay ? " · " + f.dueDay + " tarikh" : ""}</span></div>{rem <= 0 ? <span className="pill">Paid ✓{lastPay ? " " + lastPay.date : ""}</span> : <span className="pill">Baki {fmt(rem)}</span>}</div><div className="bar"><i style={{ width: Math.min(100, (paid / Math.max(1, f.amount)) * 100) + "%" }} /></div>{rem > 0 && <div className="row"><input type="number" placeholder={"Koto dibe? (baki " + fmt(rem) + ")"} value={fxPayAmt[f.id] || ""} onChange={(e) => setFxPayAmt((m) => ({ ...m, [f.id]: e.target.value }))} /><select value={payAcc} onChange={(e) => setPayAcc(e.target.value)} style={{ width: 110 }}>{state.accounts.map((a) => <option key={a.id} value={a.name}>{a.name}</option>)}</select><button className="small" onClick={() => payFixed(f, fxPayAmt[f.id])}>Diyechi</button></div>}</div>; })}<input placeholder="Fixed er naam — jemon Room Vara" value={fxName} onChange={(e) => setFxName(e.target.value)} /><div className="row"><input type="number" placeholder="Amar share (৳)" value={fxAmount} onChange={(e) => setFxAmount(e.target.value)} /><input type="number" placeholder="Due tarikh" value={fxDue} onChange={(e) => setFxDue(e.target.value)} /></div><div className="row"><input type="number" placeholder="Mot bill (optional)" value={fxTotal} onChange={(e) => setFxTotal(e.target.value)} /><input type="number" placeholder="Koy jon? (4)" value={fxPeople} onChange={(e) => setFxPeople(e.target.value)} /></div><p className="mut">Mot bill dile share auto ber hobe: mot / jon = amar share.</p><button onClick={addFixed}>Fixed add koro</button></div>
<div className="card"><h2>Monthly budget</h2><div className="row"><input type="number" placeholder="Ei masher budget (৳)" value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} /><button onClick={() => { if (state && Number(budgetInput) > 0) setState({ ...state, budgets: { ...state.budgets, [month]: Number(budgetInput) } }); }}>Set</button></div>{budget > 0 && <><div className="bar"><i className={exp > budget ? "over" : ""} style={{ width: Math.min(100, (exp / budget) * 100) + "%" }} /></div><p className="mut">{fmt(exp)} / {fmt(budget)} — {Math.round((exp / budget) * 100)}% use hoyeche{exp > budget ? ", budget cross kore geche!" : ""}</p></>}</div>
        <div className="card"><h2>Kothay taka gelo</h2>{cats.length ? <><div className="donut" style={{ background: donutBg }} /><div className="legend" style={{ marginTop: 12 }}>{cats.map((c) => <div key={c[0]}><span>{c[0]}</span><span>{fmt(c[1])} · {Math.round((c[1] / Math.max(1, exp)) * 100)}%</span></div>)}</div></> : <p className="mut">Ei mashe ekhono kono khoroch nei.</p>}<div className="row3" style={{ marginTop: 12 }}><div className="stat"><span>Ajker khoroch</span><b>{fmt(todayExp)}</b></div><div className="stat"><span>Daily average</span><b>{fmt(dailyAvg)}</b></div><div className="stat"><span>Top category</span><b>{topCat ? topCat[0] : "-"}</b></div></div></div>
        <div className="card"><h2>Transactions</h2><input placeholder="Search — note, category, naam" value={q} onChange={(e) => setQ(e.target.value)} /><div className="row"><select value={fAcc} onChange={(e) => setFAcc(e.target.value)}><option value="all">Sob account</option>{state.accounts.map((a) => <option key={a.id} value={a.name}>{a.name}</option>)}</select><select value={fCat} onChange={(e) => setFCat(e.target.value)}><option value="all">Sob category</option>{[...EXPENSE_CATS, ...INCOME_CATS].map((c) => <option key={c}>{c}</option>)}</select></div>{filtered.length ? filtered.map((t) => <div key={t.id} className="tx"><div><b>{t.category}</b> {t.person && <span className="pill">{t.person}</span>}<br /><span className="mut">{t.date} · {t.account}{t.toAccount ? " → " + t.toAccount : ""}{t.note ? " · " + t.note : ""}</span></div><div style={{ textAlign: "right" }}><span className={(t.type === "income" || (t.type === "loan" && (t.loanKind === "borrowed" || t.loanKind === "lent_returned"))) ? "amt-in" : "amt-out"}>{(t.type === "income" || (t.type === "loan" && (t.loanKind === "borrowed" || t.loanKind === "lent_returned"))) ? "+" : "-"}{fmt(t.amount)}</span><br /><button className="ghost small" onClick={() => editTx(t)}>Edit</button> <button className="danger small" onClick={() => deleteTx(t)}>Delete</button></div></div>) : <p className="mut">Kichu pawa jayni.</p>}</div>
      </>}

      {view === "report" && <div className="card"><h2>Monthly Report — {monthLabel(month)}</h2><div className="row3"><div className="stat"><span>Income</span><b>{fmt(inc)}</b></div><div className="stat"><span>Expense</span><b>{fmt(exp)}</b></div><div className="stat"><span>Savings</span><b>{fmt(savings)}</b></div></div><div className="row3" style={{ marginTop: 8 }}><div className="stat"><span>Savings rate</span><b>{rate}%</b></div><div className="stat"><span>Daily average</span><b>{fmt(dailyAvg)}</b></div><div className="stat"><span>Spend-free days</span><b>{freeDays} din</b></div></div><p className="mut">Projected month-end: khoroch {fmt(projExp)}, savings {fmt(projSav)}</p><h3>Ager mash er sathe tulona ({monthLabel(prevKey(month))})</h3><div className="legend"><div><span>Income</span><span>{fmt(prevInc)} → {fmt(inc)} ({pct(inc, prevInc) > 0 ? "+" : ""}{pct(inc, prevInc)}%)</span></div><div><span>Expense</span><span>{fmt(prevExp)} → {fmt(exp)} ({pct(exp, prevExp) > 0 ? "+" : ""}{pct(exp, prevExp)}%)</span></div><div><span>Savings</span><span>{fmt(prevInc - prevExp)} → {fmt(savings)}</span></div></div><h3>Top spending category</h3>{topCat ? <p><b>{topCat[0]}</b> — {fmt(topCat[1])} ({Math.round((topCat[1] / Math.max(1, exp)) * 100)}% khoroch)</p> : <p className="mut">Ei mashe khoroch nei.</p>}<h3>Last 6 mash — Income vs Expense</h3><div className="chart">{sixMonths.map((m) => <div key={m.k}><div className="bars"><i style={{ height: (m.inc / max6) * 80 + "px", background: "#047857" }} /><i style={{ height: (m.exp / max6) * 80 + "px", background: "#dc2626" }} /></div><span>{m.k.slice(5)}</span></div>)}</div><p className="mut">Sobuj = income, lal = expense.</p></div>}

      {view === "account" && <>
        <div className="card"><h2>My Accounts</h2>{state.accounts.map((a) => <div key={a.id} style={{ padding: "10px 0", borderBottom: "1px solid #e8edf2" }}><div className="tx" style={{ borderBottom: 0, padding: 0 }}><div><b>{a.name}</b><br /><span className="mut">Balance</span></div><div><b>{fmt(a.balance)}</b> {state.accounts.length > 1 && <button className="danger small" onClick={() => setState({ ...state, accounts: state.accounts.filter((x) => x.id !== a.id) })}>Remove</button>}</div></div><div className="row"><input type="number" placeholder="Taka add koro (৳)" value={addAmt[a.name] || ""} onChange={(e) => setAddAmt((m) => ({ ...m, [a.name]: e.target.value }))} /><button className="small" onClick={() => addMoney(a.name, addAmt[a.name])}>Taka add koro</button></div></div>)}<input placeholder="Notun account er naam" value={newAcc} onChange={(e) => setNewAcc(e.target.value)} /><input type="number" placeholder="Ekhon koto taka ache? (optional)" value={newAccBal} onChange={(e) => setNewAccBal(e.target.value)} /><button onClick={() => { if (newAcc.trim()) { setState({ ...state, accounts: [...state.accounts, { id: uid(), name: newAcc.trim(), balance: Number(newAccBal) || 0 }] }); setNewAcc(""); setNewAccBal(""); } }}>Account add koro</button></div>
        <div className="card"><h2>Loan — kar kache koto</h2><p className="mut">Dhar nile + balance e jog hoy, dhar dile − kombe. Sodh korle ulta hobe. Sodh korechi te tick dile mone thakbe.</p><div className="row3"><div className="stat"><span>Pabe (diyechi)</span><b style={{ color: "#047857" }}>{fmt(lentOut)}</b></div><div className="stat"><span>Dibe (niyechi)</span><b style={{ color: "#dc2626" }}>{fmt(borrowedOut)}</b></div><div className="stat"><span>Baki loan</span><b>{openLoans.length} ta</b></div></div><h3>Baki ache</h3>{openLoans.length ? openLoans.map((l) => { const rem = l.amount - l.repaid; const due = dueLabel(l.dueDate); const urgent = l.dueDate ? Math.round((new Date(l.dueDate).getTime() - new Date(todayStr()).getTime()) / 86400000) <= 3 : false; return <div key={l.id} style={{ padding: "10px 0", borderBottom: "1px solid #e8edf2" }}><div className="tx" style={{ borderBottom: 0, padding: 0 }}><div><label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" style={{ width: 20, height: 20, margin: 0 }} checked={false} onChange={() => repayLoan(l, true)} /><b>{l.person}</b><span className="pill">Sodh korsi ✓</span></label><span className="mut">{l.kind === "lent" ? "Dhar dilam −" : "Dhar nilam +"} {fmt(l.amount)} · {l.account} · {l.date}{due ? " · " + due : ""}</span><br /><span className="mut">Sodh korechi {fmt(l.repaid)} · Baki {fmt(rem)}</span>{l.repayments.length ? <><br /><span className="mut">{l.repayments.map((r) => r.date + ": " + fmt(r.amount) + " (" + r.account + ")").join(" · ")}</span></> : null}</div><div style={{ textAlign: "right" }}><b style={{ color: l.kind === "lent" ? "#047857" : "#dc2626" }}>{l.kind === "lent" ? "Pabe " : "Dibe "}{fmt(rem)}</b><br /><button className="danger small" onClick={() => deleteLoan(l)}>Delete</button></div></div>{urgent && <div className="warn" style={{ margin: "8px 0 0" }}>{due}</div>}<div className="row"><input type="number" placeholder={"Koto sodh? (baki " + fmt(rem) + ")"} value={repayAmt[l.id] || ""} onChange={(e) => setRepayAmt((m) => ({ ...m, [l.id]: e.target.value }))} /><select value={repayAcc[l.id] || l.account} onChange={(e) => setRepayAcc((m) => ({ ...m, [l.id]: e.target.value }))} style={{ width: 110 }}>{state.accounts.map((a) => <option key={a.id} value={a.name}>{a.name}</option>)}</select><button className="small" onClick={() => repayLoan(l, false, repayAmt[l.id], repayAcc[l.id])}>Sodh korechi</button></div></div>; }) : <p className="mut">Kono baki loan nei — sob sodh hoyeche.</p>}<h3>Sodh hoyeche</h3>{paidLoans.length ? paidLoans.map((l) => <div key={l.id} className="tx"><div><b>{l.person}</b> ✓<br /><span className="mut">{l.kind === "lent" ? "Dhar diyechilam" : "Dhar niyechilam"} {fmt(l.amount)} · {l.account}</span></div><span className="mut">{l.repayments.length ? "Sodh: " + l.repayments[l.repayments.length - 1].date : ""}</span></div>) : <p className="mut">Ekhono kono loan sodh hoyni.</p>}{(!state.loans?.length && legacyLoans.length > 0) && <><h3>Purono loan hisab</h3>{legacyLoans.map(([p, v]) => <div key={p} className="tx"><div><b>{p}</b><br /><span className="mut">Dilam {fmt(v.lent)} · Nilam {fmt(v.borrowed)}</span></div><b>{v.lent - v.borrowed > 0 ? "Pabe " + fmt(v.lent - v.borrowed) : v.lent - v.borrowed < 0 ? "Dibe " + fmt(v.borrowed - v.lent) : "Clear"}</b></div>)}</>}</div>
        <div className="card"><h2>CSV backup</h2><div className="row"><button onClick={exportCsv}>Export CSV</button><label style={{ flex: 1, textAlign: "center", background: "#f1f5f9", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: 10, padding: 11, cursor: "pointer" }}>Import CSV<input type="file" accept=".csv" style={{ display: "none" }} onChange={importCsv} /></label></div><p className="mut">Onno phone e data nite hole ekhane Export kore oi phone e Import koro. Format: date,type,category,account,note,amount.</p></div>
        <div className="card"><h2>iPhone e app er moto</h2><p className="mut">Safari te khule Share → Add to Home Screen chaple home screen theke app er moto cholbe.</p></div>
      </>}
      <div className="nav"><button className={view === "hisab" ? "on" : ""} onClick={() => setView("hisab")}>Hisab</button><button className={view === "report" ? "on" : ""} onClick={() => setView("report")}>Report</button><button className={view === "account" ? "on" : ""} onClick={() => setView("account")}>Account</button></div>
    </div>
  );
}
