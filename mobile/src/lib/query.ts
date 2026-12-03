import { QueryClient } from "@tanstack/react-query";
import { isOffline, subscribeOffline } from "../api/client";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 20_000, gcTime: 5 * 60_000, retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: 0 },
  },
});

// Refetch what's on screen once the server answers again.
let wasOffline = false;
subscribeOffline(() => {
  if (wasOffline && !isOffline()) queryClient.invalidateQueries();
  wasOffline = isOffline();
});
