import type {
  PublicSiteNavGroup,
  PublicSiteNavLink,
  SiteFeatureFlags,
} from '@tour360/shared-contracts';

function makeConfigId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function applyFeatureToggle(
  features: SiteFeatureFlags,
  key: keyof SiteFeatureFlags,
  enabled: boolean,
): SiteFeatureFlags {
  const next = { ...features, [key]: enabled };
  if (key === 'marketplace' && !enabled) next.productSales = false;
  if (key === 'tourBookings' && !enabled) {
    next.experience2d = false;
    next.live360 = false;
    next.webxrVr = false;
    next.historicalExperiences = false;
  }
  return next;
}

export function toggleEnabledCode<T extends string>(values: T[], code: T): T[] {
  if (values.includes(code)) {
    return values.length === 1 ? values : values.filter((item) => item !== code);
  }
  return [...values, code];
}

export function createBlankGroup(label = 'New group'): PublicSiteNavGroup {
  return { id: makeConfigId('group'), label, href: '/', enabled: true, links: [] };
}

export function createBlankLink(includeIconAndDesc: boolean): PublicSiteNavLink {
  return {
    id: makeConfigId('link'),
    label: 'New link',
    href: '/',
    enabled: true,
    ...(includeIconAndDesc ? { icon: 'globe' as const, description: '' } : {}),
  };
}

export function moveArrayItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const copy = [...items];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}

export function updateNavGroup(
  groups: PublicSiteNavGroup[],
  groupId: string,
  patch: Partial<PublicSiteNavGroup>,
): PublicSiteNavGroup[] {
  return groups.map((g) => (g.id === groupId ? { ...g, ...patch } : g));
}

export function updateNavLink(
  groups: PublicSiteNavGroup[],
  groupId: string,
  linkId: string,
  patch: Partial<PublicSiteNavLink>,
): PublicSiteNavGroup[] {
  return groups.map((g) =>
    g.id === groupId
      ? { ...g, links: g.links.map((l) => (l.id === linkId ? { ...l, ...patch } : l)) }
      : g,
  );
}
