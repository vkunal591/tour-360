import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMIN_NAV_ITEMS,
  ADMIN_ROUTE_PERMISSIONS,
} from '../src/core/navigation/adminNav.config';
import {
  BRANCH_ROUTE_PERMISSIONS,
  buildBranchNavItems,
} from '../src/core/navigation/branchNav.config';

test('admin nav leaf routes map cleanly to ADMIN_ROUTE_PERMISSIONS', () => {
  const leafPaths = ADMIN_NAV_ITEMS.flatMap((item) => [
    ...(item.href ? [item.href] : []),
    ...(item.children?.map((c) => c.href) ?? []),
  ])
    .map((href) => href.split('?')[0])
    .filter((pathname) => pathname !== '/admin');

  assert.ok(leafPaths.length > 0);
  for (const pathname of leafPaths) {
    const table = pathname.startsWith('/branch-panel')
      ? BRANCH_ROUTE_PERMISSIONS
      : ADMIN_ROUTE_PERMISSIONS;
    assert.ok(
      Array.isArray(table[pathname]) && table[pathname].length > 0,
      `Missing permission mapping for ${pathname}`,
    );
  }
});

test('branch nav restricts franchise submissions and hides staff tools from guides', () => {
  const guideNav = buildBranchNavItems({
    isGuide: true,
    ownershipType: 'company_owned',
    isGlobalScope: false,
  });
  const guideIds = guideNav.map((i) => i.id);
  assert.ok(!guideIds.includes('branch-orders'));
  assert.ok(!guideIds.includes('branch-submissions'));

  const franchiseNav = buildBranchNavItems({
    isGuide: false,
    ownershipType: 'franchise',
    isGlobalScope: false,
  });
  assert.ok(!franchiseNav.some((i) => i.id === 'branch-submissions'));

  const companyNav = buildBranchNavItems({
    isGuide: false,
    ownershipType: 'company_owned',
    isGlobalScope: false,
  });
  assert.ok(companyNav.some((i) => i.id === 'branch-submissions'));
  assert.ok(BRANCH_ROUTE_PERMISSIONS['/branch-panel/submissions'].length > 0);
});
