import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { FontFamily } from '../../helpers/fonts';
import { TruckIcon } from '../../helpers/svgs';
import { useBrowseLoads } from '../../hooks/loads/useBrowseLoads';
import { LoadCardViewModel } from '../../types/loads/browseLoads';

interface SelectLoadSheetProps {
  visible: boolean;
  driverName?: string;
  onClose: () => void;
  onSelect: (load: LoadCardViewModel) => void;
}

/**
 * Lets the transporter pick one of their accepted loads to assign an approved
 * driver to, for driver requests that were not created against a load.
 */
export const SelectLoadSheet: React.FC<SelectLoadSheetProps> = ({
  visible,
  driverName,
  onClose,
  onSelect,
}) => {
  const {
    data: loads = [],
    isLoading,
    isError,
    refetch,
  } = useBrowseLoads({ tab: 'accepted', perPage: 50, enabled: visible });

  const renderBody = () => {
    if (isLoading) {
      return (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#DC2626" />
        </View>
      );
    }
    if (isError) {
      return (
        <View style={styles.centerState}>
          <Text style={styles.stateText}>Could not load your accepted loads.</Text>
          <TouchableOpacity onPress={() => refetch()} style={styles.retryBtn} activeOpacity={0.8}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <FlatList
        data={loads}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.centerState}>
            <Text style={styles.stateText}>
              You have no accepted loads yet. Accept a load first, then assign this driver to it.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onSelect(item)}
            style={styles.loadRow}
            testID={`select-load-${item.id}`}
          >
            <View style={styles.loadRowTop}>
              <Text style={styles.loadNumber}>#{item.loadNumber}</Text>
              <Text style={styles.companyName} numberOfLines={1}>
                {item.companyName}
              </Text>
            </View>
            <Text style={styles.route} numberOfLines={1}>
              {item.origin} → {item.destination}
            </Text>
            <View style={styles.vehiclePill}>
              <TruckIcon width={ms(12)} height={ms(12)} color="#16A34A" />
              <Text style={styles.vehiclePillText}>{item.vehicleType}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sheet}>
              <View style={styles.dragHandle} />
              <View style={styles.header}>
                <View style={styles.headerTextWrap}>
                  <Text style={styles.title}>Select Load</Text>
                  {driverName ? (
                    <Text style={styles.subtitle}>Assign a trip to {driverName}</Text>
                  ) : null}
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>
              </View>
              {renderBody()}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default SelectLoadSheet;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(20),
    borderTopRightRadius: ms(20),
    paddingHorizontal: ms(16),
    paddingTop: mvs(10),
    paddingBottom: mvs(24),
    maxHeight: '75%',
    minHeight: '40%',
  },
  dragHandle: {
    alignSelf: 'center',
    width: ms(40),
    height: mvs(4),
    borderRadius: ms(2),
    backgroundColor: '#CBD5E1',
    marginBottom: mvs(12),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: mvs(12),
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
    marginTop: mvs(2),
  },
  closeText: {
    fontSize: rf(18),
    color: '#64748B',
    padding: ms(4),
  },
  listContent: {
    paddingBottom: mvs(8),
  },
  loadRow: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    padding: ms(12),
    marginBottom: mvs(10),
    gap: mvs(6),
  },
  loadRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  loadNumber: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },
  companyName: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
  },
  route: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#334155',
  },
  vehiclePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: ms(4),
    backgroundColor: '#DCFCE7',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
  },
  vehiclePillText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#16A34A',
  },
  centerState: {
    paddingVertical: mvs(32),
    alignItems: 'center',
    gap: mvs(12),
  },
  stateText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#64748B',
    textAlign: 'center',
    paddingHorizontal: ms(12),
  },
  retryBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: ms(20),
    paddingVertical: mvs(8),
    borderRadius: ms(8),
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
});
