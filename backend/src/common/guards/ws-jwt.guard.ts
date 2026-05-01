import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Socket } from 'socket.io';

export interface AuthedSocket extends Socket {
  data: { userId: string; username: string; primaryLanguage: string };
}

@Injectable()
export class WsJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient<AuthedSocket>();
    return !!client.data?.userId;
  }

  async verify(socket: Socket): Promise<AuthedSocket['data'] | null> {
    const token =
      (socket.handshake.auth as { token?: string } | undefined)?.token ??
      (socket.handshake.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    if (!token) return null;
    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        username: string;
        primaryLanguage: string;
      }>(token, { secret: this.config.get<string>('JWT_ACCESS_SECRET') });
      return {
        userId: payload.sub,
        username: payload.username,
        primaryLanguage: payload.primaryLanguage,
      };
    } catch {
      return null;
    }
  }
}
