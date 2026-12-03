import { useSyncExternalStore } from "react";
import { isOffline, subscribeOffline } from "../api/client";

export const useOffline = () => useSyncExternalStore(subscribeOffline, isOffline);
