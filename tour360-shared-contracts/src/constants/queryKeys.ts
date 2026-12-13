export const QUERY_KEYS = {
  me: ['me'] as const,
  myPermissions: ['me', 'permissions'] as const,
  geoHierarchy: ['geo', 'hierarchy'] as const,
  destinations: (filters?: Record<string, unknown>) => ['destinations', filters ?? {}] as const,
  destinationDetail: (id: string) => ['destinations', id] as const,
  tours: (filters?: Record<string, unknown>) => ['tours', filters ?? {}] as const,
  tourAvailability: (id: string, params?: Record<string, unknown>) =>
    ['tours', id, 'availability', params ?? {}] as const,
  bookings: (filters?: Record<string, unknown>) => ['bookings', filters ?? {}] as const,
  bookingDetail: (id: string) => ['bookings', id] as const,
  products: (filters?: Record<string, unknown>) => ['products', filters ?? {}] as const,
  cart: ['cart'] as const,
  orders: ['orders'] as const,
  branchDashboard: (branchId?: string) => ['branch', branchId ?? 'current', 'dashboard'] as const,
  branchSubmissions: (filters?: Record<string, unknown>) =>
    ['branch', 'submissions', filters ?? {}] as const,
  adminPermissionsCatalog: ['admin', 'permissions'] as const,
  adminRoles: ['admin', 'roles'] as const,
  adminSubmissions: (filters?: Record<string, unknown>) =>
    ['admin', 'submissions', filters ?? {}] as const,
} as const;
