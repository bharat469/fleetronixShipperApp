/**
 * Capacity Unit Helper
 * Logic:
 *   1: 'KG',
 *   2: 'Ton',
 *   3: 'Quintal',
 *   4: 'LBS'
 */

export const CAPACITY_UNIT_MAP: Record<string, string> = {
  '1': 'KG',
  '2': 'Ton',
  '3': 'Quintal',
  '4': 'LBS',
  kg: 'KG',
  ton: 'Ton',
  tons: 'Ton',
  quintal: 'Quintal',
  lbs: 'LBS',
};

/**
 * Returns formatted capacity unit label based on numeric/string input.
 * Default is 'KG' if unspecified.
 */
export const getCapacityUnitLabel = (unit: number | string | null | undefined): string => {
  if (unit === null || unit === undefined || unit === '') return 'KG';
  const unitKey = String(unit).trim().toLowerCase();
  if (CAPACITY_UNIT_MAP[unitKey] !== undefined) return CAPACITY_UNIT_MAP[unitKey];
  return String(unit);
};

const KG_PER_UNIT: Record<string, number> = {
  KG: 1,
  Ton: 1000,
  Quintal: 100,
  LBS: 0.45359237,
};

/**
 * Converts a quantity between capacity units (codes or labels, e.g. 1/'KG' → 2/'Ton').
 * Unknown units are returned unchanged. Rounded to 3 decimals to avoid float noise.
 */
export const convertCapacity = (
  value: number,
  fromUnit: number | string | null | undefined,
  toUnit: number | string | null | undefined
): number => {
  const from = KG_PER_UNIT[getCapacityUnitLabel(fromUnit)];
  const to = KG_PER_UNIT[getCapacityUnitLabel(toUnit)];
  if (!from || !to || !isFinite(value)) return value;
  return Math.round(((value * from) / to) * 1000) / 1000;
};

export default getCapacityUnitLabel;
