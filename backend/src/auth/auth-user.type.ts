import type { Request } from 'express';

/** The signed-in user, as read from a verified token. */
export type AuthUser = { id: string; username: string };

/** What the token carries: { sub: userId, username }. */
export type JwtPayload = { sub: string; username: string };

/** A request that has passed AuthGuard. */
export type AuthenticatedRequest = Request & { user?: AuthUser };
