import { describe, expect, it, vi, afterEach } from 'vitest';
import { LANGS, translate } from '../lib/i18n-dict';
import { transactionMail, positionMail, renderHtml, renderText } from '../lib/email-content';
import { formatInTz, sendTransactionalEmail } from '../lib/email.server';

afterEach(() => vi.unstubAllGlobals());

for (const language of LANGS) {
  describe(`account emails: ${language}`, () => {
    it('uses the account language for every transaction status, including refusals', () => {
      for (const kind of ['deposit', 'withdrawal'] as const) {
        for (const status of ['confirmed', 'pending', 'approved', 'rejected', 'insufficient'] as const) {
          const mail = transactionMail({ language, kind, status, name: 'Alex', amount: 1000, currency: 'EUR', method: 'giftcard', userReference: 'CODE-123', balance: 2500 });
          const expected = kind === 'deposit'
            ? status === 'rejected' || status === 'insufficient' ? 'mail.depositRejected' : status === 'confirmed' ? 'mail.depositConfirmed' : 'mail.depositApproved'
            : status === 'rejected' || status === 'insufficient' ? 'mail.withdrawalRejected' : status === 'pending' ? 'mail.withdrawalPending' : 'mail.withdrawalApproved';
          expect(mail.subject).toBe(`${translate(language, expected)} — 1000.00 EUR`);
          expect(mail.payload.rows).toContainEqual({ label: translate(language, 'mail.method'), value: translate(language, 'mail.giftcard') });
          expect(mail.payload.rows).toContainEqual({ label: translate(language, 'mail.reference'), value: 'CODE-123' });
          expect(renderText(mail.payload)).toContain(translate(language, 'mail.automated'));
          expect(renderText(mail.payload)).not.toMatch(/\{\w+\}/);
          if (language !== 'en') expect(renderText(mail.payload)).not.toMatch(/Hello |Your |Processing|Declined|Gift card/);
        }
      }
    });
    it('translates position direction and preserves positive and negative results', () => {
      for (const side of ['Buy', 'Sell'] as const) {
        for (const closed of [false, true]) {
          for (const pl of [-4000, 4000]) {
            const mail = positionMail({ language, closed, side, symbol: 'XAUUSD', lot: 1, openPrice: 4100, date: '25/12/2026 00:13:00', ...(closed ? { pl, currency: 'USD', balance: 6000 } : {}) });
            expect(mail.payload.title).toBe(translate(language, closed ? 'mail.positionClosed' : 'mail.positionOpened'));
            expect(mail.payload.rows).toContainEqual({ label: translate(language, 'mail.side'), value: translate(language, `side.${side}`), accent: side === 'Buy' ? 'profit' : 'loss' });
            if (closed) expect(mail.subject).toContain(`${pl >= 0 ? '+' : ''}${pl.toFixed(2)} USD`);
            expect(renderText(mail.payload)).not.toMatch(/\{\w+\}/);
          }
        }
      }
    });
    it('sends the translated email only to the configured admin address', async () => {
      const fetchMock = vi.fn().mockResolvedValue({ ok: true });
      vi.stubGlobal('fetch', fetchMock);
      const mail = transactionMail({ language, kind: 'withdrawal', status: 'pending', amount: 100, currency: 'USD', method: 'bank_transfer' });
      await sendTransactionalEmail({ ...mail, to: 'account@example.test', adminEmail: 'notifications@example.test' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.to).toBe('notifications@example.test');
      expect(body.subject).toBe(`${translate(language, 'mail.withdrawalPending')} — 100.00 USD`);
      expect(body.html).toContain(`<html lang="${language}"`);
    });
  });
}

describe('email date and safe rendering', () => {
  it('keeps the configured timezone without printing its name', () => {
    expect(formatInTz('Europe/Paris', '2026-12-24T23:13:00Z')).toBe('25/12/2026, 00:13:00');
    expect(formatInTz('UTC', '2026-12-24T23:13:00Z')).toBe('24/12/2026, 23:13:00');
  });
  it('escapes names, addresses and references rather than interpreting markup', () => {
    const mail = transactionMail({ language: 'fr', kind: 'deposit', status: 'confirmed', name: '<img src=x onerror=alert(1)>', amount: 100, currency: 'USD', method: 'giftcard', userReference: '<script>bad()</script>' });
    expect(renderHtml(mail.payload)).not.toContain('<img');
    expect(renderHtml(mail.payload)).not.toContain('<script>');
    expect(renderHtml(mail.payload)).toContain('&lt;script&gt;');
  });
});
