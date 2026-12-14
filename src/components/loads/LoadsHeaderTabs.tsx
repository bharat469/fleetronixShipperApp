import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { FontFamily, ms, mvs, rf } from '../../helpers';
import { LoadTabKey } from '../../types/loads/browseLoads';

interface TabItem {
  key: LoadTabKey;
  label: string;
}

const TABS: TabItem[] = [
  { key: 'public', label: 'Public Listing' },
  { key: 'requested', label: 'Loads Requested' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'rejected', label: 'Rejected' },
];

interface LoadsHeaderTabsProps {
  activeTab: LoadTabKey;
  onSelectTab: (tab: LoadTabKey) => void;
}

export const LoadsHeaderTabs: React.FC<LoadsHeaderTabsProps> = ({
  activeTab,
  onSelectTab,
}) => {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => onSelectTab(tab.key)}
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
              {isActive ? <View style={styles.activeIndicator} /> : <View style={styles.inactiveSpacer} />}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <View style={styles.bottomBorder} />
    </View>
  );
};

export default LoadsHeaderTabs;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  scrollContent: {
    paddingHorizontal: ms(16),
    gap: ms(20),
  },
  tabButton: {
    paddingTop: mvs(8),
    alignItems: 'center',
  },
  tabLabel: {
    fontSize: rf(13.5),
    paddingBottom: mvs(8),
  },
  tabLabelActive: {
    fontFamily: FontFamily.bold,
    color: '#DC2626',
  },
  tabLabelInactive: {
    fontFamily: FontFamily.medium,
    color: '#64748B',
  },
  activeIndicator: {
    height: mvs(2.5),
    width: '100%',
    backgroundColor: '#DC2626',
    borderTopLeftRadius: ms(2),
    borderTopRightRadius: ms(2),
  },
  inactiveSpacer: {
    height: mvs(2.5),
    width: '100%',
    backgroundColor: 'transparent',
  },
  bottomBorder: {
    height: 1,
    backgroundColor: '#F1F5F9',
    width: '100%',
  },
});
