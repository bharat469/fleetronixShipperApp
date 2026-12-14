import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { AfterAuthParamList } from '../../navigation/types';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  BackArrowIcon,
  StarIcon,
  TruckIcon,
  ChevronDownIcon,
  PaperclipIcon,
  SendIcon,
  SearchIcon,
} from '../../helpers';
import { useAppSelector } from '../../store';
import { useQueryClient } from '@tanstack/react-query';
import { useUserRole } from '../../hooks/user/useUserRole';
import {
  useLoadMessages,
  useSendMessage,
  useRespondToQuote,
  useRespondToQuoteRequest,
  parseCounterAmount,
  LOAD_CHAT_QUERY_KEY,
} from '../../hooks/chat/useLoadChat';
import {
  LOADS_OVERVIEW_QUERY_KEY,
  getOverviewItemUnread,
  isNegotiationChat,
} from '../../hooks/chat/useLoadsOverview';
import { ChatMessage, QuoteBreakdown, QuoteFormValues, QuoteRequestRespondPayload } from '../../types/chat';
import loadsApi from '../../api/loadsApi';
import ImagePickerBottomSheet from '../../components/ImagePickerBottomSheet';
import QuoteRequestForm from '../../components/chat/QuoteRequestForm';
import GiveCounterOfferSection from '../../components/chat/GiveCounterOfferSection';
import DocumentPreviewModal from '../../components/shipments/DocumentPreviewModal';
import { openCamera, openGallery, openDocumentPicker, ImagePickerResult } from '../../helpers/imagePickerHelper';

type LoadChatRouteProp = RouteProp<AfterAuthParamList, 'LoadChat'>;

export const formatTime = (dateStr?: string): string => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const hours = d.getHours();
    const minutes = d.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = hours % 12 || 12;
    const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
    return `${formattedHours}:${formattedMinutes} ${ampm}`;
  } catch {
    return dateStr;
  }
};

export const getEffectiveQuoteTotal = (qData?: QuoteBreakdown | null): number | null => {
  if (!qData) return null;

  const fleetRentAmount = qData.fleet_rent ?? qData.base_freight_rate ?? qData.base_rate;
  const tollAmount = qData.toll ?? qData.toll_tax ?? qData.toll_taxes;
  const driverAmount = qData.driver ?? qData.driver_allowance;
  const taxesAmount = qData.taxes ?? qData.total_tax ?? qData.gst_percentage;
  const loadingCharges = qData.loading_charges ?? qData.loading_unloading;
  const unloadingCharges = qData.unloading_charges;
  const fuelSurcharge = qData.fuel_surcharge;
  const waitingCharges = qData.waiting_charges;
  const otherCharges = qData.other_charges;

  const hasAnyBreakdown =
    fleetRentAmount != null ||
    tollAmount != null ||
    driverAmount != null ||
    taxesAmount != null ||
    loadingCharges != null ||
    unloadingCharges != null ||
    fuelSurcharge != null ||
    waitingCharges != null ||
    otherCharges != null;

  const breakdownSum = hasAnyBreakdown
    ? (Number(fleetRentAmount) || 0) +
      (Number(tollAmount) || 0) +
      (Number(driverAmount) || 0) +
      (Number(taxesAmount) || 0) +
      (Number(loadingCharges) || 0) +
      (Number(unloadingCharges) || 0) +
      (Number(fuelSurcharge) || 0) +
      (Number(waitingCharges) || 0) +
      (Number(otherCharges) || 0)
    : null;

  const rawTotal =
    qData.total ??
    qData.total_amount ??
    qData.current_quote;

  if (breakdownSum != null && breakdownSum > 0) {
    // If backend doubled the total (e.g. 2x because base_freight_rate + fleet_rent were both added),
    // or if rawTotal is missing/invalid, return the single breakdown sum.
    if (rawTotal != null && Math.abs(Number(rawTotal) - breakdownSum * 2) < 0.01) {
      return breakdownSum;
    }
    if (rawTotal != null && Number(rawTotal) > 0) {
      return Number(rawTotal);
    }
    return breakdownSum;
  }

  if (rawTotal != null) {
    return Number(rawTotal);
  }

  if (fleetRentAmount != null) {
    return Number(fleetRentAmount);
  }

  return null;
};

/** Full-screen preview descriptor for a chat attachment URL (type drives image vs document view) */
export const toAttachmentPreview = (url: string, isImage: boolean) => {
  const name = decodeURIComponent((url.split('?')[0].split('/').pop() || '').trim()) || 'Attachment';
  const isPdf = /\.pdf$/i.test(name);
  return {
    uri: url,
    name,
    type: isImage ? 'image/*' : isPdf ? 'application/pdf' : 'application/octet-stream',
  };
};

export const LoadChatScreen: React.FC = () => {
  const route = useRoute<LoadChatRouteProp>();
  const navigation = useNavigation();
  const routeParams = (route.params || {}) as any;
  const rawLoadId = routeParams.load_id || routeParams.loadId || '';
  const load_id =
    rawLoadId && rawLoadId !== 'undefined' && rawLoadId !== 'null'
      ? String(rawLoadId)
      : '';
  const loadId = load_id;
  const initialQuoteId = routeParams.quote_id || routeParams.quoteId;
  const companyName = routeParams.companyName || routeParams.company_name || 'Transporter B';
  const loadNumber = routeParams.loadNumber || routeParams.load_number || load_id || 'LD20260730004';
  const origin = routeParams.origin || 'New Delhi';
  const destination = routeParams.destination || 'Mumbai';
  const distance = routeParams.distance || '1000 kms';
  const originDate = routeParams.originDate || '25 Dec, 8:00 AM';
  const destinationDate = routeParams.destinationDate || '31 Dec, 10:00 PM';
  const vehicleType = routeParams.vehicleType || 'Flatbed Truck';
  const weight = routeParams.weight || '--';
  const material = routeParams.material || 'petroleum products';
  const rating = routeParams.rating ?? 4.3;
  const isOnline = routeParams.isOnline ?? true;

  // Redux Auth & Role State
  const userRole = useUserRole();
  const isShipper = userRole === 'shipper';
  const effectivePersona: 'shipper' | 'transporter' = isShipper ? 'shipper' : 'transporter';
  const currentUser = useAppSelector((state) => state.auth.user);
  const currentUserId = currentUser?.user_id || (currentUser as any)?.id || (currentUser as any)?._id;
  const currentUserRole = currentUser?.role || effectivePersona;

  // Input & Attachment States
  const [inputText, setInputText] = useState('');
  const [isPickerVisible, setIsPickerVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<ImagePickerResult | null>(null);
  // Chat attachment opened full screen (image or document)
  const [previewAttachment, setPreviewAttachment] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);
  const [expandedQuoteId, setExpandedQuoteId] = useState<string | null>(null);

  // Counter offer state
  const [counterPriceInput, setCounterPriceInput] = useState('');
  const [isSubmittingCounter, setIsSubmittingCounter] = useState(false);
  const [isCounterOfferVisible, setIsCounterOfferVisible] = useState(false);
  const [selectedQuoteIdForCounter, setSelectedQuoteIdForCounter] = useState<string | undefined>();
  const [respondedOfferIds, setRespondedOfferIds] = useState<Set<string>>(() => new Set());
  const [acceptedOfferIds, setAcceptedOfferIds] = useState<Set<string>>(() => new Set());

  // Active Quote ID tracking
  const [activeQuoteId, setActiveQuoteId] = useState<string | undefined>(initialQuoteId);
  const [emptySearchText, setEmptySearchText] = useState('');
  const quoteRequestId =
    routeParams.quoteRequestId ||
    routeParams.quote_request_id ||
    routeParams.quoteId ||
    routeParams.quote_id ||
    load_id;

  // Quote Request Form State (for Transporter submitting quote responses)
  const [isQuoteFormVisible, setIsQuoteFormVisible] = useState(false);
  const [quoteFormValues, setQuoteFormValues] = useState<QuoteFormValues>({
    fleet_rent: '0',
    toll: '0',
    driver: '0',
    taxes: '0',
    remark: '',
  });

  const handleQuoteFieldChange = (field: keyof QuoteFormValues, value: string) => {
    setQuoteFormValues((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const totalQuoteAmount = useMemo(() => {
    const rent = parseFloat(quoteFormValues.fleet_rent) || 0;
    const toll = parseFloat(quoteFormValues.toll) || 0;
    const driver = parseFloat(quoteFormValues.driver) || 0;
    const taxes = parseFloat(quoteFormValues.taxes) || 0;
    return Math.max(0, rent + toll + driver + taxes);
  }, [quoteFormValues]);

  // TanStack Query Hooks
  const queryClient = useQueryClient();
  const {
    data: messagesData,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useLoadMessages(load_id, 20);

  const sendMessageMutation = useSendMessage(load_id);
  const respondQuoteMutation = useRespondToQuote(load_id, effectivePersona);
  const respondQuoteRequestMutation = useRespondToQuoteRequest(load_id, quoteRequestId);

  const flatListRef = useRef<FlatList>(null);

  // Mark this conversation as read and update badge query when entering conversation
  useEffect(() => {
    if (!load_id) return;

    // Optimistically clear this load's unread count in cached overview lists and the badge.
    // The prefix also matches the numeric badge-count entry, so leave non-list entries untouched
    // (rewriting it as an object made the nav-bar count drop to 0 until the next refresh).
    let badgeCleared = 0;
    queryClient.setQueriesData<any>(
      { queryKey: [LOADS_OVERVIEW_QUERY_KEY] },
      (old: any) => {
        if (!old || typeof old !== 'object') return old;
        const items = old.items || old.data;
        if (!Array.isArray(items)) return old;
        let clearedCount = 0;
        const updated = items.map((it: any) => {
          const itId = it.load_id || it._id;
          if (String(itId) === String(load_id)) {
            clearedCount = getOverviewItemUnread(it);
            if (isNegotiationChat(it)) badgeCleared = Math.max(badgeCleared, clearedCount);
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
          totalUnread: Math.max(0, (old.totalUnread || 0) - clearedCount),
        };
      }
    );

    // Badge counts open + negotiating chats only
    if (badgeCleared > 0) {
      queryClient.setQueryData<number>([LOADS_OVERVIEW_QUERY_KEY, 'badge-count'], (prev) =>
        Math.max(0, (typeof prev === 'number' ? prev : 0) - badgeCleared)
      );
    }

    // Refresh chat overview query so authoritative backend state syncs
    queryClient.invalidateQueries({ queryKey: [LOADS_OVERVIEW_QUERY_KEY] });
  }, [load_id, queryClient]);

  // Flatten paginated messages from TanStack Query
  const messagesList: ChatMessage[] = useMemo(() => {
    if (!messagesData?.pages) return [];
    const all = messagesData.pages.flatMap((page) => page.messages);
    return all;
  }, [messagesData]);

  // Extract initial quote data passed via route params if any
  const initialQuoteData: QuoteBreakdown | undefined = useMemo(() => {
    if (routeParams.quote_data && typeof routeParams.quote_data === 'object') {
      return routeParams.quote_data;
    }
    if (routeParams.quoteData && typeof routeParams.quoteData === 'object') {
      return routeParams.quoteData;
    }
    if (routeParams.quote && typeof routeParams.quote === 'object') {
      return routeParams.quote;
    }
    if (routeParams.latest_quote && typeof routeParams.latest_quote === 'object') {
      return routeParams.latest_quote;
    }
    if (routeParams.quotedAmount != null) {
      return {
        fleet_rent: Number(routeParams.quotedAmount),
        toll: 0,
        driver: 0,
        taxes: 0,
        total: Number(routeParams.quotedAmount),
        quote_id: initialQuoteId,
        quote_number: routeParams.quote_number,
      };
    }
    return undefined;
  }, [routeParams, initialQuoteId]);

  // Combine messages from API with initial quote breakdown
  const displayMessages: ChatMessage[] = useMemo(() => {
    const hasQuoteMessage = messagesList.some(
      (m) =>
        m.message_type === 'quote' ||
        (m.quote_data &&
          (m.quote_data.total != null ||
            m.quote_data.fleet_rent != null ||
            m.quote_data.base_rate != null ||
            m.quote_data.quote_number != null))
    );

    if (!hasQuoteMessage && initialQuoteData) {
      const synthesizedQuoteMsg: ChatMessage = {
        _id: `quote-initial-${initialQuoteData.quote_id || initialQuoteId || load_id || 'initial'}`,
        id: `quote-initial-${initialQuoteData.quote_id || initialQuoteId || load_id || 'initial'}`,
        load_id,
        from_user_id: 'transporter',
        from_role: 'transporter',
        from_company: companyName,
        message_type: 'quote',
        quote_data: initialQuoteData,
        quote_id: initialQuoteData.quote_id || initialQuoteId,
        text: initialQuoteData.quote_number
          ? `Quote #${initialQuoteData.quote_number}`
          : 'Quote breakdown',
        created_at: new Date().toISOString(),
      };
      return [synthesizedQuoteMsg, ...messagesList];
    }

    return messagesList;
  }, [messagesList, initialQuoteData, load_id, companyName, initialQuoteId]);

  // Transporter view: the top of the chat shows the shipper (company, contact, shipper_rating from
  // the shipper's quote-request message), not the transporter's own details
  const shipperHeaderInfo = useMemo(() => {
    const shipperMsg =
      displayMessages.find((m) => m.message_type === 'quote_request' && m.from_role === 'shipper') ||
      displayMessages.find((m) => m.from_role === 'shipper' && m.from_company);
    const ratingObj = (displayMessages.find((m) => m.shipper_rating) || shipperMsg)?.shipper_rating;
    const average = Number(ratingObj?.average);
    return {
      company: shipperMsg?.from_company || routeParams.shipperCompanyName || undefined,
      contactName: routeParams.shipperContactName || undefined,
      ratingAverage: ratingObj && !isNaN(average) && average > 0 ? average : undefined,
      ratingCount: ratingObj?.count != null ? Number(ratingObj.count) : undefined,
    };
  }, [displayMessages, routeParams.shipperCompanyName, routeParams.shipperContactName]);
  const headerName = isShipper ? companyName : shipperHeaderInfo.company || companyName;
  const headerRating = isShipper ? rating : shipperHeaderInfo.ratingAverage ?? 0;

  // Determine Sender
  const isMessageFromCurrentUser = useCallback(
    (msg: ChatMessage) => {
      if (msg.from_user_id && currentUserId) {
        if (msg.from_user_id === currentUserId) return true;
      }
      if (msg.to_user_id && currentUserId) {
        if (msg.to_user_id === currentUserId) return false;
      }
      if (msg.from_role && currentUserRole) {
        if (msg.from_role === currentUserRole) return true;
      }
      if (msg.to_role && currentUserRole) {
        if (msg.to_role === currentUserRole) return false;
      }
      if (msg.counter_offered_by && currentUserRole) {
        return msg.counter_offered_by === currentUserRole;
      }
      if (msg.from_company && companyName) {
        if (msg.from_company.trim().toLowerCase() === companyName.trim().toLowerCase()) {
          return false;
        }
      }
      return false;
    },
    [currentUserId, currentUserRole, companyName]
  );

  // Identify the single latest offer in displayMessages
  const latestOfferIndex = useMemo(() => {
    for (let i = displayMessages.length - 1; i >= 0; i--) {
      const m = displayMessages[i];
      if (
        m.message_type === 'counter_offer' ||
        m.message_type === 'quote' ||
        m.message_type === 'quote_response' ||
        Boolean(
          m.quote_data &&
            (m.quote_data.total != null ||
              m.quote_data.fleet_rent != null ||
              m.quote_data.base_rate != null)
        )
      ) {
        return i;
      }
    }
    return -1;
  }, [displayMessages]);

  // Map each offer (quote or counter_offer) to its negotiation state
  const offerNegotiationMap = useMemo(() => {
    const map = new Map<
      string,
      {
        isActionable: boolean;
        isCounterOffered: boolean;
        isAccepted: boolean;
        isMine: boolean;
        hasSubsequentOffer: boolean;
        hasSubsequentQuote: boolean;
        counterAmount?: number;
      }
    >();

    const offerIndices: number[] = [];

    for (let i = 0; i < displayMessages.length; i++) {
      const msg = displayMessages[i];
      const isOffer =
        msg.message_type === 'counter_offer' ||
        msg.message_type === 'quote' ||
        msg.message_type === 'quote_response' ||
        Boolean(
          msg.quote_data &&
            (msg.quote_data.total != null ||
              msg.quote_data.fleet_rent != null ||
              msg.quote_data.base_rate != null)
        );

      if (isOffer) {
        offerIndices.push(i);
      }
    }

    for (let j = 0; j < offerIndices.length; j++) {
      const msgIdx = offerIndices[j];
      const msg = displayMessages[msgIdx];
      const isLatestOffer = msgIdx === latestOfferIndex;
      const hasSubsequentOffer = j < offerIndices.length - 1;
      const isMine = isMessageFromCurrentUser(msg);

      const isExplicitCounterOffered =
        msg.status === 'counter_offered' ||
        msg.quote_data?.status === 'counter_offered' ||
        msg.quote_data?.your_counter != null;

      const isExplicitAccepted =
        msg.status === 'accepted' ||
        msg.quote_data?.status === 'accepted';

      const isRespondedLocally =
        Boolean(msg._id && respondedOfferIds.has(msg._id)) ||
        Boolean(msg.id && respondedOfferIds.has(msg.id)) ||
        Boolean(msg.quote_id && respondedOfferIds.has(msg.quote_id)) ||
        Boolean(msg.counter_quote_id && respondedOfferIds.has(msg.counter_quote_id)) ||
        Boolean(msg.quote_data?.quote_id && respondedOfferIds.has(msg.quote_data.quote_id)) ||
        respondedOfferIds.has(`msg-${msgIdx}`) ||
        respondedOfferIds.has(`offer-${msgIdx}`);

      const isAcceptedLocally =
        Boolean(msg._id && acceptedOfferIds.has(msg._id)) ||
        Boolean(msg.id && acceptedOfferIds.has(msg.id)) ||
        Boolean(msg.quote_id && acceptedOfferIds.has(msg.quote_id)) ||
        Boolean(msg.counter_quote_id && acceptedOfferIds.has(msg.counter_quote_id)) ||
        Boolean(msg.quote_data?.quote_id && acceptedOfferIds.has(msg.quote_data.quote_id)) ||
        acceptedOfferIds.has(`msg-${msgIdx}`) ||
        acceptedOfferIds.has(`offer-${msgIdx}`);

      const isAccepted = Boolean(isExplicitAccepted || isAcceptedLocally);
      const isCounterOffered = Boolean(
        isExplicitCounterOffered ||
        hasSubsequentOffer ||
        isRespondedLocally
      );

      // Shipper: a quote's counter is the accepted (else latest) counter after it, never the
      // amount parsed from the quote's own text ("Quote Submitted: INR 5000.00")
      const useLastAcceptedCounter = currentUserRole === 'shipper' && msg.message_type !== 'counter_offer';

      // Find associated counter amount if available
      let counterAmount = useLastAcceptedCounter
        ? msg.counter_amount ?? msg.quote_data?.your_counter
        : msg.counter_amount ??
          msg.quote_data?.your_counter ??
          parseCounterAmount(msg);
      let acceptedCounterAmount: number | undefined;
      let lastCounterAmount: number | undefined;

      let hasSubsequentQuote = false;
      if (hasSubsequentOffer) {
        for (let k = j + 1; k < offerIndices.length; k++) {
          const subMsg = displayMessages[offerIndices[k]];
          if (
            subMsg.message_type === 'quote' ||
            subMsg.message_type === 'quote_response' ||
            Boolean(subMsg.quote_data && subMsg.message_type !== 'counter_offer')
          ) {
            hasSubsequentQuote = true;
          }
          if (subMsg.message_type === 'counter_offer') {
            const subAmt = subMsg.counter_amount ?? parseCounterAmount(subMsg);
            if (subAmt != null) {
              lastCounterAmount = subAmt;
              if (String(subMsg.status || '').toLowerCase() === 'accepted') {
                acceptedCounterAmount = subAmt;
              }
              if (!useLastAcceptedCounter && counterAmount == null) {
                counterAmount = subAmt;
              }
            }
          }
        }
      }
      if (useLastAcceptedCounter) {
        counterAmount = acceptedCounterAmount ?? lastCounterAmount ?? counterAmount;
      }

      // An offer is actionable (showing Accept & Give Counter Offer buttons) IF AND ONLY IF:
      // 1. It is received from the other party (!isMine). The sender can NEVER accept or counter their own offer!
      // 2. It is the SINGLE LATEST offer in the negotiation timeline (isLatestOffer).
      // 3. It has not been superseded or countered (!isCounterOffered).
      // 4. It has not been accepted (!isAccepted).
      // 5. It has not been responded to in the current session (!isRespondedLocally).
      const isActionable =
        !isMine &&
        isLatestOffer &&
        !isCounterOffered &&
        !isAccepted &&
        !isRespondedLocally;

      const entry = {
        isActionable,
        isCounterOffered,
        isAccepted,
        isMine,
        hasSubsequentOffer,
        hasSubsequentQuote,
        counterAmount: counterAmount ?? undefined,
      };

      if (msg._id) map.set(msg._id, entry);
      if (msg.id) map.set(msg.id, entry);
      map.set(`msg-${msgIdx}`, entry);
      map.set(`offer-${msgIdx}`, entry);

      // Map quote_id ONLY for quotes, NEVER for counter_offers (which share the same quote_id)
      if (
        msg.message_type === 'quote' ||
        msg.message_type === 'quote_response' ||
        Boolean(msg.quote_data && msg.message_type !== 'counter_offer')
      ) {
        if (msg.quote_id) map.set(msg.quote_id, entry);
        if (msg.quote_data?.quote_id) map.set(msg.quote_data.quote_id, entry);
      }
    }

    return map;
  }, [displayMessages, latestOfferIndex, respondedOfferIds, acceptedOfferIds, isMessageFromCurrentUser, currentUserRole]);

  // Backward compatibility alias for any existing code
  const quoteCounterMap = offerNegotiationMap;

  // Track latest offer amount and counter offer dynamically
  const { latestQuoteAmount, latestCounterAmount, isCounterPending } = useMemo(() => {
    let quoteAmt: number | null = null;
    let counterAmt: number | null = null;
    let pendingCounter = false;

    for (let i = displayMessages.length - 1; i >= 0; i--) {
      const m = displayMessages[i];
      if (m.message_type === 'counter_offer' && counterAmt == null) {
        counterAmt = m.counter_amount ?? parseCounterAmount(m);
        if ((m.status || 'pending').toLowerCase() === 'pending') {
          pendingCounter = true;
        }
      }
      if (quoteAmt == null) {
        const eff = getEffectiveQuoteTotal(m.quote_data);
        if (eff != null) {
          quoteAmt = eff;
        }
      }
      if (quoteAmt != null && counterAmt != null) break;
    }

    if (quoteAmt == null) {
      quoteAmt = getEffectiveQuoteTotal(initialQuoteData);
    }

    return {
      latestQuoteAmount: quoteAmt,
      latestCounterAmount: counterAmt,
      isCounterPending: pendingCounter,
    };
  }, [displayMessages, initialQuoteData]);

  // Check if any quote has been received for this load
  const hasQuotes = useMemo(() => {
    if (
      initialQuoteData &&
      (initialQuoteData.total != null ||
        initialQuoteData.fleet_rent != null ||
        initialQuoteData.base_rate != null ||
        initialQuoteData.quote_id != null)
    ) {
      return true;
    }

    if (routeParams.quotedAmount != null && Number(routeParams.quotedAmount) > 0) {
      return true;
    }

    if (
      (routeParams.quoteId && String(routeParams.quoteId).trim() !== '' && routeParams.quoteId !== 'undefined') ||
      (routeParams.quote_id && String(routeParams.quote_id).trim() !== '' && routeParams.quote_id !== 'undefined')
    ) {
      return true;
    }

    return displayMessages.some(
      (m) =>
        m.message_type === 'quote' ||
        m.message_type === 'quote_response' ||
        m.message_type === 'counter_offer' ||
        m.quote_data != null ||
        m.counter_amount != null
    );
  }, [initialQuoteData, routeParams, displayMessages]);

  // Handle Attachment Selection
  const handleCameraPick = async () => {
    try {
      const res = await openCamera();
      if (res.success && res.uri) {
        setSelectedFile(res);
      }
    } catch {
      // Ignore
    }
  };

  const handleGalleryPick = async () => {
    try {
      const res = await openGallery();
      if (res.success && res.uri) {
        setSelectedFile(res);
      }
    } catch {
      // Ignore
    }
  };

  const handleDocumentPick = async () => {
    try {
      const res = await openDocumentPicker();
      if (res.success && res.uri) {
        setSelectedFile(res);
      }
    } catch {
      // Ignore
    }
  };

  // Handle Send Message
  const handleSendMessage = async () => {
    const textToSend = inputText.trim();
    if (!textToSend && !selectedFile) return;

    // No file-upload endpoint exists for chat (POST /loads/{id}/messages is JSON-only), so the
    // attachment is referenced by name in the text; the local file path is not sent.
    const payload = {
      text: textToSend || (selectedFile?.name ? `Sent attachment: ${selectedFile.name}` : 'Sent an attachment'),
      quote_id: activeQuoteId,
    };

    // Reset input fields
    setInputText('');
    setSelectedFile(null);

    sendMessageMutation.mutate(payload, {
      onError: (err: any) => {
        Alert.alert('Message Failed', err?.message || 'Could not send message. Please retry.');
      },
    });
  };

  // Handle Submit Quote Request Response (Transporter Quote Form)
  const handleSubmitQuote = () => {
    const rent = parseFloat(quoteFormValues.fleet_rent) || 0;
    if (rent <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid Fleet Rent amount greater than 0.');
      return;
    }

    const toll = parseFloat(quoteFormValues.toll) || 0;
    const driver = parseFloat(quoteFormValues.driver) || 0;
    const taxes = parseFloat(quoteFormValues.taxes) || 0;
    const total = rent + toll + driver + taxes;

    const rawHours = parseFloat(quoteFormValues.estimated_delivery_time_hours || '0');
    const deliveryHours = !isNaN(rawHours) && rawHours >= 1 ? rawHours : 24;

    const payload: QuoteRequestRespondPayload = {
      action: 'quote',
      base_freight_rate: rent,
      toll_tax: toll,
      loading_charges: parseFloat(quoteFormValues.loading_charges || '0') || 0,
      unloading_charges: parseFloat(quoteFormValues.unloading_charges || '0') || 0,
      driver_allowance: driver,
      other_charges: parseFloat(quoteFormValues.other_charges || '0') || 0,
      gst_percentage: taxes,
      advance_percentage: parseFloat(quoteFormValues.advance_percentage || '0') || 0,
      vehicle_registration_no: (
        quoteFormValues.vehicle_registration_no ||
        routeParams.vehicle_registration_no ||
        routeParams.vehicleNumber ||
        routeParams.vehicle_reg_no ||
        routeParams.vehicle_no ||
        (currentUser as any)?.vehicle_registration_no ||
        (currentUser as any)?.vehicle_number ||
        ''
      ).trim(),
      estimated_delivery_time_hours: deliveryHours,
      remark: quoteFormValues.remark ? quoteFormValues.remark.trim() : '',
    };

    respondQuoteRequestMutation.mutate(payload, {
      onSuccess: () => {
        setIsQuoteFormVisible(false);
        setQuoteFormValues({
          fleet_rent: '0',
          toll: '0',
          driver: '0',
          taxes: '0',
          remark: '',
          vehicle_registration_no: '',
        });
        Alert.alert('Quote Submitted', `Your quote of ₹${total.toLocaleString('en-IN')} has been sent.`);
      },
      onError: (err: any) => {
        Alert.alert(
          'Submission Failed',
          err?.response?.data?.message || err?.message || 'Could not submit quote. Please retry.'
        );
      },
    });
  };

  // Handle Accept Quote
  const handleAcceptQuote = (quoteIdToAccept?: string) => {
    let qId = quoteIdToAccept || selectedQuoteIdForCounter || activeQuoteId || initialQuoteId;
    if (!qId || qId === load_id) {
      for (let i = displayMessages.length - 1; i >= 0; i--) {
        const m = displayMessages[i];
        const found = m.quote_id || m.quote_data?.quote_id || m.counter_quote_id;
        if (found && found !== load_id) {
          qId = found;
          break;
        }
      }
    }

    if (!qId) {
      Alert.alert('Notice', 'No quote identifier found to accept.');
      return;
    }

    Alert.alert('Accept Quote', 'Are you sure you want to accept this quote?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Accept',
        style: 'default',
        onPress: () => {
          setAcceptedOfferIds((prev) => {
            const next = new Set(prev);
            if (qId) next.add(qId);
            if (latestOfferIndex >= 0) {
              const latestMsg = displayMessages[latestOfferIndex];
              if (latestMsg?._id) next.add(latestMsg._id);
              if (latestMsg?.id) next.add(latestMsg.id);
            }
            return next;
          });

          // Optimistically update TanStack query cache
          queryClient.setQueryData([LOAD_CHAT_QUERY_KEY, load_id], (oldData: any) => {
            if (!oldData?.pages) return oldData;
            const updatedPages = oldData.pages.map((p: any) => ({
              ...p,
              messages: p.messages.map((m: ChatMessage) => {
                if (
                  m._id === qId ||
                  m.id === qId ||
                  m.quote_id === qId ||
                  m.counter_quote_id === qId ||
                  (latestOfferIndex >= 0 && m === displayMessages[latestOfferIndex])
                ) {
                  return {
                    ...m,
                    status: 'accepted',
                    quote_data: m.quote_data ? { ...m.quote_data, status: 'accepted' } : undefined,
                  };
                }
                return m;
              }),
            }));
            return { ...oldData, pages: updatedPages };
          });

          respondQuoteMutation.mutate(
            { quote_id: qId, action: 'accept' },
            {
              onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: [LOAD_CHAT_QUERY_KEY, load_id] });
                queryClient.invalidateQueries({ queryKey: ['loads'] });
                Alert.alert('Quote Accepted', 'You have accepted the quote offer.');
              },
              onError: (err: any) => {
                setAcceptedOfferIds((prev) => {
                  const next = new Set(prev);
                  if (qId) next.delete(qId);
                  return next;
                });
                queryClient.invalidateQueries({ queryKey: [LOAD_CHAT_QUERY_KEY, load_id] });
                Alert.alert('Error', err?.message || 'Failed to accept quote.');
              },
            }
          );
        },
      },
    ]);
  };

  // Handle Submit Counter Offer
  const handleSendCounterOffer = (quoteIdToCounter?: string) => {
    // Prevent duplicate submissions while in progress
    if (isSubmittingCounter || respondQuoteMutation.isPending) {
      return;
    }

    let qId = quoteIdToCounter || selectedQuoteIdForCounter || activeQuoteId || initialQuoteId;
    if (!qId || qId === load_id) {
      for (let i = displayMessages.length - 1; i >= 0; i--) {
        const m = displayMessages[i];
        const found =
          m.quote_id ||
          (m as any).quoteId ||
          m.quote_data?.quote_id ||
          (m.quote_data as any)?._id ||
          (m.quote_data as any)?.id ||
          m.counter_quote_id;
        if (found && found !== load_id) {
          qId = found;
          break;
        }
      }
    }

    if (!qId) {
      qId = load_id;
    }

    const amount = parseFloat(counterPriceInput.replace(/[^0-9.]/g, ''));
    if (!amount || isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid counter offer amount.');
      return;
    }

    if (!qId) {
      Alert.alert('Notice', 'No active quote identifier found to counter.');
      return;
    }

    setIsSubmittingCounter(true);
    const prevResponded = new Set(respondedOfferIds);

    // Optimistically mark this offer as responded in local state immediately
    setRespondedOfferIds((prev) => {
      const next = new Set(prev);
      if (qId) next.add(qId);
      if (selectedQuoteIdForCounter) next.add(selectedQuoteIdForCounter);
      if (latestOfferIndex >= 0) {
        const latestMsg = displayMessages[latestOfferIndex];
        if (latestMsg?._id) next.add(latestMsg._id);
        if (latestMsg?.id) next.add(latestMsg.id);
        next.add(`msg-${latestOfferIndex}`);
        next.add(`offer-${latestOfferIndex}`);
      }
      return next;
    });

    respondQuoteMutation.mutate(
      {
        quote_id: qId,
        action: 'counter',
        counter_amount: amount,
      },
      {
        onSuccess: () => {
          setIsSubmittingCounter(false);
          setIsCounterOfferVisible(false);
          setCounterPriceInput('');

          // Optimistically add counter offer message to query cache
          const tempMsgId = `counter-opt-${Date.now()}`;
          const optimisticCounterMsg: ChatMessage = {
            _id: tempMsgId,
            id: tempMsgId,
            load_id,
            quote_id: qId,
            counter_quote_id: qId,
            from_user_id: currentUserId || (isShipper ? 'shipper' : 'transporter'),
            from_role: currentUserRole,
            from_company: (currentUser as any)?.company_name || 'My Company',
            message_type: 'counter_offer',
            counter_amount: amount,
            text: `💰 Counter Offer: INR ${amount.toFixed(2)}`,
            status: 'pending',
            created_at: new Date().toISOString(),
          };

          queryClient.setQueryData([LOAD_CHAT_QUERY_KEY, load_id], (oldData: any) => {
            if (!oldData) {
              return {
                pages: [{ raw: null, messages: [optimisticCounterMsg], page: 1 }],
                pageParams: [1],
              };
            }
            const updatedPages = [...oldData.pages];
            if (updatedPages.length > 0) {
              const firstPage = updatedPages[0];
              const updatedMessages = firstPage.messages.map((m: ChatMessage) => {
                if (m.quote_id === qId || m._id === qId || m.quote_data?.quote_id === qId) {
                  return {
                    ...m,
                    status: 'counter_offered',
                    quote_data: m.quote_data
                      ? {
                          ...m.quote_data,
                          status: 'counter_offered',
                          your_counter: amount,
                        }
                      : undefined,
                  };
                }
                return m;
              });

              updatedPages[0] = {
                ...firstPage,
                messages: [optimisticCounterMsg, ...updatedMessages],
              };
            }
            return {
              ...oldData,
              pages: updatedPages,
            };
          });

          // Invalidate queries for TanStack reconciliation
          queryClient.invalidateQueries({ queryKey: [LOAD_CHAT_QUERY_KEY, load_id] });
          queryClient.invalidateQueries({ queryKey: ['loads'] });

          Alert.alert('Counter Submitted', `Counter offer of ₹${amount.toLocaleString('en-IN')} sent.`);
        },
        onError: (err: any) => {
          setIsSubmittingCounter(false);
          setRespondedOfferIds(prevResponded);
          Alert.alert(
            'Error',
            err?.response?.data?.message || err?.message || 'Failed to submit counter offer.'
          );
        },
      }
    );
  };

  // Render Single Message Item
  const renderMessageItem = useCallback(
    ({ item, index }: { item: ChatMessage; index?: number }) => {
      const isMine = isMessageFromCurrentUser(item);
      const isSystemEvent = item.message_type === 'status_event' || item.from_role === 'system';

      // 1. Status Event Message (e.g. "Transporter B accepted the request")
      if (isSystemEvent) {
        return (
          <View style={styles.eventMessageContainer}>
            <View style={styles.eventBubble}>
              <View style={styles.eventAvatar}>
                <Text style={styles.eventAvatarText}>{companyName.slice(0, 1)}</Text>
              </View>
              <Text style={styles.eventText}>{item.text}</Text>
            </View>
          </View>
        );
      }

      // 2. Quote Breakdown Card
      if (item.message_type === 'quote' || item.quote_data) {
        const qData: QuoteBreakdown | undefined = item.quote_data;
        const fleetRentAmount = qData?.fleet_rent ?? qData?.base_freight_rate ?? qData?.base_rate;
        const tollAmount = qData?.toll ?? qData?.toll_tax ?? qData?.toll_taxes;
        const driverAmount = qData?.driver ?? qData?.driver_allowance;
        const taxesAmount = qData?.taxes ?? qData?.total_tax ?? qData?.gst_percentage;
        const loadingCharges = qData?.loading_charges ?? qData?.loading_unloading;
        const unloadingCharges = qData?.unloading_charges;
        const fuelSurcharge = qData?.fuel_surcharge;
        const waitingCharges = qData?.waiting_charges;
        const otherCharges = qData?.other_charges;
        const vehicleRegNo = qData?.vehicle_registration_no;
        const estDeliveryHours = qData?.estimated_delivery_hours ?? qData?.estimated_delivery_time_hours;
        const quoteNumber = qData?.quote_number;

        const totalAmount = getEffectiveQuoteTotal(qData);

        const cardKey = item._id || item.id || 'quote';
        const isExpanded =
          expandedQuoteId === cardKey ||
          expandedQuoteId === null ||
          expandedQuoteId === undefined;

        const msgIdx = displayMessages.indexOf(item);

        // Associate with counter offer if present
        const quoteInfo =
          (cardKey ? quoteCounterMap.get(cardKey) : undefined) ||
          (msgIdx >= 0 ? quoteCounterMap.get(`msg-${msgIdx}`) : undefined) ||
          (item.quote_id ? quoteCounterMap.get(item.quote_id) : undefined) ||
          (qData?.quote_id ? quoteCounterMap.get(qData.quote_id) : undefined) ||
          (index != null ? quoteCounterMap.get(`offer-${index}`) : undefined);

        const isLatest = msgIdx >= 0 && msgIdx === latestOfferIndex;

        const isCounterOffered = Boolean(
          quoteInfo?.isCounterOffered ||
          item.status === 'counter_offered' ||
          qData?.status === 'counter_offered' ||
          qData?.your_counter != null ||
          !isLatest
        );

        const isQuoteAccepted = Boolean(
          quoteInfo?.isAccepted ||
          item.status === 'accepted' ||
          qData?.status === 'accepted' ||
          (item._id && acceptedOfferIds.has(item._id)) ||
          (item.id && acceptedOfferIds.has(item.id)) ||
          (item.quote_id && acceptedOfferIds.has(item.quote_id))
        );

        // Shipper sees the last accepted counter worked out in offerNegotiationMap
        const associatedCounterAmount =
          currentUserRole === 'shipper' && item.message_type !== 'counter_offer'
            ? quoteInfo?.counterAmount ?? qData?.your_counter
            : qData?.your_counter ??
              quoteInfo?.counterAmount;

        const hasSubsequentQuote = Boolean(quoteInfo?.hasSubsequentQuote);

        const isQuoteActionable = Boolean(
          !isMine &&
          isLatest &&
          !isCounterOffered &&
          !isQuoteAccepted &&
          (quoteInfo ? quoteInfo.isActionable : true)
        );

        const initialAskAmount =
          qData?.initial_ask ??
          (isCounterOffered ? totalAmount : undefined);

        const effectiveYourCounter = associatedCounterAmount;

        // If no breakdown data is attached, render as a standard message bubble
        if (!qData || totalAmount == null) {
          return (
            <View style={[styles.messageRow, isMine ? styles.myMessageRow : styles.otherMessageRow]}>
              {!isMine && (
                <View style={styles.bubbleAvatarCircle}>
                  <Text style={styles.bubbleAvatarText}>{companyName.slice(0, 1)}</Text>
                </View>
              )}

              <View style={[styles.bubbleContainer, isMine ? styles.myBubble : styles.otherBubble]}>
                <Text style={[styles.messageText, isMine ? styles.myMessageText : styles.otherMessageText]}>
                  {item.text || 'Quote received'}
                </Text>
              </View>

              {isMine && (
                <View style={styles.bubbleAvatarCircle}>
                  <Text style={styles.bubbleAvatarText}>{(currentUser?.first_name || 'U').slice(0, 1)}</Text>
                </View>
              )}
            </View>
          );
        }

        const hasBreakdown =
          fleetRentAmount != null ||
          tollAmount != null ||
          driverAmount != null ||
          taxesAmount != null ||
          fuelSurcharge != null ||
          loadingCharges != null ||
          unloadingCharges != null ||
          waitingCharges != null ||
          otherCharges != null ||
          Boolean(vehicleRegNo) ||
          estDeliveryHours != null;

        const hasNegotiationHistory =
          initialAskAmount != null ||
          effectiveYourCounter != null ||
          qData.current_quote != null;

        return (
          <View style={[styles.messageRow, isMine ? styles.myMessageRow : styles.otherMessageRow]}>
            {!isMine && (
              <View style={styles.bubbleAvatarCircle}>
                <Text style={styles.bubbleAvatarText}>{companyName.slice(0, 1)}</Text>
              </View>
            )}

            <View style={[styles.quoteCardContainer, isMine ? styles.myBubble : styles.otherBubble]}>
              {/* Compact Bar / Toggle Header */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  setExpandedQuoteId((prev) => {
                    const isCurrentlyExpanded =
                      prev === cardKey || prev === null || prev === undefined;
                    return isCurrentlyExpanded ? 'collapsed' : cardKey;
                  })
                }
                style={styles.quoteCompactBar}
              >
                <View>
                  <View style={styles.quoteTitleRow}>
                    <Text style={styles.quoteTitle}>Quote: ₹{totalAmount.toLocaleString('en-IN')}</Text>
                    {isCounterOffered && (
                      <View style={styles.counterOfferedCompactBadge}>
                        <Text style={styles.counterOfferedCompactBadgeText}>
                          {effectiveYourCounter != null
                            ? `Counter: ₹${effectiveYourCounter.toLocaleString('en-IN')}`
                            : 'Counter Offered'}
                        </Text>
                      </View>
                    )}
                  </View>
                  {quoteNumber ? (
                    <Text style={styles.quoteSubtitle}>#{quoteNumber} • Tap to view breakdown</Text>
                  ) : hasBreakdown ? (
                    <Text style={styles.quoteSubtitle}>Tap to view breakdown</Text>
                  ) : null}
                </View>
                {hasBreakdown && (
                  <View style={[styles.chevronWrapper, isExpanded && styles.chevronRotated]}>
                    <ChevronDownIcon width={ms(16)} height={mvs(16)} color="#15803D" />
                  </View>
                )}
              </TouchableOpacity>

              {/* Detailed Breakdown (Expanded) */}
              {isExpanded && (
                <View style={styles.quoteDetailsContainer}>
                  <Text style={styles.detailedQuoteTitle}>
                    {quoteNumber ? `Detailed Quote (${quoteNumber})` : 'Detailed Quote'}
                  </Text>

                  {fleetRentAmount != null && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Fleet Rent</Text>
                      <Text style={styles.quoteValue}>₹{fleetRentAmount.toLocaleString('en-IN')}</Text>
                    </View>
                  )}
                  {tollAmount != null && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Toll</Text>
                      <Text style={styles.quoteValue}>₹{tollAmount.toLocaleString('en-IN')}</Text>
                    </View>
                  )}
                  {driverAmount != null && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Driver Allowance</Text>
                      <Text style={styles.quoteValue}>₹{driverAmount.toLocaleString('en-IN')}</Text>
                    </View>
                  )}
                  {taxesAmount != null && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Taxes</Text>
                      <Text style={styles.quoteValue}>₹{taxesAmount.toLocaleString('en-IN')}</Text>
                    </View>
                  )}
                  {loadingCharges != null && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Loading Charges</Text>
                      <Text style={styles.quoteValue}>₹{loadingCharges.toLocaleString('en-IN')}</Text>
                    </View>
                  )}
                  {unloadingCharges != null && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Unloading Charges</Text>
                      <Text style={styles.quoteValue}>₹{unloadingCharges.toLocaleString('en-IN')}</Text>
                    </View>
                  )}
                  {fuelSurcharge != null && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Fuel Surcharge</Text>
                      <Text style={styles.quoteValue}>₹{fuelSurcharge.toLocaleString('en-IN')}</Text>
                    </View>
                  )}
                  {waitingCharges != null && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Waiting Charges</Text>
                      <Text style={styles.quoteValue}>₹{waitingCharges.toLocaleString('en-IN')}</Text>
                    </View>
                  )}
                  {otherCharges != null && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Other Charges</Text>
                      <Text style={styles.quoteValue}>₹{otherCharges.toLocaleString('en-IN')}</Text>
                    </View>
                  )}
                  {vehicleRegNo != null && vehicleRegNo.trim().length > 0 && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Vehicle Reg. No.</Text>
                      <Text style={styles.quoteValue}>{vehicleRegNo}</Text>
                    </View>
                  )}
                  {estDeliveryHours != null && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Estimated Delivery</Text>
                      <Text style={styles.quoteValue}>{estDeliveryHours} hrs</Text>
                    </View>
                  )}
                  {(item.remark || qData.remark) && (item.remark || qData.remark).trim().length > 0 && (
                    <View style={styles.quoteRow}>
                      <Text style={styles.quoteLabel}>Remark</Text>
                      <Text style={styles.quoteValue}>{item.remark || qData.remark}</Text>
                    </View>
                  )}

                  <View style={styles.dottedDivider} />

                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalValue}>₹{totalAmount.toLocaleString('en-IN')}</Text>
                  </View>

                  {/* Negotiation History */}
                  {hasNegotiationHistory && (
                    <View style={styles.negotiationHistoryBox}>
                      <Text style={styles.negotiationHeader}>NEGOTIATION HISTORY</Text>
                      {initialAskAmount != null && (
                        <View style={styles.quoteRow}>
                          <Text style={styles.quoteSubLabel}>Initial Ask</Text>
                          <Text style={styles.quoteSubValue}>₹{initialAskAmount.toLocaleString('en-IN')}</Text>
                        </View>
                      )}
                      {effectiveYourCounter != null && (
                        <View style={styles.quoteRow}>
                          <Text style={styles.quoteSubLabel}>Your Counter</Text>
                          <Text style={styles.quoteSubValue}>₹{effectiveYourCounter.toLocaleString('en-IN')}</Text>
                        </View>
                      )}
                      {qData.current_quote != null && (
                        <View style={styles.quoteRow}>
                          <Text style={styles.quoteSubLabel}>Current Quote</Text>
                          <Text style={styles.quoteSubValue}>₹{qData.current_quote.toLocaleString('en-IN')}</Text>
                        </View>
                      )}
                    </View>
                  )}

                  {/* Actions / Status for quotes */}
                  <View style={styles.quoteActionButtons}>
                    {isQuoteActionable ? (
                      <>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => handleAcceptQuote(item.quote_id || qData.quote_id)}
                          style={styles.acceptQuoteBtn}
                          testID="quote-accept-btn"
                        >
                          <Text style={styles.acceptQuoteText}>Accept Quote</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => {
                            const targetQuoteId =
                              item.quote_id ||
                              qData?.quote_id ||
                              item.id ||
                              item._id ||
                              activeQuoteId ||
                              initialQuoteId;
                            setSelectedQuoteIdForCounter(targetQuoteId);
                            setActiveQuoteId(targetQuoteId);
                            setCounterPriceInput('');
                            setIsCounterOfferVisible(true);
                          }}
                          style={styles.giveCounterBtn}
                          testID="give-counter-btn"
                          accessibilityLabel="Give Counter Offer"
                        >
                          <Text style={styles.giveCounterText}>Give counter offer</Text>
                        </TouchableOpacity>
                      </>
                    ) : isCounterOffered && !hasSubsequentQuote ? (
                      <View style={styles.counterOfferedStatusBox} testID="counter-offered-status">
                        <Text style={styles.counterOfferedStatusText}>
                          Counter: ₹{effectiveYourCounter != null ? effectiveYourCounter.toLocaleString('en-IN') : 'Pending'}
                        </Text>
                      </View>
                    ) : isQuoteAccepted ? (
                      <View style={styles.quoteAcceptedStatusBox} testID="quote-accepted-status">
                        <Text style={styles.quoteAcceptedStatusText}>✓ Quote Accepted</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              )}
            </View>

            {isMine && (
              <View style={styles.bubbleAvatarCircle}>
                <Text style={styles.bubbleAvatarText}>{(currentUser?.first_name || 'U').slice(0, 1)}</Text>
              </View>
            )}
          </View>
        );
      }

      // 3. Quote Request Message Card
      if (item.message_type === 'quote_request' || item.quote_request_data) {
        const reqData = item.quote_request_data;
        const senderCompany = item.from_company || companyName;

        return (
          <View style={[styles.messageRow, isMine ? styles.myMessageRow : styles.otherMessageRow]}>
            {!isMine && (
              <View style={styles.bubbleAvatarCircle}>
                <Text style={styles.bubbleAvatarText}>{senderCompany.slice(0, 1)}</Text>
              </View>
            )}

            <View style={[styles.bubbleContainer, isMine ? styles.myBubble : styles.otherBubble]}>
              <Text style={[styles.messageText, isMine ? styles.myMessageText : styles.otherMessageText]}>
                {item.text}
              </Text>

              {reqData && (
                <View style={styles.loadSummaryCard}>
                  <View style={styles.summaryRouteRow}>
                    <View style={styles.summaryEndpoint}>
                      <Text style={styles.endpointCity}>{reqData.source_city || origin}</Text>
                      {reqData.source_datetime && (
                        <Text style={styles.endpointDate}>{reqData.source_datetime}</Text>
                      )}
                    </View>

                    <View style={styles.summaryConnector}>
                      {reqData.estimated_distance_km != null && (
                        <Text style={styles.summaryDistanceText}>
                          {Math.round(reqData.estimated_distance_km)} km
                        </Text>
                      )}
                      <View style={styles.summaryDashedLine} />
                    </View>

                    <View style={[styles.summaryEndpoint, { alignItems: 'flex-end' }]}>
                      <Text style={styles.endpointCity}>{reqData.destination_city || destination}</Text>
                    </View>
                  </View>

                  <View style={styles.summaryPillsRow}>
                    {reqData.vehicle_type && (
                      <View style={styles.summaryPill}>
                        <TruckIcon width={ms(12)} height={mvs(12)} color="#15803D" />
                        <Text style={styles.summaryPillText}>{reqData.vehicle_type}</Text>
                      </View>
                    )}
                    {reqData.max_payload != null && (
                      <View style={styles.summaryPill}>
                        <Text style={styles.summaryPillText}>{reqData.max_payload} units</Text>
                      </View>
                    )}
                    {reqData.type_of_material && (
                      <View style={styles.summaryPill}>
                        <Text style={styles.summaryPillText}>{reqData.type_of_material}</Text>
                      </View>
                    )}
                  </View>
                </View>
              )}
            </View>

            {isMine && (
              <View style={styles.bubbleAvatarCircle}>
                <Text style={styles.bubbleAvatarText}>{(currentUser?.first_name || 'U').slice(0, 1)}</Text>
              </View>
            )}
          </View>
        );
      }

      // 4. Counter Offer Message Card (Screenshots 2 & 3)
      if (item.message_type === 'counter_offer') {
        const counterAmount = item.counter_amount ?? parseCounterAmount(item);
        const targetQuoteId =
          item.quote_id ||
          item.counter_quote_id ||
          activeQuoteId ||
          initialQuoteId;

        const msgIdx = displayMessages.indexOf(item);
        const counterKey = item._id || item.id;
        const offerInfo =
          (counterKey ? offerNegotiationMap.get(counterKey) : undefined) ||
          (msgIdx >= 0 ? offerNegotiationMap.get(`msg-${msgIdx}`) : undefined) ||
          (index != null ? offerNegotiationMap.get(`offer-${index}`) : undefined);

        const isOfferAccepted = Boolean(
          offerInfo?.isAccepted ||
          item.status === 'accepted' ||
          (item._id && acceptedOfferIds.has(item._id)) ||
          (item.id && acceptedOfferIds.has(item.id))
        );

        const isLatest = msgIdx >= 0 && msgIdx === latestOfferIndex;
        const isResponded = Boolean(
          offerInfo?.isCounterOffered ||
          (item._id && respondedOfferIds.has(item._id)) ||
          (item.id && respondedOfferIds.has(item.id)) ||
          item.status === 'counter_offered' ||
          !isLatest
        );

        // RULE OF SINGULARITY & OWNERSHIP:
        // 1. If sent by current user (isMine === true), CANNOT be actionable.
        // 2. If not the single latest offer in displayMessages, CANNOT be actionable.
        // 3. If responded to or accepted, CANNOT be actionable.
        const isOfferActionable = Boolean(
          !isMine &&
          isLatest &&
          !isResponded &&
          !isOfferAccepted &&
          (offerInfo ? offerInfo.isActionable : true)
        );

        // Determine if counter offer was sent by transporter
        // When in transporter persona, received counter (from shipper) is purple (Screenshot 2)
        // When counter is given through transporter, it is green (Screenshot 3)
        const isFromTransporter =
          item.from_role === 'transporter' ||
          (!isShipper && isMine) ||
          (isShipper && !isMine);

        const isGreenTheme = isFromTransporter;

        const displayTitle =
          counterAmount != null && !isNaN(counterAmount)
            ? `💰 Counter Offer: INR ${counterAmount.toFixed(2)}`
            : item.text && item.text.trim().length > 0
            ? (item.text.startsWith('💰') ? item.text : `💰 ${item.text}`)
            : '💰 Counter Offer';

        return (
          <View
            style={[
              styles.messageRow,
              isMine ? styles.myMessageRow : styles.otherMessageRow,
            ]}
          >
            {!isMine && (
              <View style={styles.bubbleAvatarCircle}>
                <Text style={styles.bubbleAvatarText}>
                  {(item.from_company || companyName || (isFromTransporter ? 'T' : 'S')).slice(0, 1)}
                </Text>
              </View>
            )}

            <View
              style={[
                styles.counterCardWrapper,
                isGreenTheme ? styles.counterCardGreenTheme : styles.counterCardPurpleTheme,
              ]}
              testID="counter-offer-message-card"
            >
              {/* Header: 💰 Counter Offer: INR XXXX.XX */}
              <View style={styles.counterCardHeaderBox}>
                <Text
                  style={styles.counterCardTitleText}
                  testID="counter-card-title-text"
                >
                  {displayTitle}
                </Text>
              </View>

              {isOfferActionable ? (
                <>
                  {/* Action Button 1: Accept */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => handleAcceptQuote(targetQuoteId)}
                    style={[
                      styles.counterCardActionBtn,
                      isGreenTheme ? styles.counterBtnGreen : styles.counterBtnPurple,
                    ]}
                    testID="counter-card-accept-btn"
                    accessibilityLabel="Accept Counter Offer"
                  >
                    <Text style={styles.counterCardActionBtnText}>Accept</Text>
                  </TouchableOpacity>

                  {/* Action Button 2: Give Counter Offer */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      setSelectedQuoteIdForCounter(targetQuoteId);
                      if (targetQuoteId) {
                        setActiveQuoteId(targetQuoteId);
                      }
                      setCounterPriceInput('');
                      setIsCounterOfferVisible(true);
                    }}
                    style={[
                      styles.counterCardActionBtn,
                      styles.counterCardActionBtnLast,
                      isGreenTheme ? styles.counterBtnGreen : styles.counterBtnPurple,
                    ]}
                    testID="counter-card-give-counter-btn"
                    accessibilityLabel="Give Counter Offer"
                  >
                    <Text style={styles.counterCardActionBtnText}>Give Counter Offer</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <View
                  style={[
                    styles.counterStatusSentBox,
                    isGreenTheme ? styles.counterStatusSentBoxGreen : styles.counterStatusSentBoxPurple,
                  ]}
                  testID="counter-offer-sent-status"
                >
                  <Text style={styles.counterStatusSentText}>
                    {isOfferAccepted ? '✓ Offer Accepted' : 'Counter Offer Sent'}
                  </Text>
                </View>
              )}
            </View>

            {isMine && (
              <View style={styles.bubbleAvatarCircle}>
                <Text style={styles.bubbleAvatarText}>
                  {(currentUser?.first_name || 'U').slice(0, 1)}
                </Text>
              </View>
            )}
          </View>
        );
      }

      // 4. Payment Message Bubble
      if (item.message_type === 'payment') {
        return (
          <View style={[styles.messageRow, isMine ? styles.myMessageRow : styles.otherMessageRow]}>
            <View style={styles.paymentBubbleContainer}>
              <View style={styles.paymentBubble}>
                <Text style={styles.paymentBubbleText}>{item.text || 'Done with the payment'}</Text>
              </View>
              <TouchableOpacity activeOpacity={0.8} style={styles.getDetailsBtn}>
                <Text style={styles.getDetailsBtnText}>Get Details</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      }

      // 5. Standard Text Message (with optional initial summary card)
      return (
        <View style={[styles.messageRow, isMine ? styles.myMessageRow : styles.otherMessageRow]}>
          {!isMine && (
            <View style={styles.bubbleAvatarCircle}>
              <Text style={styles.bubbleAvatarText}>{companyName.slice(0, 1)}</Text>
            </View>
          )}

          <View style={[styles.bubbleContainer, isMine ? styles.myBubble : styles.otherBubble]}>
            <Text style={[styles.messageText, isMine ? styles.myMessageText : styles.otherMessageText]}>
              {item.text}
            </Text>

            {/* Embedded Load Summary Card if present */}
            {item.load_summary && (
              <View style={styles.loadSummaryCard}>
                <View style={styles.summaryRouteRow}>
                  <View style={styles.summaryEndpoint}>
                    <Text style={styles.endpointCity}>{item.load_summary.origin}</Text>
                    <Text style={styles.endpointDate}>{item.load_summary.originDate}</Text>
                  </View>

                  <View style={styles.summaryConnector}>
                    <Text style={styles.summaryDistanceText}>{item.load_summary.distance}</Text>
                    <View style={styles.summaryDashedLine} />
                  </View>

                  <View style={[styles.summaryEndpoint, { alignItems: 'flex-end' }]}>
                    <Text style={styles.endpointCity}>{item.load_summary.destination}</Text>
                    <Text style={styles.endpointDate}>{item.load_summary.destinationDate}</Text>
                  </View>
                </View>

                {/* Pills */}
                <View style={styles.summaryPillsRow}>
                  {item.load_summary.vehicleType && (
                    <View style={styles.summaryPill}>
                      <TruckIcon width={ms(12)} height={mvs(12)} color="#15803D" />
                      <Text style={styles.summaryPillText}>{item.load_summary.vehicleType}</Text>
                    </View>
                  )}
                  {item.load_summary.weight && (
                    <View style={styles.summaryPill}>
                      <Text style={styles.summaryPillText}>{item.load_summary.weight}</Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Attachments rendering */}
            {item.attachments && item.attachments.length > 0 && (
              <View style={styles.attachmentsContainer}>
                {item.attachments.map((url, idx) => {
                  const isImage = Boolean(url.match(/\.(jpeg|jpg|gif|png)$/i));
                  // Tap opens the attachment full screen (zoomable image / document viewer)
                  const openPreview = () => setPreviewAttachment(toAttachmentPreview(url, isImage));
                  return isImage ? (
                    <TouchableOpacity
                      key={idx}
                      activeOpacity={0.85}
                      onPress={openPreview}
                      testID={`chat-attachment-${idx}`}
                      accessibilityLabel="Open image full screen"
                    >
                      <Image source={{ uri: url }} style={styles.attachmentImage} />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      key={idx}
                      activeOpacity={0.8}
                      onPress={openPreview}
                      style={styles.attachmentDocPill}
                      testID={`chat-attachment-${idx}`}
                      accessibilityLabel="Open document full screen"
                    >
                      <PaperclipIcon width={ms(12)} height={mvs(12)} color="#DC2626" />
                      <Text style={styles.attachmentDocText} numberOfLines={1}>
                        {url.split('/').pop() || 'Attachment'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Status indicators */}
            {item.isSending && <Text style={styles.sendingText}>Sending...</Text>}
            {item.isFailed && <Text style={styles.failedText}>Failed. Tap to retry.</Text>}
          </View>

          {isMine && (
            <View style={styles.bubbleAvatarCircle}>
              <Text style={styles.bubbleAvatarText}>{(currentUser?.first_name || 'U').slice(0, 1)}</Text>
            </View>
          )}
        </View>
      );
    },
    [
      companyName,
      currentUser,
      currentUserId,
      currentUserRole,
      isShipper,
      expandedQuoteId,
      initialQuoteId,
      counterPriceInput,
      isSubmittingCounter,
      quoteCounterMap,
      setIsQuoteFormVisible,
    ]
  );

  // If the user is a Shipper and no transporter has quoted for this load yet, show dedicated empty screen
  // (except from Loads Requested, where the shipper can message the transporter before any quote)
  if (isShipper && !hasQuotes && !isLoading && !routeParams.allowChatWithoutQuotes) {
    return (
      <SafeAreaView style={styles.noQuotesSafeContainer} edges={['top', 'bottom']}>
        {/* 1. TOP HEADER: "Messages" */}
        <View style={styles.noQuotesHeader}>
          {navigation.canGoBack?.() && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.goBack()}
              style={styles.noQuotesBackBtn}
              accessibilityLabel="Go back"
              testID="no-quotes-back-btn"
            >
              <BackArrowIcon width={ms(20)} height={mvs(20)} color="#0F172A" />
            </TouchableOpacity>
          )}
          <Text style={styles.noQuotesTitle}>Messages</Text>
        </View>

        {/* 2. SEARCH BAR ROW */}
        <View style={styles.noQuotesSearchContainer}>
          <View style={styles.noQuotesSearchBox}>
            <SearchIcon width={ms(18)} height={mvs(18)} color="#94A3B8" />
            <TextInput
              style={styles.noQuotesSearchInput}
              placeholder="Enter Search Text..."
              placeholderTextColor="#94A3B8"
              value={emptySearchText}
              onChangeText={setEmptySearchText}
              returnKeyType="search"
            />
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setEmptySearchText('')}
            style={styles.noQuotesClearBtn}
            accessibilityLabel="Clear search"
          >
            <Text style={styles.noQuotesClearIcon}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* 3. HORIZONTAL SEPARATOR DIVIDER */}
        <View style={styles.noQuotesDivider} />

        {/* 4. CENTER ILLUSTRATION & EMPTY MESSAGE */}
        <FlatList
          data={[]}
          renderItem={() => null}
          contentContainerStyle={styles.noQuotesBody}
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
          ListEmptyComponent={
            <View style={styles.noQuotesCenterContent}>
              <Image
                source={require('../../assets/images/no_quotes_trucks.png')}
                style={styles.noQuotesTruckImage}
                resizeMode="contain"
              />
              <Text style={styles.noQuotesMessageText}>
                No transporter has quoted for this load yet
              </Text>
            </View>
          }
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeContainer} edges={['top', 'bottom']}>
      {/* 1. TOP HEADER */}
      <View style={styles.header}>
        {/* Back Button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <BackArrowIcon width={ms(20)} height={mvs(20)} color="#1E293B" />
        </TouchableOpacity>

        {/* Transporter Avatar with Online Badge */}
        <View style={styles.avatarWrapper}>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>{headerName.slice(0, 1)}</Text>
          </View>
          {isOnline && <View style={styles.onlineBadge} />}
        </View>

        {/* Other party's info (transporter for a shipper, shipper for a transporter) */}
        <View style={styles.headerMeta}>
          <Text style={styles.headerCompanyName} numberOfLines={1} testID="chat-header-name">
            {headerName}
          </Text>
          <View style={styles.statusOnlineRow}>
            <View style={styles.statusDot} />
            <Text style={styles.statusOnlineText}>{isOnline ? 'Online' : 'Offline'}</Text>
          </View>
        </View>

        {/* Rating Badge */}
        {headerRating > 0 && (
          <View style={styles.ratingBadge} testID="chat-header-rating">
            <Text style={styles.ratingText}>{headerRating.toFixed(1)}</Text>
            <StarIcon width={ms(14)} height={mvs(14)} color="#F59E0B" />
          </View>
        )}
      </View>

      {/* 2. SUBHEADER: shipper details for a transporter; existing highlights for a shipper */}
      {!isShipper ? (
        shipperHeaderInfo.contactName || shipperHeaderInfo.ratingAverage != null ? (
          <View style={styles.highlightsBanner} testID="chat-shipper-details">
            <View style={styles.highlightRow}>
              {shipperHeaderInfo.contactName ? (
                <Text style={styles.highlightItem}>
                  Contact: <Text style={styles.highlightBold}>{shipperHeaderInfo.contactName}</Text>
                </Text>
              ) : null}
              {shipperHeaderInfo.ratingAverage != null ? (
                <Text style={styles.highlightItem}>
                  Shipper rating <Text style={styles.highlightBold}>{shipperHeaderInfo.ratingAverage.toFixed(1)}</Text>
                  {shipperHeaderInfo.ratingCount ? ` (${shipperHeaderInfo.ratingCount} ratings)` : ''}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null
      ) : (
      <View style={styles.highlightsBanner}>
        <View style={styles.highlightRow}>
          <Text style={styles.highlightItem}>
            <Text style={styles.highlightBold}>120</Text> consignment delivered
          </Text>
          <Text style={styles.highlightItem}>
            <Text style={styles.highlightBold}>Support all type</Text> of products
          </Text>
        </View>
        <View style={styles.highlightRow}>
          <Text style={styles.highlightItem}>
            <Text style={styles.highlightBold}>93%</Text> on time delivery
          </Text>
          <Text style={styles.highlightItem}>
            <Text style={styles.highlightBold}>FAssured</Text> integrated
          </Text>
        </View>
      </View>
      )}

      {/* 3. CHAT MESSAGES LIST */}
      <KeyboardAvoidingView
        style={styles.chatArea}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#DC2626" />
            <Text style={styles.loadingText}>Loading messages...</Text>
          </View>
        )}

        {isError && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Unable to load messages</Text>
            <TouchableOpacity onPress={() => refetch()} style={styles.retryBtn}>
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        <FlatList
          ref={flatListRef}
          data={[...displayMessages].reverse()}
          keyExtractor={(item, index) => `${item._id || item.id || 'msg'}-${index}`}
          renderItem={renderMessageItem}
          inverted
          contentContainerStyle={styles.messageListContent}
          ListEmptyComponent={
            !isLoading ? (
              <View style={styles.emptyMessagesContainer}>
                <Text style={styles.emptyMessagesText}>No messages yet</Text>
              </View>
            ) : undefined
          }
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.2}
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

        {/* 4. OFFER STATUS BAR ABOVE COMPOSER (Only shown when quote exists from messages API) */}
        {latestQuoteAmount != null && (
          <View style={styles.offerStatusBar}>
            <View style={styles.offerStatusContent}>
              <Text style={styles.offerStatusLabel}>
                Last Quote: <Text style={styles.offerStatusPrice}>₹{latestQuoteAmount.toLocaleString('en-IN')}</Text>
              </Text>
              {latestCounterAmount != null && (
                <Text style={styles.offerStatusCounterLabel}>
                  Your Counter: <Text style={styles.offerStatusCounterPrice}>₹{latestCounterAmount.toLocaleString('en-IN')}</Text>
                </Text>
              )}
            </View>
            <View style={[styles.negotiatingChip, isCounterPending && styles.counterPendingChip]}>
              <Text style={[styles.negotiatingChipText, isCounterPending && styles.counterPendingChipText]}>
                {isCounterPending ? 'Counter Pending' : 'Negotiating'}
              </Text>
            </View>
          </View>
        )}

        {/* 5. ATTACHMENT PREVIEW IF SELECTED */}
        {selectedFile && (
          <View style={styles.attachmentPreviewBar}>
            <Text style={styles.attachmentPreviewName} numberOfLines={1}>
              {selectedFile.name || 'Selected file'}
            </Text>
            <TouchableOpacity
              onPress={() => setSelectedFile(null)}
              style={styles.removeAttachmentBtn}
            >
              <Text style={styles.removeAttachmentText}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 5.5. QUOTE REQUEST FORM (Opened via clip icon) */}
        {isQuoteFormVisible && (
          <QuoteRequestForm
            values={quoteFormValues}
            onChangeField={handleQuoteFieldChange}
            onClose={() => setIsQuoteFormVisible(false)}
            total={totalQuoteAmount}
            isSubmitting={respondQuoteRequestMutation.isPending}
            onSubmit={handleSubmitQuote}
          />
        )}

        {/* 6. MESSAGE COMPOSER */}
        <View style={styles.composerContainer}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              if (isShipper) {
                // Shippers send media attachments (photos/documents)
                setIsPickerVisible(true);
              } else {
                // Transporters toggle structured Quote Breakdown form
                setIsQuoteFormVisible((prev) => !prev);
              }
            }}
            onLongPress={() => setIsPickerVisible(true)}
            style={[
              styles.attachmentBtn,
              isQuoteFormVisible && styles.attachmentBtnActive,
            ]}
            accessibilityLabel={isShipper ? 'Attach Media' : 'Toggle Quote Form'}
            testID="quote-clip-btn"
          >
            <PaperclipIcon
              width={ms(20)}
              height={mvs(20)}
              color={isQuoteFormVisible ? '#15803D' : '#64748B'}
            />
          </TouchableOpacity>

          <TextInput
            style={styles.composerInput}
            placeholder={isQuoteFormVisible ? 'Review quote above and tap send...' : 'Type a message...'}
            placeholderTextColor="#94A3B8"
            value={inputText}
            onChangeText={setInputText}
            multiline
          />

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={isQuoteFormVisible ? handleSubmitQuote : handleSendMessage}
            disabled={
              isQuoteFormVisible
                ? respondQuoteRequestMutation.isPending
                : (!inputText.trim() && !selectedFile) || sendMessageMutation.isPending
            }
            style={[
              styles.sendBtn,
              (isQuoteFormVisible
                ? respondQuoteRequestMutation.isPending
                : (!inputText.trim() && !selectedFile)) && styles.sendBtnDisabled,
            ]}
            testID="chat-send-btn"
            accessibilityLabel={isQuoteFormVisible ? 'Submit Quote' : 'Send Message'}
          >
            {isQuoteFormVisible && respondQuoteRequestMutation.isPending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : sendMessageMutation.isPending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <SendIcon width={ms(16)} height={mvs(16)} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* 7. ATTACHMENT PICKER BOTTOM SHEET */}
      <ImagePickerBottomSheet
        visible={isPickerVisible}
        onClose={() => setIsPickerVisible(false)}
        onSelectCamera={handleCameraPick}
        onSelectGallery={handleGalleryPick}
        onSelectDocument={handleDocumentPick}
      />

      {/* Full-screen viewer for chat attachments */}
      <DocumentPreviewModal
        visible={previewAttachment !== null}
        document={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />

      {/* 8. GIVE COUNTER OFFER MODAL (Screenshot 1) */}
      <GiveCounterOfferSection
        visible={isCounterOfferVisible}
        amount={counterPriceInput}
        onChangeAmount={setCounterPriceInput}
        onClose={() => {
          setIsCounterOfferVisible(false);
          setCounterPriceInput('');
        }}
        onSubmit={() => handleSendCounterOffer(selectedQuoteIdForCounter)}
        isSubmitting={isSubmittingCounter || respondQuoteMutation.isPending}
        theme="green"
      />
    </SafeAreaView>
  );
};

export default LoadChatScreen;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(10),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    padding: ms(6),
    marginRight: ms(8),
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: ms(10),
  },
  headerAvatar: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerAvatarText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#FFFFFF',
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  headerMeta: {
    flex: 1,
  },
  headerCompanyName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  statusOnlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: mvs(2),
    gap: ms(4),
  },
  statusDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#22C55E',
  },
  statusOnlineText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    paddingHorizontal: ms(8),
    paddingVertical: mvs(4),
  },
  ratingText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },

  /* Subheader Highlights */
  highlightsBanner: {
    backgroundColor: '#FFF7ED',
    borderBottomWidth: 1,
    borderBottomColor: '#FED7AA',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(8),
    gap: mvs(4),
  },
  highlightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  highlightItem: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10),
    color: '#7C2D12',
  },
  highlightBold: {
    fontFamily: FontFamily.bold,
    color: '#DC2626',
  },

  /* Chat Area */
  chatArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  messageListContent: {
    paddingHorizontal: ms(16),
    paddingVertical: mvs(12),
    gap: mvs(12),
  },

  /* Message Rows */
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: ms(8),
    marginVertical: mvs(4),
  },
  myMessageRow: {
    justifyContent: 'flex-end',
  },
  otherMessageRow: {
    justifyContent: 'flex-start',
  },
  bubbleAvatarCircle: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(2),
  },
  bubbleAvatarText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#475569',
  },

  /* Bubbles */
  bubbleContainer: {
    maxWidth: '82%',
    padding: ms(12),
    borderRadius: ms(16),
  },
  myBubble: {
    backgroundColor: '#EDE9FE',
    borderBottomRightRadius: ms(4),
  },
  otherBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomLeftRadius: ms(4),
  },
  messageText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    lineHeight: mvs(18),
  },
  myMessageText: {
    color: '#1E1B4B',
  },
  otherMessageText: {
    color: '#1E293B',
  },

  /* Embedded Load Summary Card */
  loadSummaryCard: {
    marginTop: mvs(8),
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    padding: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryRouteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryEndpoint: {
    flex: 1,
  },
  endpointCity: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#0F172A',
  },
  endpointDate: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10),
    color: '#64748B',
    marginTop: mvs(2),
  },
  summaryConnector: {
    alignItems: 'center',
    paddingHorizontal: ms(6),
  },
  summaryDistanceText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(9.5),
    color: '#DC2626',
    marginBottom: mvs(2),
  },
  summaryDashedLine: {
    width: ms(60),
    height: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#F87171',
    borderStyle: 'dashed',
  },
  summaryPillsRow: {
    flexDirection: 'row',
    gap: ms(8),
    marginTop: mvs(8),
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    backgroundColor: '#F0FDF4',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(6),
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  summaryPillText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#15803D',
  },

  /* Status Event Message */
  eventMessageContainer: {
    alignItems: 'center',
    marginVertical: mvs(8),
  },
  eventBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: ms(12),
    paddingVertical: mvs(6),
    borderRadius: ms(14),
    gap: ms(6),
  },
  eventAvatar: {
    width: ms(18),
    height: ms(18),
    borderRadius: ms(9),
    backgroundColor: '#166534',
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventAvatarText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9),
    color: '#FFFFFF',
  },
  eventText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#166534',
  },

  /* Quote Card */
  quoteCardContainer: {
    width: ms(280),
    borderRadius: ms(14),
    overflow: 'hidden',
  },
  quoteCompactBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    padding: ms(12),
  },
  quoteTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#14532D',
  },
  quoteSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#15803D',
    marginTop: mvs(2),
  },
  chevronWrapper: {
    width: ms(24),
    height: ms(24),
    justifyContent: 'center',
    alignItems: 'center',
  },
  chevronRotated: {
    transform: [{ rotate: '180deg' }],
  },
  quoteDetailsContainer: {
    backgroundColor: '#F0FDF4',
    padding: ms(12),
  },
  detailedQuoteTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: mvs(8),
  },
  quoteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: mvs(3),
  },
  quoteLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#334155',
  },
  quoteValue: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#0F172A',
  },
  viewDetailedLink: {
    alignSelf: 'center',
    marginVertical: mvs(4),
  },
  viewDetailedLinkText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#2563EB',
    textDecorationLine: 'underline',
  },
  dottedDivider: {
    height: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    borderStyle: 'dashed',
    marginVertical: mvs(6),
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: mvs(4),
  },
  totalLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },
  totalValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14.5),
    color: '#0F172A',
  },
  negotiationHistoryBox: {
    marginTop: mvs(8),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(8),
    padding: ms(8),
  },
  negotiationHeader: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9.5),
    color: '#64748B',
    marginBottom: mvs(4),
  },
  quoteSubLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
  },
  quoteSubValue: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#0F172A',
  },
  quoteActionButtons: {
    gap: mvs(8),
    marginTop: mvs(10),
  },
  acceptQuoteBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#16A34A',
    borderRadius: ms(10),
    paddingVertical: mvs(8),
    alignItems: 'center',
  },
  acceptQuoteText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#16A34A',
  },
  quoteTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  giveCounterBtn: {
    backgroundColor: '#DCFCE7',
    borderRadius: ms(10),
    paddingVertical: mvs(8),
    alignItems: 'center',
  },
  giveCounterText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#166534',
  },
  counterOfferedCompactBadge: {
    backgroundColor: '#FEF3C7',
    borderRadius: ms(4),
    paddingHorizontal: ms(6),
    paddingVertical: mvs(1),
  },
  counterOfferedCompactBadgeText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10),
    color: '#B45309',
  },
  counterOfferedStatusBox: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: ms(10),
    paddingVertical: mvs(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterOfferedStatusText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#B45309',
  },

  /* Counter Offer Message Card (Screenshots 2 & 3) */
  counterCardWrapper: {
    width: ms(280),
    maxWidth: '85%',
    borderRadius: ms(24),
    paddingHorizontal: ms(18),
    paddingTop: mvs(16),
    paddingBottom: mvs(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  counterCardPurpleTheme: {
    backgroundColor: '#DEDDF9',
  },
  counterCardGreenTheme: {
    backgroundColor: '#D8F7E5',
  },
  counterCardHeaderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  counterCardTitleText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#1E293B',
    lineHeight: mvs(22),
  },
  counterCardActionBtn: {
    height: mvs(48),
    borderRadius: ms(20),
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(10),
  },
  counterCardActionBtnLast: {
    marginBottom: 0,
  },
  counterBtnPurple: {
    backgroundColor: '#C8C5F0',
  },
  counterBtnGreen: {
    backgroundColor: '#C2EDD5',
  },
  counterCardActionBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#1E293B',
  },
  counterStatusSentBox: {
    height: mvs(48),
    borderRadius: ms(20),
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterStatusSentBoxPurple: {
    backgroundColor: '#C8C5F0',
  },
  counterStatusSentBoxGreen: {
    backgroundColor: '#C2EDD5',
  },
  counterStatusSentText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#1E293B',
  },
  quoteAcceptedStatusBox: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: ms(10),
    paddingVertical: mvs(8),
    paddingHorizontal: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteAcceptedStatusText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#15803D',
  },

  /* Legacy counter prompt fallback if needed */
  counterOfferCard: {
    width: ms(260),
    backgroundColor: '#EDE9FE',
    borderRadius: ms(12),
    padding: ms(12),
    alignItems: 'center',
    gap: mvs(8),
  },
  counterOfferTitle: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#5B21B6',
  },
  counterInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#DDD6FE',
    paddingHorizontal: ms(8),
    width: '100%',
  },
  counterTextInput: {
    flex: 1,
    height: mvs(36),
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#0F172A',
  },
  counterSubmitBtn: {
    paddingHorizontal: ms(8),
    paddingVertical: mvs(4),
  },
  counterSubmitText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#DC2626',
  },

  /* Payment Bubble */
  paymentBubbleContainer: {
    alignItems: 'flex-end',
    gap: mvs(4),
  },
  paymentBubble: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: ms(14),
    paddingVertical: mvs(10),
    borderRadius: ms(14),
  },
  paymentBubbleText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#4338CA',
  },
  getDetailsBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: ms(12),
    paddingVertical: mvs(6),
    borderRadius: ms(8),
  },
  getDetailsBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#FFFFFF',
  },

  /* Offer Status Bar Above Composer */
  offerStatusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(6),
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  offerStatusContent: {
    flexDirection: 'column',
    gap: mvs(2),
  },
  offerStatusLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
  },
  offerStatusPrice: {
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },
  offerStatusCounterLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#7C3AED',
  },
  offerStatusCounterPrice: {
    fontFamily: FontFamily.bold,
    color: '#6D28D9',
  },
  negotiatingChip: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(2),
    borderRadius: ms(6),
  },
  negotiatingChipText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10.5),
    color: '#15803D',
  },
  counterPendingChip: {
    backgroundColor: '#FEF3C7',
  },
  counterPendingChipText: {
    color: '#B45309',
  },

  /* Composer */
  composerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: ms(12),
    paddingVertical: mvs(8),
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: ms(8),
  },
  attachmentBtn: {
    padding: ms(6),
  },
  attachmentBtnActive: {
    backgroundColor: '#DCFCE7',
    borderRadius: ms(8),
  },
  composerInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: ms(20),
    paddingHorizontal: ms(14),
    paddingVertical: Platform.OS === 'ios' ? mvs(8) : mvs(6),
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#0F172A',
    maxHeight: mvs(100),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sendBtn: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },

  /* Attachment Preview Bar */
  attachmentPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(6),
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  attachmentPreviewName: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#334155',
  },
  removeAttachmentBtn: {
    padding: ms(4),
  },
  removeAttachmentText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#64748B',
  },
  attachmentsContainer: {
    marginTop: mvs(6),
    gap: mvs(4),
  },
  attachmentImage: {
    width: ms(160),
    height: mvs(120),
    borderRadius: ms(8),
    resizeMode: 'cover',
  },
  attachmentDocPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(4),
    borderRadius: ms(6),
  },
  attachmentDocText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#0F172A',
  },

  /* State Containers */
  loadingContainer: {
    padding: ms(16),
    alignItems: 'center',
    gap: mvs(6),
  },
  loadingText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
  },
  errorContainer: {
    padding: ms(16),
    alignItems: 'center',
    gap: mvs(8),
  },
  errorText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#DC2626',
  },
  retryBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: ms(14),
    paddingVertical: mvs(6),
    borderRadius: ms(6),
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#FFFFFF',
  },
  sendingText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(9.5),
    color: '#94A3B8',
    marginTop: mvs(2),
    alignSelf: 'flex-end',
  },
  failedText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(9.5),
    color: '#DC2626',
    marginTop: mvs(2),
    alignSelf: 'flex-end',
  },
  emptyMessagesContainer: {
    padding: ms(32),
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ scaleY: -1 }],
  },
  emptyMessagesText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#94A3B8',
  },
  noQuotesSafeContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  noQuotesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(20),
    paddingTop: mvs(14),
    paddingBottom: mvs(12),
  },
  noQuotesBackBtn: {
    paddingRight: ms(12),
    paddingVertical: mvs(4),
  },
  noQuotesTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(22),
    color: '#0F172A',
    fontWeight: '700',
  },
  noQuotesSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(20),
    paddingTop: mvs(6),
    paddingBottom: mvs(16),
  },
  noQuotesSearchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: ms(12),
    paddingHorizontal: ms(14),
    height: mvs(46),
  },
  noQuotesSearchInput: {
    flex: 1,
    marginLeft: ms(10),
    fontFamily: FontFamily.regular,
    fontSize: rf(14),
    color: '#1E293B',
    paddingVertical: 0,
  },
  noQuotesClearBtn: {
    marginLeft: ms(14),
    padding: ms(4),
    justifyContent: 'center',
    alignItems: 'center',
  },
  noQuotesClearIcon: {
    fontSize: rf(20),
    fontFamily: FontFamily.bold,
    fontWeight: '900',
    color: '#0F172A',
  },
  noQuotesDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    width: '100%',
  },
  noQuotesBody: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ms(24),
    paddingBottom: mvs(60),
  },
  noQuotesCenterContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  noQuotesTruckImage: {
    width: ms(260),
    height: mvs(82),
  },
  noQuotesMessageText: {
    marginTop: mvs(18),
    fontFamily: FontFamily.medium,
    fontSize: rf(14.5),
    color: '#64748B',
    textAlign: 'center',
  },
});
