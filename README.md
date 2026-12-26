# EasyConverty Image Optimizer for WordPress

[![License: GPL v2 or later](https://img.shields.io/badge/License-GPLv2%20or%20later-0e52dd.svg)](https://www.gnu.org/licenses/gpl-2.0.html)
[![WordPress.org Plugin](https://img.shields.io/badge/WordPress.org-Install%20Plugin-2271b1.svg)](https://wordpress.org/plugins/easyconverty-image-optimizer/)
[![PHP 7.4+](https://img.shields.io/badge/PHP-7.4%2B-777bb4.svg)](https://www.php.net/)
[![100% Local Browser Processing](https://img.shields.io/badge/Processing-100%25%20Local%20In--Browser-006633.svg)](https://easyconverty.com/)

**Convert JPG and PNG images to WebP or AVIF, resize oversized uploads, and strip EXIF/XMP/C2PA metadata 100% locally in your browser — zero external servers, zero API keys, and zero upload limits.**

Built by [EasyConverty](https://easyconverty.com/) — the privacy-first, 100% in-browser file conversion suite.

![EasyConverty Image Optimizer Banner](.wordpress-org/banner-1544x500.png)

---

## Why EasyConverty Image Optimizer?

Most WordPress image optimization plugins send your media files to remote third-party servers, charge per-image credits, or require API keys. **EasyConverty Image Optimizer** runs the entire conversion pipeline directly inside your browser tab:

- **WebP Conversion (HTML5 Canvas API):** Fast, native browser encoding on upload or in bulk.
- **AVIF Conversion (Locally Bundled WASM):** Powered by single-threaded `@jsquash/avif` (`2.1.1`) WebAssembly bundled inside the plugin — works in standard WordPress Admin without COOP/COEP headers.
- **Optimize on Upload:** Intercepts JPG and PNG files in the WordPress Media Uploader before they leave your device.
- **Browser-Side Bulk Optimizer:** Processes existing Media Library images in small batches (`5` per batch) with live byte savings, Pause/Resume, and Retry controls.
- **Max-Width Resizing:** Proportionally scales down oversized photos without upscaling smaller images.
- **Honest Metadata Stripping:** Pure JavaScript binary parser strips JPEG `APP1` (EXIF/XMP), `APP2`/`APP11` (JUMBF/C2PA), and `COM` comments, plus PNG `eXIf`, `tEXt`, `iTXt`, `zTXt`, and `caBX` chunks while preserving ICC color profiles.
- **WordPress-Native & Non-Destructive:** Saves every optimized file through WordPress's native upload and attachment APIs (`wp_handle_upload`, `wp_insert_attachment`, `wp_generate_attachment_metadata`). Defaults to creating a safe optimized copy, with optional in-place replacement.
- **Zero Telemetry & Zero External Calls:** Passes WordPress Plugin Check (PCP) and WPCS PHPCS with 0 errors and 0 warnings.

---

## Screenshots

| Settings Screen | Browser-Side Bulk Optimizer | Media Library Savings Column |
|---|---|---|
| ![Settings](.wordpress-org/screenshot-1.png) | ![Bulk Optimizer](.wordpress-org/screenshot-2.png) | ![Media Library](.wordpress-org/screenshot-3.png) |

---

## Installation

1. Install directly from the [WordPress.org Plugin Directory](https://wordpress.org/plugins/easyconverty-image-optimizer/), or download the release ZIP.
2. In WordPress Admin, go to **Plugins → Add New → Upload Plugin**, upload `easyconverty-image-optimizer.zip`, and click **Activate**.
3. Open **Media → Image Optimizer** to configure your output format (`WebP`, `AVIF`, or `Original`), quality slider (`10%–100%`), max width, and metadata preferences.

---

## Reproducible Build From Source

All shipped JavaScript bundles (`assets/js/ecio-upload.js`, `assets/js/ecio-bulk.js`) are unminified with source maps, and the AVIF WebAssembly encoder (`assets/vendor/avif/avif_enc.wasm`) is copied verbatim from pinned `@jsquash/avif@2.1.1`.

```bash
npm ci && npm run build
```

Run unit tests, security/network audit, and build a clean release ZIP:

```bash
npm test
npm run audit
npm run zip
```

Run WordPress Coding Standards (PHPCS):

```bash
composer install
composer phpcs
```

---

## Free Online Image & PDF Tools by EasyConverty

Need quick one-off conversions outside WordPress? Try our free 100% browser-based tools on [EasyConverty.com](https://easyconverty.com/):

- [Image Compressor (JPG, PNG, WebP, AVIF)](https://easyconverty.com/image-compressor/)
- [PNG to WebP Converter](https://easyconverty.com/png-to-webp/)
- [JPG to AVIF Converter](https://easyconverty.com/jpg-to-avif/)
- [Browse All 64+ Free Local Tools](https://easyconverty.com/all-tools/)

---

## License & Third-Party Disclosures

- **Plugin License:** [GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html)
- **Bundled WASM:** `@jsquash/avif` `2.1.1` (`Apache-2.0`, underlying `libaom` `BSD-2-Clause`) — see [THIRD-PARTY.md](./THIRD-PARTY.md) for full attribution and upstream build notes.
