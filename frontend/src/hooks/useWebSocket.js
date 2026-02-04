
import { useRef, useCallback, useEffect, useState } from 'react';
import { Client } from '@stomp/stompjs';
import { WS_BASE_URL } from '../constants/apiUrls';
import { HEARTBEAT_INTERVAL } from '../constants/chatConstants';

export const useWebSocket = (token) => {
    const clientRef = useRef(null);
    const [connected, setConnected] = useState(false);
    const subscriptionsRef = useRef({});

    const disconnect = useCallback(() => {
        if (clientRef.current) {
            console.log('[WebSocket] Disconnecting...');
            clientRef.current.deactivate();
            clientRef.current = null;
            setConnected(false);
            subscriptionsRef.current = {};
        }
    }, []);

    const connect = useCallback(() => {
        if (!token) return;
        
        // [Standard] Strict Singleton Pattern
        // 이미 client 객체가 있다면 (연결 중이거나 연결 됨) 재생성 하지 않음
        if (clientRef.current) {
            console.log('[WebSocket] Client already exists. Skipping connection.');
            return;
        }

        console.log('[WebSocket] Creating new client...');
        const client = new Client({
            brokerURL: `${WS_BASE_URL}?token=${token}`,
            connectHeaders: { Authorization: `Bearer ${token}`, token: token },
            heartbeatIncoming: HEARTBEAT_INTERVAL,
            heartbeatOutgoing: HEARTBEAT_INTERVAL,
            reconnectDelay: 5000, 
            onConnect: () => {
                console.log('[WebSocket] Connected');
                setConnected(true);
            },
            onStompError: (frame) => {
                console.error('[WebSocket] Broker Error:', frame.headers['message']);
            },
            onWebSocketClose: () => {
                console.log('[WebSocket] Closed');
                setConnected(false);
                subscriptionsRef.current = {};
            },
        });

        client.activate();
        clientRef.current = client;
    }, [token]);

    // [Standard] Subscribe Helper
    const subscribe = useCallback((destination, callback, headers = {}) => {
        if (!clientRef.current || !clientRef.current.connected) {
            console.warn('[WebSocket] Cannot subscribe, client not connected.');
            return;
        }

        // Avoid duplicate subscriptions for the same destination if needed
        // But STOMP allows multiple subs to same dest. usage determines policy.
        // Here we track by explicit ID if provided, or simple tracking.
        
        const sub = clientRef.current.subscribe(destination, callback, headers);
        const subId = headers.id || `sub-${Date.now()}`;
        subscriptionsRef.current[subId] = sub;
        
        return sub;
    }, []);

    const publish = useCallback((destination, body, headers = {}) => {
        if (!clientRef.current || !clientRef.current.connected) {
             console.warn('[WebSocket] Cannot publish, client not connected.');
             return;
        }
        clientRef.current.publish({
            destination,
            body: JSON.stringify(body),
            headers: { Authorization: `Bearer ${token}`, ...headers }
        });
    }, [token]);

    // Lifecycle
    useEffect(() => {
        if (token) {
            connect();
        }
        return () => {
            disconnect();
        };
    }, [token, connect, disconnect]);

    return { 
        connected, 
        subscribe, 
        publish, 
        disconnect,
        client: clientRef.current 
    };
};
