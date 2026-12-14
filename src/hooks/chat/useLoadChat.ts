import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import loadsApi from '../../api/loadsApi';
import {
  ChatMessage,
  SendMessagePayload,
  GetMessagesResponse,
  QuoteRequestRespondPayload,
} from '../../types/chat';
import { useAppSelector } from '../../store';
import { useUserRole } from '../user/useUserRole';
import { LOADS_OVERVIEW_QUERY_KEY } from './useLoadsOverview';

export const LOAD_CHAT_QUERY_KEY = 'load-chat';

export const parseCounterAmount = (item: any): number | null => {
  if (item?.counter_amount != null && !isNaN(Number(item.counter_amount))) {
    return Number(item.counter_amount);
  }
  if (item?.amount != null && !isNaN(Number(item.amount))) {
    return Number(item.amount);
  }
  if (typeof item?.text === 'string') {
    // 1. Check for currency patterns like "INR 3000.00" or "Rs 3000" or "₹3,000"
    const matchWithCurrency = item.text.match(/(?:INR|Rs\.?|₹)\s*([\d,]+(?:\.\d+)?)/i);
    if (matchWithCurrency && matchWithCurrency[1]) {
      const val = parseFloat(matchWithCurrency[1].replace(/,/g, ''));
      if (!isNaN(val) && val > 0) return val;
    }
    // 2. Check for "Counter Offer: 3000"
    const matchCounter = item.text.match(/(?:counter\s*offer:?)\s*([\d,]+(?:\.\d+)?)/i);
    if (matchCounter && matchCounter[1]) {
      const val = parseFloat(matchCounter[1].replace(/,/g, ''));
      if (!isNaN(val) && val > 0) return val;
    }
    // 3. Fallback to any number
    const fallbackNumber = item.text.match(/[\d,]+(?:\.\d+)?/);
    if (fallbackNumber) {
      const val = parseFloat(fallbackNumber[0].replace(/,/g, ''));
      if (!isNaN(val) && val > 0) return val;
    }
  }
  return null;
};

export const extractMessagesList = (
  response: GetMessagesResponse | ChatMessage[] | undefined | null
): ChatMessage[] => {
  if (!response) return [];

  let rawList: any[] = [];
  let topLevelQuoteData: any = null;

  if (Array.isArray(response)) {
    rawList = response;
  } else if (response && typeof response === 'object') {
    topLevelQuoteData =
      (response as any).quote_data ||
      (response as any).data?.quote_data ||
      (response as any).quote ||
      (response as any).latest_quote ||
      null;

    if (Array.isArray(response.data)) {
      rawList = response.data;
    } else if (Array.isArray((response as any).data?.result)) {
      rawList = (response as any).data.result;
    } else if (Array.isArray((response as any).data?.messages)) {
      rawList = (response as any).data.messages;
    } else if (Array.isArray((response as any).data?.items)) {
      rawList = (response as any).data.items;
    } else if (Array.isArray((response as any).result)) {
      rawList = (response as any).result;
    } else if (Array.isArray(response.messages)) {
      rawList = response.messages;
    } else if (Array.isArray(response.items)) {
      rawList = response.items;
    } else if (Array.isArray((response as any).results)) {
      rawList = (response as any).results;
    }
  }

  // Build role & company lookup maps for messages missing from_role / from_company
  const userRoleMap = new Map<string, string>();
  const userCompanyMap = new Map<string, string>();

  for (const item of rawList) {
    if (item.from_user_id && item.from_role) {
      userRoleMap.set(item.from_user_id, item.from_role);
    }
    if (item.to_user_id && item.to_role) {
      userRoleMap.set(item.to_user_id, item.to_role);
    }
    if (item.from_user_id && item.from_company) {
      userCompanyMap.set(item.from_user_id, item.from_company);
    }
    if (item.to_user_id && item.to_company) {
      userCompanyMap.set(item.to_user_id, item.to_company);
    }
  }

  // Find latest counter offer and quote id in rawList if any
  let latestRawCounterAmount: number | null = null;
  let latestRawQuoteId: string | undefined = topLevelQuoteData?.quote_id;

  for (let i = rawList.length - 1; i >= 0; i--) {
    const rawMsg = rawList[i];
    if (rawMsg?.message_type === 'counter_offer' && latestRawCounterAmount == null) {
      const amt = parseCounterAmount(rawMsg);
      if (amt != null) {
        latestRawCounterAmount = amt;
      }
    }
    if (!latestRawQuoteId) {
      const qId =
        rawMsg?.quote_id ||
        rawMsg?.quote_data?.quote_id ||
        rawMsg?.quote?.quote_id ||
        rawMsg?.counter_quote_id;
      if (qId) {
        latestRawQuoteId = qId;
      }
    }
  }

  const normalized: ChatMessage[] = rawList.map((item) => {
    const from_role = item.from_role || (item.from_user_id ? userRoleMap.get(item.from_user_id) : undefined);
    const to_role = item.to_role || (item.to_user_id ? userRoleMap.get(item.to_user_id) : undefined);
    const from_company = item.from_company || (item.from_user_id ? userCompanyMap.get(item.from_user_id) : undefined);
    const to_company = item.to_company || (item.to_user_id ? userCompanyMap.get(item.to_user_id) : undefined);

    const rawQuoteObj =
      item.quote_data ||
      item.quote ||
      item.latest_quote ||
      item.quote_details;

    const itemQuoteData = rawQuoteObj
      ? {
          ...rawQuoteObj,
          fleet_rent: rawQuoteObj.fleet_rent ?? rawQuoteObj.base_freight_rate ?? rawQuoteObj.base_rate,
          base_freight_rate: rawQuoteObj.base_freight_rate ?? rawQuoteObj.fleet_rent ?? rawQuoteObj.base_rate,
          toll: rawQuoteObj.toll ?? rawQuoteObj.toll_tax ?? rawQuoteObj.toll_taxes,
          toll_tax: rawQuoteObj.toll_tax ?? rawQuoteObj.toll ?? rawQuoteObj.toll_taxes,
          driver: rawQuoteObj.driver ?? rawQuoteObj.driver_allowance,
          driver_allowance: rawQuoteObj.driver_allowance ?? rawQuoteObj.driver,
          taxes: rawQuoteObj.taxes ?? rawQuoteObj.total_tax ?? rawQuoteObj.gst_percentage,
          total: rawQuoteObj.total ?? rawQuoteObj.total_amount,
          total_amount: rawQuoteObj.total_amount ?? rawQuoteObj.total,
          your_counter: rawQuoteObj.your_counter ?? (item.status === 'counter_offered' ? latestRawCounterAmount : undefined),
          initial_ask: rawQuoteObj.initial_ask ?? (item.status === 'counter_offered' ? (rawQuoteObj.total ?? rawQuoteObj.total_amount) : undefined),
          status: rawQuoteObj.status ?? item.status,
        }
      : (item.fleet_rent != null || item.base_freight_rate != null
        ? {
            quote_id: item.quote_id || item._id,
            quote_number: item.quote_number,
            fleet_rent: item.fleet_rent ?? item.base_freight_rate,
            base_freight_rate: item.base_freight_rate ?? item.fleet_rent,
            toll: item.toll ?? item.toll_tax,
            toll_tax: item.toll_tax ?? item.toll,
            driver: item.driver ?? item.driver_allowance,
            driver_allowance: item.driver_allowance ?? item.driver,
            taxes: item.taxes ?? item.gst_percentage,
            total: item.total ?? item.total_amount,
            total_amount: item.total_amount ?? item.total,
            your_counter: item.status === 'counter_offered' ? latestRawCounterAmount : undefined,
            initial_ask: item.status === 'counter_offered' ? (item.total ?? item.total_amount) : undefined,
            status: item.status,
            vehicle_registration_no: item.vehicle_registration_no,
            estimated_delivery_hours: item.estimated_delivery_hours ?? item.estimated_delivery_time_hours,
            remark: item.remark,
          }
        : undefined);

    const isQuoteType =
      item.message_type === 'quote' ||
      item.message_type === 'quote_response' ||
      Boolean(itemQuoteData);

    if (itemQuoteData || isQuoteType) {
      return {
        ...item,
        message_type: 'quote',
        quote_data: itemQuoteData,
        quote_id: item.quote_id || itemQuoteData?.quote_id || item.quote_request_id,
        remark: item.remark || itemQuoteData?.remark,
        ...(from_role ? { from_role } : {}),
        ...(to_role ? { to_role } : {}),
        ...(from_company ? { from_company } : {}),
        ...(to_company ? { to_company } : {}),
      };
    }

    if (item.message_type === 'counter_offer') {
      const parsedAmt = parseCounterAmount(item);
      const resolvedFromRole =
        item.from_role ||
        from_role ||
        (item.counter_offered_by === 'transporter' ? 'transporter' : undefined) ||
        (item.counter_offered_by === 'shipper' ? 'shipper' : undefined) ||
        (to_role === 'shipper' ? 'transporter' : to_role === 'transporter' ? 'shipper' : undefined);
      const resolvedToRole =
        item.to_role ||
        to_role ||
        (resolvedFromRole === 'transporter' ? 'shipper' : resolvedFromRole === 'shipper' ? 'transporter' : undefined);

      return {
        ...item,
        message_type: 'counter_offer',
        quote_id: item.quote_id || item.counter_quote_id || latestRawQuoteId,
        ...(resolvedFromRole ? { from_role: resolvedFromRole } : {}),
        ...(resolvedToRole ? { to_role: resolvedToRole } : {}),
        ...(from_company ? { from_company } : {}),
        ...(to_company ? { to_company } : {}),
        ...(parsedAmt != null ? { counter_amount: parsedAmt } : {}),
      };
    }

    if (item.message_type === 'quote_request' || item.quote_request_data) {
      return {
        ...item,
        message_type: 'quote_request',
        quote_request_data: item.quote_request_data,
        quote_request_id: item.quote_request_id,
        ...(from_role ? { from_role } : {}),
        ...(to_role ? { to_role } : {}),
        ...(from_company ? { from_company } : {}),
        ...(to_company ? { to_company } : {}),
      };
    }

    return {
      ...item,
      ...(from_role ? { from_role } : {}),
      ...(to_role ? { to_role } : {}),
      ...(from_company ? { from_company } : {}),
      ...(to_company ? { to_company } : {}),
    };
  });

  if (topLevelQuoteData) {
    const hasQuote = normalized.some(
      (m) => m.message_type === 'quote' || m.quote_data != null
    );
    if (!hasQuote) {
      const qMsg: ChatMessage = {
        _id: `quote-${topLevelQuoteData.quote_id || topLevelQuoteData.load_id || 'top'}`,
        id: `quote-${topLevelQuoteData.quote_id || topLevelQuoteData.load_id || 'top'}`,
        load_id: topLevelQuoteData.load_id,
        from_user_id: topLevelQuoteData.transporter_id || 'transporter',
        from_role: 'transporter',
        message_type: 'quote',
        quote_data: topLevelQuoteData,
        quote_id: topLevelQuoteData.quote_id,
        text: topLevelQuoteData.quote_number
          ? `Quote #${topLevelQuoteData.quote_number}`
          : 'Quote details',
        created_at: topLevelQuoteData.created_at || new Date().toISOString(),
      };
      normalized.unshift(qMsg);
    }
  }

  return normalized;
};

/**
 * Infinite query for chat messages supporting upwards scrolling / older messages pagination.
 */
export const useLoadMessages = (load_id: string, perPage = 20) => {
  const token = useAppSelector((state) => state.auth.token);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const isAuthReady = Boolean(token || isAuthenticated);

  const isValidLoadId = Boolean(
    load_id &&
      load_id !== 'undefined' &&
      load_id !== 'null' &&
      load_id.trim().length > 0
  );

  return useInfiniteQuery({
    queryKey: [LOAD_CHAT_QUERY_KEY, load_id],
    queryFn: async ({ pageParam = 1 }) => {
      const res = await loadsApi.getMessages(load_id, {
        page: pageParam,
        per_page: perPage,
      });
      return {
        raw: res,
        messages: extractMessagesList(res),
        page: pageParam,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      // If last page had fewer than requested perPage, there are no older messages
      if (!lastPage || lastPage.messages.length < perPage) {
        return undefined;
      }
      return allPages.length + 1;
    },
    enabled: isValidLoadId && isAuthReady,
    staleTime: 1000 * 3, // 3 seconds
    refetchInterval: 5000, // 5s automatic polling for incoming messages in active conversation
  });
};

/**
 * Mutation for sending a message with optimistic updates.
 */
export const useSendMessage = (load_id: string) => {
  const queryClient = useQueryClient();
  const currentUser = useAppSelector((state) => state.auth.user);

  return useMutation({
    mutationFn: async (payload: SendMessagePayload) => {
      return loadsApi.sendMessage(load_id, payload);
    },
    onMutate: async (newPayload: SendMessagePayload) => {
      // Cancel any outgoing refetches so they don't overwrite optimistic update
      await queryClient.cancelQueries({ queryKey: [LOAD_CHAT_QUERY_KEY, load_id] });

      // Snapshot previous value
      const previousData = queryClient.getQueryData([LOAD_CHAT_QUERY_KEY, load_id]);

      // Create optimistic message
      const tempId = `temp-${Date.now()}`;
      const optimisticMessage: ChatMessage = {
        _id: tempId,
        id: tempId,
        load_id,
        from_user_id: currentUser?.user_id || (currentUser as any)?.id || (currentUser as any)?._id || 'me',
        from_role: currentUser?.role || 'shipper',
        from_company: (currentUser as any)?.company_name || 'My Company',
        text: newPayload.text,
        quote_id: newPayload.quote_id,
        attachments: newPayload.attachments,
        created_at: new Date().toISOString(),
        isSending: true,
        tempId,
      };

      // Optimistically append to cache
      queryClient.setQueryData([LOAD_CHAT_QUERY_KEY, load_id], (oldData: any) => {
        if (!oldData) {
          return {
            pages: [{ raw: null, messages: [optimisticMessage], page: 1 }],
            pageParams: [1],
          };
        }
        const updatedPages = [...oldData.pages];
        if (updatedPages.length > 0) {
          const firstPage = updatedPages[0];
          updatedPages[0] = {
            ...firstPage,
            messages: [optimisticMessage, ...firstPage.messages],
          };
        }
        return {
          ...oldData,
          pages: updatedPages,
        };
      });

      return { previousData, tempId };
    },
    onError: (_err, _newPayload, context) => {
      // Rollback or mark failed
      if (context?.previousData) {
        queryClient.setQueryData([LOAD_CHAT_QUERY_KEY, load_id], context.previousData);
      }
    },
    onSuccess: (savedMessage, _newPayload, context) => {
      // Replace optimistic message with confirmed server message
      queryClient.setQueryData([LOAD_CHAT_QUERY_KEY, load_id], (oldData: any) => {
        if (!oldData) return oldData;
        const updatedPages = oldData.pages.map((page: any) => ({
          ...page,
          messages: page.messages.map((msg: ChatMessage) =>
            msg.tempId === context?.tempId || msg._id === context?.tempId
              ? { ...savedMessage, isSending: false }
              : msg
          ),
        }));
        return {
          ...oldData,
          pages: updatedPages,
        };
      });
    },
    onSettled: () => {
      // Invalidate query to reconcile state
      queryClient.invalidateQueries({ queryKey: [LOAD_CHAT_QUERY_KEY, load_id] });
      queryClient.invalidateQueries({ queryKey: [LOADS_OVERVIEW_QUERY_KEY] });
    },
  });
};

/**
 * Mutation to respond to a quote (accept, reject, counter)
 */
export const useRespondToQuote = (load_id: string, roleParam?: string) => {
  const queryClient = useQueryClient();
  const currentRole = useUserRole();
  const effectiveRole = roleParam || currentRole;

  return useMutation({
    mutationFn: (payload: {
      quote_id: string;
      action: 'accept' | 'reject' | 'counter';
      counter_amount?: number;
      counter_reason?: string;
      rejection_reason?: string;
    }) => {
      if (typeof loadsApi?.setUserRole === 'function') {
        loadsApi.setUserRole(effectiveRole);
      }
      return loadsApi.respondToQuote(load_id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [LOAD_CHAT_QUERY_KEY, load_id] });
      queryClient.invalidateQueries({ queryKey: ['loads'] });
      queryClient.invalidateQueries({ queryKey: [LOADS_OVERVIEW_QUERY_KEY] });
    },
  });
};

/**
 * Mutation to respond to a quote request with a structured quote (Transporter quote submission)
 * POST /api/loads/quote-requests/{quoteRequestId}/respond
 */
/**
 * Body for POST /loads/quote-requests/{id}/respond, using the same fields as the web:
 * fleet_rent / toll / driver / taxes (amounts) and total. Sending the rent as base_freight_rate
 * made the backend count it twice (base_freight_rate + fleet_rent → 2× the entered amount), and
 * the taxes amount was being sent as gst_percentage.
 */
export const toQuoteRequestBody = (payload: QuoteRequestRespondPayload): Record<string, any> => {
  if (payload.action !== 'quote') return payload;
  const {
    base_freight_rate,
    toll_tax,
    driver_allowance,
    gst_percentage,
    fleet_rent,
    toll,
    driver,
    taxes,
    ...rest
  } = payload;
  const amounts = {
    fleet_rent: Number(fleet_rent ?? base_freight_rate) || 0,
    toll: Number(toll ?? toll_tax) || 0,
    driver: Number(driver ?? driver_allowance) || 0,
    taxes: Number(taxes ?? gst_percentage) || 0,
  };
  return {
    ...rest,
    ...amounts,
    total: amounts.fleet_rent + amounts.toll + amounts.driver + amounts.taxes,
  };
};

export const useRespondToQuoteRequest = (load_id: string, quoteRequestId?: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: QuoteRequestRespondPayload) => {
      // If a distinct quoteRequestId was passed, try quote-request response
      if (quoteRequestId && quoteRequestId !== load_id) {
        try {
          return await loadsApi.respondToQuoteRequest(quoteRequestId, toQuoteRequestBody(payload) as any);
        } catch (err: any) {
          if (err?.response?.status === 403 || err?.response?.status === 404) {
            return await loadsApi.sendQuoteForLoad(load_id, payload);
          }
          throw err;
        }
      }
      // Direct load quote submission: POST /api/loads/{load_id}/quote
      return loadsApi.sendQuoteForLoad(load_id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [LOAD_CHAT_QUERY_KEY, load_id] });
      queryClient.invalidateQueries({ queryKey: ['loads'] });
      queryClient.invalidateQueries({ queryKey: [LOADS_OVERVIEW_QUERY_KEY] });
    },
  });
};
