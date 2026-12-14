import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { FontFamily, ms, mvs, rf } from '../../helpers';

export type ShipmentTabKey = 'active' | 'completed' | 'map_view' | 'pod';

export interface TabItem {
  key: ShipmentTabKey;
  label: string;
}

const TABS: TabItem[] = [
  { key: 'active', label: 'Active Shipments' },
  { key: 'completed', label: 'Completed' },
  { key: 'map_view', label: 'Map View' },
  { key: 'pod', label: 'Proof of Delivery' },
];

export interface ShipmentsTabsProps {
  activeTab: ShipmentTabKey;
  onTabChange: (tab: ShipmentTabKey) => void;
}

export const ShipmentsTabs: React.FC<ShipmentsTabsProps> = ({
  activeTab,
  onTabChange,
}) => {
  return (
    <View style={styles.container}>
      {/* Title */}
      <Text style={styles.title}>Shipments</Text>

      {/* Horizontal Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsScrollContent}
      >
        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => onTabChange(tab.key)}
              activeOpacity={0.7}
              style={styles.tabButton}
            >
              <Text
                style={[
                  styles.tabLabel,
                  isActive ? styles.tabLabelActive : styles.tabLabelInactive,
                ]}
              >
                {tab.label}
              </Text>
              {isActive ? <View style={styles.activeUnderline} /> : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default ShipmentsTabs;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingTop: mvs(14),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(22),
    color: '#0F172A',
    paddingHorizontal: ms(16),
    marginBottom: mvs(12),
  },
  tabsScrollContent: {
    paddingHorizontal: ms(16),
    gap: ms(20),
  },
  tabButton: {
    paddingBottom: mvs(10),
    position: 'relative',
    alignItems: 'center',
  },
  tabLabel: {
    fontSize: rf(13.5),
  },
  tabLabelActive: {
    fontFamily: FontFamily.bold,
    color: '#DC2626',
  },
  tabLabelInactive: {
    fontFamily: FontFamily.medium,
    color: '#64748B',
  },
  activeUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: mvs(2.5),
    backgroundColor: '#DC2626',
    borderRadius: ms(2),
  },
});
