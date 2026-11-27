import { birthdays, specialEvents, anniversaries } from '../data/calendarData';

/** Month keys in the order they appear in the data (Tishrei → Elul). */
export const HEBREW_MONTHS = [
  'תשרי', 'חשון', 'כסלו', 'טבת', 'שבט', 'אדר',
  'ניסן', 'אייר', 'סיון', 'תמוז', 'אב', 'אלול',
];

// Intl (en locale, hebrew calendar) month names → our data keys.
// In a leap year, birthdays in Adar are celebrated in Adar II; Adar I maps to nothing.
const INTL_MONTH_MAP = {
  Tishri: 'תשרי', Heshvan: 'חשון', Kislev: 'כסלו', Tevet: 'טבת',
  Shevat: 'שבט', Adar: 'אדר', 'Adar II': 'אדר', 'Adar I': 'אדר א׳',
  Nisan: 'ניסן', Iyar: 'אייר', Sivan: 'סיון', Tamuz: 'תמוז', Av: 'אב', Elul: 'אלול',
};

const fmt = new Intl.DateTimeFormat('en-u-ca-hebrew', {
  day: 'numeric', month: 'long', year: 'numeric',
});

export function toHebrew(date) {
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    day: Number(parts.day),
    month: INTL_MONTH_MAP[parts.month] ?? parts.month,
    year: Number(parts.year),
  };
}

/** Hebrew numerals (gematria) for 1–999, with geresh / gershayim. */
export function gematria(num) {
  const ones = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  const tens = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
  const hundreds = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
  let n = num % 1000;
  let s = hundreds[Math.floor(n / 100)];
  n %= 100;
  if (n === 15) s += 'טו';
  else if (n === 16) s += 'טז';
  else s += tens[Math.floor(n / 10)] + ones[n % 10];
  if (s.length === 1) return `${s}׳`;
  return `${s.slice(0, -1)}״${s.slice(-1)}`;
}

/** e.g. "ט״ז כסלו תשפ״ז" */
export function formatHebrew({ day, month, year }, { withYear = true } = {}) {
  return `${gematria(day)} ${month}${withYear ? ` ${gematria(year)}` : ''}`;
}

const addDays = (date, n) => {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
};


/**
 * All family occasions falling in the next `days` days (today included).
 * Returns [{ type, name, hebrew, date, inDays }] sorted by date.
 */
export function getUpcoming(days = 45, from = new Date()) {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12);
  const out = [];
  let today = toHebrew(start);

  for (let i = 0; i <= days; i++) {
    const date = addDays(start, i);
    const tomorrow = toHebrew(addDays(date, 1));
    const h = today;
    // Last day of a 29-day month also hosts anyone born on the 30th.
    const matchesDay = (d) => d === h.day || (h.day === 29 && tomorrow.day === 1 && d === 30);

    (birthdays[h.month] || []).forEach((b) => {
      if (matchesDay(b.day)) out.push({ type: 'birthday', name: b.name, hebrew: { ...h, day: b.day }, date, inDays: i });
    });
    anniversaries.forEach((a) => {
      if (a.month !== h.month || !matchesDay(a.day)) return;
      if (a.since && h.year < a.since) return; // wedding hasn't happened yet that year
      const type = a.since && h.year === a.since ? 'wedding' : 'anniversary';
      out.push({ type, name: a.couple, hebrew: { ...h, day: a.day }, date, inDays: i });
    });
    specialEvents.forEach((e) => {
      if (e.month === h.month && matchesDay(e.day)) out.push({ type: 'event', name: e.title, hebrew: { ...h, day: e.day }, date, inDays: i });
    });

    today = tomorrow;
  }
  return out;
}

export function relativeDays(n) {
  if (n === 0) return 'היום!';
  if (n === 1) return 'מחר';
  if (n === 2) return 'מחרתיים';
  if (n < 7) return `בעוד ${n} ימים`;
  if (n < 14) return 'בעוד כשבוע';
  return `בעוד ${Math.round(n / 7)} שבועות`;
}
