import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  SearchIcon,
  ChatBubbleIcon,
  TruckIcon,
  ClearCircleIcon,
} from '../../helpers';
import { useUserRole } from '../../hooks/user/useUserRole';
import {
  useLoadsOverview,
  LOADS_OVERVIEW_QUERY_KEY,
  getOverviewItemUnread,
  isNegotiationChat,
} from '../../hooks/chat/useLoadsOverview';

type ChatFilter = 'all' | 'open' | 'negotiating' | 'accepted';

// Pills match the chat's load status; Accepted excludes completed loads
const CHAT_FILTERS: { key: ChatFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'negotiating', label: 'Negotiation' },
  { key: 'accepted', label: 'Accepted' },
];

const chatStatus = (item: LoadOverviewItem) => String((item as any)?.status || '').toLowerCase();
import { LoadOverviewItem } from '../../types/chat';

export const ChatsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const role = useUserRole();

  // Search & Filter State
  const [searchText, setSearchText] = useState('');
  const [activeFilter, setActiveFilter] = useState<ChatFilter>('all');

  // Query: GET /api/loads/overview — fetched once, then split by each chat's status
  // (the API's load_status filter groups open/negotiating/accepted differently)
  const { data, isLoading, isError, refetch, isRefetching } = useLoadsOverview({
    page: 1,
    perPage: 100,
    sortOrder: 'desc',
    search: searchText.trim() || undefined,
  });

  const allChats = useMemo(() => data?.items || [], [data]);

  const filterCounts = useMemo(() => {
    const counts: Record<ChatFilter, number> = { all: allChats.length, open: 0, negotiating: 0, accepted: 0 };
    allChats.forEach((item) => {
      const st = chatStatus(item);
      if (st === 'open' || st === 'negotiating' || st === 'accepted') counts[st] += 1;
    });
    return counts;
  }, [allChats]);

  const chatList = useMemo(
    () => (activeFilter === 'all' ? allChats : allChats.filter((item) => chatStatus(item) === activeFilter)),
    [allChats, activeFilter]
  );

  // Header badge: unread messages on open + negotiating chats only
  const negotiationUnread = useMemo(
    () => allChats.filter(isNegotiationChat).reduce((sum, item) => sum + getOverviewItemUnread(item), 0),
    [allChats]
  );

  // Extract company name based on current persona
  const getPartyName = useCallback(
    (item: LoadOverviewItem) => {
      if (role === 'shipper') {
        return (
          item.transporter_details?.company_name ||
          item.transporter_details?.name ||
          item.transporter_company_name ||
          'Open Public Load'
        );
      } else {
        return (
          item.shipper_details?.company_name ||
          item.shipper_details?.name ||
          item.shipper_company_name ||
          'Shipper'
        );
      }
    },
    [role]
  );

  // Extract avatar initials
  const getInitials = (name: string) => {
    if (!name || name === '--') return 'LD';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  // Navigate to conversation
  const handleItemPress = (item: LoadOverviewItem) => {
    const rawId = item.load_id || (item as any)?.loadId || item._id;
    const companyName = getPartyName(item);
    const loadNumber = item.load_number || item.load_id || String(rawId);
    const origin = item.source_city || (item as any)?.source || 'Origin';
    const destination = item.destination_city || (item as any)?.destination || 'Destination';
    const quoteId = item.quote_id || (item as any)?.quoteId || (item as any)?.latest_quote?._id;
    const quoteData =
      item.quote_data ||
      (item as any)?.quote ||
      (item as any)?.latest_quote ||
      (item.lowest_quote_amount != null
        ? {
            fleet_rent: item.lowest_quote_amount,
            toll: 0,
            driver: 0,
            taxes: 0,
            total: item.lowest_quote_amount,
            quote_id: quoteId,
          }
        : undefined);

    const itemUnread = getOverviewItemUnread(item);
    // Only open/negotiating chats are part of the badge total
    const badgeUnread = isNegotiationChat(item) ? itemUnread : 0;

    // Optimistically mark this conversation as read and update tab badge
    if (itemUnread > 0) {
      queryClient.setQueriesData<any>(
        { queryKey: [LOADS_OVERVIEW_QUERY_KEY] },
        (old: any) => {
          // Prefix also matches the numeric badge-count entry: only update list entries
          if (!old || typeof old !== 'object') return old;
          const items = old.items || old.data;
          if (!Array.isArray(items)) return old;
          const updated = items.map((it: any) => {
            const itId = it.load_id || it._id;
            if (String(itId) === String(rawId)) {
              return {
                ...it,
                unread_messages: 0,
                unread_count: 0,
                unread_messages_count: 0,
                chat_count: 0,
                is_read: true,
                read: true,
              };
            }
            return it;
          });
          return {
            ...old,
            items: updated,
            totalUnread: Math.max(0, (old.totalUnread || 0) - itemUnread),
            negotiationUnread: Math.max(0, (old.negotiationUnread || 0) - badgeUnread),
          };
        }
      );
      queryClient.setQueryData<number>(
        [LOADS_OVERVIEW_QUERY_KEY, 'badge-count'],
        (prev) => Math.max(0, (typeof prev === 'number' ? prev : 0) - badgeUnread)
      );
    }

    navigation.navigate('LoadChat', {
      loadId: String(rawId),
      load_id: String(rawId),
      quoteId: quoteId ? String(quoteId) : undefined,
      quote_id: quoteId ? String(quoteId) : undefined,
      quote_data: quoteData,
      quoteData: quoteData,
      quotedAmount: item.lowest_quote_amount || (item as any)?.quoted_amount,
      companyName,
      loadNumber,
      origin,
      destination,
      vehicleType: item.vehicle_type,
      weight: item.max_payload ? `${item.max_payload} Tons` : undefined,
      status: item.status,
    });
  };

  const renderChatItem = useCallback(
    ({ item }: { item: LoadOverviewItem }) => {
      const partyName = getPartyName(item);
      const initials = getInitials(partyName);
      const loadNum = item.load_number || item.load_id || item._id?.slice(-8) || '--';
      const unread = getOverviewItemUnread(item);

      const origin = item.source_city || (item as any)?.source || '--';
      const destination = item.destination_city || (item as any)?.destination || '--';
      const lastMsg =
        item.last_message ||
        (item.quote_count && item.quote_count > 0
          ? `${item.quote_count} quotes received`
          : `${origin} → ${destination}`);

      const STATUS_LABELS: Record<string, string> = {
        open: 'Open',
        negotiating: 'Negotiation',
        accepted: 'Accepted',
        completed: 'Completed',
      };
      const rawStatus = chatStatus(item);
      const status = STATUS_LABELS[rawStatus] || (item.status ? String(item.status) : 'Open');

      return (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => handleItemPress(item)}
          style={styles.chatCard}
        >
          {/* Avatar */}
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>

          {/* Center Details */}
          <View style={styles.chatMeta}>
            <View style={styles.chatHeaderRow}>
              <Text style={styles.partyName} numberOfLines={1}>
                {partyName}
              </Text>
              <Text style={styles.loadIdText} numberOfLines={1}>
                {loadNum}
              </Text>
            </View>

            <View style={styles.routeRow}>
              <TruckIcon width={ms(12)} height={mvs(12)} color="#64748B" />
              <Text style={styles.routeText} numberOfLines={1}>
                {origin} → {destination}
              </Text>
            </View>

            <Text style={styles.lastMessageText} numberOfLines={1}>
              {lastMsg}
            </Text>
          </View>

          {/* Right Badges */}
          <View style={styles.chatRightCol}>
            <View
              style={[
                styles.statusBadge,
                status.toLowerCase().includes('accept')
                  ? styles.statusAccepted
                  : styles.statusPending,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  status.toLowerCase().includes('accept')
                    ? styles.statusAcceptedText
                    : styles.statusPendingText,
                ]}
              >
                {status}
              </Text>
            </View>

            {unread > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>{unread > 99 ? '99+' : unread}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      );
    },
    [getPartyName, role]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      {/* Screen Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.headerTitle}>Chats</Text>
          {negotiationUnread > 0 ? (
            <View style={styles.totalBadge} testID="chats-unread-badge">
              <Text style={styles.totalBadgeText}>{negotiationUnread}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.headerSubtitle}>Message overview and load conversations</Text>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <SearchIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by load, party, or city..."
            placeholderTextColor="#94A3B8"
            value={searchText}
            onChangeText={setSearchText}
            returnKeyType="search"
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <ClearCircleIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Pills (with chat counts) */}
        <View style={styles.filterRow}>
          {CHAT_FILTERS.map(({ key, label }) => {
            const isActive = activeFilter === key;
            return (
              <TouchableOpacity
                key={key}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setActiveFilter(key)}
                testID={`chat-filter-${key}`}
              >
                <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                  {label} ({filterCounts[key]})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Main Content Area */}
      {isLoading && !isRefetching ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#DC2626" />
          <Text style={styles.centerText}>Loading message overview...</Text>
        </View>
      ) : isError ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>Unable to load conversations</Text>
          <TouchableOpacity onPress={() => refetch()} style={styles.retryBtn}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : chatList.length === 0 ? (
        <View style={styles.centerContainer}>
          <View style={styles.emptyIconCircle}>
            <ChatBubbleIcon width={ms(36)} height={mvs(36)} color="#94A3B8" />
          </View>
          <Text style={styles.emptyTitle}>No conversations found</Text>
          <Text style={styles.emptySub}>
            {searchText
              ? 'Try changing your search terms or filters.'
              : 'When loads are created or quotes exchanged, conversations appear here.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={chatList}
          keyExtractor={(item, index) => `${item._id || item.load_id || 'chat'}-${index}`}
          renderItem={renderChatItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              tintColor="#DC2626"
              colors={['#DC2626']}
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

export default ChatsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  /* Header */
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: ms(16),
    paddingTop: mvs(12),
    paddingBottom: mvs(10),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(20),
    color: '#0F172A',
  },
  totalBadge: {
    backgroundColor: '#DC2626',
    borderRadius: ms(10),
    paddingHorizontal: ms(7),
    paddingVertical: mvs(2),
  },
  totalBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
    marginTop: mvs(2),
    marginBottom: mvs(12),
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: ms(12),
    paddingHorizontal: ms(12),
    height: mvs(40),
    gap: ms(8),
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#0F172A',
    paddingVertical: 0,
  },

  /* Filter Pills */
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
    marginTop: mvs(12),
  },
  filterChip: {
    paddingHorizontal: ms(12),
    paddingVertical: mvs(6),
    borderRadius: ms(20),
    backgroundColor: '#F1F5F9',
  },
  filterChipActive: {
    backgroundColor: '#DC2626',
  },
  filterChipText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#64748B',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },

  /* List */
  listContent: {
    padding: ms(16),
    gap: mvs(10),
  },
  chatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    padding: ms(14),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  avatarCircle: {
    width: ms(44),
    height: ms(44),
    borderRadius: ms(22),
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(12),
  },
  avatarText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#2563EB',
  },
  chatMeta: {
    flex: 1,
  },
  chatHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(2),
  },
  partyName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
    flex: 1,
    marginRight: ms(6),
  },
  loadIdText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#94A3B8',
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    marginTop: mvs(1),
  },
  routeText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
  },
  lastMessageText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#475569',
    marginTop: mvs(3),
  },

  /* Right Column */
  chatRightCol: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginLeft: ms(8),
    gap: mvs(6),
  },
  statusBadge: {
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(8),
  },
  statusText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
  },
  statusAccepted: {
    backgroundColor: '#EFF6FF',
  },
  statusAcceptedText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
    color: '#2563EB',
  },
  statusPending: {
    backgroundColor: '#FEF3C7',
  },
  statusPendingText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
    color: '#D97706',
  },
  unreadBadge: {
    minWidth: ms(18),
    height: ms(18),
    borderRadius: ms(9),
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(4),
  },
  unreadBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9),
    color: '#FFFFFF',
  },

  /* Empty / Error / Loading */
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(32),
    gap: mvs(10),
  },
  centerText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#64748B',
  },
  emptyIconCircle: {
    width: ms(68),
    height: ms(68),
    borderRadius: ms(34),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(4),
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  emptySub: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(18),
  },
  errorText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#DC2626',
  },
  retryBtn: {
    backgroundColor: '#DC2626',
    borderRadius: ms(8),
    paddingHorizontal: ms(16),
    paddingVertical: mvs(8),
    marginTop: mvs(4),
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#FFFFFF',
  },
});
