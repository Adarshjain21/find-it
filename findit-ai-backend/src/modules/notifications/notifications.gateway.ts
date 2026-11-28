import { Logger, UnauthorizedException } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { AppConfigService } from '../../config/app-config.service';
import type { Role } from '../../common/constants/roles';

interface AuthedSocket extends Socket {
  data: { userId: string; role: Role };
}

@WebSocketGateway({
  namespace: '/notifications',
  cors: { origin: true, credentials: true },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(NotificationsGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly cfg: AppConfigService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token = (client.handshake.auth?.token as string | undefined) ?? this.bearerFromHeader(client);
      if (!token) throw new UnauthorizedException('Missing auth token.');
      const claims = await this.jwt.verifyAsync<{ sub: string; role: Role }>(token, {
        secret: this.cfg.jwt.accessSecret,
      });
      (client as AuthedSocket).data = { userId: claims.sub, role: claims.role };
      client.join(`user:${claims.sub}`);
      this.logger.debug({ userId: claims.sub }, 'WebSocket client connected');
    } catch (err) {
      this.logger.warn({ err }, 'Refused WebSocket connection');
      client.emit('error', { code: 'UNAUTHORIZED' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    const userId = (client as AuthedSocket).data?.userId;
    if (userId) this.logger.debug({ userId }, 'WebSocket client disconnected');
  }

  emitToUser(userId: string, event: string, payload: unknown): void {
    this.server.to(`user:${userId}`).emit(event, payload);
  }

  private bearerFromHeader(client: Socket): string | null {
    const auth = (client.handshake.headers.authorization ?? client.handshake.headers.Authorization) as
      | string
      | undefined;
    if (!auth) return null;
    const m = /^Bearer (.+)$/i.exec(auth);
    return m?.[1] ?? null;
  }
}
