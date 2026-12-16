import type { AuthPortal, LoginInput } from './auth.schema';

export type { AuthPortal, LoginInput };

export interface SessionActor {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  userType: 'customer' | 'staff' | 'guide';
  preferredLanguage: string;
  preferredCurrency: string;
}

export interface StoredActorWithAuth extends SessionActor {
  passwordHash: string | null;
  status: string;
}
