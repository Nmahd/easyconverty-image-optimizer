# PLAN — EasyConverty Image Optimizer (`easyconverty-image-optimizer`)

## 1. Plugin Identity
- **Plugin Name:** EasyConverty Image Optimizer
- **Slug / Text Domain:** `easyconverty-image-optimizer`
- **Prefix (functions, classes, options, hooks, handles, meta):** `ecio_` / `ECIO_`
- **Version:** `1.0.0`
- **Requires at least:** WordPress `6.4`
- **Tested up to:** WordPress `7.2`
- **Requires PHP:** `7.4`
- **License:** `GPL-2.0-or-later`
- **WordPress.org Contributor:** `nmahd`
- **Public Source Repository:** `https://github.com/nmahd/easyconverty-image-optimizer`

## 2. Core Features (100% Local, Zero External APIs)
1. **Optimize on Upload (Media Library / Plupload):**
   - Intercepts JPG/PNG files in the browser before upload when enabled.
   - Optional max-width resize (preserves aspect ratio, never upscales).
   - Converts to **WebP** (native HTML5 Canvas API), **AVIF** (locally bundled `@jsquash/avif` single-threaded WASM), or keeps original format (JPG/PNG) with compression/metadata stripping.
   - Quality slider (`10`–`100`, default `82`).
2. **Metadata Stripper (Honest Scope):**
   - Pure JS binary segment parser/stripper running in browser memory:
     - **JPEG:** Strips APP1 (`EXIF` / `XMP`), APP2/APP11 (`JUMBF` / `C2PA` manifests), and `COM` comment markers while preserving SOF/DQT/DHT/SOS image data and ICC color profiles (`APP2` `ICC_PROFILE`).
     - **PNG:** Strips `eXIf`, `tEXt`, `iTXt`, `zTXt`, and `caBX` (C2PA) chunks while preserving `IHDR`, `PLTE`, `tRNS`, `iCCP`, `sRGB`, `gAMA`, `IDAT`, and `IEND`.
     - **Canvas re-encoding (WebP/AVIF):** Naturally drops source EXIF/XMP/C2PA blocks during pixel decode/re-encode.
   - Documentation explicitly states what segments are stripped without claiming "removes all AI tags" or "guarantees anonymity".
3. **Browser-Side Bulk Optimizer:**
   - Dedicated tab under **Media → Image Optimizer** (or **Settings → Image Optimizer**).
   - Fetches unoptimized JPG/PNG attachments in small batches (`5` per page) via authenticated REST API (`/ecio/v1/attachments`).
   - Downloads each image from the local site's own Media Library URL, optimizes in browser RAM, and uploads the result back through `/ecio/v1/optimize` using WordPress upload APIs (`wp_handle_upload`, `wp_insert_attachment`, `wp_generate_attachment_metadata`).
   - Supports Pause/Resume, per-file byte savings, and 4 UI states (`Idle`, `Loading`, `Success`, `Error + Retry`).
4. **Settings & Static "More Free Tools" Tab:**
   - Clean tabbed admin page under `Settings` (with Media Library quick link).
   - One static "More Free Tools" tab with plain links to easyconverty.com (no popups, no nags, no dashboard banners, no front-end credits).

## 3. File Map
- `easyconverty-image-optimizer.php` — Plugin header, `ABSPATH` guard, constants, bootstrap.
- `uninstall.php` — Deletes `ecio_settings` option and `_ecio_*` post meta on uninstall.
- `includes/class-ecio-plugin.php` — Main orchestrator, activation/deactivation hooks, multisite-safe defaults.
- `includes/class-ecio-settings.php` — WordPress Settings API registration and strict sanitization.
- `includes/class-ecio-media.php` — Media Library optimization stats column & AVIF/WebP upload MIME support.
- `includes/class-ecio-rest.php` — Authenticated REST endpoints (`/ecio/v1/attachments`, `/ecio/v1/optimize`) with capability checks (`upload_files`, `edit_post`), MIME verification, and WP upload APIs.
- `admin/class-ecio-admin.php` — Admin menu, conditional asset enqueuing (`$hook_suffix`), settings page controller.
- `admin/views/settings-page.php` — Escaped admin template (Settings, Bulk Optimizer, More Free Tools tabs).
- `src/lib/metadata-stripper.js` — Pure JS JPEG/PNG metadata segment stripper.
- `src/lib/avif-encoder.js` — Local single-threaded `@jsquash/avif` WASM wrapper.
- `src/lib/image-processor.js` — Resize, Canvas WebP/JPG/PNG encode, AVIF encode, safe `URL.revokeObjectURL()`.
- `src/upload-interceptor.js` — Plupload pre-upload hook on Media Library upload screens.
- `src/bulk-optimizer.js` — Small-batch browser-side bulk optimizer controller.
- `assets/css/ecio-admin.css` — Local WP-native admin styles.
- `assets/js/ecio-upload.js` & `assets/js/ecio-bulk.js` — Built readable bundles (+ `.map` files).
- `assets/vendor/avif/avif_enc.wasm` & `LICENSE` — Locally bundled AVIF WASM encoder.
- `readme.txt` & `THIRD-PARTY.md` — WP.org readme and third-party license/source disclosures.

## 4. Third-Party Libraries & Licenses
| Library | Version | License | GPL Compatibility | Upstream URL | Bundled In |
|---|---|---|---|---|---|
| `@jsquash/avif` (single-threaded `avif_enc.js` + `avif_enc.wasm`, built on `libaom` BSD-2-Clause) | `2.1.1` | Apache-2.0 | Compatible with GPLv3 (covered by `GPL-2.0-or-later`); accepted by WP.org Plugin Directory | `https://github.com/jamsinclair/jSquash` | `assets/vendor/avif/avif_enc.wasm`, bundled into `assets/js/` |

Dev-only tooling (never shipped in plugin ZIP):
- `esbuild` (MIT) — Deterministic JS bundling
- `vitest` (MIT) — JS unit tests
- `squizlabs/php_codesniffer`, `wp-coding-standards/wpcs`, `phpcompatibility/phpcompatibility-wp` — PHPCS static checks

## 5. Risks & Mitigations
- **AVIF WASM Threading / COOP-COEP:** Multi-threaded `avif_enc_mt.wasm` requires `SharedArrayBuffer` (blocked in standard WP Admin). *Mitigation:* Bundle and invoke only single-threaded `avif_enc.js` + `avif_enc.wasm` with `locateFile` pointing to local `assets/vendor/avif/avif_enc.wasm`.
- **ZIP Size:** `avif_enc.wasm` is ~3.48 MB. *Mitigation:* Exclude `avif_enc_mt.wasm`, `avif_dec.wasm`, `node_modules`, and dev files via `.distignore` so the total ZIP stays well under 4 MB.
- **WordPress Attachment Safety:** Raw PHP file writes violate WP.org rules and can corrupt attachment metadata. *Mitigation:* Always upload via `wp_handle_upload()` + `wp_check_filetype_and_ext()`, and register/update via `wp_insert_attachment()` / `update_attached_file()` + `wp_generate_attachment_metadata()`.
- **Local PHP/PCP Verification:** `php` and `composer` are not installed on this Windows workstation. *Mitigation:* Run JS unit tests, build verification, automated security/network audits, and clean ZIP inspection locally; provide `phpcs.xml.dist`, `composer.json`, and GitHub Actions CI (`ci.yml`) so PHPCS runs automatically on push, plus exact LocalWP / Plugin Check (PCP) verification steps for the human.
