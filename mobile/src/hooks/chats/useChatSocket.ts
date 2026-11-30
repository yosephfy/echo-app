import { useEffect } from "react";
import { useAuthStore } from "../../store/authStore";
import { getSharedSocket, retainSocket, releaseSocket } from "../sharedSocket";

const roomReconnect = new Map<string, () => void>();

export function getChatSocket() {
  return getSharedSocket();
}

export default function useChatSocket() {
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (!token) return;
    // connect with token in auth
    retainSocket(token);

    return () => {
      releaseSocket();
    };
  }, [token]);
}

export function joinConversationRoom(conversationId: string) {
  const s = getChatSocket();
  if (!s) return;
  s.emit("conversation:join", { conversationId });
  const previous = roomReconnect.get(conversationId);
  if (previous) s.off("connect", previous);
  const reconnect = () => s.emit("conversation:join", { conversationId });
  roomReconnect.set(conversationId, reconnect);
  s.on("connect", reconnect);
  // optional: listen once for ack to confirm room join
  const onJoined = (payload: any) => {
    if (payload?.conversationId === conversationId) {
      // console.log('[socket] joined', conversationId);
      s.off("conversation:joined", onJoined);
    }
  };
  s.on("conversation:joined", onJoined);
}
export function leaveConversationRoom(conversationId: string) {
  const s = getChatSocket();
  const reconnect = roomReconnect.get(conversationId);
  if (reconnect) s?.off("connect", reconnect);
  roomReconnect.delete(conversationId);
  s?.emit("conversation:leave", { conversationId });
}
