import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { FontFamily, Colors, ms, mvs, rf } from '../../helpers';
import { LoadRequestStatus } from '../../types/loadRequest';

export type TabType = 'Public Listing' | 'Load Requested' | 'Accepted' | 'Rejected';

interface RequestTabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const TABS: TabType[] = ['Public Listing', 'Load Requested', 'Accepted', 'Rejected'];

export const RequestTabs: React.FC<RequestTabsProps> = ({ activeTab, onTabChange }) => {
  return (
    <View style={styles.tabContainerWrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        bounces={false}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={styles.tabItem}
              onPress={() => onTabChange(tab)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, isActive ? styles.activeTabText : styles.inactiveTabText]}>
                {tab}
              </Text>
              {isActive && <View style={styles.activeIndicator} />}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <View style={styles.dividerLine} />
    </View>
  );
};

export default RequestTabs;

const styles = StyleSheet.create({
  tabContainerWrapper: {
    backgroundColor: '#FFFFFF',
    position: 'relative',
    marginTop: mvs(6),
  },
  scrollContent: {
    paddingHorizontal: ms(16),
    gap: ms(20),
  },
  tabItem: {
    paddingVertical: mvs(10),
    position: 'relative',
    alignItems: 'center',
  },
  tabText: {
    fontSize: rf(13.5),
    fontFamily: FontFamily.medium,
  },
  activeTabText: {
    color: '#CA1C24',
    fontFamily: FontFamily.bold,
  },
  inactiveTabText: {
    color: '#697386',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: '#CA1C24',
    borderRadius: 2,
  },
  dividerLine: {
    height: 1,
    backgroundColor: '#E5E7EB',
    width: '100%',
  },
});
