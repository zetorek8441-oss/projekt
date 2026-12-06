// Small pure helpers for dates, numbers and money. Used on server and client.

export const today = () => new Date().toISOString().slice(0, 10);

export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysUntil(iso: string): number {
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today()}T00:00:00Z`)) / 86_400_000);
}

export const fmtDate = (s?: string | null) => (s ? `${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)}` : "—");
export const fmtShort = (s?: string | null) => (s ? `${s.slice(8, 10)}.${s.slice(5, 7)}` : "—");
export const fmtNum = (n: number) => new Intl.NumberFormat("pl-PL").format(n);
export const fmtMoney = (n: number, currency: string) =>
  new Intl.NumberFormat("pl-PL", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
