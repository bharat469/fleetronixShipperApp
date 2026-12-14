import { getCapacityUnitLabel, CAPACITY_UNIT_MAP } from '../capacityHelper';

describe('capacityHelper', () => {
  it('maps numeric capacity units correctly', () => {
    expect(getCapacityUnitLabel(1)).toBe('KG');
    expect(getCapacityUnitLabel(2)).toBe('Ton');
    expect(getCapacityUnitLabel(3)).toBe('Quintal');
    expect(getCapacityUnitLabel(4)).toBe('LBS');
  });

  it('maps string numeric capacity units correctly', () => {
    expect(getCapacityUnitLabel('1')).toBe('KG');
    expect(getCapacityUnitLabel('2')).toBe('Ton');
    expect(getCapacityUnitLabel('3')).toBe('Quintal');
    expect(getCapacityUnitLabel('4')).toBe('LBS');
  });

  it('maps string name variants case-insensitively', () => {
    expect(getCapacityUnitLabel('kg')).toBe('KG');
    expect(getCapacityUnitLabel('ton')).toBe('Ton');
    expect(getCapacityUnitLabel('tons')).toBe('Ton');
    expect(getCapacityUnitLabel('quintal')).toBe('Quintal');
    expect(getCapacityUnitLabel('lbs')).toBe('LBS');
  });

  it('defaults to KG for null or undefined or empty', () => {
    expect(getCapacityUnitLabel(null)).toBe('KG');
    expect(getCapacityUnitLabel(undefined)).toBe('KG');
    expect(getCapacityUnitLabel('')).toBe('KG');
  });

  it('returns raw string if not recognized', () => {
    expect(getCapacityUnitLabel('MetricTons')).toBe('MetricTons');
  });
});
