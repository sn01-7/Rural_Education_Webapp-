import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,        // 5 minutes
      gcTime: 10 * 60 * 1000,          // 10 minutes
      retry: (failureCount, error: unknown) => {
        const axiosError = error as { response?: { status: number } };
        // Don't retry on 401/403/404
        if ([401, 403, 404].includes(axiosError?.response?.status ?? 0)) return false;
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
      refetchOnMount: true,
    },
    mutations: {
      retry: 0,
    },
  },
});
