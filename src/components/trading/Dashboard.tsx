import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Bell,
  User,
  TrendingUp,
  ArrowDownToLine,
  ArrowUpFromLine,
  Wallet,
  BarChart3,
  LineChart,
  UserCircle2,
  ArrowUpDown,
  MoreVertical,
  X,
} from "lucide-react";

import { toast, Toaster } from "sonner";
import { useSession } from "@/lib/session";
import { formatMoney, formatNumber } from "@/lib/format";
import {
  useAdminDeleteTransaction,
  usePublicSettings,

  useClosePosition,
  useIsAdmin,
  useMyPositions,
  useMyProfile,
  useMyTransactions,
  useOpenPosition,
  useSetMyLanguage,
  type Position,
  type Transaction,
} from "@/lib/data";
import { TradeView, InsightsView, PerformanceView, ProfileView } from "./views";
import { TransactionModal, OpenPositionModal, BrokerTopUpModal } from "./Modals";
import { NotificationsPanel, useNotificationItems } from "./Notifications";
import { getLang, setLang, useLang, useT } from "@/lib/i18n";
import { isLang, LOCALES } from "@/lib/i18n-dict";


type NavKey = "Accounts" | "Trade" | "Insights" | "Performance" | "Profile";
type Tab = "Open" | "Pending" | "Closed" | "History";

export function Dashboard() {
  const { user } = useSession();
  const nav = useNavigate();
  const userId = user?.id;
  const profile = useMyProfile(userId);
  const positions = useMyPositions(userId);
  const isAdmin = useIsAdmin(userId);
  const openPos = useOpenPosition();
  const closePos = useClosePosition();
  const settings = usePublicSettings();
  const transactions = useMyTransactions(userId);
  const history = transactions.data ?? [];
  const delTx = useAdminDeleteTransaction();
  const withdrawalsBlocked = !!profile.data?.withdrawals_blocked;
  const verified = !!profile.data?.verified;
  const t = useT();
  const lang = useLang();
  const saveLang = useSetMyLanguage();

  // The account's saved language wins; an account without one takes the browser's.
  const profileLoaded = !!profile.data;
  const profileLang = profile.data?.language ?? null;
  useEffect(() => {
    if (!profileLoaded) return;
    if (isLang(profileLang)) setLang(profileLang);
    else saveLang.mutate(getLang());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileLoaded, profileLang]);


  const [tab, setTab] = useState<Tab>("Open");
  const [navKey, setNavKey] = useState<NavKey>("Accounts");
  const [notifOpen, setNotifOpen] = useState(false);
  const notifItems = useNotificationItems(userId);
  const unreadCount = notifItems.filter((n) => n.unread).length;
  const [txModal, setTxModal] = useState<null | "deposit" | "withdrawal">(null);
  const [openModal, setOpenModal] = useState(false);

  const [brokerModal, setBrokerModal] = useState(false);
  const [txDetail, setTxDetail] = useState<Transaction | null>(null);

  // Live floating P/L engine.
  // - No admin verdict yet  -> the P/L oscillates between red and green.
  // - Admin forced win/loss -> the P/L slowly glides toward the target amount.
  const positionsRef = useRef<Position[]>([]);
  positionsRef.current = positions.data ?? [];
  const [liveMap, setLiveMap] = useState<Record<string, { pl: number; price: number }>>({});
  useEffect(() => {
    const id = setInterval(() => {
      setLiveMap((prev) => {
        const next: Record<string, { pl: number; price: number }> = {};
        for (const pos of positionsRef.current) {
          if (pos.status !== "open") continue;
          const stake = Number((pos as any).stake ?? 0) || Number(pos.lot) * 100;
          const cur = prev[pos.id] ?? { pl: 0, price: Number(pos.open_price) };
          let pl = cur.pl;
          if (pos.verdict === "force_win" || pos.verdict === "force_loss") {
            const raw = Math.abs(Number(pos.verdict_amount ?? stake)) || stake;
            const target = pos.verdict === "force_win" ? raw : -raw;
            pl = pl + (target - pl) * 0.05 + (Math.random() - 0.5) * raw * 0.008;
          } else {
            const amp = Math.max(stake * 0.25, 5);
            pl = pl * 0.88 + (Math.random() - 0.5) * amp * 0.5;
          }
          const dir = pos.side === "Sell" ? -1 : 1;
          const price = Number(pos.open_price) * (1 + (pl / Math.max(stake, 1)) * 0.004 * dir);
          next[pos.id] = { pl, price };
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);


  const p = profile.data;
  const balance = Number(p?.balance ?? 0);
  const currency = p?.currency ?? "USD";
  const realPositions = (positions.data ?? []).map((pos) => {
    const live = liveMap[pos.id];
    const isOpen = pos.status === "open";
    return {
      ...pos,
      live_price: isOpen && live ? Number(live.price.toFixed(3)) : Number(pos.current_price),
      live_pl: isOpen && live ? live.pl : Number(pos.pl),
      is_fake: false as const,
    };
  });

  const openPositions = realPositions.filter((x) => x.status === "open");
  const closedPositions = realPositions.filter((x) => x.status === "closed");
  const list = tab === "Open" ? openPositions : tab === "Closed" ? closedPositions : [];
  const totalOpenPL = openPositions.reduce((a, p) => a + p.live_pl, 0);


  // Secret admin trigger: 5 rapid taps on "Accounts"
  const tapCount = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSecretTap = () => {
    tapCount.current += 1;
    if (tapTimer.current) clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(() => { tapCount.current = 0; }, 1200);
    if (tapCount.current >= 5) {
      tapCount.current = 0;
      if (isAdmin.data) nav({ to: "/admin" });
    }
  };


  const requireVerified = () => {
    if (verified) return true;
    toast.error(t("unverified.toast"));
    return false;
  };

  const submitNew = (side: "Buy" | "Sell", lot: number, symbol: string, stake: number) => {
    if (!userId || !lot) return;
    if (!requireVerified()) return;
    openPos.mutate({ userId, side, lot, symbol, stake }, {
      onSuccess: () => toast.success(`${t(`side.${side}` as const)} ${lot.toFixed(2)} ${t("lot")} ${symbol}`),
      onError: (e: any) => toast.error(e.message),
    });
  };

  const closeAll = () => {
    if (!requireVerified()) return;
    const open = (positions.data ?? []).filter((x) => x.status === "open");
    if (open.length === 0) return toast(t("toast.noOpen"));
    open.forEach((pos) =>
      closePos.mutate({ ...pos, client_pl: liveMap[pos.id]?.pl ?? Number(pos.pl) }, { onError: (e: any) => toast.error(e.message) }),
    );
    toast.success(t("toast.closing", { n: open.length }));
  };


  return (
    <div className="min-h-screen min-w-0 mx-auto max-w-md pb-32">
      {navKey !== "Performance" && navKey !== "Trade" && navKey !== "Profile" && (
        <>
          <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 pt-6 pb-4">
            <h1 onClick={onSecretTap} className="text-3xl font-bold tracking-tight truncate select-none cursor-default">{t("nav.Accounts")}</h1>
            <div className="flex items-center gap-2 shrink-0">
              <IconBtn onClick={() => setNotifOpen(true)}>
                <span className="relative inline-flex">
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-primary text-[10px] font-bold leading-4 text-white text-center">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </span>
              </IconBtn>

              <IconBtn onClick={() => setNavKey("Profile")}>
                <User size={18} />
              </IconBtn>
            </div>
          </header>

          {!profile.isLoading && !verified && (
            <div className="mx-5 mb-3 rounded-xl border border-[var(--color-loss)]/40 bg-[color-mix(in_oklab,var(--color-loss)_12%,transparent)] px-4 py-3">
              <div className="text-sm font-semibold text-[var(--color-loss)]">{t("unverified.title")}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("unverified.body")}
              </p>
            </div>
          )}


          <section className="px-5">
            <div
              className="relative rounded-3xl border border-border/60 p-5 shadow-xl shadow-black/30 overflow-hidden"
              style={{ background: "var(--card-gradient)" }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
                    <span className="truncate font-semibold text-white/95">{p?.display_name ?? "…"}</span>
                    <span className="whitespace-nowrap text-muted-foreground text-xs"># {p?.account_id ?? "…"}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Tag>{!p?.status || p.status === "Real" ? t("acct.real") : p.status}</Tag>
                    <Tag>MT5</Tag>
                    <Tag accent>Pro</Tag>
                  </div>
                </div>
                <button className="p-1 -m-1 text-white/70 hover:text-white shrink-0" aria-label={t("accountMenu")}>
                  <MoreVertical size={18} />
                </button>
              </div>

              <div className="mt-4 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0">
                    <span className="max-w-full break-all text-[clamp(1.25rem,6.5vw,1.625rem)] font-bold tracking-tight tabular-nums text-foreground">
                      {formatMoney(balance, currency).replace(` ${currency}`, "")}
                    </span>
                    <span className="text-sm text-white/60">{currency}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2">
                <Action icon={<TrendingUp size={18} />} label={t("action.trade")} primary onClick={() => { if (requireVerified()) setOpenModal(true); }} />
                <Action icon={<ArrowDownToLine size={18} />} label={t("action.deposit")} onClick={() => { if (requireVerified()) setBrokerModal(true); }} />
                <Action
                  icon={<ArrowUpFromLine size={18} />}
                  label={t("action.withdraw")}
                  onClick={() => { if (requireVerified()) setTxModal("withdrawal"); }}
                />

              </div>
            </div>
          </section>

        </>
      )}

      {navKey === "Accounts" && (
        <>
          <nav className="px-3 sm:px-5 mt-6">
            <div className="flex items-stretch overflow-x-auto overscroll-x-contain border-b border-border/60">
              {(["Open", "Pending", "Closed", "History"] as const).map((tabKey) => {
                const active = tab === tabKey;
                const count =
                  tabKey === "Open" ? openPositions.length
                  : tabKey === "Closed" ? closedPositions.length
                  : tabKey === "History" ? history.length
                  : 0;
                return (
                  <button
                    key={tabKey}
                    onClick={() => setTab(tabKey)}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap px-2 py-3 text-xs sm:text-sm font-medium transition-colors ${
                      active ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {t(`tab.${tabKey}` as const)}
                    {count > 0 && (
                      <span className={`shrink-0 text-[10px] leading-none font-semibold px-1.5 py-1 rounded-full ${
                        active ? "bg-primary/20 text-primary" : "bg-surface-2/70 text-muted-foreground"
                      }`}>{count}</span>
                    )}
                    {active && <span className="absolute left-2 right-2 -bottom-px h-0.5 rounded-full bg-primary" />}
                  </button>
                );
              })}
            </div>
          </nav>

          {tab === "History" ? (
            history.length > 0 ? (
              <section className="mt-4 border-t border-border/60">
                {history.map((tx) => (
                  <button
                    key={tx.id}
                    onClick={() => setTxDetail(tx)}
                    className="w-full text-left grid grid-cols-[minmax(0,1fr)_auto] max-[380px]:grid-cols-1 items-center gap-x-3 gap-y-1 px-5 py-3 border-b border-border/60 bg-surface/30"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">{t(`kind.${tx.kind}` as const)}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {t(`method.${tx.method}` as const)} · {new Date(tx.created_at).toLocaleString(LOCALES[lang])}
                      </div>
                    </div>
                    <div className="text-right max-[380px]:text-left shrink-0 tabular-nums">
                      <div
                        className="text-sm font-semibold"
                        style={{ color: tx.kind === "deposit" ? "var(--color-profit)" : "var(--color-loss)" }}
                      >
                        {tx.kind === "deposit" ? "+" : "-"}{formatMoney(Number(tx.amount), tx.currency)}
                      </div>
                      <div className="text-[11px] text-muted-foreground">{t(`status.${tx.status}` as const)}</div>
                    </div>
                  </button>
                ))}
              </section>
            ) : (
              <section className="px-5 mt-4" />
            )
          ) : list.length > 0 ? (
            <section className="mt-4">
              <div className="flex items-center justify-between px-5 pb-2">
                <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-xs text-muted-foreground">{t("totalPL")}</span>
                  <span
                    className="text-sm font-semibold tabular-nums"
                    style={{ color: Number(p?.total_pl ?? 0) >= 0 ? "var(--color-profit)" : "var(--color-loss)" }}
                  >
                    {formatMoney(Number(p?.total_pl ?? 0), currency, true)}
                  </span>
                </div>
                <button className="text-muted-foreground p-1 rounded-md hover:bg-surface-2/60"><ArrowUpDown size={14} /></button>
              </div>

              <div className="border-t border-border/60">
                {tab === "Open" && Array.from(new Set(openPositions.map((x) => x.symbol))).map((sym) => {
                  const group = openPositions.filter((x) => x.symbol === sym);
                  return (
                    <SymbolSummary
                      key={sym}
                      symbol={sym}
                      count={group.length}
                      totalPL={group.reduce((a, x) => a + x.live_pl, 0)}
                      currency={currency}
                    />
                  );
                })}
                {list.map((pos) => (
                  <PositionRow
                    key={pos.id}
                    symbol={pos.symbol}
                    side={pos.side}
                    lot={Number(pos.lot)}
                    openPrice={Number(pos.open_price)}
                    currentPrice={pos.live_price}
                    pl={pos.live_pl}
                    currency={currency}
                    canClose={pos.status === "open"}
                    onClose={() => closePos.mutate({ ...pos, client_pl: pos.live_pl }, {
                      onSuccess: () => toast.success(t("toast.positionClosed")),
                      onError: (e: any) => toast.error(e.message),
                    })}
                  />
                ))}
              </div>
            </section>
          ) : (
            <section className="px-5 mt-4">
              <div className="rounded-2xl bg-surface/60 border border-border/60 p-10 text-center text-sm text-muted-foreground">
                {t(`empty.${tab}` as const)}
              </div>
            </section>
          )}
        </>
      )}

      {navKey === "Trade" && (
        <TradeView
          balance={balance}
          currency={currency}
          openPositions={openPositions}
          onNewOrder={() => { if (requireVerified()) setOpenModal(true); }}
          onCloseAll={closeAll}
          onClose={(pos) => {
            if (!requireVerified()) return;
            closePos.mutate({ ...(pos as any), client_pl: (pos as any).live_pl }, {
              onSuccess: () => toast.success(t("toast.positionClosed")),
              onError: (e: any) => toast.error(e.message),
            });
          }}
        />
      )}
      {navKey === "Insights" && <InsightsView />}
      {navKey === "Performance" && <PerformanceView />}
      {navKey === "Profile" && (
        <ProfileView
          profile={p}
          email={user?.email ?? ""}
        />
      )}

      <nav className="fixed bottom-0 left-0 right-0 w-full z-50">
        <div className="border-t border-border/60 bg-surface/98 backdrop-blur-lg shadow-[0_-8px_32px_rgba(0,0,0,0.45)] grid grid-cols-5">
          {([
            { key: "Accounts", icon: <Wallet size={18} /> },
            { key: "Trade", icon: <TrendingUp size={18} /> },
            { key: "Insights", icon: <BarChart3 size={18} /> },
            { key: "Performance", icon: <LineChart size={18} /> },
            { key: "Profile", icon: <UserCircle2 size={18} /> },
          ] as const).map((n) => (
            <NavItem
              key={n.key}
              icon={n.icon}
              label={t(`nav.${n.key}` as const)}
              active={navKey === n.key}
              onClick={() => setNavKey(n.key as NavKey)}
            />
          ))}
        </div>
      </nav>

      <TransactionModal
        open={!!txModal}
        onClose={() => setTxModal(null)}
        kind={txModal ?? "deposit"}
        userId={userId!}
        blocked={withdrawalsBlocked}
        onTopUp={() => setBrokerModal(true)}
      />
      <BrokerTopUpModal open={brokerModal} onClose={() => setBrokerModal(false)} userId={userId!} />
      {txDetail && (
        <TxDetailModal
          tx={txDetail}
          onClose={() => setTxDetail(null)}
          canDelete={!!isAdmin.data}
          onDelete={() => {
            delTx.mutate(txDetail.id, {
              onSuccess: () => { toast.success(t("toast.txDeleted")); setTxDetail(null); },
              onError: (e: any) => toast.error(e.message),
            });
          }}
        />
      )}

      <OpenPositionModal open={openModal} onClose={() => setOpenModal(false)} onSubmit={submitNew} />
      {notifOpen && (
        <NotificationsPanel userId={userId} items={notifItems} onClose={() => setNotifOpen(false)} />
      )}

      <Toaster position="top-center" theme="dark" />
    </div>
  );
}

function IconBtn({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="relative grid place-items-center h-10 w-10 rounded-full bg-surface/70 border border-border/60 text-foreground/90 hover:bg-surface active:scale-95 transition">
      {children}
    </button>
  );
}

function Tag({ children, accent }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <span
      className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
        accent ? "border-transparent text-primary-foreground" : "border-white/15 text-white/80 bg-white/5"
      }`}
      style={accent ? { background: "linear-gradient(135deg, var(--color-primary), var(--color-electric))" } : undefined}
    >
      {children}
    </span>
  );
}

function Action({ icon, label, primary, onClick }: { icon: React.ReactNode; label: string; primary?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1.5 group active:scale-95 transition">
      <span
        className={`grid place-items-center h-11 w-11 rounded-full border ${
          primary ? "border-transparent shadow-lg text-black" : "border-white/10 bg-white/5 text-white/90 group-hover:bg-white/10"
        }`}
        style={primary ? { background: "linear-gradient(135deg, oklch(0.9 0.17 90), oklch(0.75 0.16 70))" } : undefined}
      >
        {icon}
      </span>
      <span className="text-[11px] text-white/70">{label}</span>
    </button>
  );
}

function SymbolSummary({ symbol, count, totalPL, currency }: { symbol: string; count: number; totalPL: number; currency: string }) {
  const positive = totalPL >= 0;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 border-b border-border/60 bg-surface/30">
      <div className="flex items-center gap-3 min-w-0">
        <XauLogo />
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-semibold truncate text-white">{symbol}</span>
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/10 text-white/80">{count}</span>
        </div>
      </div>
      <div className="text-right tabular-nums shrink-0">
        <div className="text-sm font-semibold" style={{ color: positive ? "var(--color-profit)" : "var(--color-loss)" }}>
          {formatMoney(totalPL, currency, true)}
        </div>
      </div>
    </div>
  );
}

function PositionRow({
  symbol, side, lot, openPrice, currentPrice, pl, currency, canClose, onClose,
}: {
  symbol: string; side: "Buy" | "Sell"; lot: number; openPrice: number; currentPrice: number; pl: number; currency: string;
  canClose?: boolean; onClose?: () => void;
}) {
  const t = useT();
  const positive = pl >= 0;
  const sideColor = side === "Sell" ? "var(--color-loss)" : "var(--color-profit)";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] min-[400px]:grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-2 px-5 py-3 border-b border-border/60 bg-surface/30">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-white">{symbol}</div>
        <div className="mt-0.5 text-xs leading-relaxed break-words">
          <span style={{ color: sideColor }} className="font-medium">{t(`side.${side}` as const)} {lot.toFixed(2)} {t("lot")}</span>{" "}
          <span className="text-white/60">{t("at")}</span>{" "}
          <span className="text-white/80 tabular-nums">{formatNumber(openPrice)}</span>
        </div>
      </div>
      <div className="text-right tabular-nums shrink-0">
        <div className="text-sm font-semibold" style={{ color: positive ? "var(--color-profit)" : "var(--color-loss)" }}>
          {formatMoney(pl, currency, true)}
        </div>
        <div className="text-[11px] text-white/60">{formatNumber(currentPrice)}</div>
      </div>
      {canClose && (
        <button
          onClick={onClose}
          className="max-[399px]:col-span-2 max-[399px]:justify-self-end whitespace-nowrap text-[10px] font-semibold px-2 py-1 rounded border border-border/60 hover:bg-accent"
        >
          {t("close")}
        </button>
      )}
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex min-w-0 flex-col items-center justify-center gap-1 px-0.5 py-2.5 text-[clamp(0.5625rem,2.5vw,0.625rem)] font-medium active:scale-95 transition">
      <span style={{ color: active ? "var(--color-electric)" : undefined }} className={active ? "" : "text-muted-foreground"}>{icon}</span>
      <span style={{ color: active ? "var(--color-electric)" : undefined }} className={`max-w-full whitespace-nowrap ${active ? "" : "text-muted-foreground"}`}>{label}</span>
    </button>
  );
}

function XauLogo() {
  return (
    <div className="h-8 w-8 shrink-0 rounded-full grid place-items-center overflow-hidden">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <defs>
          <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFD700" />
            <stop offset="100%" stopColor="#DAA520" />
          </linearGradient>
          <clipPath id="flagClip"><circle cx="20" cy="12" r="10" /></clipPath>
        </defs>
        <g clipPath="url(#flagClip)">
          <circle cx="20" cy="12" r="10" fill="#B22234" />
          <rect x="11" y="2" width="18" height="2.8" fill="#fff" />
          <rect x="11" y="7.6" width="18" height="2.8" fill="#fff" />
          <rect x="11" y="13.2" width="18" height="2.8" fill="#fff" />
          <rect x="11" y="18.8" width="18" height="2.8" fill="#fff" />
          <rect x="11" y="2" width="8" height="8" fill="#3C3B6E" />
        </g>
        <circle cx="12" cy="20" r="10" fill="url(#goldGrad)" stroke="#B8860B" strokeWidth="0.6" />
        <rect x="7" y="23" width="3.5" height="3.5" rx="0.4" fill="#B8860B" />
        <rect x="11.5" y="23" width="3.5" height="3.5" rx="0.4" fill="#B8860B" />
        <rect x="9.25" y="18.5" width="3.5" height="3.5" rx="0.4" fill="#B8860B" />
      </svg>
    </div>
  );
}

function TxDetailModal({ tx, onClose, canDelete, onDelete }: { tx: Transaction; onClose: () => void; canDelete?: boolean; onDelete?: () => void }) {
  const t = useT();
  const lang = useLang();
  const rows: [string, string][] = [
    [t("tx.type"), t(`kind.${tx.kind}` as const)],
    [t("tx.amount"), formatMoney(Number(tx.amount), tx.currency)],
    [t("tx.method"), t(`method.${tx.method}` as const)],
    [t("tx.status"), t(`status.${tx.status}` as const)],
    [t("tx.date"), new Date(tx.created_at).toLocaleString(LOCALES[lang])],
    ...(tx.processed_at ? ([[t("tx.processed"), new Date(tx.processed_at).toLocaleString(LOCALES[lang])]] as [string, string][]) : []),
    ...(tx.destination ? ([[t("tx.destination"), tx.destination]] as [string, string][]) : []),
    ...(tx.card_last4 ? ([[t("tx.card"), `•••• ${tx.card_last4}`]] as [string, string][]) : []),
    ...(tx.reference ? ([[t("tx.reference"), tx.reference]] as [string, string][]) : []),
    ...(tx.admin_note ? ([[t("tx.note"), tx.admin_note]] as [string, string][]) : []),
    [t("tx.id"), tx.id],
  ];
  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-surface border border-border rounded-t-3xl sm:rounded-3xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{t("tx.details")}</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-accent"><X size={18} /></button>
        </div>
        <div className="rounded-xl border border-border/60 overflow-hidden">
          {rows.map(([k, v], i) => (
            <div key={k} className={`flex items-start justify-between gap-3 px-4 py-2.5 text-sm ${i > 0 ? "border-t border-border/50" : ""}`}>
              <span className="text-muted-foreground">{k}</span>
              <span className="text-right break-all">{v}</span>
            </div>
          ))}
        </div>
        {canDelete && (
          <button
            onClick={() => { if (confirm(t("tx.deleteConfirm"))) onDelete?.(); }}
            className="mt-4 w-full py-3 rounded-xl font-semibold text-sm"
            style={{ background: "var(--color-loss)", color: "white" }}
          >
            {t("tx.delete")}
          </button>
        )}

      </div>
    </div>
  );
}
