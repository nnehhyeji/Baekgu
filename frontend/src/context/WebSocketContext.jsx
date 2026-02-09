import React, { createContext, useRef, useState, useEffect, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import { WS_BASE_URL } from '../constants/apiUrls';
import { HEARTBEAT_INTERVAL } from '../constants/chatConstants';
import useAuthStore from '../store/useAuthStore';

export const WebSocketContext = createContext(null);

export const WebSocketProvider = ({ children }) => {
  const token = useAuthStore(state => state.token);
  const [connected, setConnected] = useState(false);

  // [Refactor] Singleton Client
  const clientRef = useRef(new Client({
    reconnectDelay: 5000,
    heartbeatIncoming: HEARTBEAT_INTERVAL,
    heartbeatOutgoing: HEARTBEAT_INTERVAL,
  }));

  // 실제 stomp subscription 객체들(연결 단위)
  const liveSubsRef = useRef(new Map());

  // "원하는 구독" 레지스트리(재연결 시 복구용)
  // key: subKey, value: { destination, callback, headers }
  const desiredSubsRef = useRef(new Map());

  const resubscribeAll = useCallback(() => {
    const client = clientRef.current;
    if (!client?.connected) return;

    // 기존 live sub 정리(중복 방지)
    liveSubsRef.current.forEach((sub) => {
      try { sub.unsubscribe(); } catch (_) {}
    });
    liveSubsRef.current.clear();

    // 원하는 구독들을 다시 구독
    desiredSubsRef.current.forEach((info, subKey) => {
      const sub = client.subscribe(info.destination, info.callback, info.headers);
      liveSubsRef.current.set(subKey, sub);
    });

    console.log(`[WebSocket] Resubscribed: ${liveSubsRef.current.size}`);
  }, []);

  useEffect(() => {
    const client = clientRef.current;

    client.onConnect = () => {
      console.log('[WebSocket] Connected');
      setConnected(true);
      resubscribeAll(); // ✅ 재연결 시 구독 복구
    };

    client.onStompError = (frame) => {
      console.error('[WebSocket] Broker Error:', frame.headers['message'], frame.body);
    };

    client.onWebSocketClose = (evt) => {
      console.log('[WebSocket] Closed event', evt?.code, evt?.reason);
      setConnected(false);

      // ✅ live subscription만 정리(원하는 구독(desired)은 유지)
      liveSubsRef.current.forEach((sub) => {
        try { sub.unsubscribe(); } catch (_) {}
      });
      liveSubsRef.current.clear();
    };

    client.onWebSocketError = (evt) => {
      console.error('[WebSocket] WebSocket Error', evt);
    };

    const updateConnection = async () => {
      // Always deactivate first if active to ensure clean reconnection
      if (client.active) {
        try {
          console.log('[WebSocket] Deactivating for token update...');
          await client.deactivate();
          console.log('[WebSocket] Deactivated successfully');
        } catch (e) {
          console.warn('[WebSocket] Deactivation warning:', e);
        }
        setConnected(false);
      }

      // Then activate with new token
      if (token) {
        const tokenPreview = token.substring(0, 20) + '...';
        console.log('[WebSocket] Activating with token:', tokenPreview);
        // ✅ Handshake Auth: Query Param 추가
        client.brokerURL = `${WS_BASE_URL}?token=${token}`;
        client.connectHeaders = { Authorization: `Bearer ${token}` };
        client.activate();
      }
    };

    updateConnection();

    return () => {
      client.deactivate();
      setConnected(false);
      liveSubsRef.current.forEach((sub) => {
        try { sub.unsubscribe(); } catch (_) {}
      });
      liveSubsRef.current.clear();
      desiredSubsRef.current.clear();
    };
  }, [token, resubscribeAll]);

  // ✅ subscribe는 "원하는 구독"으로 등록만 해도 되고,
  // 연결돼 있으면 즉시 live sub도 생성
  const subscribe = useCallback((destination, callback, headers = {}) => {
    const client = clientRef.current;
    const subKey = headers.id || `${destination}`;

    // 원하는 구독 등록
    desiredSubsRef.current.set(subKey, { destination, callback, headers });

    // 이미 연결돼 있으면 즉시 live 구독
    if (client?.connected) {
      // 기존 live sub 있으면 교체
      const existing = liveSubsRef.current.get(subKey);
      if (existing) {
        try { existing.unsubscribe(); } catch (_) {}
        liveSubsRef.current.delete(subKey);
      }
      const sub = client.subscribe(destination, callback, headers);
      liveSubsRef.current.set(subKey, sub);
      return sub;
    }

    return null;
  }, []);

  const unsubscribe = useCallback((subKey) => {
    // 원하는 구독 제거
    desiredSubsRef.current.delete(subKey);

    // live 구독 제거
    const live = liveSubsRef.current.get(subKey);
    if (live) {
      try { live.unsubscribe(); } catch (_) {}
      liveSubsRef.current.delete(subKey);
    }
  }, []);

  const publish = useCallback((destination, body, headers = {}) => {
    const client = clientRef.current;
    if (!client?.connected) {
      console.warn('[WebSocket] Cannot publish, client not connected.');
      return;
    }
    client.publish({
      destination,
      body: JSON.stringify(body),
      headers: { Authorization: `Bearer ${token}`, ...headers }
    });
  }, [token]);

  const disconnect = useCallback(async () => {
    const client = clientRef.current;
    if (!client) return;

    desiredSubsRef.current.clear();
    liveSubsRef.current.forEach((sub) => {
      try { sub.unsubscribe(); } catch (_) {}
    });
    liveSubsRef.current.clear();

    await client.deactivate();
    setConnected(false);
  }, []);

  const value = {
    connected,
    subscribe,
    unsubscribe,
    publish,
    disconnect,
    client: clientRef.current,
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};
