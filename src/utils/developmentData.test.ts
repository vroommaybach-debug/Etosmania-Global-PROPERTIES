import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_DEVELOPMENTS } from '../data/mockData';

test('Lekki Aviation Town (DEV-LAT) is the first flagship hero development', () => {
  assert.ok(INITIAL_DEVELOPMENTS.length > 0);
  const first = INITIAL_DEVELOPMENTS[0];
  assert.equal(first.id, 'DEV-LAT');
  assert.equal(first.name, 'Lekki Aviation Town');
  assert.equal(first.isHeroFeatured, true);
});

test('Lekki Aviation Town contains all 3 attached banner images in its gallery', () => {
  const lat = INITIAL_DEVELOPMENTS.find((d) => d.id === 'DEV-LAT');
  assert.ok(lat);
  assert.deepEqual(lat.gallery, [
    '/assets/aistudio/LAC_ETOS3_d335a925.jpeg',
    '/assets/aistudio/LAC_ETOS_fc37d9c0.jpeg',
    '/assets/aistudio/LAC_ETOS2_6ded1796.jpeg',
  ]);
  assert.equal(lat.heroImage, '/assets/aistudio/LAC_ETOS3_d335a925.jpeg');
});

test('Lekki Aviation Town includes exact partner, approvals, plot tiers, installment rows, and infrastructure', () => {
  const lat = INITIAL_DEVELOPMENTS.find((d) => d.id === 'DEV-LAT');
  assert.ok(lat);
  assert.equal(lat.developerPartner, 'Harmony Gardens & Estate Development Ltd.');
  assert.match(lat.titleDocument || '', /Certificate of Occupancy|C of O/i);
  assert.match(lat.governmentApproval || '', /Yegunda/i);
  assert.equal(lat.allocationStatus, 'Immediate Allocation');
  assert.equal(lat.infrastructure?.length, 6);
  assert.equal(lat.plotTiers?.length, 4);

  const totalPlans = lat.plotTiers!.reduce((sum, tier) => sum + (tier.plans?.length || 0), 0);
  assert.equal(totalPlans, 12);

  // Spot-check exact pricing from banners
  const tier300 = lat.plotTiers!.find((t) => t.sqm === 300);
  assert.equal(tier300?.price, '₦49,999,999');
  assert.equal(tier300?.initialDeposit, '₦5,000,000');
  assert.equal(tier300?.plans?.[2].monthlyRepayment, '₦4,083,333');

  const tier500 = lat.plotTiers!.find((t) => t.sqm === 500);
  assert.equal(tier500?.price, '₦74,999,999');
  assert.equal(tier500?.initialDeposit, '₦7,000,000');

  const tier1000A = lat.plotTiers!.find((t) => t.label.includes('Zone A'));
  assert.equal(tier1000A?.price, '₦250,000,000');
  assert.equal(tier1000A?.plans?.[2].totalAmount, '₦260,000,000');
});
