import { useEffect, useRef, useCallback } from 'react';
import { useAppState } from '../context/AppStateContext';

interface WebSocketMessage {
  type: string;
  data: any;
}

export const useWebSocket = (url: string) => {
  const { actions } = useAppState();
  const ws = useRef<WebSocket | null>(null);

  const connect = useCallback(() => {
    const socket = new WebSocket(url);

    socket.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        handleMessage(message);
      } catch (e) {
        console.error('Failed to parse WebSocket message:', e);
      }
    };

    socket.onclose = () => {
      setTimeout(connect, 1000); // Reconnect after 1 second
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    ws.current = socket;
  }, [url]);

  const handleMessage = (message: WebSocketMessage) => {
    switch (message.type) {
      case 'status_update':
        actions.setStatus(message.data);
        break;

      case 'gas_update':
        actions.setGasPrices(message.data);
        break;

      case 'bridge_event':
        {
          const evt = message.data || {};
          const statusLabel = evt.status === 'preview' ? 'Preview' : evt.status;
          const expected = evt.expected_result ? ` → 예상 ${evt.expected_result}` : '';
          const dur = evt.duration_hint ? ` (${evt.duration_hint}s)` : '';
          const note = evt.message ? ` — ${evt.message}` : '';
          const tone =
            evt.status === 'preview'
              ? 'info'
              : evt.status === 'success'
              ? 'success'
              : evt.status === 'fail'
              ? 'warn'
              : 'info';
          actions.addLog(
            `Bridge ${evt.bridge || '-'}: ${statusLabel}${expected}${dur}${note}`,
            tone as any
          );
        }
        break;

      case 'tge_alert':
        actions.addLog(
          `TGE Alert ${message.data.symbol || ''} via ${message.data.source || ''}`,
          'warn'
        );
        actions.addTgeAlert(message.data);
        break;

      default:
        console.log('Unknown WebSocket message type:', message.type);
    }
  };

  useEffect(() => {
    connect();

    return () => {
      ws.current?.close();
    };
  }, [connect]);

  return ws;
};
