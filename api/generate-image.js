/**
 * Vercel Serverless Function: POST /api/generate-image [DECOMMISSIONED]
 * ABOVE° — Concept Living AI Transformation Studio
 *
 * Notice: This legacy Gemini endpoint has been permanently decommissioned as part of Phase 2.1
 * architectural hardening. The authoritative production AI transformation engine is powered
 * exclusively by Cloudflare Workers AI (@cf/black-forest-labs/flux-2-klein-4b).
 *
 * All public image generation capabilities on this endpoint are disabled.
 */

export default async function handler(req, res) {
  res.setHeader('Allow', ['POST', 'GET']);
  res.setHeader('Content-Type', 'application/json');

  return res.status(410).json({
    success: false,
    decommissioned: true,
    code: 'ENDPOINT_DECOMMISSIONED',
    error: 'The legacy Gemini image generation endpoint has been permanently decommissioned. The authoritative ABOVE° AI Transformation Studio is hosted on Cloudflare Workers AI.',
    authoritativeService: 'https://above-ai-image-generator.udeshk28.workers.dev/'
  });
}
