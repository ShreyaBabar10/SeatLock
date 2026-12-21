import { useEffect, useRef, useState } from 'react';
import socket from '../services/socket';

export default function useSocket(
  eventId,
  onSeatUpdate
) {
  const [connected, setConnected] = useState(false);

  const callbackRef = useRef(onSeatUpdate);

  useEffect(() => {
    callbackRef.current = onSeatUpdate;
  }, [onSeatUpdate]);

  useEffect(() => {
    if (!eventId) return;

    const joinEvent = () => {
      setConnected(true);

      socket.emit('event:join', eventId);

      // Refresh inventory after connection or reconnection
      callbackRef.current?.();
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleSeatUpdate = (data) => {
      if (String(data.eventId) === String(eventId)) {
        callbackRef.current?.(data);
      }
    };

    socket.on('connect', joinEvent);

    socket.on(
      'disconnect',
      handleDisconnect
    );

    socket.on(
      'seats:updated',
      handleSeatUpdate
    );

    if (socket.connected) {
      joinEvent();
    } else {
      socket.connect();
    }

    return () => {
      socket.emit('event:leave', eventId);

      socket.off('connect', joinEvent);

      socket.off(
        'disconnect',
        handleDisconnect
      );

      socket.off(
        'seats:updated',
        handleSeatUpdate
      );

      socket.disconnect();
    };
  }, [eventId]);

  return { connected };
}