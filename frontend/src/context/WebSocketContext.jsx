import React, { createContext, useRef, useState, useEffect, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import { WS_BASE_URL } from '../constants/apiUrls';
import { HEARTBEAT_INTERVAL } from '../constants/chatConstants';
import useAuthStore from '../store/useAuthStore';

export const WebSocketContext = createContext(null);

export const WebSocketProvider = ({ children }) => {
    // Selector optimization to prevent unnecessary re-renders
    const token = useAuthStore(state => state.token);
    
    // We keep the client in a ref to provide it to consumers
    const clientRef = useRef(null);
    const [connected, setConnected] = useState(false);
    
    // Subscriptions map
    const subscriptionsRef = useRef({});

    useEffect(() => {
        // 1. If no token, do nothing (or matched with cleanup of previous)
        if (!token) {
            return;
        }

        console.log('[WebSocket] Initializing connection logic...');

        // 2. Create Client Instance
        const newClient = new Client({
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
                console.log('[WebSocket] Closed event');
                if (clientRef.current === newClient) {
                     setConnected(false);
                }
            },
        });

        // 3. Activate
        newClient.activate();
        clientRef.current = newClient;

        // 4. Cleanup function (Declarative)
        // This runs when token changes OR component unmounts
        return () => {
            console.log('[WebSocket] Cleaning up connection...');
            newClient.deactivate(); // Async close
            
            // If this client is still current, clear properly
            if (clientRef.current === newClient) {
                clientRef.current = null;
                setConnected(false);
                subscriptionsRef.current = {};
            }
        };
    }, [token]); 

    // Helper functions need to use the current ref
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

    const disconnect = useCallback(() => {
        // Manual disconnect if needed (rarely used with token-based logic)
        // This effectively force-closes the current socket
        if (clientRef.current) {
            clientRef.current.deactivate();
            clientRef.current = null;
            setConnected(false);
            subscriptionsRef.current = {};
        }
    }, []);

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
