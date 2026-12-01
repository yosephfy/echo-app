import { useEffect } from "react";
import { useAuthStore } from "../../store/authStore";
import { getSharedSocket, retainSocket, releaseSocket } from "../sharedSocket";

const roomReconnect = new Map<string, { socket: NonNullable<ReturnType<typeof getSharedSocket>>; reconnect: () => void }>();

export function getChatSocket() {
  return getSharedSocket();
}

export default function useChatSocket() {
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (!token) return;
    // connect with token in auth
    const socket = retainSocket(token);

    return () => {
      releaseSocket(socket);
    };
  }, [token]);
}

export function joinConversationRoom(conversationId: string) {
  const s = getChatSocket();
  if (!s) return;
  s.emit("conversation:join", { conversationId });
  const previous = roomReconnect.get(conversationId);
  if (previous) previous.socket.off("connect", previous.reconnect);
  const reconnect = () => s.emit("conversation:join", { conversationId });
  roomReconnect.set(conversationId, { socket: s, reconnect });
  s.on("connect", reconnect);
}
export function leaveConversationRoom(conversationId: string) {
  const room = roomReconnect.get(conversationId);
  if (room) room.socket.off("connect", room.reconnect);
  roomReconnect.delete(conversationId);
  room?.socket.emit("conversation:leave", { conversationId });
}
