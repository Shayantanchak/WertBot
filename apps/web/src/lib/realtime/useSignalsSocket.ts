import { useEffect, useMemo, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  type Signal,
  SignalSchema,
  SIGNALS_EVENTS,
  SIGNALS_NAMESPACE,
  type SubscribeAck,
  SubscribeAckSchema,
} from '@wertbot/contracts';
import { getAccessToken, onAccessTokenChange } from '../api/client';
import { env } from '../env';

export type ConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'offline';

export interface SignalsFeed {
  status: ConnectionStatus;
  mode: SubscribeAck['mode'] | null;
  signals: Signal[];
  lastUpdated: Date | null;
  error: string | null;
}

const MAX_SIGNALS = 50;

/**
 * Live signals for a set of symbols. Handles auth (token in the handshake), automatic
 * reconnect with backoff, re-subscribing after reconnect, and contract validation.
 *
 *   const { status, signals, lastUpdated } = useSignalsSocket(['TCS.NS', 'INFY.NS']);
 */
export function useSignalsSocket(symbols: string[]): SignalsFeed {
  const key = useMemo(() => [...new Set(symbols.map((s) => s.toUpperCase()))].sort().join(','), [symbols]);
  const [feed, setFeed] = useState<SignalsFeed>({
    status: 'connecting',
    mode: null,
    signals: [],
    lastUpdated: null,
    error: null,
  });

  useEffect(() => {
    const wanted = key ? key.split(',') : [];
    const socket: Socket = io(`${env.signalsUrl}${SIGNALS_NAMESPACE}`, {
      transports: ['websocket'],
      auth: (cb) => cb({ token: getAccessToken() ?? undefined }),
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
    });

    const subscribe = () => {
      if (wanted.length === 0) return;
      socket.emit(SIGNALS_EVENTS.subscribe, { symbols: wanted }, (raw: unknown) => {
        const ack = SubscribeAckSchema.safeParse(raw);
        setFeed((f) => ({
          ...f,
          mode: ack.success ? ack.data.mode : f.mode,
          error: ack.success && !ack.data.ok ? (ack.data.error ?? 'Subscription failed') : null,
        }));
      });
    };

    socket.on('connect', () => {
      setFeed((f) => ({ ...f, status: 'live', error: null }));
      subscribe();
    });
    socket.on('disconnect', (reason) => {
      // "io server disconnect" = the server kicked us (e.g. expired token): don't spin.
      setFeed((f) => ({ ...f, status: reason === 'io server disconnect' ? 'offline' : 'reconnecting' }));
    });
    socket.io.on('reconnect_attempt', () => setFeed((f) => ({ ...f, status: 'reconnecting' })));
    socket.io.on('reconnect_failed', () => setFeed((f) => ({ ...f, status: 'offline' })));
    socket.on('connect_error', () => setFeed((f) => ({ ...f, status: 'reconnecting' })));

    socket.on(SIGNALS_EVENTS.signal, (raw: unknown) => {
      const parsed = SignalSchema.safeParse(raw);
      if (!parsed.success) return; // never render something that broke the contract
      setFeed((f) => ({
        ...f,
        signals: [parsed.data, ...f.signals.filter((s) => s.id !== parsed.data.id)].slice(0, MAX_SIGNALS),
        lastUpdated: new Date(),
      }));
    });
    socket.on(SIGNALS_EVENTS.error, (raw: { message?: string } | undefined) => {
      setFeed((f) => ({ ...f, error: raw?.message ?? 'Signals unavailable' }));
    });

    // Sign-in / sign-out: reconnect so the server re-evaluates demo vs live access.
    const stopListening = onAccessTokenChange(() => {
      socket.disconnect();
      socket.connect();
    });

    return () => {
      stopListening();
      socket.removeAllListeners();
      socket.io.removeAllListeners();
      socket.disconnect();
    };
  }, [key]);

  return feed;
}
