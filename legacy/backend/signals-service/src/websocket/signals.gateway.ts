// =============================================================================
// WertBot Signals Service — Real-Time WebSocket Gateway
// Streams live technical signals and updates to frontend clients
// =============================================================================

import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { AISignal } from '@wertbot/shared-types';

@WebSocketGateway({
  namespace: '/signals',
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class SignalsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(SignalsGateway.name);
  private readonly clientSubscriptions = new Map<string, Set<string>>();

  handleConnection(client: Socket): void {
    this.logger.log(`Client connected to /signals: ${client.id}`);
    this.clientSubscriptions.set(client.id, new Set());
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Client disconnected from /signals: ${client.id}`);
    this.clientSubscriptions.delete(client.id);
  }

  @SubscribeMessage('subscribe_signals')
  handleSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { symbol?: string },
  ): { status: string; symbol: string } {
    const symbol = (payload?.symbol || 'ALL').toUpperCase();
    const subs = this.clientSubscriptions.get(client.id);
    if (subs) {
      subs.add(symbol);
    }
    client.join(symbol);
    this.logger.log(`Client ${client.id} subscribed to signals for: ${symbol}`);
    return { status: 'subscribed', symbol };
  }

  @SubscribeMessage('unsubscribe_signals')
  handleUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { symbol?: string },
  ): { status: string; symbol: string } {
    const symbol = (payload?.symbol || 'ALL').toUpperCase();
    const subs = this.clientSubscriptions.get(client.id);
    if (subs) {
      subs.delete(symbol);
    }
    client.leave(symbol);
    return { status: 'unsubscribed', symbol };
  }

  /**
   * Broadcasts a real-time signal update to connected clients
   */
  broadcastSignalUpdate(signal: AISignal): void {
    if (!this.server) return;
    // Broadcast to specific symbol room and general room
    this.server.to(signal.symbol).emit('signal_update', signal);
    this.server.to('ALL').emit('signal_update', signal);
  }
}
