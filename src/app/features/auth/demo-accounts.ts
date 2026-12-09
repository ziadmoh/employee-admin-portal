/**
 * Seeded mock-API users for local demos.
 * These credentials exist only in `mock-api/users.json` and are not production accounts.
 */
export const DEMO_ACCOUNTS = {
  sop1: {
    username: 'sop1.user',
    password: 'Sop1@123',
    role: 'SOP1',
  },
  sop2: {
    username: 'sop2.user',
    password: 'Sop2@123',
    role: 'SOP2',
  },
} as const;
