/**
 * Automated Gate 3 (Security Audit) & Gate 4 (Network Audit) for EasyConverty Image Optimizer.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve, dirname, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const IGNORED_DIRS = new Set(['node_modules', 'vendor', '.git', '.github', 'dist', '.wordpress-org', 'scripts']);

function walk(dir, files = []) {
	for (const entry of readdirSync(dir)) {
		if (IGNORED_DIRS.has(entry)) {
			continue;
		}
		const fullPath = resolve(dir, entry);
		const stats = statSync(fullPath);
		if (stats.isDirectory()) {
			walk(fullPath, files);
		} else {
			files.push(fullPath);
		}
	}
	return files;
}

const allFiles = walk(rootDir);
const phpFiles = allFiles.filter((f) => extname(f) === '.php');
const shippedAssets = allFiles.filter((f) => {
	const rel = relative(rootDir, f).replace(/\\/g, '/');
	return (
		rel.endsWith('.php') ||
		rel.startsWith('assets/js/') && rel.endsWith('.js') ||
		rel.startsWith('assets/css/') && rel.endsWith('.css')
	);
});

let errors = 0;

console.log('=== GATE 3: PHP SECURITY AUDIT ===');
for (const file of phpFiles) {
	const rel = relative(rootDir, file).replace(/\\/g, '/');
	const content = readFileSync(file, 'utf8');

	const hasGuard =
		content.includes("defined( 'ABSPATH' )") ||
		content.includes("defined( 'WP_UNINSTALL_PLUGIN' )");
	if (!hasGuard) {
		console.error(`[FAIL] Missing ABSPATH/WP_UNINSTALL_PLUGIN guard: ${rel}`);
		errors++;
	}

	const dangerous = [
		/\beval\s*\(/g,
		/\bcreate_function\s*\(/g,
		/\bmove_uploaded_file\s*\(/g,
		/ALLOW_UNFILTERED_UPLOADS/g,
		/\bbase64_decode\s*\(/g,
	];
	for (const rx of dangerous) {
		if (rx.test(content)) {
			console.error(`[FAIL] Forbidden function/constant ${rx} in ${rel}`);
			errors++;
		}
	}

	const lines = content.split(/\r?\n/);
	lines.forEach((line, idx) => {
		if (/\$_(GET|POST|REQUEST|FILES|SERVER)\b|register_rest_route|wp_ajax_|\$wpdb/.test(line)) {
			console.log(`  [REVIEW] ${rel}:${idx + 1} -> ${line.trim()}`);
		}
	});
}

console.log('\n=== GATE 4: NETWORK & EXTERNAL RESOURCE AUDIT ===');
const allowedDocUrls = [
	'https://easyconverty.com/',
	'https://www.gnu.org/licenses/gpl-2.0.html',
	'https://github.com/nmahd/easyconverty-image-optimizer',
	'https://github.com/jamsinclair/jSquash',
	'http://www.apache.org/licenses/',
];

for (const file of shippedAssets) {
	const rel = relative(rootDir, file).replace(/\\/g, '/');
	const content = readFileSync(file, 'utf8');
	const lines = content.split(/\r?\n/);

	lines.forEach((line, idx) => {
		// Check for forbidden CDN patterns or dynamic remote imports.
		if (/\/\/cdn\.|jsdelivr|unpkg\.com|cdnjs|fonts\.googleapis\.com|code\.jquery\.com/i.test(line)) {
			console.error(`[FAIL] External CDN reference in ${rel}:${idx + 1} -> ${line.trim()}`);
			errors++;
		}

		// Report any http(s) URLs in PHP/CSS (and flag non-allowlisted ones in code).
		if (!rel.endsWith('.js')) {
			const urlMatches = line.match(/https?:\/\/[^\s'"<>)]+/g);
			if (urlMatches) {
				for (const url of urlMatches) {
					const isAllowed = allowedDocUrls.some((prefix) => url.startsWith(prefix));
					console.log(`  [${isAllowed ? 'PLAIN-LINK' : 'CHECK-URL'}] ${rel}:${idx + 1} -> ${url}`);
				}
			}
		}

		// Report fetch() calls in our own built JS (excluding Emscripten internal boilerplate comments).
		if (rel.startsWith('assets/js/') && /\bfetch\s*\(/.test(line) && !line.includes('wasmBinaryFile')) {
			console.log(`  [FETCH] ${rel}:${idx + 1} -> ${line.trim()}`);
		}
	});
}

if (errors > 0) {
	console.error(`\nAudit FAILED with ${errors} error(s).`);
	process.exit(1);
}

console.log('\nAudit PASSED with 0 errors.');
