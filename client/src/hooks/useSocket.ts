import { useEffect, useMemo, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { pollApi } from "../lib/api";

export const useSocket = (enabled: boolean): { socket: Socket | null; connected: boolean } => {
  const [connected, setConnected] = useState(false);

  const socket = useMemo(() => {
    if (!enabled) return null;
    return io(pollApi.socketUrl, { transports: ["websocket"] });
  }, [enabled]);

  useEffect(() => {
    if (!socket) return;
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
    };
  }, [socket]);

  return { socket, connected };
};
