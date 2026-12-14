import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { FontFamily } from '../../helpers/fonts';
import {
  MenuIcon,
  BellIcon,
  SearchIcon,
  ClearCircleIcon,
  SidebarLayoutIcon,
} from '../../helpers/svgs';
import ProfileBottomSheet from '../../components/common/ProfileBottomSheet';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import { useLogout } from '../../hooks/auth/useLogout';
import { useNotificationUnreadCount } from '../../hooks/notifications/useNotificationUnreadCount';
import {
  useDriverRequests,
  useRespondToDriverRequest,
} from '../../hooks/transporter/useDriverRequests';
import {
  DriverRequestCard,
  getApprovedDriver,
} from '../../components/driverRequests/DriverRequestCard';
import SelectLoadSheet from '../../components/driverRequests/SelectLoadSheet';
import { LoadCardViewModel } from '../../types/loads/browseLoads';
import {
  DriverRequestItem,
  DriverRequestTab,
  DriverResponse,
  DriverResponseAction,
} from '../../types/driverRequest';
import { useTransporterDrawer } from '../../components/navigation/TransporterDrawerContext';

type TabKey = 'public_listing' | 'driver_requested' | 'accepted';

interface TabItemConfig {
  key: TabKey;
  label: string;
}

const TABS: TabItemConfig[] = [
  { key: 'public_listing', label: 'Public Listing' },
  { key: 'driver_requested', label: 'Driver Requested' },
  { key: 'accepted', label: 'Accepted Request' },
];

export const DriverRequestsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<TabKey>('public_listing');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isProfileSheetVisible, setIsProfileSheetVisible] = useState(false);
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const { openDrawer: openTransporterDrawer } = useTransporterDrawer();

  // Debounce search input (350ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Profile data for initials & header
  const { data: userProfile } = useUserProfileQuery();
  const { logout } = useLogout();
  const { hasUnread } = useNotificationUnreadCount();

  const userInitials =
    userProfile?.first_name && userProfile?.last_name
      ? `${userProfile.first_name[0]}${userProfile.last_name[0]}`.toUpperCase()
      : 'SC';
  const userName = [userProfile?.first_name, userProfile?.last_name].filter(Boolean).join(' ');

  // Fetch driver requests for active tab with TanStack Query
  const queryParams = useMemo(() => {
    const params: any = {
      tab: activeTab,
      page: 1,
      per_page: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
    };
    if (debouncedSearch) {
      params.search = debouncedSearch;
    }
    return params;
  }, [activeTab, debouncedSearch]);

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useDriverRequests(queryParams);

  const items = data?.items || [];

  const respondMutation = useRespondToDriverRequest();

  const submitResponse = (
    item: DriverRequestItem,
    action: DriverResponseAction,
    response: DriverResponse
  ) => {
    respondMutation.mutate(
      { requestId: item.id, action, driver_id: response.driver_id },
      {
        onError: (err) => {
          Alert.alert(
            action === 'accept' ? 'Approval Failed' : 'Rejection Failed',
            err?.message || 'Something went wrong. Please try again.'
          );
        },
      }
    );
  };

  const handleRespond = (
    item: DriverRequestItem,
    action: DriverResponseAction,
    response: DriverResponse
  ) => {
    if (action === 'reject') {
      Alert.alert(
        'Reject Driver?',
        `Reject ${response.driver_name || 'this driver'} for ${item.request_number || 'this request'}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Reject',
            style: 'destructive',
            onPress: () => submitResponse(item, action, response),
          },
        ]
      );
      return;
    }
    submitResponse(item, action, response);
  };

  // Trip assignment: request already tied to a load goes straight to the screen;
  // otherwise the transporter picks one of their accepted loads first.
  const [loadPickerRequest, setLoadPickerRequest] = useState<DriverRequestItem | null>(null);

  const openTripAssignment = (request: DriverRequestItem, loadId: string, load?: any) => {
    const { driverId, driverMobile } = getApprovedDriver(request);
    navigation.navigate('TripAssignment', {
      loadId,
      load,
      preselectedDriverId: driverId,
      preselectedDriverPhone: driverMobile,
    });
  };

  const handleTripAssignment = (request: DriverRequestItem) => {
    if (request.load_id) {
      openTripAssignment(request, String(request.load_id));
      return;
    }
    setLoadPickerRequest(request);
  };

  const handleLoadSelected = (load: LoadCardViewModel) => {
    const request = loadPickerRequest;
    setLoadPickerRequest(null);
    if (!request) return;
    const raw = load.raw as any;
    const loadId = raw?._id || raw?.id || load.load_id || raw?.load_id || load.loadId || load.id;
    openTripAssignment(request, String(loadId), raw || load);
  };

  const respondingRequestId = respondMutation.isPending
    ? respondMutation.variables?.requestId
    : undefined;

  const handleOpenDrawer = () => {
    openTransporterDrawer();
  };

  const handleTabChange = (newTab: TabKey) => {
    if (newTab !== activeTab) {
      setActiveTab(newTab);
    }
  };

  const handleRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const renderEmptyState = () => {
    if (isLoading) return null;

    let emptyTitle = 'No Public Requests Found';
    let emptySubtitle = 'There are currently no public broadcast requests awaiting drivers.';

    if (activeTab === 'driver_requested') {
      emptyTitle = 'No Driver Requests Found';
      emptySubtitle = 'No drivers have applied for your requests yet.';
    } else if (activeTab === 'accepted') {
      emptyTitle = 'No Accepted Requests Found';
      emptySubtitle = 'You do not have any contracted driver requests ready for trips.';
    }

    if (debouncedSearch) {
      emptyTitle = 'No Matching Requests';
      emptySubtitle = `No requests match "${debouncedSearch}". Try searching for another ID, city, or driver name.`;
    }

    return (
      <View style={styles.emptyContainer} testID="driver-requests-empty-state">
        <View style={styles.emptyIconCircle}>
          <SidebarLayoutIcon width={ms(32)} height={mvs(32)} color="#94A3B8" />
        </View>
        <Text style={styles.emptyTitle}>{emptyTitle}</Text>
        <Text style={styles.emptySubtitle}>{emptySubtitle}</Text>
        <TouchableOpacity
          style={styles.retryBtn}
          activeOpacity={0.8}
          onPress={handleRefresh}
        >
          <Text style={styles.retryBtnText}>Refresh</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderErrorState = () => {
    return (
      <View style={styles.errorContainer} testID="driver-requests-error-state">
        <Text style={styles.errorTitle}>Failed to Load Requests</Text>
        <Text style={styles.errorSubtitle}>
          {error?.message || 'Unable to connect to driver requests service. Please check your network and try again.'}
        </Text>
        <TouchableOpacity
          style={styles.retryBtn}
          activeOpacity={0.8}
          onPress={handleRefresh}
        >
          <Text style={styles.retryBtnText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      {/* 1. Header Bar matching Screenshot 2 */}
      <View style={styles.headerBar}>
        {/* Left: Hamburger menu + Breadcrumbs */}
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.menuIconButton}
            activeOpacity={0.7}
            onPress={handleOpenDrawer}
            testID="driver-requests-menu-btn"
          >
            <MenuIcon width={ms(20)} height={mvs(20)} color="#1E293B" />
          </TouchableOpacity>

          <View style={styles.breadcrumbWrapper}>
            <Text style={styles.breadcrumbParent}>Driver Request / </Text>
            <Text style={styles.breadcrumbCurrent}>Open Requests</Text>
          </View>
        </View>

        {/* Right: Search, Notifications & Profile Avatar */}
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            activeOpacity={0.7}
            onPress={() => setIsSearchVisible(!isSearchVisible)}
          >
            <SearchIcon width={ms(18)} height={mvs(18)} color="#475569" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerIconBtn}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Notifications')}
          >
            <View style={styles.bellWrapper}>
              <BellIcon width={ms(18)} height={mvs(18)} color="#475569" />
              {hasUnread && <View style={styles.notificationDot} />}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.profileBtn}
            activeOpacity={0.7}
            onPress={() => setIsProfileSheetVisible(true)}
          >
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{userInitials}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Optional Collapsible Search Bar */}
      {isSearchVisible && (
        <View style={styles.searchBarContainer}>
          <View style={styles.searchInputWrapper}>
            <SearchIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by request ID, city, or driver..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <ClearCircleIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* 2. Three Tabs: Public Listing, Driver Requested, Accepted Request */}
      <View style={styles.tabsContainer}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, isActive && styles.tabItemActive]}
              activeOpacity={0.8}
              onPress={() => handleTabChange(tab.key)}
              testID={`tab-${tab.key}`}
            >
              <Text
                style={[
                  styles.tabLabel,
                  isActive ? styles.tabLabelActive : styles.tabLabelInactive,
                ]}
              >
                {tab.label}
              </Text>
              {isActive && <View style={styles.activeIndicator} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 3. Main Requests Content */}
      {isLoading && items.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.loadingText}>Loading driver requests...</Text>
        </View>
      ) : isError && items.length === 0 ? (
        renderErrorState()
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item, index) => item.id || item._id || `req-${index}`}
          renderItem={({ item }) => (
            <DriverRequestCard
              item={item}
              onRespond={(action, response) => handleRespond(item, action, response)}
              respondingAction={
                respondingRequestId === item.id
                  ? respondMutation.variables?.action ?? null
                  : null
              }
              onTripAssignment={() => handleTripAssignment(item)}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !isLoading}
              onRefresh={handleRefresh}
              colors={['#DC2626']}
              tintColor="#DC2626"
            />
          }
        />
      )}

      {/* Profile Bottom Sheet */}
      <ProfileBottomSheet
        visible={isProfileSheetVisible}
        onClose={() => setIsProfileSheetVisible(false)}
        onViewProfile={() => {
          setIsProfileSheetVisible(false);
          navigation.navigate('Profile');
        }}
        onLogout={logout}
        userInitials={userInitials}
        userName={userName || undefined}
        userEmail={userProfile?.email}
        userRole="transporter"
      />

      <SelectLoadSheet
        visible={loadPickerRequest !== null}
        driverName={loadPickerRequest ? getApprovedDriver(loadPickerRequest).driverName : undefined}
        onClose={() => setLoadPickerRequest(null)}
        onSelect={handleLoadSelected}
      />
    </SafeAreaView>
  );
};

export default DriverRequestsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F8',
  },
  headerBar: {
    height: mvs(56),
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    flex: 1,
  },
  menuIconButton: {
    padding: ms(4),
  },
  breadcrumbWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbParent: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#64748B',
  },
  breadcrumbCurrent: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
  },
  headerIconBtn: {
    padding: ms(4),
  },
  bellWrapper: {
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: mvs(-1),
    right: ms(-1),
    width: ms(7),
    height: ms(7),
    borderRadius: ms(3.5),
    backgroundColor: '#DC2626',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  profileBtn: {
    padding: ms(2),
  },
  avatarCircle: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#FFFFFF',
  },
  searchBarContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: ms(16),
    paddingBottom: mvs(10),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: ms(8),
    paddingHorizontal: ms(10),
    height: mvs(38),
    gap: ms(8),
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#0F172A',
    paddingVertical: 0,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: ms(16),
  },
  tabItem: {
    paddingVertical: mvs(12),
    marginRight: ms(20),
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemActive: {},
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
  activeIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: '#DC2626',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  listContent: {
    paddingHorizontal: ms(16),
    paddingTop: mvs(16),
    paddingBottom: mvs(32),
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: mvs(12),
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#64748B',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: mvs(60),
    paddingHorizontal: ms(24),
  },
  emptyIconCircle: {
    width: ms(60),
    height: ms(60),
    borderRadius: ms(30),
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: mvs(16),
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#1E293B',
    marginBottom: mvs(6),
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(18),
    marginBottom: mvs(20),
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ms(24),
    paddingVertical: mvs(60),
  },
  errorTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#DC2626',
    marginBottom: mvs(8),
    textAlign: 'center',
  },
  errorSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(18),
    marginBottom: mvs(20),
  },
  retryBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: ms(20),
    paddingVertical: mvs(10),
    borderRadius: ms(8),
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
});
