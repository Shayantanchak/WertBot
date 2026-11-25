import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import {
  type Signal,
  SIGNALS_EVENTS,
  SIGNALS_NAMESPACE,
  type SubscribeAck,
  SubscribeRequestSchema,
} from '@wertbot/contracts';
import type { Env } from '../config/env';

interface ClientData {
  userId: string | null;
  /** Anonymous (demo-mode) visitors can only ever join demo rooms. */
  demoOnly: boolean;
  symbols: Set<string>;
}

const dataOf = (client: Socket): ClientData => client.data as ClientData;
const room = (source: Signal['source'], symbol: string) => `${source}:${symbol}`;
const MAX_SYMBOLS_PER_CLIENT = 20;

@WebSocketGateway({ namespace: SIGNALS_NAMESPACE })
export class SignalsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(SignalsGateway.name);

  @WebSocketServer()
  private server!: Namespace;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Authenticate once at handshake. The web client sends `auth: { token }`. */
  async handleConnection(client: Socket): Promise<void> {
    const data = dataOf(client);
    data.symbols = new Set();
    const token: unknown = client.handshake.auth?.token;

    if (typeof token === 'string' && token.length > 0) {
      try {
        const claims = await this.jwt.verifyAsync<{ sub: string }>(token);
        data.userId = claims.sub;
        data.demoOnly = false;
        return;
      } catch {
        client.emit(SIGNALS_EVENTS.error, {
          code: 'unauthorized',
          message: 'Session expired. Please sign in again.',
        });
        client.disconnect(true);
        return;
      }
    }

    if (this.config.get('ALLOW_ANONYMOUS_DEMO', { infer: true })) {
      data.userId = null;
      data.demoOnly = true;
      return;
    }

    client.emit(SIGNALS_EVENTS.error, {
      code: 'unauthorized',
      message: 'Please sign in to see live signals.',
    });
    client.disconnect(true);
  }

  handleDisconnect(client: Socket): void {
    this.logger.debug(`client ${client.id} disconnected`);
  }

  @SubscribeMessage(SIGNALS_EVENTS.subscribe)
  async subscribe(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): Promise<SubscribeAck> {
    const data = dataOf(client);
    const mode: SubscribeAck['mode'] = data.demoOnly ? 'demo' : 'live';
    const parsed = SubscribeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return { ok: false, symbols: [...data.symbols], mode, error: 'Invalid symbols' };
    }

    const wanted = parsed.data.symbols.filter((s) => !data.symbols.has(s));
    if (data.symbols.size + wanted.length > MAX_SYMBOLS_PER_CLIENT) {
      return { ok: false, symbols: [...data.symbols], mode, error: `Max ${MAX_SYMBOLS_PER_CLIENT} symbols` };
    }

    const demoFeed = this.config.get('DEMO_FEED', { infer: true });
    for (const symbol of wanted) {
      const rooms = data.demoOnly ? [room('demo', symbol)] : [room('live', symbol)];
      if (!data.demoOnly && demoFeed) rooms.push(room('demo', symbol));
      await client.join(rooms);
      data.symbols.add(symbol);
    }
    return { ok: true, symbols: [...data.symbols], mode };
  }

  @SubscribeMessage(SIGNALS_EVENTS.unsubscribe)
  async unsubscribe(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): Promise<SubscribeAck> {
    const data = dataOf(client);
    const mode: SubscribeAck['mode'] = data.demoOnly ? 'demo' : 'live';
    const parsed = SubscribeRequestSchema.safeParse(body);
    if (parsed.success) {
      for (const symbol of parsed.data.symbols) {
        await Promise.all([client.leave(room('live', symbol)), client.leave(room('demo', symbol))]);
        data.symbols.delete(symbol);
      }
    }
    return { ok: parsed.success, symbols: [...data.symbols], mode };
  }

  /** Called by SignalPublisher only. Live signals never reach anonymous clients. */
  broadcast(signal: Signal): void {
    this.server.to(room(signal.source, signal.symbol)).emit(SIGNALS_EVENTS.signal, signal);
  }

  connectedClients(): number {
    return this.server?.sockets.size ?? 0;
  }
}
