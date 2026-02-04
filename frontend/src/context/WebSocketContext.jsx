import React, { createContext, useRef, useState, useEffect, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import { WS_BASE_URL } from '../constants/apiUrls';
import { HEARTBEAT_INTERVAL } from '../constants/chatConstants';
import useAuthStore from '../store/useAuthStore';

export const WebSocketContext = createContext(null);

export const WebSocketProvider = ({ children }) => {
    const token = useAuthStore(state => state.token);
    const [connected, setConnected] = useState(false);
    
    // [Refactor] Singleton Client Instance
    // We instantiate the client ONCE and reuse it.
    const clientRef = useRef(new Client({
        reconnectDelay: 5000,
        heartbeatIncoming: HEARTBEAT_INTERVAL,
        heartbeatOutgoing: HEARTBEAT_INTERVAL,
    }));
    
    // Subscriptions map
    const subscriptionsRef = useRef({});

    // [Refactor] Async Connection Manager
    useEffect(() => {
        const client = clientRef.current;

        // Configure callbacks (Always keep these up to date)
        client.onConnect = () => {
            console.log('[WebSocket] Connected');
            setConnected(true);
        };
        client.onStompError = (frame) => {
            console.error('[WebSocket] Broker Error:', frame.headers['message']);
        };
        client.onWebSocketClose = () => {
            console.log('[WebSocket] Closed event');
            setConnected(false);
        };

        const updateConnection = async () => {
            // 1. If active, deactivate first (to handle token change safe)
            if (client.active) {
                console.log('[WebSocket] Deactivating existing connection...');
                try {
                    await client.deactivate(); // Async wait
                    console.log('[WebSocket] Deactivation complete.');
                } catch (e) {
                    console.warn('[WebSocket] Deactivation warning:', e);
                }
                setConnected(false);
            }

            // 2. If token exists, configure and activate
            if (token) {
                console.log('[WebSocket] Activating new connection...');
                client.brokerURL = `${WS_BASE_URL}?token=${token}`;
                client.connectHeaders = { 
                    Authorization: `Bearer ${token}`, 
                    token: token 
                };
                client.activate();
            }
        };

        updateConnection();

        // Cleanup: Deactivate on unmount
        return () => {
            console.log('[WebSocket] Effect cleanup: Deactivating...');
            client.deactivate(); // Fire and forget in cleanup
            setConnected(false);
        };
    }, [token]); 

    // [Refactor] Check active state directly, no token dependency needed
    const subscribe = useCallback((destination, callback, headers = {}) => {
        const client = clientRef.current;
        if (!client || !client.connected) {
            console.warn('[WebSocket] Cannot subscribe, client not connected.');
            return null;
        }

        const sub = client.subscribe(destination, callback, headers);
        const subId = headers.id || `sub-${Date.now()}-${Math.random()}`;
        subscriptionsRef.current[subId] = sub;
        
        return sub;
    }, []); // Empty dependency! Stable ref.

    const publish = useCallback((destination, body, headers = {}) => {
        const client = clientRef.current;
        if (!client || !client.connected) {
            console.warn('[WebSocket] Cannot publish, client not connected.');
            return;
        }
        client.publish({
            destination,
            body: JSON.stringify(body),
            headers: { Authorization: `Bearer ${token}`, ...headers }
        });
    }, [token]);

    const disconnect = useCallback(() => {
        if (clientRef.current) {
            clientRef.current.deactivate();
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
