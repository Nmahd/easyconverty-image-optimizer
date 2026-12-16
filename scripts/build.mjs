import { build } from 'esbuild';
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

async function main() {
	const jsOutDir = resolve(rootDir, 'assets/js');
	const avifVendorDir = resolve(rootDir, 'assets/vendor/avif');

	mkdirSync(jsOutDir, { recursive: true });
	mkdirSync(avifVendorDir, { recursive: true });

	const sharedConfig = {
		bundle: true,
		minify: false, // Keep shipped JS human-readable for WP.org review.
		sourcemap: true,
		format: 'iife',
		target: ['es2020'],
		platform: 'browser',
		logLevel: 'info',
	};

	await build({
		...sharedConfig,
		entryPoints: [resolve(rootDir, 'src/upload-interceptor.js')],
		outfile: resolve(jsOutDir, 'ecio-upload.js'),
	});

	await build({
		...sharedConfig,
		entryPoints: [resolve(rootDir, 'src/bulk-optimizer.js')],
		outfile: resolve(jsOutDir, 'ecio-bulk.js'),
	});

	// Copy single-threaded AVIF WASM binary and license from pinned @jsquash/avif.
	const wasmSrc = resolve(rootDir, 'node_modules/@jsquash/avif/codec/enc/avif_enc.wasm');
	const licenseSrc = resolve(rootDir, 'node_modules/@jsquash/avif/LICENSE');

	if (!existsSync(wasmSrc)) {
		throw new Error(`Missing @jsquash/avif WASM binary at ${wasmSrc}. Run npm ci first.`);
	}

	copyFileSync(wasmSrc, resolve(avifVendorDir, 'avif_enc.wasm'));
	if (existsSync(licenseSrc)) {
		copyFileSync(licenseSrc, resolve(avifVendorDir, 'LICENSE'));
	}

	console.log('Build complete: assets/js/ecio-upload.js, assets/js/ecio-bulk.js, assets/vendor/avif/avif_enc.wasm');
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
