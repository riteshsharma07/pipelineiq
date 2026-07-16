"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowDownUp,
  BarChart3,
  Building2,
  CalendarClock,
  Check,
  Command,
  Download,
  Gauge,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

import { stages, type Role, type Stage } from "@/lib/validators";

type User = { id: string; name: string; email: string; role: Role };
type Deal = {
  id: string;
  company: string;
  contact: string;
  value: number;
  stage: Stage;
  probability: number;
  closeDate: string;
  nextStep: string;
  ownerId: string;
  ownerName: string;
  updatedAt: string;
};
type AuditEntry = { id: string; actorName: string; action: string; entity: string; entityId: string; createdAt: string };
type SortKey = "company" | "value" | "stage" | "closeDate" | "updatedAt";
type View = "pipeline" | "forecast" | "accounts" | "tasks";

const blankDeal = {
  company: "",
  contact: "",
  value: 10000,
  stage: "Discovery" as Stage,
  probability: 25,
  closeDate: "2026-08-30",
  nextStep: "",
  ownerId: "",
};

const viewLabels: Record<View, string> = {
  pipeline: "Pipeline",
  forecast: "Forecast",
  accounts: "Accounts",
  tasks: "Tasks",
};

export function Dashboard() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [users, setUsers] = useState<User[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<Stage | "All">("All");
  const [sort, setSort] = useState<SortKey>("updatedAt");
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [view, setView] = useState<View>("pipeline");
  const [commandOpen, setCommandOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [auth, setAuth] = useState({ name: "", email: "demo@pipelineiq.dev", password: "demo1234" });
  const [editing, setEditing] = useState<(typeof blankDeal & { id?: string }) | null>(null);

  const canWrite = user?.role !== "viewer";

  async function loadMe() {
    const response = await fetch("/api/me", { cache: "no-store" });
    const data = await response.json();
    setUser(data.user);
    setUsers(data.users ?? []);
    setAudit(data.audit ?? []);
  }

  async function loadDeals() {
    if (!user) return;
    setLoading(true);
    const params = new URLSearchParams({ q, stage, sort, dir });
    const response = await fetch(`/api/deals?${params.toString()}`, { cache: "no-store" });
    if (response.ok) {
      const data = await response.json();
      setDeals(data.rows);
      setTotal(data.total);
    }
    setLoading(false);
  }

  useEffect(() => {
    // Dashboard data is loaded from authenticated API routes after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMe().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadDeals, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, q, stage, sort, dir]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (event.key === "Escape") setCommandOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const metrics = useMemo(() => {
    const open = deals.filter((deal) => !["Won", "Lost"].includes(deal.stage));
    const pipeline = open.reduce((sum, deal) => sum + deal.value, 0);
    const weighted = open.reduce((sum, deal) => sum + (deal.value * deal.probability) / 100, 0);
    const average = open.length ? pipeline / open.length : 0;
    const health = Math.min(99, Math.round((weighted / Math.max(pipeline, 1)) * 100 + open.length * 5));
    return { pipeline, weighted, average, health, open: open.length, won: deals.filter((deal) => deal.stage === "Won").length };
  }, [deals]);

  const stageTotals = useMemo(
    () =>
      stages.map((item) => ({
        stage: item,
        count: deals.filter((deal) => deal.stage === item).length,
        value: deals.filter((deal) => deal.stage === item).reduce((sum, deal) => sum + deal.value, 0),
      })),
    [deals],
  );

  const accountSummaries = useMemo(() => {
    return deals.map((deal) => ({
      ...deal,
      risk: deal.probability < 35 ? "High risk" : deal.closeDate < "2026-08-15" ? "Close soon" : "On track",
      weighted: (deal.value * deal.probability) / 100,
    }));
  }, [deals]);

  const tasks = useMemo(() => {
    return deals
      .filter((deal) => !["Won", "Lost"].includes(deal.stage))
      .map((deal, index) => ({
        id: deal.id,
        label: deal.nextStep,
        company: deal.company,
        owner: deal.ownerName,
        due: index % 2 === 0 ? "Today" : "This week",
        impact: (deal.value * deal.probability) / 100,
      }))
      .sort((a, b) => b.impact - a.impact);
  }, [deals]);

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const response = await fetch(`/api/auth/${authMode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(auth),
    });
    const data = await response.json();
    setSaving(false);
    if (!response.ok) return setToast(data.error);
    setToast("Signed in. Forecast is ready.");
    await loadMe();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setDeals([]);
  }

  async function saveDeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    const method = editing.id ? "PUT" : "POST";
    const url = editing.id ? `/api/deals/${editing.id}` : "/api/deals";
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    const data = await response.json();
    setSaving(false);
    if (!response.ok) return setToast(data.error);
    setToast(editing.id ? "Deal updated." : "Deal created.");
    setEditing(null);
    await loadMe();
    await loadDeals();
  }

  async function removeDeal(id: string) {
    const response = await fetch(`/api/deals/${id}`, { method: "DELETE" });
    if (!response.ok) return setToast("Could not delete this deal.");
    setToast("Deal moved to soft-delete archive.");
    await loadMe();
    await loadDeals();
  }

  function beginCreate() {
    setEditing({ ...blankDeal, ownerId: user?.id ?? users[0]?.id ?? "" });
  }

  if (user === undefined || (loading && !user)) return <StatusScreen label="Loading secure workspace" />;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f6f5f0] text-[#16211d]">
        <section className="grid min-h-screen lg:grid-cols-[1.08fr_0.92fr]">
          <div className="flex flex-col justify-between bg-[#13382f] px-6 py-8 text-white sm:px-10 lg:px-14">
            <nav className="flex items-center justify-between">
              <span className="text-lg font-semibold">PipelineIQ</span>
              <div className="flex items-center gap-4 text-sm text-[#bce6d5]">
                <a href="/docs/getting-started">Docs</a>
                <a href="https://github.com/riteshsharma07/pipelineiq">GitHub</a>
              </div>
            </nav>
            <div className="max-w-3xl py-14">
              <p className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-[#8ddfbf]">B2B sales pipeline CRM</p>
              <h1 className="max-w-4xl text-5xl font-semibold leading-tight text-white sm:text-6xl">Forecast revenue from every active deal in one focused workspace.</h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-[#d7eee5]">
                Track contacts, weighted value, next steps, ownership, activity history, and board-level forecast risk with a real database and secure sessions.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a className="primary-button bg-white text-[#13382f]" href="#login">Open demo</a>
                <a className="secondary-button border-white/30 text-white" href="/docs/features">Read features</a>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {["Pipeline board", "Forecast analytics", "Task command center"].map((item) => (
                <div key={item} className="border border-white/18 bg-white/8 p-4">
                  <Check className="mb-3 size-5 text-[#8ddfbf]" />
                  <p className="font-medium">{item}</p>
                </div>
              ))}
            </div>
          </div>
          <div id="login" className="flex items-center justify-center px-6 py-10">
            <form onSubmit={submitAuth} className="w-full max-w-md border border-[#d8d2c1] bg-white p-6 shadow-sm">
              <div className="mb-6 flex rounded-md border border-[#d8d2c1] p-1">
                {(["login", "register"] as const).map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    onClick={() => setAuthMode(mode)}
                    className={`h-10 flex-1 rounded text-sm font-semibold ${authMode === mode ? "bg-[#13382f] text-white" : "text-[#58645e]"}`}
                  >
                    {mode === "login" ? "Sign in" : "Create account"}
                  </button>
                ))}
              </div>
              {authMode === "register" && <label className="field">Name<input value={auth.name} onChange={(event) => setAuth({ ...auth, name: event.target.value })} /></label>}
              <label className="field">Email<input type="email" value={auth.email} onChange={(event) => setAuth({ ...auth, email: event.target.value })} /></label>
              <label className="field">Password<input type="password" value={auth.password} onChange={(event) => setAuth({ ...auth, password: event.target.value })} /></label>
              <button className="primary-button mt-5 w-full" disabled={saving}>{saving ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}{authMode === "login" ? "Open dashboard" : "Create workspace"}</button>
              <button type="button" className="mt-3 h-11 w-full border border-[#d8d2c1] text-sm font-semibold" onClick={() => setAuth({ name: "", email: "demo@pipelineiq.dev", password: "demo1234" })}>Use demo@pipelineiq.dev / demo1234</button>
              <p className="mt-4 text-xs leading-5 text-[#607067]">Local development uses SQLite. Production demo requests use the same repository layer with a seeded runtime store when SQLite is unavailable.</p>
              {toast && <p className="mt-4 text-sm text-[#8f3d28]">{toast}</p>}
            </form>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f5f0] text-[#16211d]">
      <header className="border-b border-[#d8d2c1] bg-white/85 px-4 py-4 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div><p className="text-sm font-semibold text-[#607067]">PipelineIQ</p><h1 className="text-2xl font-semibold">Revenue command center</h1></div>
          <div className="flex flex-wrap items-center gap-2">
            {(["pipeline", "forecast", "accounts", "tasks"] as View[]).map((item) => (
              <button key={item} className={view === item ? "primary-button" : "secondary-button"} onClick={() => setView(item)}>
                {viewIcon(item)} {viewLabels[item]}
              </button>
            ))}
            <button className="secondary-button" onClick={() => setCommandOpen(true)}><Command className="size-4" /> Command</button>
            <span className="hidden text-right text-sm text-[#607067] sm:block">{user.name} - {user.role}</span>
            <button className="icon-button" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut className="size-5" /></button>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
        <Metric label="Open pipeline" value={money(metrics.pipeline)} />
        <Metric label="Weighted forecast" value={money(metrics.weighted)} />
        <Metric label="Average deal" value={money(metrics.average)} />
        <Metric label="Forecast health" value={`${metrics.health}%`} />
        <Metric label="Won deals" value={String(metrics.won)} />
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-10 sm:px-6 lg:grid-cols-[1fr_330px]">
        <div className="min-w-0">
          <Toolbar
            q={q}
            stage={stage}
            sort={sort}
            dir={dir}
            canWrite={canWrite}
            onSearch={setQ}
            onStage={setStage}
            onSort={setSort}
            onDir={() => setDir(dir === "asc" ? "desc" : "asc")}
            onCreate={beginCreate}
          />

          {view === "pipeline" && (
            <PipelineView loading={loading} deals={deals} total={total} q={q} stage={stage} canWrite={canWrite} onReset={() => { setQ(""); setStage("All"); }} onEdit={(deal) => setEditing(dealToForm(deal))} onDelete={removeDeal} />
          )}
          {view === "forecast" && <ForecastView stageTotals={stageTotals} deals={deals} metrics={metrics} />}
          {view === "accounts" && <AccountsView accounts={accountSummaries} onEdit={(deal) => setEditing(dealToForm(deal))} />}
          {view === "tasks" && <TasksView tasks={tasks} users={users} />}
        </div>

        <aside className="space-y-4">
          <div className="border border-[#d8d2c1] bg-white p-4">
            <h2 className="font-semibold">Demo script</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-[#607067]">
              <li>Sign in and show the five forecast metrics.</li>
              <li>Search/filter the pipeline, then edit a deal.</li>
              <li>Open Forecast and explain weighted revenue by stage.</li>
              <li>Open Accounts and show risk labels by customer.</li>
              <li>Open Tasks, export CSV, and show the audit log.</li>
            </ol>
          </div>
          <div className="border border-[#d8d2c1] bg-white p-4">
            <h2 className="font-semibold">Access model</h2>
            <p className="mt-2 text-sm leading-6 text-[#607067]">Admins can manage all deals. Members can manage owned deals. Viewers get read-only visibility. Mutations are authorized server-side.</p>
          </div>
          <div className="border border-[#d8d2c1] bg-white p-4">
            <h2 className="font-semibold">Activity log</h2>
            <div className="mt-3 space-y-3">{audit.length === 0 ? <p className="text-sm text-[#607067]">No activity yet.</p> : audit.map((entry) => <div key={entry.id} className="border-l-2 border-[#557a68] pl-3 text-sm"><p className="font-medium">{entry.actorName} {entry.action} a {entry.entity}</p><p className="text-[#607067]">{new Date(entry.createdAt).toLocaleString()}</p></div>)}</div>
          </div>
        </aside>
      </section>

      {commandOpen && <CommandPalette onClose={() => setCommandOpen(false)} onView={(next) => { setView(next); setCommandOpen(false); }} onCreate={() => { beginCreate(); setCommandOpen(false); }} />}
      {toast && <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 bg-[#13382f] px-4 py-3 text-sm font-medium text-white shadow-lg"><Check className="size-4" />{toast}<button onClick={() => setToast("")} aria-label="Dismiss notification"><X className="size-4" /></button></div>}
      {editing && <DealModal editing={editing} users={users} saving={saving} onChange={setEditing} onClose={() => setEditing(null)} onSubmit={saveDeal} />}
    </div>
  );
}

function Toolbar({ q, stage, sort, dir, canWrite, onSearch, onStage, onSort, onDir, onCreate }: {
  q: string;
  stage: Stage | "All";
  sort: SortKey;
  dir: "asc" | "desc";
  canWrite: boolean;
  onSearch: (value: string) => void;
  onStage: (value: Stage | "All") => void;
  onSort: (value: SortKey) => void;
  onDir: () => void;
  onCreate: () => void;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 border border-[#d8d2c1] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="grid gap-3 sm:grid-cols-[1fr_160px_160px]">
        <label className="relative"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-[#607067]" /><input className="h-10 w-full border border-[#d8d2c1] pl-9 pr-3 text-sm" placeholder="Search company, contact, next step" value={q} onChange={(event) => onSearch(event.target.value)} /></label>
        <select className="h-10 border border-[#d8d2c1] px-3 text-sm" value={stage} onChange={(event) => onStage(event.target.value as Stage | "All")}><option>All</option>{stages.map((item) => <option key={item}>{item}</option>)}</select>
        <select className="h-10 border border-[#d8d2c1] px-3 text-sm" value={sort} onChange={(event) => onSort(event.target.value as SortKey)}><option value="updatedAt">Recently updated</option><option value="company">Company</option><option value="value">Value</option><option value="stage">Stage</option><option value="closeDate">Close date</option></select>
      </div>
      <div className="flex gap-2">
        <button className="icon-button" onClick={onDir} aria-label="Toggle sort direction" title={`Sort ${dir}`}><ArrowDownUp className="size-5" /></button>
        <a className="icon-button" href={`/api/deals/export?${new URLSearchParams({ q, stage, sort, dir }).toString()}`} aria-label="Export CSV" title="Export CSV"><Download className="size-5" /></a>
        {canWrite && <button className="primary-button" onClick={onCreate}><Plus className="size-4" /> Deal</button>}
      </div>
    </div>
  );
}

function PipelineView({ loading, deals, total, q, stage, canWrite, onReset, onEdit, onDelete }: {
  loading: boolean;
  deals: Deal[];
  total: number;
  q: string;
  stage: Stage | "All";
  canWrite: boolean;
  onReset: () => void;
  onEdit: (deal: Deal) => void;
  onDelete: (id: string) => void;
}) {
  if (loading) return <StatusScreen label="Loading deals" compact />;
  if (deals.length === 0) {
    return (
      <div className="border border-[#d8d2c1] bg-white p-10 text-center">
        <BarChart3 className="mx-auto mb-3 size-9 text-[#557a68]" />
        <h2 className="text-xl font-semibold">{q || stage !== "All" ? "No deals match this view" : "No deals yet"}</h2>
        <p className="mt-2 text-[#607067]">{q || stage !== "All" ? "Reset filters or broaden the search." : "Create the first opportunity to start forecasting."}</p>
        {(q || stage !== "All") && <button className="primary-button mx-auto mt-5" onClick={onReset}>Reset filters</button>}
      </div>
    );
  }
  return (
    <div className="border border-[#d8d2c1] bg-white">
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-[#edf1ed] text-xs uppercase text-[#607067]"><tr><th className="px-4 py-3">Company</th><th className="px-4 py-3">Stage</th><th className="px-4 py-3">Value</th><th className="px-4 py-3">Forecast</th><th className="px-4 py-3">Owner</th><th className="px-4 py-3">Next step</th><th className="px-4 py-3">Actions</th></tr></thead>
          <tbody>{deals.map((deal) => <DealRow key={deal.id} deal={deal} canWrite={canWrite} onEdit={() => onEdit(deal)} onDelete={() => onDelete(deal.id)} />)}</tbody>
        </table>
      </div>
      <div className="grid gap-3 p-3 lg:hidden">{deals.map((deal) => <DealCard key={deal.id} deal={deal} canWrite={canWrite} onEdit={() => onEdit(deal)} onDelete={() => onDelete(deal.id)} />)}</div>
      <p className="border-t border-[#d8d2c1] px-4 py-3 text-sm text-[#607067]">{total} deal records match this view.</p>
    </div>
  );
}

function ForecastView({ stageTotals, deals, metrics }: { stageTotals: Array<{ stage: Stage; count: number; value: number }>; deals: Deal[]; metrics: { pipeline: number; weighted: number; health: number; open: number } }) {
  const max = Math.max(...stageTotals.map((item) => item.value), 1);
  const best = deals.filter((deal) => !["Won", "Lost"].includes(deal.stage)).sort((a, b) => (b.value * b.probability) - (a.value * a.probability)).slice(0, 4);
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <section className="border border-[#d8d2c1] bg-white p-4">
        <h2 className="text-xl font-semibold">Stage-weighted forecast</h2>
        <p className="mt-1 text-sm text-[#607067]">Shows where revenue is concentrated and which stage needs attention.</p>
        <div className="mt-5 space-y-4">
          {stageTotals.map((item) => (
            <div key={item.stage}>
              <div className="mb-1 flex items-center justify-between text-sm"><span className="font-medium">{item.stage} · {item.count} deals</span><span>{money(item.value)}</span></div>
              <div className="h-3 bg-[#edf1ed]"><div className="h-3 bg-[#557a68]" style={{ width: `${Math.max(4, (item.value / max) * 100)}%` }} /></div>
            </div>
          ))}
        </div>
      </section>
      <section className="space-y-4">
        <div className="border border-[#d8d2c1] bg-white p-4"><Gauge className="mb-3 size-7 text-[#557a68]" /><h2 className="font-semibold">Forecast health</h2><p className="mt-2 text-4xl font-semibold">{metrics.health}%</p><p className="mt-2 text-sm text-[#607067]">{money(metrics.weighted)} weighted from {metrics.open} open deals.</p></div>
        <div className="border border-[#d8d2c1] bg-white p-4"><h2 className="font-semibold">Top weighted deals</h2><div className="mt-3 space-y-3">{best.map((deal) => <div key={deal.id} className="flex justify-between gap-3 text-sm"><span>{deal.company}</span><strong>{money((deal.value * deal.probability) / 100)}</strong></div>)}</div></div>
      </section>
    </div>
  );
}

function AccountsView({ accounts, onEdit }: { accounts: Array<Deal & { risk: string; weighted: number }>; onEdit: (deal: Deal) => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {accounts.map((account) => (
        <article key={account.id} className="border border-[#d8d2c1] bg-white p-4">
          <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{account.company}</h2><p className="text-sm text-[#607067]">{account.contact} · {account.ownerName}</p></div><StagePill stage={account.stage} /></div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-[#607067]">Value</dt><dd className="font-semibold">{money(account.value)}</dd></div>
            <div><dt className="text-[#607067]">Weighted</dt><dd className="font-semibold">{money(account.weighted)}</dd></div>
            <div><dt className="text-[#607067]">Close date</dt><dd className="font-semibold">{account.closeDate}</dd></div>
            <div><dt className="text-[#607067]">Signal</dt><dd className="font-semibold">{account.risk}</dd></div>
          </dl>
          <p className="mt-4 text-sm leading-6 text-[#607067]">{account.nextStep}</p>
          <button className="secondary-button mt-4" onClick={() => onEdit(account)}>Open account</button>
        </article>
      ))}
    </div>
  );
}

function TasksView({ tasks, users }: { tasks: Array<{ id: string; label: string; company: string; owner: string; due: string; impact: number }>; users: User[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <section className="border border-[#d8d2c1] bg-white p-4">
        <h2 className="text-xl font-semibold">Next-step board</h2>
        <p className="mt-1 text-sm text-[#607067]">Tasks are generated from live deal next steps and sorted by weighted revenue impact.</p>
        <div className="mt-4 space-y-3">{tasks.map((task) => <div key={task.id} className="flex flex-col gap-3 border border-[#e5dfd0] p-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-medium">{task.label}</p><p className="text-sm text-[#607067]">{task.company} · {task.owner}</p></div><div className="flex items-center gap-2 text-sm"><span className="bg-[#edf1ed] px-2 py-1">{task.due}</span><strong>{money(task.impact)}</strong></div></div>)}</div>
      </section>
      <section className="border border-[#d8d2c1] bg-white p-4">
        <h2 className="font-semibold">Team workload</h2>
        <div className="mt-4 space-y-3">{users.map((member) => <div key={member.id} className="flex items-center justify-between border-b border-[#e5dfd0] pb-3 text-sm"><span>{member.name}</span><span className="font-semibold">{member.role}</span></div>)}</div>
      </section>
    </div>
  );
}

function CommandPalette({ onClose, onView, onCreate }: { onClose: () => void; onView: (view: View) => void; onCreate: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 p-4 pt-24">
      <div className="w-full max-w-xl border border-[#d8d2c1] bg-white p-3 shadow-xl">
        <div className="flex items-center gap-2 border-b border-[#d8d2c1] px-2 pb-3"><Command className="size-5 text-[#557a68]" /><p className="font-semibold">Command palette</p><button className="ml-auto icon-button" onClick={onClose} aria-label="Close"><X className="size-4" /></button></div>
        <div className="mt-3 grid gap-2">
          <CommandButton icon={<LayoutDashboard className="size-4" />} label="Open pipeline board" onClick={() => onView("pipeline")} />
          <CommandButton icon={<BarChart3 className="size-4" />} label="Open forecast analytics" onClick={() => onView("forecast")} />
          <CommandButton icon={<Building2 className="size-4" />} label="Open account insights" onClick={() => onView("accounts")} />
          <CommandButton icon={<CalendarClock className="size-4" />} label="Open task board" onClick={() => onView("tasks")} />
          <CommandButton icon={<Plus className="size-4" />} label="Create a new deal" onClick={onCreate} />
        </div>
      </div>
    </div>
  );
}

function CommandButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return <button className="flex min-h-11 items-center gap-3 rounded border border-[#e5dfd0] px-3 text-left text-sm font-semibold hover:bg-[#edf1ed]" onClick={onClick}>{icon}{label}</button>;
}

function DealModal({ editing, users, saving, onChange, onClose, onSubmit }: {
  editing: typeof blankDeal & { id?: string };
  users: User[];
  saving: boolean;
  onChange: (deal: typeof blankDeal & { id?: string }) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/35 p-4">
      <form onSubmit={onSubmit} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#d8d2c1] bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">{editing.id ? "Edit deal" : "Create deal"}</h2><button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X className="size-5" /></button></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field">Company<input value={editing.company} onChange={(event) => onChange({ ...editing, company: event.target.value })} /></label>
          <label className="field">Contact<input value={editing.contact} onChange={(event) => onChange({ ...editing, contact: event.target.value })} /></label>
          <label className="field">Value<input type="number" value={editing.value} onChange={(event) => onChange({ ...editing, value: Number(event.target.value) })} /></label>
          <label className="field">Close date<input type="date" value={editing.closeDate} onChange={(event) => onChange({ ...editing, closeDate: event.target.value })} /></label>
          <label className="field">Stage<select value={editing.stage} onChange={(event) => onChange({ ...editing, stage: event.target.value as Stage })}>{stages.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="field">Probability<input type="number" min="0" max="100" value={editing.probability} onChange={(event) => onChange({ ...editing, probability: Number(event.target.value) })} /></label>
          <label className="field sm:col-span-2">Owner<select value={editing.ownerId} onChange={(event) => onChange({ ...editing, ownerId: event.target.value })}>{users.map((item) => <option key={item.id} value={item.id}>{item.name} - {item.role}</option>)}</select></label>
          <label className="field sm:col-span-2">Next step<textarea value={editing.nextStep} onChange={(event) => onChange({ ...editing, nextStep: event.target.value })} /></label>
        </div>
        <button className="primary-button mt-5" disabled={saving}>{saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Save deal</button>
      </form>
    </div>
  );
}

function DealRow({ deal, canWrite, onEdit, onDelete }: { deal: Deal; canWrite: boolean; onEdit: () => void; onDelete: () => void }) {
  return (
    <tr className="border-t border-[#e5dfd0]">
      <td className="px-4 py-3"><p className="font-medium">{deal.company}</p><p className="text-[#607067]">{deal.contact}</p></td>
      <td className="px-4 py-3"><StagePill stage={deal.stage} /></td>
      <td className="px-4 py-3">{money(deal.value)}</td>
      <td className="px-4 py-3">{money((deal.value * deal.probability) / 100)}<p className="text-xs text-[#607067]">{deal.probability}%</p></td>
      <td className="px-4 py-3">{deal.ownerName}</td>
      <td className="max-w-xs px-4 py-3">{deal.nextStep}</td>
      <td className="px-4 py-3">{canWrite ? <div className="flex gap-2"><button className="secondary-button" onClick={onEdit}>Edit</button><button className="icon-button" onClick={onDelete} aria-label={`Delete ${deal.company}`} title="Delete"><Trash2 className="size-4" /></button></div> : <span className="text-xs text-[#607067]">Read-only</span>}</td>
    </tr>
  );
}

function DealCard({ deal, canWrite, onEdit, onDelete }: { deal: Deal; canWrite: boolean; onEdit: () => void; onDelete: () => void }) {
  return (
    <article className="border border-[#d8d2c1] p-4">
      <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{deal.company}</h2><p className="text-sm text-[#607067]">{deal.contact}</p></div><StagePill stage={deal.stage} /></div>
      <p className="mt-3 text-sm">{deal.nextStep}</p>
      <div className="mt-4 flex items-center justify-between text-sm"><span>{money(deal.value)}</span><span>{deal.probability}% weighted</span></div>
      {canWrite && <div className="mt-4 flex gap-2"><button className="secondary-button" onClick={onEdit}>Edit</button><button className="secondary-button" onClick={onDelete}>Delete</button></div>}
    </article>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <article className="border border-[#d8d2c1] bg-white p-4"><p className="text-sm text-[#607067]">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></article>;
}

function StagePill({ stage }: { stage: Stage }) {
  return <span className="inline-flex min-h-7 items-center bg-[#e8f3ee] px-2.5 text-xs font-semibold text-[#13382f]">{stage}</span>;
}

function StatusScreen({ label, compact = false }: { label: string; compact?: boolean }) {
  return <div className={`flex items-center justify-center gap-3 ${compact ? "h-56" : "min-h-screen"} bg-[#f6f5f0] text-[#607067]`}><Loader2 className="size-5 animate-spin" />{label}</div>;
}

function viewIcon(view: View) {
  const icons = {
    pipeline: <LayoutDashboard className="size-4" />,
    forecast: <BarChart3 className="size-4" />,
    accounts: <Building2 className="size-4" />,
    tasks: <CalendarClock className="size-4" />,
  };
  return icons[view];
}

function dealToForm(deal: Deal) {
  return { id: deal.id, company: deal.company, contact: deal.contact, value: deal.value, stage: deal.stage, probability: deal.probability, closeDate: deal.closeDate, nextStep: deal.nextStep, ownerId: deal.ownerId };
}

function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}
