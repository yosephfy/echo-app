import { io, Socket } from "socket.io-client";
import { BASE_URL } from "./client";

let socket: Socket | null = null;

export function connectSocket(token: string) {
  if (socket?.connected && (socket.auth as any)?.token === token) return socket;
  socket?.disconnect();
  socket = io(BASE_URL, { auth: { token }, transports: ["websocket"], reconnection: true });
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

export function getSocket() {
  return socket;
}

/** Subscribes to an event; returns the unsubscribe function. */
export function onSocket(event: string, handler: (payload: any) => void) {
  const s = socket;
  s?.on(event, handler);
  return () => { s?.off(event, handler); };
}
