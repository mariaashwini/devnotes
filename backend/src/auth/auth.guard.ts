import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedRequest, JwtPayload } from './auth-user.type.js';

/**
 * FR-4: lets a request through only with a valid, unexpired Bearer token,
 * and sets request.user = { id, username } from it. Anything else is 401.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.readBearerToken(request);
    if (!token) {
      throw new UnauthorizedException();
    }

    let payload: JwtPayload;
    try {
      // Secret and allowed algorithm come from JwtModule's verifyOptions.
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      // Bad signature, malformed or expired: all the same to the client.
      throw new UnauthorizedException();
    }
    if (typeof payload.sub !== 'string' || typeof payload.username !== 'string') {
      throw new UnauthorizedException();
    }

    request.user = { id: payload.sub, username: payload.username };
    return true;
  }

  /** The token from "Authorization: Bearer <token>", or undefined. */
  private readBearerToken(request: AuthenticatedRequest): string | undefined {
    const header = request.headers.authorization;
    if (!header) {
      return undefined;
    }
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return undefined;
    }
    return token;
  }
}
