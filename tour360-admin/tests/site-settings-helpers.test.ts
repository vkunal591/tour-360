import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PUBLIC_SITE_CONFIG } from '@tour360/shared-contracts';
import {
  applyFeatureToggle,
  moveArrayItem,
  toggleEnabledCode,
} from '../src/features/site-settings/siteSettings.helper';

test('applyFeatureToggle disables dependent feature flags safely', () => {
  const afterMarketplaceOff = applyFeatureToggle(
    DEFAULT_PUBLIC_SITE_CONFIG.features,
    'marketplace',
    false,
  );
  assert.equal(afterMarketplaceOff.marketplace, false);
  assert.equal(afterMarketplaceOff.productSales, false);

  const afterToursOff = applyFeatureToggle(
    DEFAULT_PUBLIC_SITE_CONFIG.features,
    'tourBookings',
    false,
  );
  assert.equal(afterToursOff.experience2d, false);
  assert.equal(afterToursOff.live360, false);
  assert.equal(afterToursOff.webxrVr, false);
  assert.equal(afterToursOff.historicalExperiences, false);
});

test('toggleEnabledCode prevents removing the final active currency/language', () => {
  assert.deepEqual(toggleEnabledCode(['INR'], 'INR'), ['INR']);
  assert.deepEqual(toggleEnabledCode(['INR', 'USD'], 'USD'), ['INR']);
  assert.deepEqual(toggleEnabledCode(['INR'], 'USD'), ['INR', 'USD']);
});

test('moveArrayItem swaps within bounds only', () => {
  assert.deepEqual(moveArrayItem(['a', 'b', 'c'], 0, -1), ['a', 'b', 'c']);
  assert.deepEqual(moveArrayItem(['a', 'b', 'c'], 0, 1), ['b', 'a', 'c']);
});
