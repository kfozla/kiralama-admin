export const money = (v) =>
  new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 2,
  }).format(Number(v ?? 0));
export const number = (v, digits = 0) =>
  new Intl.NumberFormat("tr-TR", { maximumFractionDigits: digits }).format(
    Number(v ?? 0),
  );
export const percent = (v) => `%${number(v, 2)}`;
export const shortMoney = (v) =>
  new Intl.NumberFormat("tr-TR", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(v ?? 0));
export const dateTR = (value) =>
  value ? String(value).slice(0, 10).split("-").reverse().join(".") : "—";
export const dateTimeTR = (value) =>
  value
    ? new Intl.DateTimeFormat("tr-TR", {
        timeZone: "Europe/Istanbul",
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "—";
export const getTRToday = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};
export const addDays = (date, days) => {
  const [year, month, day] = date.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return d.toISOString().slice(0, 10);
};
export const months = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];
export const parseMonth = (value) => {
  const [year, month] = String(value).split("-").map(Number);
  return `${months[(month || 1) - 1]?.slice(0, 3) || value} ${year}`;
};
