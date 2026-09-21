import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, ms, mvs } from '../../helpers';

interface OnboardingPaginationProps {
  total: number;
  currentIndex: number;
  onSelectIndex?: (index: number) => void;
}

export const OnboardingPagination: React.FC<OnboardingPaginationProps> = ({
  total,
  currentIndex,
  onSelectIndex,
}) => {
  return (
    <View style={styles.container}>
      {Array.from({ length: total }).map((_, index) => {
        const isActive = index === currentIndex;
        return (
          <TouchableOpacity
            key={index}
            activeOpacity={0.7}
            onPress={() => onSelectIndex?.(index)}
            style={[
              styles.dot,
              isActive ? styles.dotActive : styles.dotInactive,
            ]}
          />
        );
      })}
    </View>
  );
};

export default OnboardingPagination;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  dot: {
    height: mvs(9),
    borderRadius: ms(5),
  },
  dotActive: {
    width: ms(32),
    backgroundColor: Colors.primary.main, // #CA1C24
  },
  dotInactive: {
    width: ms(10),
    backgroundColor: Colors.overlay.white80,
    borderWidth: 1,
    borderColor: Colors.overlay.dotBorder,
  },
});
