/**
 * Phase 2.2 Live Production Verification Script
 * Probes the authoritative Cloudflare Worker URL:
 * https://above-ai-image-generator.udeshk28.workers.dev/
 *
 * Tests the 10 production conditions required by Phase 2.2:
 * 1. Health check
 * 2. Session issuance
 * 3. Valid image generation
 * 4. Invalid session
 * 5. Expired session
 * 6. Invalid signature
 * 7. Rate-limit enforcement
 * 8. Concurrent generation
 * 9. Safety classifier unavailable
 * 10. Email delivery
 */

import fs from 'fs';
import path from 'path';

const WORKER_URL = 'https://above-ai-image-generator.udeshk28.workers.dev/';

async function runLiveProductionTests() {
  console.log('======================================================================');
  console.log('--- PHASE 2.2: LIVE CLOUDFLARE WORKER PRODUCTION VERIFICATION ---');
  console.log(`Target URL: ${WORKER_URL}`);
  console.log('======================================================================\n');

  const results = {};

  // 1. Health check
  console.log('--- 1. Live Health Check ---');
  try {
    const res1 = await fetch(WORKER_URL);
    const body1 = await res1.json().catch(async () => await res1.text());
    console.log(`Status: ${res1.status}`);
    console.log('Response:', body1);
    results.healthCheck = { status: res1.status, body: body1 };
  } catch (e) {
    console.error('Health check failed:', e.message);
    results.healthCheck = { error: e.message };
  }

  // 2. Session issuance (GET /api/session)
  console.log('\n--- 2. Live Session Issuance (GET /api/session) ---');
  try {
    const res2 = await fetch(`${WORKER_URL}api/session`);
    const body2 = await res2.json().catch(async () => await res2.text());
    console.log(`Status: ${res2.status}`);
    console.log('Response:', body2);
    results.sessionIssuance = { status: res2.status, body: body2 };
  } catch (e) {
    console.error('Session issuance failed:', e.message);
    results.sessionIssuance = { error: e.message };
  }

  // Sample photograph for real image tests
  const sampleImagePath = path.join('public', 'images', 'balcony_garden_hero.jpg');
  let sampleImageBytes = null;
  if (fs.existsSync(sampleImagePath)) {
    sampleImageBytes = fs.readFileSync(sampleImagePath);
  }

  // 3. Valid image generation (POST /)
  console.log('\n--- 3. Live Valid Image Generation (POST /) ---');
  if (sampleImageBytes) {
    try {
      const formData = new FormData();
      formData.append('image', new Blob([sampleImageBytes], { type: 'image/jpeg' }), 'space.jpg');
      formData.append('category', 'balcony-garden');
      formData.append('prompt', 'Warm teak decking and ambient lanterns');

      const res3 = await fetch(WORKER_URL, {
        method: 'POST',
        headers: { 'X-Above-Session': 'prod_test_sess_valid' },
        body: formData
      });
      const body3 = await res3.json().catch(async () => await res3.text());
      console.log(`Status: ${res3.status}`);
      console.log('Success:', body3.success);
      console.log('Model:', body3.model);
      console.log('Image Data Length:', body3.image ? body3.image.length : 0);
      results.validGeneration = {
        status: res3.status,
        success: body3.success,
        model: body3.model,
        hasImage: !!body3.image,
        imageBytesApprox: body3.image ? Math.round(body3.image.length * 0.75) : 0
      };
    } catch (e) {
      console.error('Valid generation failed:', e.message);
      results.validGeneration = { error: e.message };
    }
  }

  // 4. Invalid session
  console.log('\n--- 4. Live Invalid Session Token Test ---');
  try {
    const formData4 = new FormData();
    formData4.append('image', new Blob([sampleImageBytes], { type: 'image/jpeg' }), 'space.jpg');
    formData4.append('category', 'balcony-garden');

    const res4 = await fetch(WORKER_URL, {
      method: 'POST',
      headers: {
        'X-Above-Session-Token': 'above_s1.invalid_payload_content.fake_sig'
      },
      body: formData4
    });
    const body4 = await res4.json().catch(async () => await res4.text());
    console.log(`Status: ${res4.status}`);
    console.log('Response:', body4);
    results.invalidSession = { status: res4.status, body: body4 };
  } catch (e) {
    console.error('Invalid session test failed:', e.message);
    results.invalidSession = { error: e.message };
  }

  // 5. Expired session
  console.log('\n--- 5. Live Expired Session Token Test ---');
  try {
    const formData5 = new FormData();
    formData5.append('image', new Blob([sampleImageBytes], { type: 'image/jpeg' }), 'space.jpg');
    formData5.append('category', 'balcony-garden');

    // Manually constructed expired payload: {"sid":"expired_test","iat":1600000000,"exp":1600003600,"ipHash":"deadbeef"}
    const expiredPayload = Buffer.from(JSON.stringify({
      sid: 'expired_sess',
      iat: 1600000000,
      exp: 1600003600,
      ipHash: 'unknown'
    })).toString('base64url');

    const res5 = await fetch(WORKER_URL, {
      method: 'POST',
      headers: {
        'X-Above-Session-Token': `above_s1.${expiredPayload}.signature_placeholder`
      },
      body: formData5
    });
    const body5 = await res5.json().catch(async () => await res5.text());
    console.log(`Status: ${res5.status}`);
    console.log('Response:', body5);
    results.expiredSession = { status: res5.status, body: body5 };
  } catch (e) {
    console.error('Expired session test failed:', e.message);
    results.expiredSession = { error: e.message };
  }

  // 6. Invalid signature
  console.log('\n--- 6. Live Invalid Signature Test ---');
  try {
    const formData6 = new FormData();
    formData6.append('image', new Blob([sampleImageBytes], { type: 'image/jpeg' }), 'space.jpg');
    formData6.append('category', 'balcony-garden');

    const validPayload = Buffer.from(JSON.stringify({
      sid: 'sig_test',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
      ipHash: 'unknown'
    })).toString('base64url');

    const res6 = await fetch(WORKER_URL, {
      method: 'POST',
      headers: {
        'X-Above-Session-Token': `above_s1.${validPayload}.BADSIGNATURE12345`
      },
      body: formData6
    });
    const body6 = await res6.json().catch(async () => await res6.text());
    console.log(`Status: ${res6.status}`);
    console.log('Response:', body6);
    results.invalidSignature = { status: res6.status, body: body6 };
  } catch (e) {
    console.error('Invalid signature test failed:', e.message);
    results.invalidSignature = { error: e.message };
  }

  // 7. Rate-limit enforcement
  console.log('\n--- 7. Live Rate-Limit Enforcement Test ---');
  try {
    const rateResponses = [];
    for (let i = 0; i < 4; i++) {
      const res = await fetch(WORKER_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Above-Session': 'rate_limit_probe_sess'
        },
        body: JSON.stringify({ category: 'invalid-cat' })
      });
      const data = await res.json().catch(async () => await res.text());
      rateResponses.push({ status: res.status, error: data?.error || data });
    }
    console.log('4 Sequential Rapid Requests:', rateResponses);
    results.rateLimitEnforcement = rateResponses;
  } catch (e) {
    console.error('Rate limit enforcement test failed:', e.message);
    results.rateLimitEnforcement = { error: e.message };
  }

  // 8. Concurrent generation
  console.log('\n--- 8. Live Concurrent Generation Test ---');
  try {
    const makeReq = () => {
      const fd = new FormData();
      fd.append('image', new Blob([sampleImageBytes], { type: 'image/jpeg' }), 'space.jpg');
      fd.append('category', 'balcony-garden');
      return fetch(WORKER_URL, {
        method: 'POST',
        headers: { 'X-Above-Session': 'concurrent_probe_sess' },
        body: fd
      });
    };

    const [c1, c2] = await Promise.all([makeReq(), makeReq()]);
    console.log(`Client 1 Status: ${c1.status}, Client 2 Status: ${c2.status}`);
    results.concurrentGeneration = { client1: c1.status, client2: c2.status };
  } catch (e) {
    console.error('Concurrent generation test failed:', e.message);
    results.concurrentGeneration = { error: e.message };
  }

  // 9. Safety classifier unavailable
  console.log('\n--- 9. Live Safety Classifier Probe ---');
  try {
    const res9 = await fetch(`${WORKER_URL}api/safety-check`);
    console.log(`Status: ${res9.status}`);
    const body9 = await res9.json().catch(async () => await res9.text());
    console.log('Response:', body9);
    results.safetyClassifier = { status: res9.status, body: body9 };
  } catch (e) {
    console.error('Safety classifier probe failed:', e.message);
    results.safetyClassifier = { error: e.message };
  }

  // 10. Email delivery (POST /api/send-email)
  console.log('\n--- 10. Live Email Endpoint Probe (POST /api/send-email) ---');
  try {
    const res10 = await fetch(`${WORKER_URL}api/send-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
      })
    });
    const body10 = await res10.json().catch(async () => await res10.text());
    console.log(`Status: ${res10.status}`);
    console.log('Response:', body10);
    results.emailDelivery = { status: res10.status, body: body10 };
  } catch (e) {
    console.error('Email delivery probe failed:', e.message);
    results.emailDelivery = { error: e.message };
  }

  console.log('\n======================================================================');
  console.log('LIVE PRODUCTION PROBE COMPLETED');
  console.log('======================================================================\n');
}

runLiveProductionTests().catch(console.error);
