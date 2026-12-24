/**
 * Calcul des délais de fabrication et livraison estimés (jours ouvrés français, heure de Paris).
 * Modifie les constantes ci-dessous pour ajuster facilement les délais.
 */
export const MANUFACTURING_DAYS_MIN = 2;
export const MANUFACTURING_DAYS_MAX = 3;
export const SHIPPING_DAYS_MIN = 2;
export const SHIPPING_DAYS_MAX = 4;

export const TOTAL_BUSINESS_DAYS_MIN = MANUFACTURING_DAYS_MIN + SHIPPING_DAYS_MIN; // 4 jours ouvrés
export const TOTAL_BUSINESS_DAYS_MAX = MANUFACTURING_DAYS_MAX + SHIPPING_DAYS_MAX; // 7 jours ouvrés

export const MANUFACTURING_LEAD_TIME_LABEL = `Fabriqué à la commande en ${MANUFACTURING_DAYS_MIN} à ${MANUFACTURING_DAYS_MAX} jours ouvrés`;
export const FAQ_DELIVERY_ANSWER = `Compte ${TOTAL_BUSINESS_DAYS_MIN} à ${TOTAL_BUSINESS_DAYS_MAX} jours ouvrés en moyenne, fabrication et livraison comprises.`;

export const DELIVERY_TIMEZONE = "Europe/Paris";

interface CalendarDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

/**
 * Retourne la date calendaire (année, mois, jour) à l'heure de Paris.
 */
function getParisCalendarDate(date: Date): CalendarDate {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: DELIVERY_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  return { year, month, day };
}

/**
 * Calcule le dimanche de Pâques pour une année grégorienne (algorithme de Meeus/Jones/Butcher).
 */
function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = mars, 4 = avril
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function dateKeyUTC(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const holidayCache = new Map<number, Set<string>>();

/**
 * Retourne l'ensemble des 11 jours fériés légaux français pour une année donnée (format YYYY-MM-DD).
 */
function getFrenchPublicHolidays(year: number): Set<string> {
  const cached = holidayCache.get(year);
  if (cached) return cached;

  const fixed = [
    `${year}-01-01`, // Jour de l'an
    `${year}-05-01`, // Fête du Travail
    `${year}-05-08`, // Victoire 1945
    `${year}-07-14`, // Fête nationale
    `${year}-08-15`, // Assomption
    `${year}-11-01`, // Toussaint
    `${year}-11-11`, // Armistice 1918
    `${year}-12-25`, // Noël
  ];

  const easter = getEasterSunday(year);
  const addDaysUTC = (base: Date, days: number) =>
    new Date(base.getTime() + days * 24 * 60 * 60 * 1000);

  const movable = [
    dateKeyUTC(addDaysUTC(easter, 1)),  // Lundi de Pâques
    dateKeyUTC(addDaysUTC(easter, 39)), // Jeudi de l'Ascension
    dateKeyUTC(addDaysUTC(easter, 50)), // Lundi de Pentecôte
  ];

  const set = new Set([...fixed, ...movable]);
  holidayCache.set(year, set);
  return set;
}

function isBusinessDayUTC(d: Date): boolean {
  const dayOfWeek = d.getUTCDay(); // 0 = dimanche, 6 = samedi
  if (dayOfWeek === 0 || dayOfWeek === 6) return false;
  const holidays = getFrenchPublicHolidays(d.getUTCFullYear());
  return !holidays.has(dateKeyUTC(d));
}

/**
 * Ajoute N jours ouvrés français en commençant à compter à partir du lendemain (heure de Paris).
 */
function addFrenchBusinessDays(orderDate: Date, businessDays: number): Date {
  const { year, month, day } = getParisCalendarDate(orderDate);
  // Midi UTC pour éviter tout décalage lié aux changements d'heure
  const cursor = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));

  let added = 0;
  while (added < businessDays) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (isBusinessDayUTC(cursor)) {
      added++;
    }
  }
  return cursor;
}

function formatFrenchDayMonth(d: Date): string {
  const formatted = d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  return d.getUTCDate() === 1 ? formatted.replace(/^1\s/, "1er ") : formatted;
}

export interface DeliveryDateRange {
  minDate: Date;
  maxDate: Date;
  minStr: string;
  maxStr: string;
}

/**
 * Calcule la fenêtre de livraison estimée (fabrication + livraison en jours ouvrés français,
 * comptés à partir du lendemain à l'heure de Paris, hors samedis, dimanches et jours fériés).
 */
export function getDeliveryDateRange(orderDate: Date = new Date()): DeliveryDateRange {
  const minDate = addFrenchBusinessDays(orderDate, TOTAL_BUSINESS_DAYS_MIN);
  const maxDate = addFrenchBusinessDays(orderDate, TOTAL_BUSINESS_DAYS_MAX);

  return {
    minDate,
    maxDate,
    minStr: formatFrenchDayMonth(minDate),
    maxStr: formatFrenchDayMonth(maxDate),
  };
}
