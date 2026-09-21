import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  FontFamily,
  UserIcon,
  TruckIcon,
  WeightIcon,
  MaterialIcon,
  ms,
  mvs,
  rf,
} from '../../helpers';
import { RequestInfoTag } from '../../types/loadRequest';

interface RequestInfoChipProps {
  tag: RequestInfoTag;
}

export const RequestInfoChip: React.FC<RequestInfoChipProps> = ({ tag }) => {
  const isGray = tag.isGray;

  const renderIcon = () => {
    const iconColor = isGray ? '#5F6365' : '#16A34A';
    const iconSize = ms(13);

    switch (tag.iconType) {
      case 'user':
        return <UserIcon width={iconSize} height={iconSize} color={iconColor} />;
      case 'truck':
        return <TruckIcon width={iconSize} height={iconSize} color={iconColor} />;
      case 'weight':
        return <WeightIcon width={iconSize} height={iconSize} color={iconColor} />;
      case 'material':
        return <MaterialIcon width={iconSize} height={iconSize} color={iconColor} />;
      default:
        return null;
    }
  };

  return (
    <View style={[styles.chipContainer, isGray ? styles.chipGrayBg : styles.chipGreenBg]}>
      {renderIcon()}
      <Text style={[styles.chipText, isGray ? styles.chipGrayText : styles.chipGreenText]}>
        {tag.label}
      </Text>
    </View>
  );
};

export default RequestInfoChip;

const styles = StyleSheet.create({
  chipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(5),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(5),
    borderRadius: ms(8),
    borderWidth: 1,
  },
  chipGreenBg: {
    backgroundColor: '#E9FFF1',
    borderColor: '#D0F8DC',
  },
  chipGrayBg: {
    backgroundColor: '#EEF0F2',
    borderColor: '#E2E5E8',
  },
  chipText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
  },
  chipGreenText: {
    color: '#16A34A',
  },
  chipGrayText: {
    color: '#5F6365',
  },
});
