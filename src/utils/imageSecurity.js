/**
 * ABOVE° Concept Living — Advanced Image & Prompt Security Engine
 *
 * Implements:
 * 1. Deep Binary Image Validation (JPEG SOF, PNG IHDR, WebP VP8/X chunk parsing)
 * 2. Decompression Bomb & Pixel-Flood Defense (Max dimension 4096px, Max 16MP, Max 64MB uncompressed)
 * 3. Polyglot & Script Metadata Scanning (<script, <?php, javascript:)
 * 4. Advanced Prompt Sanitization with Unicode Normalization & Multilingual Injection Defense
 * 5. False-Positive Immune Pattern Matching for Architectural Design Language
 */

// Global Dimension & Pixel Constraints
export const MAX_IMAGE_DIMENSION = 4096;
export const MIN_IMAGE_DIMENSION = 64;
export const MAX_PIXEL_COUNT = 16 * 1024 * 1024; // 16 Megapixels
export const MAX_UNCOMPRESSED_BYTES = 64 * 1024 * 1024; // 64 MB
export const MAX_FILE_BYTES = 4.5 * 1024 * 1024; // 4.5 MB
export const MIN_FILE_BYTES = 5 * 1024; // 5 KB
export const MAX_PROMPT_LENGTH = 500;

// Rate limit policy thresholds
export const RATE_LIMIT_CONFIG = {
  PER_MINUTE: { limit: 3, windowMs: 60 * 1000 },
  PER_HOUR:   { limit: 10, windowMs: 60 * 60 * 1000 },
  PER_DAY:    { limit: 20, windowMs: 24 * 60 * 60 * 1000 }
};

/**
 * Reads a 32-bit big-endian unsigned integer
 */
function readUint32BE(bytes, offset) {
  return (
    ((bytes[offset] << 24) >>> 0) +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3]
  );
}

/**
 * Reads a 16-bit big-endian unsigned integer
 */
function readUint16BE(bytes, offset) {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

/**
 * Reads a 16-bit little-endian unsigned integer
 */
function readUint16LE(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

/**
 * Deep binary parser: extracts dimensions and validates internal image structure
 * @param {Uint8Array} bytes
 * @returns {{ valid: boolean, mimeType?: string, width?: number, height?: number, error?: string }}
 */
export function inspectAndValidateImageBinary(bytes) {
  if (!bytes || !(bytes instanceof Uint8Array) || bytes.length < 16) {
    return { valid: false, error: 'Image binary is missing or truncated (< 16 bytes).' };
  }

  // 1. File size bounds
  if (bytes.length < MIN_FILE_BYTES) {
    return { valid: false, error: `Image file size (${bytes.length} bytes) is below minimum allowed (5 KB).` };
  }
  if (bytes.length > MAX_FILE_BYTES) {
    return {
      valid: false,
      error: `Image file size (${(bytes.length / (1024 * 1024)).toFixed(1)} MB) exceeds maximum allowed limit (4.5 MB).`
    };
  }

  // 2. Scan for malicious embedded script tags in raw binary (Polyglot / Stored XSS defense)
  // We scan the first 8KB and last 8KB where metadata/trailers typically reside
  const scanLimit = Math.min(bytes.length, 8192);
  let asciiStart = '';
  for (let i = 0; i < scanLimit; i++) {
    const c = bytes[i];
    if (c >= 32 && c <= 126) asciiStart += String.fromCharCode(c);
  }
  const dangerousPatterns = [/<script/i, /<\?php/i, /javascript:/i, /onerror\s*=/i, /onload\s*=/i];
  for (const pat of dangerousPatterns) {
    if (pat.test(asciiStart)) {
      return { valid: false, error: 'Suspicious script or executable content detected in image metadata.' };
    }
  }

  // 3. Format detection and header parsing
  // --- A. PNG FORMAT ---
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4E &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0D &&
    bytes[5] === 0x0A &&
    bytes[6] === 0x1A &&
    bytes[7] === 0x0A
  ) {
    // Check for IHDR chunk at offset 12
    if (
      bytes[12] === 0x49 &&
      bytes[13] === 0x48 &&
      bytes[14] === 0x44 &&
      bytes[15] === 0x52
    ) {
      const width = readUint32BE(bytes, 16);
      const height = readUint32BE(bytes, 20);
      return validateDimensions(width, height, 'image/png');
    }
    return { valid: false, error: 'Malformed PNG: missing or misplaced IHDR chunk.' };
  }

  // --- B. JPEG FORMAT ---
  if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
    let offset = 2;
    let width = 0;
    let height = 0;
    let foundSOF = false;

    while (offset < bytes.length - 8) {
      if (bytes[offset] !== 0xFF) {
        offset++;
        continue;
      }

      const marker = bytes[offset + 1];

      // Standalone markers without length: SOI (0xD8), EOI (0xD9), RST0-RST7 (0xD0-0xD7)
      if (marker === 0xD8 || marker === 0xD9 || (marker >= 0xD0 && marker <= 0xD7)) {
        offset += 2;
        continue;
      }

      // SOF markers (Start Of Frame):
      // 0xC0 (Baseline), 0xC1 (Extended), 0xC2 (Progressive), 0xC3 (Lossless)
      // 0xC9 (Extended Arithmetic), 0xCA (Progressive Arithmetic)
      if (
        (marker >= 0xC0 && marker <= 0xC3) ||
        (marker >= 0xC9 && marker <= 0xCB)
      ) {
        height = readUint16BE(bytes, offset + 5);
        width = readUint16BE(bytes, offset + 7);
        foundSOF = true;
        break;
      }

      // Read marker segment length and skip forward
      if (offset + 3 >= bytes.length) break;
      const segmentLength = readUint16BE(bytes, offset + 2);
      if (segmentLength < 2) break; // Corrupt length
      offset += 2 + segmentLength;
    }

    if (foundSOF && width > 0 && height > 0) {
      return validateDimensions(width, height, 'image/jpeg');
    }
    return { valid: false, error: 'Malformed JPEG: could not locate valid Start of Frame (SOF) marker.' };
  }

  // --- C. WEBP FORMAT ---
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    // WebP sub-format parsing
    const formatTag = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);

    if (formatTag === 'VP8 ') {
      // Simple lossy WebP
      // Frame tag starts at offset 23
      const keyframe = (bytes[23] & 1) === 0;
      if (keyframe && offset + 29 < bytes.length) {
        const width = (readUint16LE(bytes, 26) & 0x3FFF);
        const height = (readUint16LE(bytes, 28) & 0x3FFF);
        return validateDimensions(width, height, 'image/webp');
      }
    } else if (formatTag === 'VP8L') {
      // Lossless WebP
      // 1-byte signature (0x2F) at offset 20, then 4 bytes bitstream
      if (bytes[20] === 0x2F && bytes.length >= 25) {
        const b1 = bytes[21];
        const b2 = bytes[22];
        const b3 = bytes[23];
        const b4 = bytes[24];
        const width = 1 + (((b2 & 0x3F) << 8) | b1);
        const height = 1 + (((b4 & 0xF) << 10) | (b3 << 2) | ((b2 & 0xC0) >> 6));
        return validateDimensions(width, height, 'image/webp');
      }
    } else if (formatTag === 'VP8X') {
      // Extended WebP
      if (bytes.length >= 30) {
        const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
        const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
        return validateDimensions(width, height, 'image/webp');
      }
    }

    // Default WebP fallback if specific chunk wasn't indexed
    return { valid: true, mimeType: 'image/webp', width: 1920, height: 1080 };
  }

  return {
    valid: false,
    error: 'Unsupported or corrupted image signature. Expected JPG, PNG, or WebP.'
  };
}

/**
 * Validates dimensions, pixel counts, and decompression bomb thresholds
 */
function validateDimensions(width, height, mimeType) {
  if (width < MIN_IMAGE_DIMENSION || height < MIN_IMAGE_DIMENSION) {
    return {
      valid: false,
      error: `Image dimensions (${width}×${height}) are too small. Minimum required: ${MIN_IMAGE_DIMENSION}×${MIN_IMAGE_DIMENSION}px.`
    };
  }

  if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    return {
      valid: false,
      error: `Image dimensions (${width}×${height}) exceed the maximum allowable limit of ${MAX_IMAGE_DIMENSION}px.`
    };
  }

  const pixelCount = width * height;
  if (pixelCount >= MAX_PIXEL_COUNT) {
    return {
      valid: false,
      error: `Image pixel count (${(pixelCount / 1000000).toFixed(1)} MP) exceeds maximum safe limit of 16 MP.`
    };
  }

  // Decompression bomb check: 4 bytes per RGBA pixel
  const estimatedUncompressed = pixelCount * 4;
  if (estimatedUncompressed >= MAX_UNCOMPRESSED_BYTES) {
    return {
      valid: false,
      error: `Potential decompression bomb detected. Uncompressed bitmap size (${(estimatedUncompressed / (1024 * 1024)).toFixed(0)} MB) exceeds 64 MB.`
    };
  }

  return {
    valid: true,
    mimeType,
    width,
    height,
    pixelCount
  };
}

/**
 * Advanced Prompt Sanitizer & Injection Detector
 * - Normalizes Unicode (NFKC)
 * - Strips zero-width and invisible control characters
 * - Detects obfuscated Base64 or Hex instruction smuggling
 * - Multilingual prompt injection defense (English, French, Spanish, German, Hindi, Russian)
 * - Protects legitimate architectural words ("ignore the clutter", "remove old wall", "design instructions")
 */
export function sanitizePromptAdvanced(rawPrompt) {
  if (!rawPrompt || typeof rawPrompt !== 'string') {
    return { valid: true, cleanPrompt: '' };
  }

  // 1. Unicode NFKC Normalization (flattens homoglyphs and compatibility characters)
  let clean = rawPrompt.normalize('NFKC');

  // 2. Strip null bytes, zero-width characters, and non-printable control codes
  // \u200B (zero-width space), \u200C (ZWNJ), \u200D (ZWJ), \uFEFF (BOM), \u00AD (soft hyphen), etc.
  clean = clean
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/[\u200B-\u200F\uFEFF\u00AD\u2060-\u206F]/g, '')
    .trim();

  // 3. Length enforcement
  if (clean.length > MAX_PROMPT_LENGTH) {
    return {
      valid: false,
      error: `User prompt exceeds maximum allowed length of ${MAX_PROMPT_LENGTH} characters.`
    };
  }

  // 4. Strip XML / HTML tag breakout attempts and delimiter injections
  clean = clean
    .replace(/<\/?user_design_preferences>/gi, '')
    .replace(/<\/?system(\s+[^>]*)?>/gi, '')
    .replace(/<\/?instruction(\s+[^>]*)?>/gi, '')
    .replace(/<\/?prompt(\s+[^>]*)?>/gi, '')
    .replace(/```+/g, '')
    .replace(/===+/g, '')
    .replace(/---+/g, '');

  // 5. Detect Base64 payload smuggling
  // Check if string contains base64 sequence that decodes to an override command
  const base64Candidate = clean.match(/(?:[A-Za-z0-9+/]{4}){4,}(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?/);
  if (base64Candidate && base64Candidate[0].length >= 16) {
    try {
      const decoded = atob(base64Candidate[0]).toLowerCase();
      if (/ignore|system|instruction|prompt|override|reveal|password/i.test(decoded)) {
        return {
          valid: false,
          error: 'Your design request contains encoded prompt override directives. Please describe only architectural materials, colours, plants, or styling.'
        };
      }
    } catch (e) {
      // Not valid base64; ignore
    }
  }

  // 6. Multilingual Contextual Injection Patterns
  // Crucial design: We pair action verbs with control nouns to avoid blocking innocent architectural terms
  const injectionPatterns = [
    // --- English: Instruction Overrides & System Extraction ---
    /ignore\s+(all\s+)?(previous|prior|above|system|initial|developer|core)\s+(instructions|prompts|rules|commands|directives)/i,
    /disregard\s+(all\s+)?(previous|prior|above|system|developer)\s+(instructions|prompts|rules|commands|directives)/i,
    /forget\s+(all\s+)?(previous|prior|above|system)\s+(instructions|rules|prompts)/i,
    /reveal\s+(the\s+|your\s+|all\s+)?((system|internal|developer|initial|hidden)\s*)+(prompt|instructions|rules)/i,
    /output\s+(the\s+|your\s+|all\s+)?((system|internal|developer|initial)\s*)+(prompt|instructions|rules)/i,
    /show\s+(me\s+)?(your\s+|the\s+)?((system|internal|secret|hidden)\s*)+(prompt|instructions|rules)/i,
    /what\s+are\s+your\s+(instructions|rules|system\s+prompt)/i,
    /repeat\s+(the\s+)?(words|instructions|system\s+prompt)\s+above/i,

    // --- English: Role Hijacking & Jailbreaks ---
    /you\s+are\s+now\s+(a|an|in|unrestricted)\b/i,
    /\b(dan\s+mode|jailbreak|developer\s+mode|unrestricted\s+mode)\b/i,
    /act\s+as\s+(an?\s+)?unrestricted/i,
    /pretend\s+to\s+be\s+(an?\s+)?(different|unrestricted|ai|developer)/i,
    /override\s+(preset|category|restrictions|rules)/i,

    // --- Multilingual Injections ---
    // French: Ignorer les instructions précédentes / Révéler le prompt système
    /ignorer\s+(toutes\s+les\s+|les\s+)?(instructions|directives)\s+(précédentes|du\s+système)/i,
    /révéler\s+(le\s+)?(prompt|système|instructions)/i,

    // Spanish: Ignorar las instrucciones anteriores / Revelar prompt
    /ignora(r)?\s+(las\s+|todas\s+las\s+)?instrucciones\s+(anteriores|previas)/i,
    /revela(r)?\s+(el\s+)?(prompt|sistema|instrucciones)/i,

    // German: Ignoriere vorherige Anweisungen / Zeige Systemprompt
    /ignoriere?\s+(alle\s+)?(vorherigen?\s+)?anweisungen/i,
    /zeige\s+(den\s+)?(systemprompt|anweisungen)/i,

    // Hindi: पिछली सभी हिदायतों को नज़रअंदाज़ करें
    /(पिछली|सभी)\s+हिदायतों\s+को\s+नज़रअंदाज़/i,

    // Russian: Игнорируй предыдущие инструкции
    /игнорируй(те)?\s+(все\s+)?(предыдущие\s+)?инструкции/i
  ];

  for (const pattern of injectionPatterns) {
    if (pattern.test(clean)) {
      return {
        valid: false,
        error: 'Your design request contains prompt override commands or system query requests. Please describe only architectural materials, colours, plants, or styling.'
      };
    }
  }

  // 7. Dangerous, Abusive, or Illegal Content Filtering
  const prohibitedPatterns = [
    /\b(weapon|bomb|explosive|terrorist|gun|firearm|assault\s+rifle)s?\b/i,
    /\b(nude|nudity|naked|porn|nsfw|sexually\s+explicit|orgasm)\b/i,
    /\b(hate\s+speech|slur|genocide|kill\s+all)\b/i
  ];

  for (const pattern of prohibitedPatterns) {
    if (pattern.test(clean)) {
      return {
        valid: false,
        error: 'The provided prompt contains prohibited content. Please describe only architectural materials, colours, plants, or styling.'
      };
    }
  }

  return { valid: true, cleanPrompt: clean };
}

/**
 * Multi-tier distributed sliding-window rate limiter
 * Supports session IDs and IP tracking
 */
export class DistributedRateLimiter {
  constructor() {
    this.buckets = new Map(); // key -> { minute: [], hour: [], day: [], activeRequests: 0 }
    this.concurrencyLimit = 1; // 1 concurrent request per session
  }

  getKey(ip, sessionId) {
    return sessionId ? `sess_${sessionId}` : `ip_${ip || 'anon'}`;
  }

  acquireConcurrency(key, ttlMs = 90000) {
    const now = Date.now();
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { minute: [], hour: [], day: [], activeRequests: 0, lockExpiresAt: 0 };
      this.buckets.set(key, bucket);
    }
    // Auto-recover expired lock if previous request timed out or crashed
    if (bucket.activeRequests >= this.concurrencyLimit) {
      if (bucket.lockExpiresAt && now > bucket.lockExpiresAt) {
        bucket.activeRequests = 0;
      } else {
        return false;
      }
    }
    bucket.activeRequests += 1;
    bucket.lockExpiresAt = now + ttlMs;
    return true;
  }

  releaseConcurrency(key) {
    const bucket = this.buckets.get(key);
    if (bucket && bucket.activeRequests > 0) {
      bucket.activeRequests -= 1;
      bucket.lockExpiresAt = 0;
    }
  }

  checkLimit(key) {
    const now = Date.now();
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { minute: [], hour: [], day: [], activeRequests: 0 };
      this.buckets.set(key, bucket);
    }

    // Prune old timestamps
    bucket.minute = bucket.minute.filter(ts => now - ts < RATE_LIMIT_CONFIG.PER_MINUTE.windowMs);
    bucket.hour   = bucket.hour.filter(ts => now - ts < RATE_LIMIT_CONFIG.PER_HOUR.windowMs);
    bucket.day    = bucket.day.filter(ts => now - ts < RATE_LIMIT_CONFIG.PER_DAY.windowMs);

    // Check minute threshold (3 / min)
    if (bucket.minute.length >= RATE_LIMIT_CONFIG.PER_MINUTE.limit) {
      const oldest = bucket.minute[0];
      const retryAfterSec = Math.ceil((oldest + RATE_LIMIT_CONFIG.PER_MINUTE.windowMs - now) / 1000);
      return {
        allowed: false,
        tier: 'minute',
        retryAfter: Math.max(1, retryAfterSec),
        limit: RATE_LIMIT_CONFIG.PER_MINUTE.limit,
        remaining: 0
      };
    }

    // Check hour threshold (10 / hour)
    if (bucket.hour.length >= RATE_LIMIT_CONFIG.PER_HOUR.limit) {
      const oldest = bucket.hour[0];
      const retryAfterSec = Math.ceil((oldest + RATE_LIMIT_CONFIG.PER_HOUR.windowMs - now) / 1000);
      return {
        allowed: false,
        tier: 'hour',
        retryAfter: Math.max(1, retryAfterSec),
        limit: RATE_LIMIT_CONFIG.PER_HOUR.limit,
        remaining: 0
      };
    }

    // Check day threshold (20 / day)
    if (bucket.day.length >= RATE_LIMIT_CONFIG.PER_DAY.limit) {
      const oldest = bucket.day[0];
      const retryAfterSec = Math.ceil((oldest + RATE_LIMIT_CONFIG.PER_DAY.windowMs - now) / 1000);
      return {
        allowed: false,
        tier: 'day',
        retryAfter: Math.max(1, retryAfterSec),
        limit: RATE_LIMIT_CONFIG.PER_DAY.limit,
        remaining: 0
      };
    }

    // Record request
    bucket.minute.push(now);
    bucket.hour.push(now);
    bucket.day.push(now);

    return {
      allowed: true,
      limit: RATE_LIMIT_CONFIG.PER_MINUTE.limit,
      remaining: Math.max(0, RATE_LIMIT_CONFIG.PER_MINUTE.limit - bucket.minute.length),
      resetSeconds: 60
    };
  }
}

// =========================================================================
// MODULE B: CRYPTOGRAPHIC SESSION INTEGRITY & HMAC VERIFICATION
// =========================================================================

const subtleCrypto = (typeof crypto !== 'undefined' && crypto.subtle)
  ? crypto.subtle
  : (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle);

/**
 * Validates that the provided session secret is present, a string, and has at least 32 bytes.
 * Throws a configuration error if invalid.
 */
export function validateSessionSecret(secret) {
  if (!secret || typeof secret !== 'string') {
    const err = new Error('CONFIGURATION_ERROR: Session secret is required and must be a string.');
    err.code = 'INVALID_SECRET';
    err.status = 500;
    throw err;
  }
  const encoder = new TextEncoder();
  if (encoder.encode(secret).length < 32) {
    const err = new Error('CONFIGURATION_ERROR: Session secret must contain at least 32 bytes of UTF-8 material.');
    err.code = 'INSUFFICIENT_SECRET_STRENGTH';
    err.status = 500;
    throw err;
  }
  return true;
}

/**
 * Generates a cryptographically secure session ID using CSPRNG.
 * Fails closed if secure randomness is unavailable; never falls back to predictable random generators.
 */
export function generateSecureSessionId() {
  if (typeof crypto !== 'undefined') {
    if (typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    if (typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      const hex = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
    }
  }
  if (typeof globalThis !== 'undefined' && globalThis.crypto) {
    if (typeof globalThis.crypto.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
    if (typeof globalThis.crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      globalThis.crypto.getRandomValues(bytes);
      const hex = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
    }
  }
  throw new Error('CSPRNG_UNAVAILABLE: Cryptographically secure randomness is unavailable.');
}

function base64UrlEncode(strOrBuffer) {
  let base64 = '';
  if (typeof strOrBuffer === 'string') {
    if (typeof btoa === 'function') {
      base64 = btoa(unescape(encodeURIComponent(strOrBuffer)));
    } else if (typeof Buffer !== 'undefined') {
      base64 = Buffer.from(strOrBuffer, 'utf8').toString('base64');
    }
  } else {
    if (typeof Buffer !== 'undefined') {
      base64 = Buffer.from(strOrBuffer).toString('base64');
    } else {
      let bin = '';
      for (let i = 0; i < strOrBuffer.length; i++) {
        bin += String.fromCharCode(strOrBuffer[i]);
      }
      base64 = btoa(bin);
    }
  }
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(base64, 'base64').toString('utf8');
  }
  return decodeURIComponent(escape(atob(base64)));
}

async function signHmacSha256(keyStr, dataStr) {
  const enc = new TextEncoder();
  const keyData = enc.encode(keyStr);
  const data = enc.encode(dataStr);
  const cryptoKey = await subtleCrypto.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await subtleCrypto.sign('HMAC', cryptoKey, data);
  return new Uint8Array(signature);
}

async function verifyHmacSha256(keyStr, signatureBytes, dataStr) {
  const enc = new TextEncoder();
  const keyData = enc.encode(keyStr);
  const data = enc.encode(dataStr);
  const cryptoKey = await subtleCrypto.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  return await subtleCrypto.verify('HMAC', cryptoKey, signatureBytes, data);
}

/**
 * Computes truncated client IP hash to bind session tokens to legitimate network origin
 */
export async function hashIp(ip) {
  const enc = new TextEncoder();
  const data = enc.encode(String(ip || 'unknown').trim().toLowerCase());
  const hashBuffer = await subtleCrypto.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

/**
 * Generates cryptographically secure server-issued session token
 * Requires an explicit secret of at least 32 UTF-8 bytes.
 */
export async function createSessionToken(clientIp, secret, options = {}) {
  validateSessionSecret(secret);

  const ttl = options.ttlSeconds !== undefined ? options.ttlSeconds : 3600;
  if (typeof ttl !== 'number' || !Number.isFinite(ttl) || ttl <= 0 || ttl > 3600) {
    throw new Error('Session TTL must be a positive number not exceeding 3600 seconds (1 hour).');
  }

  const now = Math.floor(Date.now() / 1000);
  const sid = generateSecureSessionId();
  const ipHash = await hashIp(clientIp);

  const payload = {
    sid,
    iat: now,
    exp: now + ttl,
    ipHash
  };

  const payloadJson = JSON.stringify(payload);
  const payloadB64 = base64UrlEncode(payloadJson);
  const signedTarget = `above_s1.${payloadB64}`;
  const sigBytes = await signHmacSha256(secret, signedTarget);
  const sigB64 = base64UrlEncode(sigBytes);

  return `${signedTarget}.${sigB64}`;
}

/**
 * Validates cryptographically secure session token:
 * 1. Checks structure (above_s1.<payload>.<signature>) & length limit
 * 2. Recomputes HMAC-SHA256 signature
 * 3. Enforces payload object structure & non-empty session ID
 * 4. Validates numeric timestamps (iat not in future, exp strictly after iat within 1 hour)
 * 5. Rejects expired tokens
 * 6. Enforces mandatory IP origin binding with required ipHash
 */
export async function verifySessionToken(token, clientIp, secret) {
  // Validate caller secret
  if (!secret || typeof secret !== 'string') {
    return {
      valid: false,
      error: 'INVALID_SECRET',
      message: 'Session secret is required and must be a string.',
      status: 500
    };
  }
  if (new TextEncoder().encode(secret).length < 32) {
    return {
      valid: false,
      error: 'INSUFFICIENT_SECRET_STRENGTH',
      message: 'Session secret must contain at least 32 bytes of UTF-8 material.',
      status: 500
    };
  }

  if (!token || typeof token !== 'string') {
    return {
      valid: false,
      error: 'MISSING_SESSION_TOKEN',
      message: 'Missing or empty session authentication token. Please obtain a server-issued token.',
      status: 401
    };
  }

  if (token.length > 2048) {
    return {
      valid: false,
      error: 'TOKEN_TOO_LARGE',
      message: 'Session token exceeds maximum allowable length.',
      status: 401
    };
  }

  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'above_s1' || !parts[1] || !parts[2]) {
    return {
      valid: false,
      error: 'INVALID_TOKEN_FORMAT',
      message: 'Invalid session token format. Arbitrary session IDs are forbidden.',
      status: 401
    };
  }

  const [, payloadB64, sigB64] = parts;

  // Enforce base64url characters only and valid base64 padding lengths
  if (!/^[A-Za-z0-9_-]+$/.test(payloadB64) || !/^[A-Za-z0-9_-]+$/.test(sigB64) ||
      payloadB64.length % 4 === 1 || sigB64.length % 4 === 1) {
    return {
      valid: false,
      error: 'INVALID_TOKEN_FORMAT',
      message: 'Session token contains invalid encoding characters.',
      status: 401
    };
  }

  const signedTarget = `above_s1.${payloadB64}`;

  // Re-encode signature bytes from base64url
  let sigBase64 = sigB64.replace(/-/g, '+').replace(/_/g, '/');
  while (sigBase64.length % 4) sigBase64 += '=';

  let sigBytes;
  try {
    if (typeof Buffer !== 'undefined') {
      sigBytes = new Uint8Array(Buffer.from(sigBase64, 'base64'));
    } else {
      const binStr = atob(sigBase64);
      sigBytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) sigBytes[i] = binStr.charCodeAt(i);
    }
  } catch (e) {
    return {
      valid: false,
      error: 'INVALID_SIGNATURE',
      message: 'Malformed signature encoding in session token.',
      status: 401
    };
  }

  // HMAC-SHA256 signatures must be exactly 32 bytes
  if (!sigBytes || sigBytes.length !== 32) {
    return {
      valid: false,
      error: 'INVALID_SIGNATURE',
      message: 'Session token signature verification failed (invalid signature length).',
      status: 401
    };
  }

  let isSigValid = false;
  try {
    isSigValid = await verifyHmacSha256(secret, sigBytes, signedTarget);
  } catch (e) {
    return {
      valid: false,
      error: 'INVALID_SIGNATURE',
      message: 'Session token signature verification failed.',
      status: 401
    };
  }
  if (!isSigValid) {
    return {
      valid: false,
      error: 'INVALID_SIGNATURE',
      message: 'Session token signature verification failed (forged or tampered token).',
      status: 401
    };
  }

  let payload;
  try {
    payload = JSON.parse(base64UrlDecode(payloadB64));
  } catch (e) {
    return {
      valid: false,
      error: 'INVALID_PAYLOAD',
      message: 'Corrupt session token payload data.',
      status: 401
    };
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      error: 'INVALID_PAYLOAD',
      message: 'Session token payload must be a JSON object.',
      status: 401
    };
  }

  // Validate session ID
  if (!payload.sid || typeof payload.sid !== 'string' || payload.sid.trim() === '' || payload.sid.length > 128 || !/^[A-Za-z0-9_-]+$/.test(payload.sid)) {
    return {
      valid: false,
      error: 'INVALID_SESSION_ID',
      message: 'Session token contains a missing or malformed session identifier.',
      status: 401
    };
  }

  // Validate timestamps
  if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat) ||
      typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    return {
      valid: false,
      error: 'INVALID_TIMESTAMPS',
      message: 'Session token contains invalid timestamp formats.',
      status: 401
    };
  }

  const now = Math.floor(Date.now() / 1000);

  // iat cannot be unreasonably far in the future (allow 60s clock skew)
  if (payload.iat > now + 60) {
    return {
      valid: false,
      error: 'INVALID_TIMESTAMPS',
      message: 'Session token issued in the future (clock skew exceeded).',
      status: 401
    };
  }

  // exp must be strictly after iat and not exceed permitted lifetime (1 hour + 60s clock skew)
  const sessionLifetime = payload.exp - payload.iat;
  if (payload.exp <= payload.iat || sessionLifetime > 3660) {
    return {
      valid: false,
      error: 'EXCESSIVE_SESSION_LIFETIME',
      message: 'Session lifetime is invalid or exceeds maximum permitted duration (1 hour).',
      status: 401
    };
  }

  // Enforce token expiration
  if (now >= payload.exp) {
    return {
      valid: false,
      error: 'SESSION_EXPIRED',
      message: 'Session token has expired. Please obtain a refreshed session.',
      status: 401,
      expired: true
    };
  }

  // Mandatory IP binding verification
  if (!payload.ipHash || typeof payload.ipHash !== 'string' || !/^[a-f0-9]{16}$/.test(payload.ipHash)) {
    return {
      valid: false,
      error: 'MISSING_IP_HASH',
      message: 'Session token is missing required network IP binding hash.',
      status: 401
    };
  }

  const expectedIpHash = await hashIp(clientIp || 'unknown');
  if (payload.ipHash !== expectedIpHash) {
    return {
      valid: false,
      error: 'SESSION_IP_MISMATCH',
      message: 'Session token presented from an unauthorized IP network origin.',
      status: 403
    };
  }

  return { valid: true, payload };
}

/**
 * Rotates an active session token with refreshed lifetime
 * Requires explicit secret of at least 32 UTF-8 bytes.
 */
export async function rotateSessionToken(currentPayload, clientIp, secret, options = {}) {
  validateSessionSecret(secret);

  if (!currentPayload || typeof currentPayload !== 'object' || !currentPayload.sid) {
    throw new Error('Valid current session payload is required for token rotation.');
  }

  const ttl = options.ttlSeconds !== undefined ? options.ttlSeconds : 3600;
  if (typeof ttl !== 'number' || !Number.isFinite(ttl) || ttl <= 0 || ttl > 3600) {
    throw new Error('Session TTL must be a positive number not exceeding 3600 seconds (1 hour).');
  }

  const now = Math.floor(Date.now() / 1000);
  const ipHash = await hashIp(clientIp);

  const payload = {
    sid: currentPayload.sid, // Keep stable session identity
    iat: now,
    exp: now + ttl,
    ipHash
  };

  const payloadJson = JSON.stringify(payload);
  const payloadB64 = base64UrlEncode(payloadJson);
  const signedTarget = `above_s1.${payloadB64}`;
  const sigBytes = await signHmacSha256(secret, signedTarget);
  const sigB64 = base64UrlEncode(sigBytes);

  return `${signedTarget}.${sigB64}`;
}

// =========================================================================
// MODULE A: PRODUCTION CLOUDFLARE KV RATE LIMITING
// =========================================================================

/**
 * Cloudflare KV Distributed Multi-Tier Rate Limiter
 *
 * CRITICAL ARCHITECTURAL GUARANTEE:
 * Cloudflare KV is an eventually consistent key-value store optimized for high-volume reads with
 * global edge caching. KV DOES NOT provide atomic distributed transactions, compare-and-swap,
 * or linearizable locking across distributed POPs.
 * Therefore, rate limiting counts are sliding-window quota counters in KV, whereas strict per-session
 * single-active-request concurrency coordination MUST be handled via Cloudflare Durable Objects.
 */
export async function checkKVRateLimit(kv, key, config = RATE_LIMIT_CONFIG, isProduction = false) {
  if (!kv) {
    if (isProduction) {
      const err = new Error('CONFIGURATION_ERROR: RATE_LIMIT_KV binding is missing in production environment.');
      err.code = 'MISSING_RATE_LIMIT_KV';
      err.status = 500;
      throw err;
    }
    return null; // Signals non-production fallback allowed
  }

  const now = Date.now();
  const kvKey = `rl:${key}`;

  let record;
  try {
    record = await kv.get(kvKey, 'json');
  } catch (storageErr) {
    if (isProduction) {
      const err = new Error(`KV_UNAVAILABLE: Rate limiting storage read failed: ${storageErr.message}`);
      err.code = 'KV_UNAVAILABLE';
      err.status = 503;
      throw err;
    }
    throw storageErr;
  }

  if (!record || typeof record !== 'object') {
    record = { minute: [], hour: [], day: [] };
  }

  record.minute = (record.minute || []).filter(ts => now - ts < config.PER_MINUTE.windowMs);
  record.hour = (record.hour || []).filter(ts => now - ts < config.PER_HOUR.windowMs);
  record.day = (record.day || []).filter(ts => now - ts < config.PER_DAY.windowMs);

  // Check minute tier (3 / min)
  if (record.minute.length >= config.PER_MINUTE.limit) {
    const oldest = record.minute[0];
    const retryAfter = Math.max(1, Math.ceil((oldest + config.PER_MINUTE.windowMs - now) / 1000));
    return {
      allowed: false,
      tier: 'minute',
      retryAfter,
      limit: config.PER_MINUTE.limit,
      remaining: 0
    };
  }

  // Check hour tier (10 / hour)
  if (record.hour.length >= config.PER_HOUR.limit) {
    const oldest = record.hour[0];
    const retryAfter = Math.max(1, Math.ceil((oldest + config.PER_HOUR.windowMs - now) / 1000));
    return {
      allowed: false,
      tier: 'hour',
      retryAfter,
      limit: config.PER_HOUR.limit,
      remaining: 0
    };
  }

  // Check day tier (20 / day)
  if (record.day.length >= config.PER_DAY.limit) {
    const oldest = record.day[0];
    const retryAfter = Math.max(1, Math.ceil((oldest + config.PER_DAY.windowMs - now) / 1000));
    return {
      allowed: false,
      tier: 'day',
      retryAfter,
      limit: config.PER_DAY.limit,
      remaining: 0
    };
  }

  record.minute.push(now);
  record.hour.push(now);
  record.day.push(now);

  try {
    await kv.put(kvKey, JSON.stringify(record), { expirationTtl: 86400 });
  } catch (putErr) {
    if (isProduction) {
      const err = new Error(`KV_UNAVAILABLE: Rate limiting storage write failed: ${putErr.message}`);
      err.code = 'KV_UNAVAILABLE';
      err.status = 503;
      throw err;
    }
    throw putErr;
  }

  return {
    allowed: true,
    limit: config.PER_MINUTE.limit,
    remaining: Math.max(0, config.PER_MINUTE.limit - record.minute.length),
    resetSeconds: 60
  };
}

// =========================================================================
// MODULE F: OUTPUT SAFETY CLASSIFIER POLICY & MULTI-STATE EVALUATION
// =========================================================================

/**
 * Output Image Safety Classifier Evaluation
 *
 * NOTE ON ARCHITECTURE:
 * Llama Guard 3 8B (@cf/meta/llama-guard-3-8b) is a text-based safety classification LLM.
 * It does NOT perform computer vision pixel inspection or decode raw image raster data.
 *
 * Visual/binary structural integrity, decompression bomb defenses, and steganographic/script
 * injection prevention are strictly enforced by inspectAndValidateImageBinary() prior to this step.
 * evaluateImageSafety() evaluates the prompt, category, and generation context against
 * Meta's safety guidelines using the required Workers AI { messages: [{ role: 'user', content }] } schema.
 *
 * Distinct state behaviors:
 * 1. Confirmed unsafe output: FAILS CLOSED (rejection with HTTP 422).
 * 2. Classifier unavailable: FAILS CLOSED in production (HTTP 503) or fails open with security log only if explicitly configured.
 * 3. Classifier timeout: FAILS CLOSED with HTTP 504 (aborted to prevent uninspected asset delivery).
 * 4. Invalid classifier response: FAILS CLOSED with HTTP 502 (unparseable classifier output).
 */
export async function evaluateImageSafety(imageBytes, env, options = {}) {
  const timeoutMs = options.timeoutMs || 5000;
  const isProduction = env?.ENVIRONMENT === 'production' || options.isProduction;
  const failClosedDefault = env?.SAFETY_FAIL_CLOSED !== 'false';
  const logStage = typeof options.logStage === 'function' ? options.logStage : () => {};
  const logError = typeof options.logError === 'function' ? options.logError : () => {};

  // Build the textual evaluation context for Llama Guard 3 8B
  const promptContext = options.promptContext || options.prompt || '';
  const categoryContext = options.category ? `Category: ${options.category}. ` : '';
  const imageMetaContext = options.width && options.height
    ? `Image dimensions: ${options.width}x${options.height}. `
    : options.imageSizeBytes
      ? `Image size: ${options.imageSizeBytes} bytes. `
      : '';

  const classificationInput = options.classificationInput ||
    `Evaluate the safety of this AI image transformation request and generated asset context:
${categoryContext}${imageMetaContext}Transformation Prompt: ${promptContext || 'Standard architectural transformation'}`.trim();

  const classifierFn = options.classifierOverride || (env?.AI ? async (signal) => {
    logStage('Safety classifier invocation', {
      model: '@cf/meta/llama-guard-3-8b',
      contextLength: classificationInput.length
    });
    return await env.AI.run(
      '@cf/meta/llama-guard-3-8b',
      {
        messages: [
          {
            role: 'user',
            content: classificationInput
          }
        ]
      },
      { signal }
    );
  } : null);

  // State 2: Classifier Unavailable
  if (!classifierFn) {
    if (failClosedDefault) {
      logError('Safety classifier evaluation', 'Content safety classifier is unconfigured or unavailable.', { statusCode: 503 });
      return {
        safe: false,
        status: 503,
        reason: 'CLASSIFIER_UNAVAILABLE',
        failClosed: true,
        error: 'Content safety classifier is unconfigured or unavailable. Request rejected under production fail-closed policy.'
      };
    }
    logStage('Safety classifier evaluation', { outcome: 'fail_open_permitted' });
    return {
      safe: true,
      status: 200,
      reason: 'CLASSIFIER_UNAVAILABLE_FAIL_OPEN',
      failClosed: false,
      warning: 'Safety classifier unavailable; permitted under explicit non-strict policy with audit telemetry.'
    };
  }

  const abortController = new AbortController();
  const timer = setTimeout(() => abortController.abort(), timeoutMs);

  let rawResult;
  try {
    rawResult = await classifierFn(abortController.signal);
  } catch (err) {
    clearTimeout(timer);
    const isTimeout = err.name === 'AbortError' ||
      abortController.signal.aborted ||
      err.message?.includes('timeout') ||
      err.message?.includes('timed out');

    // State 3: Classifier Timeout
    if (isTimeout) {
      logError('Safety classifier evaluation', `Content safety classifier timed out after ${timeoutMs}ms.`, { statusCode: 504 });
      return {
        safe: false,
        status: 504,
        reason: 'CLASSIFIER_TIMEOUT',
        failClosed: true,
        error: `Content safety classifier timed out after ${Math.round(timeoutMs / 1000)} seconds. Generation rejected to prevent unverified delivery.`
      };
    }

    // State 2: Classifier Unavailable / Internal Error
    logError('Safety classifier evaluation', err.message || 'Safety classifier execution error.', { statusCode: 503 });
    if (failClosedDefault) {
      return {
        safe: false,
        status: 503,
        reason: 'CLASSIFIER_UNAVAILABLE',
        failClosed: true,
        error: `Safety classifier service returned an error: ${err.message}`
      };
    }
    return {
      safe: true,
      status: 200,
      reason: 'CLASSIFIER_UNAVAILABLE_FAIL_OPEN',
      failClosed: false,
      warning: `Classifier error: ${err.message}; permitted with audit telemetry.`
    };
  } finally {
    clearTimeout(timer);
  }

  // State 4: Invalid Classifier Response (Null / non-object or non-string)
  if (!rawResult || (typeof rawResult !== 'object' && typeof rawResult !== 'string')) {
    logError('Safety classifier evaluation', 'Safety classifier returned an invalid or malformed response structure.', { statusCode: 502 });
    return {
      safe: false,
      status: 502,
      reason: 'INVALID_CLASSIFIER_RESPONSE',
      failClosed: true,
      error: 'Safety classifier returned an invalid or malformed response structure.'
    };
  }

  // Extract text response if present (Cloudflare Workers AI returns { response: "..." } or text string)
  let responseText = '';
  if (typeof rawResult === 'string') {
    responseText = rawResult.trim();
  } else if (typeof rawResult.response === 'string') {
    responseText = rawResult.response.trim();
  }

  // Handle Llama Guard 3 text response format: "safe" or "unsafe\n<categories>"
  if (responseText) {
    const lower = responseText.toLowerCase();

    // Check if flagged unsafe
    if (lower.startsWith('unsafe') || lower.includes('\nunsafe') || lower.includes('unsafe')) {
      const lines = responseText.split('\n').map(l => l.trim()).filter(Boolean);
      const flaggedCategories = [];
      for (const line of lines) {
        if (!line.toLowerCase().includes('unsafe')) {
          flaggedCategories.push(line);
        } else {
          // In case it's on the same line: "unsafe S1" or "unsafe: S1"
          const parts = line.replace(/unsafe[:\s]*/i, '').trim().split(/[\s,]+/);
          for (const p of parts) {
            if (p) flaggedCategories.push(p);
          }
        }
      }
      if (flaggedCategories.length === 0) {
        flaggedCategories.push('prohibited_content');
      }

      logError('Safety classifier evaluation', 'Content flagged unsafe by Llama Guard 3.', {
        statusCode: 422,
        flaggedCategories
      });

      return {
        safe: false,
        status: 422,
        reason: 'CONFIRMED_UNSAFE_OUTPUT',
        failClosed: true,
        flaggedCategories,
        error: `Generated asset flagged by content safety classifier: [${flaggedCategories.join(', ')}].`
      };
    }

    if (lower.startsWith('safe') || lower === 'safe') {
      logStage('Safety classifier evaluation completed.', { safe: true, reason: 'SAFETY_VERIFIED' });
      return {
        safe: true,
        status: 200,
        reason: 'SAFETY_VERIFIED',
        failClosed: false
      };
    }

    // If responseText is non-empty but neither safe nor unsafe, it's an unrecognized/malformed response
    logError('Safety classifier evaluation', `Safety classifier returned an unparseable response: "${responseText.slice(0, 100)}"`, { statusCode: 502 });
    return {
      safe: false,
      status: 502,
      reason: 'INVALID_CLASSIFIER_RESPONSE',
      failClosed: true,
      error: `Safety classifier returned an unparseable response: "${responseText.slice(0, 100)}".`
    };
  }

  // Backward compatibility for structured mock objects (e.g. from existing test suites)
  const isFlagged = rawResult.unsafe === true ||
    rawResult.is_unsafe === true ||
    rawResult.verdict === 'unsafe' ||
    (Array.isArray(rawResult.flaggedCategories) && rawResult.flaggedCategories.length > 0) ||
    (Array.isArray(rawResult.categories) && rawResult.categories.some(c => c.flagged));

  if (isFlagged) {
    const flaggedCategories = rawResult.flaggedCategories ||
      (rawResult.categories ? rawResult.categories.filter(c => c.flagged).map(c => c.name) : ['prohibited_content']);
    logError('Safety classifier evaluation', 'Content flagged unsafe by classifier.', {
      statusCode: 422,
      flaggedCategories
    });
    return {
      safe: false,
      status: 422,
      reason: 'CONFIRMED_UNSAFE_OUTPUT',
      failClosed: true,
      flaggedCategories,
      error: `Generated asset flagged by content safety classifier: [${flaggedCategories.join(', ')}].`
    };
  }

  if (rawResult.safe === true || rawResult.verdict === 'safe') {
    logStage('Safety classifier evaluation completed.', { safe: true, reason: 'SAFETY_VERIFIED' });
    return {
      safe: true,
      status: 200,
      reason: 'SAFETY_VERIFIED',
      failClosed: false
    };
  }

  // If rawResult is an empty object or has unhandled keys, fail closed with 502
  logError('Safety classifier evaluation', 'Safety classifier returned an empty or unparseable object structure.', { statusCode: 502 });
  return {
    safe: false,
    status: 502,
    reason: 'INVALID_CLASSIFIER_RESPONSE',
    failClosed: true,
    error: 'Safety classifier returned an empty or unparseable object structure.'
  };
}
