import React, { createContext, useRef, useState, useCallback, useEffect } from 'react';
import { Client } from '@stomp/stompjs';
import { WS_BASE_URL } from '../constants/apiUrls';
import { HEARTBEAT_INTERVAL } from '../constants/chatConstants';
import useAuthStore from '../store/useAuthStore';

export const WebSocketContext = createContext(null);

export const WebSocketProvider = ({ children }) => {
    const { token } = useAuthStore();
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

        // 이미 연결되어 있거나 연결 중이면 스킵
        if (clientRef.current) {
            // 토큰이 바뀌었는지 체크해볼 수도 있지만, 보통은 disconnect 후 다시 connect 호출됨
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
                clientRef.current = null; // 연결 끊기면 null 처리하여 재연결 가능하도록
            },
        });

        client.activate();
        clientRef.current = client;
    }, [token]);

    const subscribe = useCallback((destination, callback, headers = {}) => {
        if (!clientRef.current || !clientRef.current.connected) {
            console.warn('[WebSocket] Cannot subscribe, client not connected.');
            return null;
        }

        const sub = clientRef.current.subscribe(destination, callback, headers);
        const subId = headers.id || `sub-${Date.now()}-${Math.random()}`;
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

    // 토큰 변경 시 자동 연결/해제 관리
    useEffect(() => {
        if (token) {
            connect();
        } else {
            disconnect();
        }
        // 컴포넌트 언마운트(새로고침 등) 시 정리
        // App 레벨이라 거의 일어날 일 없지만 안전장치
        return () => {
            // disconnect(); // 주의: 페이지 이동 시 끊기면 안됨. Auth 유효할 때 유지.
            // 여기서는 cleanup 하지 않음 (Single Page App 유지)
            // 단, token이 사라질 땐 위 else 분기에서 disconnect 됨.
        };
    }, [token, connect, disconnect]);

    const value = {
        connected,
        subscribe,
        publish,
        disconnect,
        client: clientRef.current
    };

    return (
        <WebSocketContext.Provider value={value}>
            {children}
        </WebSocketContext.Provider>
    );
};
