import { convertCapacity } from '../capacityHelper';

describe('convertCapacity', () => {
  it('converts between load unit codes and labels', () => {
    expect(convertCapacity(9000, 'KG', 2)).toBe(9); // 9000 kg on a Ton load
    expect(convertCapacity(2, 'Ton', 1)).toBe(2000);
    expect(convertCapacity(5, 3, 'KG')).toBe(500); // Quintal → KG
    expect(convertCapacity(1500, 1, 3)).toBe(15); // KG → Quintal
    expect(convertCapacity(10, 'ton', 'Ton')).toBe(10);
  });

  it('rounds float noise to 3 decimals', () => {
    expect(convertCapacity(1, 'LBS', 'KG')).toBe(0.454);
  });

  it('returns the value unchanged for unknown units', () => {
    expect(convertCapacity(7, 'crates', 'KG')).toBe(7);
  });
});
