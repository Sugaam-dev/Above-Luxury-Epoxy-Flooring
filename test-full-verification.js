import assert from 'assert';
import { validateImageFile, formatBytes } from './src/utils/imageValidation.js';
import { TRANSFORMATION_CATEGORIES, buildTransformationPrompt } from './src/utils/transformationPrompts.js';
import { CLOUDFLARE_WORKER_URL, CLOUDFLARE_MODEL_NAME } from './src/services/imageTransformationService.js';
import fs from 'fs';
import path from 'path';

console.log('--- RUNNING FULL INTEGRATION VERIFICATION ---');

// 1. Verify Cloudflare Worker config
assert.strictEqual(CLOUDFLARE_WORKER_URL, 'https://above-ai-image-generator.udeshk28.workers.dev/', 'Worker URL must remain unchanged');
assert.strictEqual(CLOUDFLARE_MODEL_NAME, '@cf/black-forest-labs/flux-2-klein-4b', 'Worker FLUX model must remain unchanged');
console.log('✓ Cloudflare Worker URL and Model verified');

// 2. Verify all 8 categories exist and prompt generation works
assert.strictEqual(TRANSFORMATION_CATEGORIES.length, 8, 'All 8 transformation categories preserved');
TRANSFORMATION_CATEGORIES.forEach(cat => {
  const result = buildTransformationPrompt(cat.id, 'Warm ambient lighting and timber accents');
  assert(result && result.prompt && result.prompt.length > 50, `Category ${cat.id} builds valid prompt`);
});
console.log('✓ All 8 transformation presets and prompts verified');

// 3. Test image validation for Step 1
const fakeJpeg = { name: 'balcony.jpg', type: 'image/jpeg', size: 1024 * 500 };
const validRes = validateImageFile(fakeJpeg);
assert.strictEqual(validRes.valid, true, 'Valid JPEG accepted in Step 1');

const oversizedFile = { name: 'huge.jpg', type: 'image/jpeg', size: 15 * 1024 * 1024 };
const invalidRes = validateImageFile(oversizedFile);
assert.strictEqual(invalidRes.valid, false, 'Oversized file rejected in Step 1');
console.log('✓ Step 1 image upload validation verified');

// 4. Verify all commercial and surface image assets exist locally
const expectedCommercialImages = [
  'corporate-office.jpg',
  'retail-boutique.jpg',
  'restaurant-cafe.jpg',
  'hotel-hospitality.jpg',
  'showroom-studio.jpg',
  'reception-lounge.jpg'
];
expectedCommercialImages.forEach(img => {
  const p = path.join('public', 'images', 'commercial', img);
  assert(fs.existsSync(p), `Missing commercial image: ${img}`);
  assert(fs.statSync(p).size > 10000, `Image ${img} too small`);
});
console.log('✓ All 6 commercial images exist and verified');

const expectedSurfaceImages = [
  'surface-3d-epoxy.jpg',
  'surface-marble-stone.jpg',
  'surface-decorative-concrete.jpg',
  'surface-wood-finish.jpg',
  'surface-textured-wall.jpg',
  'surface-modern-tile.jpg'
];
expectedSurfaceImages.forEach(img => {
  const p = path.join('public', 'images', 'surfaces', img);
  assert(fs.existsSync(p), `Missing surface image: ${img}`);
  assert(fs.statSync(p).size > 10000, `Image ${img} too small`);
});
console.log('✓ All 6 surface portfolio images exist and verified');

console.log('✓ ALL FUNCTIONAL AND ASSET VERIFICATIONS PASSED');
