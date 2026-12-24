import { translate, type Lang, type TKey } from './i18n-dict';

export type MailRow = { label: string; value: string; accent?: 'profit' | 'loss' | 'neutral' };
export type MailPayload = {
  language: Lang;
  title: string;
  preheader: string;
  greeting?: string;
  intro: string;
  rows: MailRow[];
  footerNote?: string;
  reference?: string;
};

const BRAND = 'OTC Broker';
const SUPPORT = 'support@otcbroker.space';
const esc = (value: string) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderHtml(p: MailPayload) {
  const t = (key: TKey) => esc(translate(p.language, key));
  const wrap = 'overflow-wrap:anywhere;word-wrap:break-word;word-break:break-word;';
  const rows = p.rows.map(r => {
    const color = r.accent === 'profit' ? '#078653' : r.accent === 'loss' ? '#d92c43' : '#0f172a';
    return `<tr><td style="padding:12px 0;border-bottom:1px solid #eef1f5;${wrap}"><div style="color:#64748b;font-size:12px;margin-bottom:5px;${wrap}">${esc(r.label)}</div><div style="color:${color};font-size:14px;font-weight:600;${wrap}">${esc(r.value)}</div></td></tr>`;
  }).join('');
  // Fluid tables and stacked label/value rows work without media-query support.
  return `<!doctype html><html lang="${p.language}" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.title)}</title></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#0f172a;${wrap}">
<div style="display:none;max-height:0;overflow:hidden;color:transparent;">${esc(p.preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;table-layout:fixed;background:#f4f6fa;"><tr><td align="center" style="padding:16px 8px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;table-layout:fixed;background:#ffffff;border-radius:14px;">
<tr><td style="background:#0b132b;padding:22px 20px;${wrap}"><div style="color:#ffffff;font-size:18px;font-weight:700;">${BRAND}</div><div style="margin-top:8px;color:#a7b7d1;font-size:11px;line-height:1.5;${wrap}">${t('mail.brandTag')}</div></td></tr>
<tr><td style="padding:24px 20px;${wrap}"><div style="font-size:11px;font-weight:700;color:#2563eb;margin-bottom:10px;">${t('mail.notice')}</div>
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;${wrap}">${esc(p.title)}</h1>
${p.greeting ? `<p style="font-size:14px;line-height:1.6;${wrap}">${esc(p.greeting)}</p>` : ''}
<p style="font-size:14px;line-height:1.6;color:#475569;${wrap}">${esc(p.intro)}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;table-layout:fixed;border-top:1px solid #eef1f5;">${rows}</table>
${p.reference ? `<p style="font-size:12px;line-height:1.6;color:#64748b;${wrap}">${t('mail.reference')}: ${esc(p.reference)}</p>` : ''}
${p.footerNote ? `<p style="padding:12px;background:#f8fafc;border-left:3px solid #2563eb;font-size:12px;line-height:1.6;color:#475569;${wrap}">${esc(p.footerNote)}</p>` : ''}</td></tr>
<tr><td style="background:#0b132b;padding:20px;color:#a7b7d1;font-size:12px;line-height:1.7;${wrap}">${t('mail.automated')}<br>${t('mail.support')} <a href="mailto:${SUPPORT}" style="color:#a7b7d1;${wrap}">${SUPPORT}</a>.</td></tr>
</table><p style="font-size:11px;color:#64748b;line-height:1.6;${wrap}">© ${new Date().getFullYear()} ${BRAND}. ${t('mail.rights')}</p></td></tr></table></body></html>`;
}

export function renderText(p: MailPayload) {
  return [p.title, p.greeting, p.intro, p.rows.map(r => `${r.label}: ${r.value}`).join('\n'), p.reference ? `${translate(p.language, 'mail.reference')}: ${p.reference}` : '', p.footerNote, translate(p.language, 'mail.automated'), `${translate(p.language, 'mail.support')} ${SUPPORT}.`].filter(Boolean).join('\n\n');
}

type TransactionMail = {
  language: Lang; kind: 'deposit' | 'withdrawal'; status: 'confirmed' | 'pending' | 'approved' | 'rejected' | 'insufficient';
  name?: string | null; amount: number; currency: string; method: string;
  destination?: string | null; card?: string | null; reference?: string | null;
  date?: string; balance?: number; userReference?: string;
};
export function transactionMail(d: TransactionMail) {
  const t = (key: TKey, vars?: Record<string, string | number>) => translate(d.language, key, vars);
  const rejected = d.status === 'rejected' || d.status === 'insufficient';
  const pending = d.status === 'pending';
  const titleKey: TKey = d.kind === 'deposit'
    ? rejected ? 'mail.depositRejected' : d.status === 'confirmed' ? 'mail.depositConfirmed' : 'mail.depositApproved'
    : rejected ? 'mail.withdrawalRejected' : pending ? 'mail.withdrawalPending' : 'mail.withdrawalApproved';
  const title = t(titleKey);
  const kind = t(d.kind === 'deposit' ? 'mail.deposit' : 'mail.withdrawal');
  const amount = `${d.amount.toFixed(2)} ${d.currency}`;
  const methodKeys: Record<string, TKey> = { bank_transfer: 'mail.bank_transfer', card: 'mail.cardMethod', btc: 'mail.btc', usdt: 'mail.usdt', giftcard: 'mail.giftcard' };
  const rows: MailRow[] = [
    { label: t('mail.kind'), value: kind },
    { label: t('mail.amount'), value: amount, accent: rejected ? 'loss' : pending ? 'neutral' : 'profit' },
    { label: t('mail.method'), value: t(methodKeys[d.method] ?? 'mail.method') },
  ];
  if (d.destination) rows.push({ label: t('mail.destination'), value: d.destination });
  if (d.userReference) rows.push({ label: t('mail.reference'), value: d.userReference });
  if (d.card) rows.push({ label: t('mail.card'), value: `•••• ${d.card}` });
  rows.push({ label: t('mail.status'), value: t(rejected ? 'mail.rejected' : pending ? 'mail.pending' : 'mail.approved'), accent: rejected ? 'loss' : pending ? 'neutral' : 'profit' });
  if (d.date) rows.push({ label: t(pending ? 'mail.submitted' : 'mail.date'), value: d.date });
  if (d.balance !== undefined) rows.push({ label: t(d.status === 'insufficient' ? 'mail.balance' : 'mail.newBalance'), value: `${d.balance.toFixed(2)} ${d.currency}` });
  const intro = t(d.status === 'insufficient' ? 'mail.insufficientIntro' : rejected ? 'mail.rejectedIntro' : d.kind === 'deposit' ? 'mail.depositIntro' : pending ? 'mail.withdrawalPendingIntro' : 'mail.withdrawalApprovedIntro', { kind: kind.toLowerCase() });
  const payload: MailPayload = { language: d.language, title, preheader: `${title} — ${amount}`, greeting: t('mail.greeting', { name: d.name || t('mail.trader') }), intro, rows, footerNote: t(d.status === 'insufficient' ? 'mail.insufficientNote' : rejected ? 'mail.rejectedNote' : pending ? 'mail.pendingNote' : 'mail.historyNote') };
  if (d.reference) payload.reference = d.reference;
  return { subject: `${title} — ${amount}`, payload };
}

type PositionMail = {
  language: Lang; closed: boolean; name?: string | null; side: 'Buy' | 'Sell'; symbol: string;
  lot: number; openPrice: number; date: string; reference?: string; stake?: number;
  closePrice?: number; duration?: string; pl?: number; currency?: string; balance?: number;
};
export function positionMail(d: PositionMail) {
  const t = (key: TKey, vars?: Record<string, string | number>) => translate(d.language, key, vars);
  const title = t(d.closed ? 'mail.positionClosed' : 'mail.positionOpened');
  const side = t(d.side === 'Buy' ? 'side.Buy' : 'side.Sell');
  const volume = t('mail.lot', { n: d.lot.toFixed(2) });
  const rows: MailRow[] = [
    { label: t('mail.symbol'), value: d.symbol }, { label: t('mail.side'), value: side, accent: d.side === 'Buy' ? 'profit' : 'loss' },
    { label: t('mail.volume'), value: volume }, { label: t('mail.openPrice'), value: d.openPrice.toFixed(3) },
  ];
  if (d.stake && !d.closed) rows.push({ label: t('mail.stake'), value: d.stake.toFixed(2) });
  if (d.closePrice !== undefined) rows.push({ label: t('mail.closePrice'), value: d.closePrice.toFixed(3) });
  if (d.duration) rows.push({ label: t('mail.duration'), value: d.duration });
  rows.push({ label: t(d.closed ? 'mail.closed' : 'mail.executed'), value: d.date });
  const result = d.pl !== undefined ? `${d.pl >= 0 ? '+' : ''}${d.pl.toFixed(2)} ${d.currency ?? 'USD'}` : '';
  if (d.pl !== undefined) rows.push({ label: t('mail.pl'), value: result, accent: d.pl >= 0 ? 'profit' : 'loss' });
  if (d.balance !== undefined) rows.push({ label: t('mail.newBalance'), value: `${d.balance.toFixed(2)} ${d.currency ?? 'USD'}` });
  const intro = t(d.closed ? 'mail.closeIntro' : 'mail.openIntro', { side, symbol: d.symbol });
  const payload: MailPayload = { language: d.language, title, preheader: intro, greeting: t('mail.greeting', { name: d.name || t('mail.trader') }), intro, rows };
  if (!d.closed) payload.footerNote = t('mail.positionNote');
  if (d.reference) payload.reference = d.reference;
  return { subject: `${title} — ${d.closed ? result : `${side} ${volume} ${d.symbol}`}`, payload };
}
