export interface DevCustomerAccount {
  label: string;
  email: string;
  password: string;
  note: string;
}

export const SHOW_DEV_QUICK_LOGIN =
  process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ENABLE_DEV_LOGIN === 'true';

export const DEV_CUSTOMER_ACCOUNTS: DevCustomerAccount[] = [
  {
    label: 'Demo Traveler',
    email: 'customer@tour360.com',
    password: 'Tour360User#2026',
    note: 'bookings + cart access',
  },
  {
    label: 'Elena Rossi',
    email: 'elena.rossi@example.com',
    password: 'Tour360User#2026',
    note: 'repeat VIP traveler',
  },
  {
    label: 'Kenji Tanaka',
    email: 'kenji.tanaka@example.com',
    password: 'Tour360User#2026',
    note: 'WebXR tour explorer',
  },
];
