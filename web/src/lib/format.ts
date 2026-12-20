const eur = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
export const money = (n: number) => eur.format(n);

export function daysLabel(n: number) {
  if (n < 0) return `há ${-n} ${n === -1 ? "dia" : "dias"}`;
  if (n === 0) return "hoje";
  if (n === 1) return "amanhã";
  return `em ${n} dias`;
}
