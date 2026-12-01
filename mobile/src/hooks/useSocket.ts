import { useEffect, useRef } from "react";
import { useAuthStore } from "../store/authStore";
import { retainSocket, releaseSocket } from "./sharedSocket";

export default function useSocket<T>(
  event: string,
  handler: (data: T) => void,
  _url?: string
) {
  const token = useAuthStore((s) => s.token);
  const handlerRef = useRef(handler);

  // Keep latest handler without re-subscribing socket event
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    // 1. Connect (one socket per event/url pair)
    if (!token) return;
    const socket = retainSocket(token);

    // 2. Listen for event forwarding to latest handler
    const listener = (data: T) => handlerRef.current?.(data);
    socket.on(event, listener);

    // 3. Cleanup on unmount
    return () => {
      socket.off(event, listener);
      releaseSocket(socket);
    };
  }, [event, token]);

  // No return value needed
}
