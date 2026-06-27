import { UserRole } from '../../generated/prisma/client.js';

export interface JwtPayload {
  sub: string; // user id
  email: string;
  role: UserRole;
}
