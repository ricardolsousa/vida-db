const eur = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
export const money = (n: number) => eur.format(n);

// Valor de um movimento: "−42,80 €" / "+1 450,00 €" (sinal tipográfico, nunca só cor).
export function signedMoney(n: number) {
  return `${n < 0 ? "−" : "+"}${eur.format(Math.abs(n))}`;
}

export function daysLabel(n: number) {
  if (n < 0) return `há ${-n} ${n === -1 ? "dia" : "dias"}`;
  if (n === 0) return "hoje";
  if (n === 1) return "amanhã";
  return `em ${n} dias`;
}

// ---------- datas (sempre "YYYY-MM-DD", calculadas no fuso do perfil) ----------
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MONTHS_LONG = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

// "Hoje" no fuso do perfil (a BD está em UTC).
export function todayIn(timeZone = "Europe/Lisbon") {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(isoDate: string, n: number) {
  const d = utc(isoDate);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}

// "Sex, 18 dez"
export function shortDate(isoDate: string) {
  const d = utc(isoDate);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

// "Hoje" · "Ontem" · "Sex, 18 dez"
export function dayLabel(isoDate: string, today: string) {
  if (isoDate === today) return "Hoje";
  if (isoDate === addDays(today, -1)) return "Ontem";
  return shortDate(isoDate);
}

// Mês "YYYY-MM": nome, intervalo [início, fim[ e meses vizinhos.
export function monthInfo(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const next = new Date(Date.UTC(y, m, 1));
  const prev = new Date(Date.UTC(y, m - 2, 1));
  return {
    name: MONTHS_LONG[m - 1],
    nameWithYear: `${MONTHS_LONG[m - 1]} ${y}`,
    start: iso(start),
    end: iso(next),
    prev: iso(prev).slice(0, 7),
    next: iso(next).slice(0, 7),
  };
}

// "YYYY-MM-DD" que existe no calendário (rejeita 2026-02-31, que o Date.parse aceita).
export function isValidIsoDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && iso(d) === s;
}

// Texto do teclado ("12,5") -> número com 2 casas, ou null se inválido/zero.
export function parseAmount(text: string): number | null {
  if (!/^\d{1,12}(,\d{1,2})?$/.test(text)) return null;
  const n = Number(text.replace(",", "."));
  return n > 0 ? Math.round(n * 100) / 100 : null;
}
