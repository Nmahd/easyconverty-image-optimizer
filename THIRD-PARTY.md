# Third-Party Libraries & WebAssembly Binaries

EasyConverty Image Optimizer bundles all required runtime assets locally inside the plugin folder. No third-party CDNs or remote APIs are used.

## 1. `@jsquash/avif` (Single-Threaded AVIF WASM Encoder)

- **Name:** `@jsquash/avif` (repackaged from Google Squoosh / `libaom`)
- **Pinned Version:** `2.1.1`
- **License:** Apache License 2.0 (`Apache-2.0`); underlying `libaom` codec is `BSD-2-Clause`
- **License Compatibility:** Apache-2.0 is compatible with GPLv3 (permitted under this plugin's `GPL-2.0-or-later` license) and accepted by the WordPress.org Plugin Directory.
- **Upstream Repository:** https://github.com/jamsinclair/jSquash
- **NPM Package:** https://www.npmjs.com/package/@jsquash/avif/v/2.1.1
- **Files Bundled in Plugin:**
  - `assets/vendor/avif/avif_enc.wasm` (copied verbatim from `node_modules/@jsquash/avif/codec/enc/avif_enc.wasm`)
  - `assets/vendor/avif/LICENSE` (copied verbatim from `node_modules/@jsquash/avif/LICENSE`)
  - Single-threaded Emscripten glue `node_modules/@jsquash/avif/codec/enc/avif_enc.js` bundled into `assets/js/ecio-upload.js` and `assets/js/ecio-bulk.js` (unminified with source maps).
- **Reproducible Build Notes:**
  1. Run `npm ci && npm run build` in the plugin repository.
  2. `scripts/build.mjs` copies `node_modules/@jsquash/avif/codec/enc/avif_enc.wasm` byte-for-byte into `assets/vendor/avif/avif_enc.wasm`.
  3. To rebuild the WASM binary itself from C/C++ source, follow the upstream codec Docker build instructions in `https://github.com/jamsinclair/jSquash/tree/main/packages/avif/codec`.
