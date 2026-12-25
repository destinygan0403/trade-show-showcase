import { useEffect, useState } from "react";
import { X, Copy, Check as CheckIcon, QrCode, Gift, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import QRCode from "qrcode";
import { usePublicSettings, useMyProfile, useRequestTransaction } from "@/lib/data";
import { SYMBOLS, DEFAULT_SYMBOL } from "@/lib/symbols";
import { useT } from "@/lib/i18n";

/* ---------- Broker top-up (single deposit method / blocked withdrawals) ---------- */
export function BrokerTopUpModal({ open, onClose, userId }: { open: boolean; onClose: () => void; userId: string }) {
  const settings = usePublicSettings();
  const req = useRequestTransaction();
  const profile = useMyProfile(userId);
  const currency = profile.data?.currency ?? "USD";
  const t = useT();
  const address = settings.data?.broker_address ?? "";
  const qrUrl = settings.data?.broker_qr_url ?? "";
  const [generated, setGenerated] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [giftCardOpen, setGiftCardOpen] = useState(false);
  const [giftCardAmount, setGiftCardAmount] = useState("");
  const [giftCardCode, setGiftCardCode] = useState("");

  useEffect(() => {
    if (!open || qrUrl || !address) return setGenerated("");
    QRCode.toDataURL(address, { margin: 1, width: 320 }).then(setGenerated).catch(() => setGenerated(""));
  }, [open, address, qrUrl]);

  useEffect(() => {
    if (!open) {
      setGiftCardOpen(false);
      setGiftCardAmount("");
      setGiftCardCode("");
    }
  }, [open]);

  if (!open) return null;
  const img = qrUrl || generated;

  const copy = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      toast.success(t("broker.copied"));
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(t("broker.copyFailed"));
    }
  };

  const submitGiftCard = async () => {
    const amount = Number(giftCardAmount);
    if (!amount || amount <= 0) return toast.error(t("err.amount"));
    if (giftCardCode.trim().length < 6) return toast.error(t("err.giftCode"));
    try {
      await req.mutateAsync({
        userId,
        kind: "deposit",
        method: "giftcard",
        amount,
        reference: giftCardCode.trim(),
      });
      toast.success(t("broker.giftDone"));
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("broker.failed"));
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-surface border border-border rounded-t-3xl sm:rounded-3xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {giftCardOpen && (
              <button onClick={() => setGiftCardOpen(false)} className="p-2 rounded-full hover:bg-accent" aria-label={t("back")}>
                <ArrowLeft size={18} />
              </button>
            )}
            <h2 className="text-lg font-semibold">{giftCardOpen ? t("broker.giftTitle") : t("broker.title")}</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-accent"><X size={18} /></button>
        </div>

        {giftCardOpen ? (
          <div className="space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Gift size={26} />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t("broker.giftIntro")}
            </p>
            <Field label={t("broker.amount", { cur: currency })} value={giftCardAmount} onChange={setGiftCardAmount} />
            <Field label={t("broker.giftCode")} value={giftCardCode} onChange={setGiftCardCode} />
            <button
              onClick={submitGiftCard}
              disabled={req.isPending}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-60"
            >
              {req.isPending ? t("broker.processing") : t("broker.giftSubmit")}
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t("broker.intro")}
            </p>

            <div className="mt-4 grid place-items-center">
              {img ? (
                <img src={img} alt={t("broker.qrAlt")} className="h-48 w-48 rounded-xl bg-white p-2" />
              ) : (
                <div className="h-48 w-48 rounded-xl border border-border/60 grid place-items-center text-muted-foreground">
                  <QrCode size={40} />
                </div>
              )}
            </div>

            <div className="mt-4">
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("broker.address")}</label>
              <div className="mt-1 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5">
                <span className="flex-1 font-mono text-xs break-all">{address || "—"}</span>
                <button onClick={copy} className="shrink-0 p-1.5 rounded-md hover:bg-accent" aria-label={t("broker.copy")}>
                  {copied ? <CheckIcon size={16} /> : <Copy size={16} />}
                </button>
              </div>
            </div>

            <button onClick={onClose} className="mt-5 w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm">
              {t("broker.paid")}
            </button>

            <div className="my-4 flex items-center gap-3 text-[11px] uppercase text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t("broker.other")}
              <span className="h-px flex-1 bg-border" />
            </div>

            <button
              onClick={() => setGiftCardOpen(true)}
              className="flex w-full items-center justify-center gap-2 border border-border bg-background py-3 rounded-xl font-semibold text-sm"
            >
              <Gift size={18} />
              {t("broker.giftTitle")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

type Kind = "deposit" | "withdrawal";
type Method = "bank_transfer" | "card" | "btc" | "usdt" | "giftcard";

export function TransactionModal({
  open,
  onClose,
  kind,
  userId,
  blocked,
  onTopUp,
}: {
  open: boolean;
  onClose: () => void;
  kind: Kind;
  userId: string;
  blocked?: boolean;
  onTopUp?: () => void;
}) {
  const [method, setMethod] = useState<Method>("bank_transfer");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [destination, setDestination] = useState("");
  const [card, setCard] = useState({ number: "", exp: "", cvc: "" });
  const settings = usePublicSettings();
  const profile = useMyProfile(userId);
  const req = useRequestTransaction();
  const t = useT();
  const currency = profile.data?.currency ?? "USD";

  if (!open) return null;
  const locked = kind === "withdrawal" && !!blocked;


  const methods: { id: Method; label: string }[] = kind === "deposit"
    ? [
      { id: "bank_transfer", label: t("method.bank_transfer") },
      { id: "card", label: t("method.card") },
      { id: "btc", label: t("method.btc") },
      { id: "usdt", label: t("method.usdt") },
      { id: "giftcard", label: t("method.giftcard") },
    ]
    : [
      { id: "bank_transfer", label: t("method.bank_transfer") },
      { id: "card", label: t("method.card") },
      { id: "btc", label: t("method.btc") },
      { id: "usdt", label: t("method.usdt") },
    ];

  const submit = async () => {
    if (locked) return;
    const amt = Number(amount);
    if (!amt || amt <= 0) return toast.error(t("err.amount"));

    if (kind === "deposit" && method === "giftcard" && reference.trim().length < 6) {
      return toast.error(t("err.giftCode"));
    }

    if (kind === "withdrawal") {
      const bal = Number(profile.data?.balance ?? 0);
      if (amt > bal) return toast.error(t("err.insufficient", { bal: bal.toFixed(2) }));
      if ((method === "btc" || method === "usdt" || method === "bank_transfer") && !destination) {
        return toast.error(t("err.destination"));
      }
    }
    try {
      await req.mutateAsync({
        userId,
        kind,
        method,
        amount: amt,
        reference: reference || null as any,
        destination: destination || null as any,
        card_last4: method === "card" && card.number ? card.number.slice(-4) : (null as any),
      });
      toast.success(
        kind === "deposit"
          ? t("txm.depositDone", { amt: amt.toFixed(2) })
          : t("txm.withdrawalSent", { amt: amt.toFixed(2) }),
      );
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const s = settings.data;

  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-surface border border-border rounded-t-3xl sm:rounded-3xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{t(`kind.${kind}` as const)}</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-accent"><X size={18} /></button>
        </div>

        <div className="flex items-stretch gap-1 overflow-x-auto overscroll-x-contain p-1 bg-background/60 rounded-lg mb-4">
          {methods.map((m) => (
            <button
              key={m.id}
              onClick={() => setMethod(m.id)}
              className={`flex-1 shrink-0 whitespace-nowrap px-3 py-2 text-[11px] font-semibold rounded-md ${
                method === m.id ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className={`space-y-3 ${locked ? "opacity-60 pointer-events-none select-none" : ""}`} aria-disabled={locked}>
          <Field label={t("broker.amount", { cur: currency })} value={amount} onChange={setAmount} placeholder="1000" />

          {kind === "deposit" && method === "bank_transfer" && s && (
            <Info>
              {t("txm.wireTo")} <b>{s.deposit_bank_beneficiary || "—"}</b><br />
              {t("txm.bank")} {s.deposit_bank_name || "—"}<br />
              IBAN: <span className="font-mono">{s.deposit_iban || "—"}</span>
            </Info>
          )}
          {kind === "deposit" && method === "btc" && s && (
            <Info>{t("txm.sendBtc")} <span className="font-mono break-all">{s.deposit_btc_address || "—"}</span></Info>
          )}
          {kind === "deposit" && method === "usdt" && s && (
            <Info>{t("txm.sendUsdt")} <span className="font-mono break-all">{s.deposit_usdt_address || "—"}</span></Info>
          )}
          {kind === "deposit" && method === "giftcard" && (
            <>
              <Info>
                {t("txm.giftInfo")}
              </Info>
              <Field
                label={t("broker.giftCode")}
                value={reference}
                onChange={setReference}
                placeholder="XXXX-XXXX-XXXX-XXXX"
              />
              {s?.broker_address && (
                <Info>
                  {t("broker.address")} : <span className="font-mono break-all">{s.broker_address}</span>
                </Info>
              )}
            </>
          )}
          {method === "card" && (
            <>
              <Field label={t("txm.cardNumber")} value={card.number} onChange={(v) => setCard({ ...card, number: v })} />
              <div className="grid grid-cols-2 gap-2">
                <Field label={t("txm.expiry")} value={card.exp} onChange={(v) => setCard({ ...card, exp: v })} placeholder="12/28" />
                <Field label="CVC" value={card.cvc} onChange={(v) => setCard({ ...card, cvc: v })} placeholder="123" />
              </div>
            </>
          )}
          {kind === "deposit" && (method === "bank_transfer" || method === "btc" || method === "usdt") && (
            <Field label={t("txm.ref")} value={reference} onChange={setReference} placeholder={t("txm.refPlaceholder")} />
          )}
          {kind === "withdrawal" && (
            <Field
              label={method === "bank_transfer" ? t("txm.yourIban") : method === "card" ? t("txm.yourCard") : t("txm.wallet")}
              value={destination}
              onChange={setDestination}
            />
          )}

          {method !== "giftcard" && (
            <>
              <button
                onClick={submit}
                disabled={locked}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-60"
              >
                {kind === "deposit" ? t("txm.confirmDeposit") : t("txm.confirmWithdrawal")}
              </button>
              <p className="text-[11px] text-muted-foreground text-center">
                {kind === "deposit" ? t("txm.noteDeposit") : t("txm.noteWithdrawal")}
              </p>
            </>
          )}
          {kind === "deposit" && method === "giftcard" && (
            <button
              onClick={submit}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm"
            >
              {t("broker.giftSubmit")}
            </button>
          )}

        </div>

        {locked && (
          <div className="mt-4 rounded-xl border p-4" style={{ borderColor: "color-mix(in oklch, var(--color-loss) 45%, transparent)", background: "color-mix(in oklch, var(--color-loss) 12%, transparent)" }}>
            <div className="text-sm font-semibold text-center">{t("txm.lockedTitle")}</div>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed text-center">
              {t("txm.lockedBody")}
            </p>
            <button
              onClick={() => { onClose(); onTopUp?.(); }}
              className="mt-3 w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm"
            >
              {t("broker.title")}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export function OpenPositionModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (side: "Buy" | "Sell", lot: number, symbol: string, stake: number) => void;
}) {
  const [lot, setLot] = useState("1.00");
  const [stake, setStake] = useState("1000");
  const [symbol, setSymbol] = useState<string>(DEFAULT_SYMBOL);
  const t = useT();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center bg-black/60 p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-surface border border-border rounded-t-3xl sm:rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("pos.new")}</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-accent"><X size={18} /></button>
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("pos.instrument")}</label>
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {SYMBOLS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <Field label={t("pos.lotSize")} value={lot} onChange={setLot} placeholder="1.00" />
        <Field label={t("pos.stake")} value={stake} onChange={setStake} placeholder="1000" />
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => { onSubmit("Sell", Number(lot) || 0, symbol, Number(stake) || 0); onClose(); }}
            className="py-3 rounded-xl font-semibold text-sm"
            style={{ background: "var(--color-loss)", color: "white" }}
          >
            {t("side.Sell")}
          </button>
          <button
            onClick={() => { onSubmit("Buy", Number(lot) || 0, symbol, Number(stake) || 0); onClose(); }}
            className="py-3 rounded-xl font-semibold text-sm"
            style={{ background: "var(--color-profit)", color: "black" }}
          >
            {t("side.Buy")}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
      />
    </div>
  );
}

function Info({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/50 p-3 text-xs leading-relaxed">
      {children}
    </div>
  );
}
