export function serializeGuide<
  T extends {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    passwordHash?: string;
    ratingAvg: unknown;
  },
>(g: T) {
  const { passwordHash: _ignored, ...rest } = g;
  return {
    ...rest,
    ratingAvg: Number(g.ratingAvg),
    user: {
      id: g.id,
      fullName: g.fullName,
      email: g.email,
      phone: g.phone,
      avatarUrl: g.avatarUrl,
    },
  };
}
