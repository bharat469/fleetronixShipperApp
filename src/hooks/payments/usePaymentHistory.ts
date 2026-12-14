import { useQuery } from '@tanstack/react-query';
import paymentsApi from '../../api/paymentsApi';
import {
  PaymentHistoryParams,
  PaymentCardViewModel,
  PaymentPagination,
} from '../../api/types/payments';
import {
  mapPaymentHistoryResponse,
  extractPaymentList,
} from '../../services/paymentsMapper';

export const PAYMENT_HISTORY_QUERY_KEY = 'payment-history';

export interface UsePaymentHistoryResult {
  payments: PaymentCardViewModel[];
  total: number;
  pagination?: PaymentPagination;
  raw: any;
}

export const usePaymentHistory = (params?: PaymentHistoryParams) => {
  const page = params?.page ?? 1;
  const perPage = params?.per_page ?? 10;
  const search = params?.search?.trim() || undefined;
  const status = params?.status?.trim() || undefined;
  const paymentMode = params?.payment_mode?.trim() || undefined;
  const sortOrder = params?.sort_order ?? 'desc';
  const sortBy = params?.sort_by;

  return useQuery<UsePaymentHistoryResult, Error>({
    queryKey: [
      PAYMENT_HISTORY_QUERY_KEY,
      { page, perPage, search, status, paymentMode, sortOrder, sortBy },
    ],
    queryFn: async () => {
      const response = await paymentsApi.getPaymentHistory({
        page,
        per_page: perPage,
        search,
        status,
        payment_mode: paymentMode,
        sort_order: sortOrder,
        sort_by: sortBy,
      });

      const rawItems = extractPaymentList(response);
      const payments = mapPaymentHistoryResponse(response);

      const total =
        response.pagination?.total ??
        response.total ??
        (response.data && typeof response.data === 'object' && 'total' in response.data ? (response.data as any).total : undefined) ??
        rawItems.length;

      return {
        payments,
        total,
        pagination: response.pagination,
        raw: response,
      };
    },
    staleTime: 1000 * 60 * 2, // 2 minutes cache
    retry: 1,
  });
};

export default usePaymentHistory;
