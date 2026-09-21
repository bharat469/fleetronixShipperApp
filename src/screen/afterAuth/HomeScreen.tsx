import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontFamily, ms, mvs, rf } from '../../helpers';
import { MOCK_LOAD_REQUESTS, LoadRequest } from '../../types/loadRequest';
import ScreenHeader from '../../components/loadRequest/ScreenHeader';
import RequestTabs, { TabType } from '../../components/loadRequest/RequestTabs';
import LoadRequestCard from '../../components/loadRequest/LoadRequestCard';
import { useLogout } from '../../hooks/auth/useLogout';
import { useDashboardQuery } from '../../hooks/dashboard/useDashboardQuery';
import { ErrorBottomSheet } from '../../components/ErrorBottomSheet';
import { useUserRole } from '../../hooks/user/useUserRole';
import ShipperDashboardScreen from './ShipperDashboardScreen';

export const HomeScreen: React.FC = () => {
  const role = useUserRole();

  if (role === 'shipper') {
    return <ShipperDashboardScreen />;
  }

  const { logout } = useLogout();
  const [activeTab, setActiveTab] = useState<TabType>('Public Listing');
  const [requestsData, setRequestsData] = useState<LoadRequest[]>(MOCK_LOAD_REQUESTS);
  const [isErrorSheetVisible, setIsErrorSheetVisible] = useState(false);

  // TanStack Query for Transporter Dashboard API (GET /api/admin/dashboard/?dashboard_type=all)
  const {
    data: dashboardResponse,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useDashboardQuery('all');


  React.useEffect(() => {
    if (isError && error) {
      setIsErrorSheetVisible(true);
    }
  }, [isError, error]);

  // Filter requests based on active tab
  const filteredData = React.useMemo(() => {
    if (activeTab === 'Public Listing') {
      return requestsData;
    }
    if (activeTab === 'Load Requested') {
      return requestsData.filter((item) => item.status === 'Pending' || item.status === 'Sent');
    }
    if (activeTab === 'Accepted') {
      return requestsData.filter((item) => item.status === 'Accepted');
    }
    if (activeTab === 'Rejected') {
      return requestsData.filter((item) => item.status === 'Rejected');
    }
    return requestsData;
  }, [activeTab, requestsData]);

  // Handle Send Quote action
  const handleSendQuote = (requestId: string, remark: string, price: string) => {
    Alert.alert(
      'Quote Submitted',
      `Quote sent for ${requestId}.\nPrice: ₹${price || '0'}\nRemark: ${remark || 'None'}`
    );

    // Update local state for demonstration
    setRequestsData((prev) =>
      prev.map((item) => {
        if (item.id === requestId) {
          return {
            ...item,
            status: 'Sent',
            allowQuote: false,
            approximateEstimate: Number(price) || 80000,
          };
        }
        return item;
      })
    );
  };

  const handleProfilePress = () => {
    Alert.alert('Profile Options', 'Choose an action', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  const renderHeader = () => (
    <View style={styles.headerContentContainer}>
      {/* Top Reusable Header with showMenu={false} to remove drawer hamburger icon on Dashboard */}
      <ScreenHeader
        showMenu={false}
        onNotificationPress={() => Alert.alert('Notifications', 'No new notifications.')}
        onSearchPress={() => Alert.alert('Search', 'Search feature active.')}
        onProfilePress={handleProfilePress}
      />

      {/* Screen Title */}
      <Text style={styles.screenTitle}>Open Load Requests</Text>

      {/* Horizontal Tabs */}
      <RequestTabs activeTab={activeTab} onTabChange={setActiveTab} />
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      <FlatList
        data={filteredData}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        renderItem={({ item }) => (
          <LoadRequestCard item={item} onSendQuote={handleSendQuote} />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshing={isFetching}
        onRefresh={refetch}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No load requests found for "{activeTab}"</Text>
          </View>
        }
      />

      {/* Error Bottom Sheet */}
      <ErrorBottomSheet
        visible={isErrorSheetVisible}
        onClose={() => setIsErrorSheetVisible(false)}
        title="Dashboard Load Error"
        errorMessage={error?.message || 'Unable to load dashboard. Please try again.'}
      />
    </SafeAreaView>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FB',
  },
  headerContentContainer: {
    backgroundColor: '#FFFFFF',
    paddingBottom: mvs(4),
  },
  screenTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(21),
    color: '#151B2B',
    paddingHorizontal: ms(16),
    marginTop: mvs(10),
    marginBottom: mvs(6),
  },
  listContent: {
    paddingBottom: mvs(24),
  },
  emptyContainer: {
    padding: ms(30),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#697386',
    textAlign: 'center',
  },
});
