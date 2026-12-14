import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { FontFamily, ms, mvs, rf, getDeviceLocalDate } from '../../helpers';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEK_DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const Chevron: React.FC<{ direction: 'left' | 'right'; color: string }> = ({ direction, color }) => (
  <Svg width={ms(18)} height={ms(18)} viewBox="0 0 24 24" fill="none">
    <Path
      d={direction === 'left' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'}
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** Parses 'YYYY-MM-DD' into a local Date (avoids UTC shift of new Date('YYYY-MM-DD')). */
const parseLocalDate = (value?: string): Date | null => {
  if (!value) return null;
  const [y, m, d] = value.split('-').map((p) => parseInt(p, 10));
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};

interface CalendarPickerProps {
  /** Selected date as YYYY-MM-DD */
  value?: string;
  onChange: (date: string) => void;
  /** Inclusive bounds as YYYY-MM-DD */
  minDate?: string;
  maxDate?: string;
  /** Optional range highlight between these two dates (YYYY-MM-DD) */
  rangeStart?: string;
  rangeEnd?: string;
}

export const CalendarPicker: React.FC<CalendarPickerProps> = ({
  value,
  onChange,
  minDate,
  maxDate,
  rangeStart,
  rangeEnd,
}) => {
  const initial = parseLocalDate(value) ?? new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  // Jump the visible month when the selected value changes externally
  useEffect(() => {
    const d = parseLocalDate(value);
    if (d) {
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  }, [value]);

  const today = getDeviceLocalDate();

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-first offset
    const offset = (firstDay.getDay() + 6) % 7;
    const result: (string | null)[] = Array(offset).fill(null);
    for (let day = 1; day <= daysInMonth; day++) {
      result.push(getDeviceLocalDate(new Date(viewYear, viewMonth, day)));
    }
    while (result.length % 7 !== 0) result.push(null);
    return result;
  }, [viewYear, viewMonth]);

  const goMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const isDisabled = (date: string) =>
    (minDate !== undefined && date < minDate) || (maxDate !== undefined && date > maxDate);

  const isInRange = (date: string) =>
    Boolean(rangeStart && rangeEnd && date > rangeStart && date < rangeEnd);

  const rows: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  return (
    <View style={styles.container}>
      <View style={styles.monthHeader}>
        <TouchableOpacity onPress={() => goMonth(-1)} style={styles.navBtn} activeOpacity={0.7}>
          <Chevron direction="left" color="#334155" />
        </TouchableOpacity>
        <Text style={styles.monthTitle}>
          {MONTH_NAMES[viewMonth]} {viewYear}
        </Text>
        <TouchableOpacity onPress={() => goMonth(1)} style={styles.navBtn} activeOpacity={0.7}>
          <Chevron direction="right" color="#334155" />
        </TouchableOpacity>
      </View>

      <View style={styles.row}>
        {WEEK_DAYS.map((wd) => (
          <View key={wd} style={styles.cell}>
            <Text style={styles.weekDayText}>{wd}</Text>
          </View>
        ))}
      </View>

      {rows.map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={styles.row}>
          {row.map((date, colIndex) => {
            if (!date) return <View key={`empty-${colIndex}`} style={styles.cell} />;
            const selected = date === value;
            const edge = date === rangeStart || date === rangeEnd;
            const disabled = isDisabled(date);
            return (
              <View key={date} style={[styles.cell, isInRange(date) && styles.cellInRange]}>
                <TouchableOpacity
                  disabled={disabled}
                  onPress={() => onChange(date)}
                  activeOpacity={0.7}
                  style={[
                    styles.dayBtn,
                    edge && !selected && styles.dayBtnEdge,
                    selected && styles.dayBtnSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      date === today && styles.dayTextToday,
                      edge && !selected && styles.dayTextEdge,
                      selected && styles.dayTextSelected,
                      disabled && styles.dayTextDisabled,
                    ]}
                  >
                    {parseInt(date.slice(8), 10)}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
};

export default CalendarPicker;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: ms(10),
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: mvs(8),
  },
  navBtn: {
    padding: ms(6),
    borderRadius: ms(8),
    backgroundColor: '#F1F5F9',
  },
  monthTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: mvs(2),
  },
  cellInRange: {
    backgroundColor: '#FEF2F2',
  },
  weekDayText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#94A3B8',
    paddingVertical: mvs(4),
  },
  dayBtn: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtnEdge: {
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  dayBtnSelected: {
    backgroundColor: '#DC2626',
  },
  dayText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#334155',
  },
  dayTextToday: {
    fontFamily: FontFamily.bold,
    color: '#DC2626',
  },
  dayTextEdge: {
    color: '#DC2626',
  },
  dayTextSelected: {
    fontFamily: FontFamily.bold,
    color: '#FFFFFF',
  },
  dayTextDisabled: {
    color: '#CBD5E1',
  },
});
