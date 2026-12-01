import { io, Socket } from "socket.io-client";
import { BASE_URL } from "../api/client";

let socket: Socket | null = null;
let currentToken: string | null = null;
let users = 0;

export function getSharedSocket() { return socket; }

export function retainSocket(token: string): Socket {
  if (socket && currentToken !== token) {
    socket.disconnect();
    socket = null;
    users = 0;
  }
  if (!socket) {
    currentToken = token;
    socket = io(BASE_URL, { auth: { token }, reconnection: true });
  }
  users += 1;
  return socket;
}

export function releaseSocket(retainedSocket: Socket) {
  // An effect from an old account may clean up after the new account connects.
  if (socket !== retainedSocket) return;
  users = Math.max(0, users - 1);
  if (!users) {
    socket?.disconnect();
    socket = null;
    currentToken = null;
  }
}
