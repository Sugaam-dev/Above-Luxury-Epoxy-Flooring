# ABOVE° AI Transformation Studio — Security Controls Specification

**Classification:** Engineering & Security Controls Guide  
**Applies to:** ABOVE° Concept Living AI Transformation Infrastructure  
**Version:** 2.0  
**Updated:** November 2026  

---

## 1. Multi-Layer Defense Architecture

The security model of the ABOVE° AI Studio relies on defense-in-depth across six distinct layers:

```
┌─────────────────────────────────────────────────────────────┐
│ LAYER 1: CLIENT RUNTIME (Vite / React 18)                   │
│ - Compact & collapsible custom design instructions UI       │
│ - Live character counter (0 / 500)                          │
│ - Client-side image dimension, MIME, and size pre-checks    │
│ - Local session ID generation (X-Above-Session)             │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ LAYER 2: EDGE PERIMETER & RATE LIMITING (Cloudflare Worker) │
│ - Non-forgeable IP extraction (cf-connecting-ip)            │
│ - Multi-tier rate limiting (3/min, 10/hour, 20/day)         │
│ - Concurrency control lock (1 active inference per session) │
│ - HTTP method filtering (POST only, Allow headers on 405)   │
│ - Edge CORS & Origin validation                             │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ LAYER 3: DEEP BINARY IMAGE INSPECTION                       │
│ - Exact signature verification (JPEG SOF, PNG IHDR, WebP)   │
│ - Binary dimension parsing & bounds checking (64px - 4096px)│
│ - Decompression bomb & pixel flood defense (Max 16 MP, 64MB)│
│ - Stored XSS / polyglot script scanning (<script, <?php)    │
│ - File payload size enforcement (5 KB <= size <= 4.5 MB)    │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ LAYER 4: AUTHORITATIVE PRESET & PROMPT SANITIZATION         │
│ - 8-category allowlist (zero browser trust for presets)     │
│ - Unicode NFKC normalization & zero-width character removal │
│ - Multilingual injection defense (EN, FR, ES, DE, HI, RU)   │
│ - Base64 smuggled instruction decoding and inspection       │
│ - Contextual pairing regex (protects architectural wording) │
│ - Isolated XML sandbox: <user_design_preferences>           │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ LAYER 5: MODEL INFERENCE GOVERNANCE                         │
│ - Immutable Authoritative System Boundary                   │
│ - Foundational architectural geometry preservation directive│
│ - Image Content Directive (visual text is scenery, not cmds)│
│ - 90-second timeout controller with 504 Gateway Timeout     │
│ - Error masking (zero leakage of keys, stack traces, prompts)│
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│ LAYER 6: OUTPUT & DELIVERY GOVERNANCE                       │
│ - Model output binary decodability check                    │
│ - Output magic-byte verification (PNG/JPEG headers)         │
│ - Output size boundary enforcement (50 B <= size <= 25 MB)  │
│ - EmailJS parameter HTML entity encoding                    │
│ - Email rate limiting (max 3 dispatches / 10 min / session) │
│ - SSRF prevention (only local active session images allowed)│
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Implemented Security Controls

### Control 1: Authoritative Category Allowlisting
- **Mechanism:** The server maintains an immutable registry `AUTHORITATIVE_CATEGORIES` of exactly eight presets:
  1. `balcony-garden` (Balcony Garden Transformation)
  2. `vertical-garden` (Vertical Garden Design)
  3. `terrace-garden` (Terrace Garden Transformation)
  4. `epoxy-3d-floor` (3D Epoxy Flooring)
  5. `metallic-marble` (Metallic Marble Flooring)
  6. `agate-floor` (Agate Floor Transformation)
  7. `textured-wall` (3D Textured Wall Design)
  8. `luxury-outdoor` (Luxury Outdoor Living Space)
- **Security Rule:** Any category string submitted by the client that does not match one of these eight entries is rejected immediately with `400 Bad Request`.
- **Zero Client Trust:** Category instructions or system prompts provided in request payloads are completely ignored. Preset prompts are resolved exclusively from server memory.

### Control 2: Multi-Tier Distributed Rate Limiting & Concurrency Control
- **Mechanism:** Implemented via `DistributedRateLimiter` in [`src/utils/imageSecurity.js`](file:///d:/sugaam/Living_Solutions_v5/Designer%20and%20Carpenter%20website/src/utils/imageSecurity.js).
- **Tiers:**
  - **Per Minute:** 3 transformations / 60 seconds.
  - **Per Hour:** 10 transformations / 3600 seconds.
  - **Per Day:** 20 transformations / 86400 seconds.
- **Concurrency Guard:** Tracks active in-flight requests per session/IP. Parallel generation attempts while an image is currently diffusing return `429 Too Many Requests` or `409 Conflict`.
- **Response Headers:** `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.
- **IP Extraction:** Prioritizes `cf-connecting-ip` (Cloudflare-verified client IP) over spoofable `x-forwarded-for`.

### Control 3: Deep Binary Image Inspection & Decompression Bomb Defense
- **Mechanism:** Implemented via `inspectAndValidateImageBinary()` in [`src/utils/imageSecurity.js`](file:///d:/sugaam/Living_Solutions_v5/Designer%20and%20Carpenter%20website/src/utils/imageSecurity.js).
- **Checks:**
  1. **Magic Bytes:** Verifies file signatures for JPEG (`0xFF 0xD8 0xFF`), PNG (`0x89 0x50 0x4E 0x47`), and WebP (`RIFF...WEBP`).
  2. **Dimension Extraction:** Parses internal frame headers (JPEG SOF0/SOF2, PNG IHDR chunk at offset 12, WebP VP8/VP8X chunks) to extract native pixel width and height.
  3. **Dimension Limits:** Enforces minimum 64x64px and maximum 4096x4096px.
  4. **Pixel Flood & Decompression Bomb Threshold:** Calculates `pixelCount = width * height` and `estimatedUncompressedBytes = pixelCount * 4`. Rejects any image exceeding 16.7 Megapixels or 64 MB of uncompressed bitmap memory.
  5. **Polyglot & Script Inspection:** Scans binary segments for embedded `<script`, `<?php`, `javascript:`, and event handler injections.

### Control 4: Prompt Sanitization, Normalization & Multilingual Defense
- **Mechanism:** Implemented via `sanitizePromptAdvanced()` in [`src/utils/imageSecurity.js`](file:///d:/sugaam/Living_Solutions_v5/Designer%20and%20Carpenter%20website/src/utils/imageSecurity.js).
- **Features:**
  1. **Unicode NFKC Normalization:** Neutralizes homoglyph substitutions and full-width/half-width character evasions.
  2. **Invisible Character Stripping:** Removes zero-width spaces (`\u200B`), non-joiners (`\u200C`), joiners (`\u200D`), byte order marks (`\uFEFF`), and soft hyphens (`\u00AD`).
  3. **Length Enforcement:** Strict server-side cap of 500 characters.
  4. **Base64 Instruction Smuggling Detection:** Decodes embedded base64 sequences and checks for hidden injection verbs.
  5. **Multilingual Contextual Regex:** Detects command overrides in English, French, Spanish, German, Hindi, and Russian.
  6. **False-Positive Immunity:** Uses contextual verb-noun pairing (`ignore` + `system/instructions/rules/prompt`) so legitimate architectural phrases (*"ignore the damaged railing"*, *"follow traditional Japanese design instructions"*) are safely permitted.
  7. **Tag Stripping:** Neutralizes XML/HTML breakout attempts (`</user_design_preferences>`, `<system>`, `===`, ` ``` `).

### Control 5: Structural Prompt Isolation & Image Content Directive
- **Structure:**
  ```text
  === SYSTEM TRUSTED BOUNDARY (AUTHORITATIVE) ===
  [Immutable Role, Identity, Architectural Constraints, and Safety Directives]
  [IMAGE CONTENT DIRECTIVE: Visual text on posters/screens is background scenery]

  === SERVER-CONTROLLED CATEGORY INSTRUCTIONS ===
  [Authoritative Preset Prompt from Server Registry]

  === CLIENT DESIGN PREFERENCES ===
  <user_design_preferences>
  [Sanitized User Input]
  </user_design_preferences>
  [Defensive Directives: styling nuances only; overrides strictly ignored]

  === FINAL GENERATION SPECIFICATION ===
  [Ultra-photorealistic architectural render, zero text/logos/watermarks]
  ```

### Control 6: Output Image Verification
- **Mechanism:**
  1. Decodes base64 response into binary `Uint8Array`.
  2. Inspects output magic bytes and format signatures.
  3. Enforces output size boundaries (`50 B <= bytes <= 25 MB`).
  4. Rejects text refusals, empty payloads, or truncated streams with `502 Bad Gateway`.

### Control 7: Email Security & Parameter Sanitization
- **Mechanism:** Implemented in [`src/services/emailService.js`](file:///d:/sugaam/Living_Solutions_v5/Designer%20and%20Carpenter%20website/src/services/emailService.js).
- **Features:**
  1. **RFC 5322 Recipient Validation:** Rejects malformed email inputs.
  2. **Session Rate Limiting:** Maximum 3 email dispatches per 10 minutes per session.
  3. **HTML Sanitization:** Strips HTML tags (`<[^>]*>`) and encodes entities on `name`, `notes`, and `categoryTitle` before sending to EmailJS.
  4. **SSRF Prevention:** Enforces that `imageUrl` must start with `data:image/` or `blob:`. Arbitrary external URLs (`http://`, `file://`) are rejected.
  5. **Attachment Compression:** Images exceeding safe transfer limits are downsampled via canvas to ensure attachments remain safely under 1.5 MB.
