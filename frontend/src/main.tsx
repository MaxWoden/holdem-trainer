import "@fontsource-variable/inter";
import "@fontsource-variable/unbounded";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { AuthPage } from "./pages/AuthPage";
import { currentUser, endSession, type User } from "./session";
import GuidePage from "./pages/GuidePage";
import { AnalysisPage, HistoryPage, DetailPage } from "./pages/PokerPages";
import HandsPage from "./pages/HandsPage";
import "./globals.css";
import "./pages/guide.css";

import "./pages/admin.css";
import DuelsPage from "./pages/DuelsPage";
import { DuelTable } from "./pages/DuelTable";
import HomePage from "./pages/HomePage";
import { Directory, Tables, Round, StaffProfile } from "./pages/StaffPages";
import { RankingPage } from "./pages/Ranking";
import { Load } from "./Load";
import { NavLinks } from "@/components/layout/NavLinks";
import { formatChips } from "@/lib/format";

function GuideLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return <Link to={href} className={className}>{children}</Link>;
}
function Room({account}:{account:string}) {
  const {id = ""} = useParams();
  return <DuelTable key={account + id} id={id}/>;
}
const sessionNotice = "fishka:session";

function notifyTabs(action: "login" | "logout") {
  try { localStorage.setItem(sessionNotice, JSON.stringify({ action, time: Date.now() })); }
  catch { /* The current tab still works if browser storage is disabled. */ }
}

function App() {
  const [user, setUser] = useState<User | null>();
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const sessionVersion = useRef(0);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== sessionNotice || !event.newValue) return;
      let action: unknown;
      try { action = JSON.parse(event.newValue).action; } catch { return; }
      if (action !== "login" && action !== "logout") return;
      sessionVersion.current++;
      setError("");
      if (action === "logout") setUser(null);
      else { setUser(undefined); retry(n => n + 1); }
    }
    function expired() { sessionVersion.current++; setUser(null); }
    function restored(event: PageTransitionEvent) {
      if (event.persisted) { sessionVersion.current++; setUser(undefined); retry(n => n + 1); }
    }
    window.addEventListener("storage", sync);
    window.addEventListener("fishka:session-expired", expired);
    window.addEventListener("pageshow", restored);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("fishka:session-expired", expired);
      window.removeEventListener("pageshow", restored);
    };
  }, []);

  useEffect(() => {
    const version = sessionVersion.current;
    let active = true;
    currentUser().then(value => { if (active && version === sessionVersion.current) setUser(value); })
      .catch(() => { if (active && version === sessionVersion.current) setError("Не удалось проверить сессию"); });
    return () => { active = false; };
  }, [attempt]);

  async function logout() {
    setLoggingOut(true);
    setError("");
    try {
      await endSession();
      sessionVersion.current++;
      notifyTabs("logout");
      setUser(null);
    } catch { setError("Не удалось выйти. Попробуй ещё раз."); }
    finally { setLoggingOut(false); }
  }
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const reload = () => setRevision(v => v + 1);
    window.addEventListener("wallet-change", reload);
    return () => window.removeEventListener("wallet-change", reload);
  }, []);
  const manager = user?.role === "ADMIN" || user?.role === "MANAGER";
  const balance = <Load<{balanceCents:number}> key={user?.id} path="/wallets" revision={revision}>{w => <span>{formatChips(w.balanceCents)} фишек</span>}</Load>;
  const staff = (page: ReactNode) => user === undefined ? <p>Проверяем сессию…</p> : manager ?
    <div className="staff-panel">{page}</div> : <Navigate to={user ? "/poker-analysis" : "/login"} replace />;
  return <div className="flex min-h-dvh flex-col">
    <header className="site-header sticky top-0 z-30 border-b border-line bg-bg/95">
      <div className="site-header-inner mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-display text-xl text-gold"><span aria-hidden className="h-7 w-7 rounded-full border-4 border-dashed border-gold"/>Фишка</Link>
        <NavLinks manager={manager}/>
        <div className="ml-auto min-w-0 text-right">{user ? <><Link className="block truncate rounded-full border border-line px-3 py-1 text-gold hover:border-gold" to="/profile" title="Открыть профиль">Профиль · {user.name}</Link>{balance}</> :
          user === null && <Link to="/login">Войти</Link>}</div>
      </div>
    </header>
    <main className={"mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-10" + (pathname.startsWith("/poker-guide") ? " guide" : "")}>
    {error && <p role="alert">{error} {user === undefined && <button onClick={() => { setError(""); retry(i => i + 1); }}>Повторить</button>}</p>}
    <Routes>
      {["login", "register"].map(route => <Route key={route} path={"/" + route} element={
        user === undefined ? <p>Проверяем сессию…</p> :
        <AuthPage key={route} register={route === "register"} onLogin={value => {
          sessionVersion.current++; setUser(value); notifyTabs("login");
        }} />
      } />)}
      <Route path="/poker-analysis" element={<AnalysisPage key={user?.id ?? "guest"} />} />
      <Route path="/poker-history" element={user === null ? <Navigate to="/login" replace /> : user && <HistoryPage key={user.id} />} />
      <Route path="/history/:id" element={user === null ? <Navigate to="/login" replace /> : user && <DetailPage key={user.id} />} />
      <Route path="/profile" element={user === undefined ? <p>Проверяем сессию…</p> : !user ?
        <Navigate to="/login" replace /> :
        <section className="mx-auto max-w-md space-y-5 rounded-card border border-line bg-surface p-6">
          <h1 className="font-display text-2xl">Профиль</h1>
          <dl className="space-y-3">
            <div><dt className="text-sm text-muted">Имя</dt><dd className="wrap-anywhere">{user.name}</dd></div>
            <div><dt className="text-sm text-muted">Электронная почта</dt><dd className="wrap-anywhere">{user.email ?? "—"}</dd></div>
            <div><dt className="text-sm text-muted">Баланс</dt><dd>{balance}</dd></div>
          </dl>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <Link className="text-gold underline" to={manager ? "/admin" : "/poker-analysis"}>{manager ? "Открыть админку" : "Открыть анализатор"}</Link>
            <button type="button" className="rounded-full border border-gold/60 px-5 py-2 font-semibold text-gold hover:bg-gold/10" disabled={loggingOut} onClick={logout}>
              {loggingOut ? "Выходим…" : "Выйти из аккаунта"}
            </button>
          </div>
        </section>} />
      <Route path="/" element={<HomePage user={user}/>} />
      <Route path="/poker-guide" element={<GuidePage Link={GuideLink} />} />
      <Route path="/poker-guide/hands" element={<HandsPage Link={GuideLink} />} />
      <Route path="/duels" element={<DuelsPage key={user?.id}/>} />
      <Route path="/duels/:id" element={<Room account={user?.id || "guest"}/>} />
      <Route path="/leaderboard" element={user ? <RankingPage me={user}/> : user === null ? <Navigate to="/login" replace/> : <p>Загрузка…</p>}/>
      <Route path="/admin" element={staff(<Directory/>)} />
      <Route path="/admin/:id" element={staff(user && <StaffProfile viewer={user}/>)} />
      <Route path="/admin/tables" element={staff(<Tables/>)} />
      <Route path="/admin/tables/:id" element={staff(<Round live/>)} />
      <Route path="/admin/rounds/:id" element={staff(<Round/>)} />
      <Route path="*" element={<section className="mx-auto grid max-w-lg justify-items-center gap-5 py-12 text-center"><h1 className="page-title">404 · Страница не найдена</h1><Link className="text-gold underline" to="/poker-guide">К справочнику</Link></section>} />
    </Routes>
  </main><footer className="border-t border-line p-6 text-center text-sm text-muted">Фишка · Учебный проект по техасскому холдему</footer></div>;
}

createRoot(document.getElementById("root")!).render(<BrowserRouter><App /></BrowserRouter>);
