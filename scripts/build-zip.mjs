/**
 * Clean WordPress.org release ZIP builder respecting .distignore.
 * Extracts into a single top-level folder named `easyconverty-image-optimizer/`.
 */

import {
	readFileSync,
	readdirSync,
	statSync,
	mkdirSync,
	rmSync,
	copyFileSync,
	existsSync,
} from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const slug = 'easyconverty-image-optimizer';
const distDir = resolve(rootDir, 'dist');
const stageRoot = resolve(distDir, 'stage');
const stagePluginDir = resolve(stageRoot, slug);
const zipPath = resolve(distDir, `${slug}.zip`);

function loadDistIgnore() {
	const raw = readFileSync(resolve(rootDir, '.distignore'), 'utf8');
	return raw
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter((l) => l && !l.startsWith('#'));
}

function isIgnored(relPath, patterns) {
	const normalized = relPath.replace(/\\/g, '/');
	const segments = normalized.split('/');
	const base = segments[segments.length - 1];

	for (const pattern of patterns) {
		if (pattern.startsWith('/')) {
			const anchored = pattern.slice(1);
			if (normalized === anchored || normalized.startsWith(`${anchored}/`)) {
				return true;
			}
		} else if (pattern.startsWith('*.')) {
			const ext = pattern.slice(1);
			if (base.endsWith(ext)) {
				return true;
			}
		} else if (pattern.endsWith('.*')) {
			const prefix = pattern.slice(0, -1);
			if (base.startsWith(prefix)) {
				return true;
			}
		} else if (
			normalized === pattern ||
			normalized.startsWith(`${pattern}/`) ||
			segments.includes(pattern)
		) {
			return true;
		}
	}
	return false;
}

function copyFiltered(srcDir, destDir, patterns, copied = []) {
	mkdirSync(destDir, { recursive: true });
	for (const entry of readdirSync(srcDir)) {
		const srcFull = resolve(srcDir, entry);
		const rel = relative(rootDir, srcFull);
		if (isIgnored(rel, patterns)) {
			continue;
		}
		const stats = statSync(srcFull);
		const destFull = resolve(destDir, entry);
		if (stats.isDirectory()) {
			copyFiltered(srcFull, destFull, patterns, copied);
		} else {
			copyFileSync(srcFull, destFull);
			copied.push(`${slug}/${rel.replace(/\\/g, '/')}`);
		}
	}
	return copied;
}

function main() {
	const patterns = loadDistIgnore();

	if (existsSync(stageRoot)) {
		rmSync(stageRoot, { recursive: true, force: true });
	}
	if (existsSync(zipPath)) {
		rmSync(zipPath, { force: true });
	}
	mkdirSync(distDir, { recursive: true });

	const copiedFiles = copyFiltered(rootDir, stagePluginDir, patterns);

	// Create clean ZIP via PowerShell Compress-Archive on Windows (or zip on POSIX).
	if (process.platform === 'win32') {
		execFileSync(
			'powershell.exe',
			[
				'-NoProfile',
				'-Command',
				`Compress-Archive -Path '${stagePluginDir}' -DestinationPath '${zipPath}' -Force`,
			],
			{ stdio: 'inherit' }
		);
	} else {
		execFileSync('zip', ['-r', zipPath, slug], { cwd: stageRoot, stdio: 'inherit' });
	}

	const zipStats = statSync(zipPath);
	console.log(`\nCreated clean release ZIP: ${zipPath} (${(zipStats.size / (1024 * 1024)).toFixed(2)} MB)`);
	console.log(`Included ${copiedFiles.length} files:`);
	for (const f of copiedFiles.sort()) {
		console.log(`  - ${f}`);
	}
}

main();
