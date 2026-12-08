/** Role codes issued by the mock login API. */
export type UserRole = 'SOP1' | 'SOP2';

/** Authenticated user returned with a session token. */
export interface AuthUser {
  readonly id: string;
  readonly username: string;
  readonly name: string;
  readonly role: UserRole;
}

/** Client session persisted after a successful sign-in. */
export interface Session {
  readonly token: string;
  readonly user: AuthUser;
}
