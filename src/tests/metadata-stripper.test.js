import { describe, it, expect } from 'vitest';
import {
	isJpeg,
	isPng,
	stripJpegMetadata,
	stripPngMetadata,
	stripImageMetadata,
} from '../lib/metadata-stripper.js';

function concatBytes(...arrays) {
	const total = arrays.reduce((sum, a) => sum + a.length, 0);
	const out = new Uint8Array(total);
	let pos = 0;
	for (const a of arrays) {
		out.set(a, pos);
		pos += a.length;
	}
	return out;
}

function makeJpegSegment(markerByte, payloadBytes) {
	const len = payloadBytes.length + 2;
	return concatBytes(
		new Uint8Array([0xff, markerByte, (len >> 8) & 0xff, len & 0xff]),
		payloadBytes
	);
}

function makePngChunk(type, payloadBytes) {
	const out = new Uint8Array(12 + payloadBytes.length);
	const view = new DataView(out.buffer);
	view.setUint32(0, payloadBytes.length, false);
	for (let i = 0; i < 4; i++) {
		out[4 + i] = type.charCodeAt(i);
	}
	out.set(payloadBytes, 8);
	// Dummy 4-byte CRC for structural parser testing.
	view.setUint32(8 + payloadBytes.length, 0x12345678, false);
	return out;
}

describe('metadata-stripper', () => {
	it('strips JPEG APP1 (EXIF/XMP), APP11 (C2PA/JUMBF), and COM while keeping APP0 and ICC_PROFILE', () => {
		const enc = new TextEncoder();
		const soi = new Uint8Array([0xff, 0xd8]);
		const app0 = makeJpegSegment(0xe0, enc.encode('JFIF\0\x01\x01'));
		const app1Exif = makeJpegSegment(0xe1, enc.encode('Exif\0\0FAKE_EXIF_DATA'));
		const app1Xmp = makeJpegSegment(0xe1, enc.encode('http://ns.adobe.com/xap/1.0/\0<xmp/>'));
		const app2Icc = makeJpegSegment(0xe2, enc.encode('ICC_PROFILE\0\x01\x01DATA'));
		const app11C2pa = makeJpegSegment(0xeb, enc.encode('JUMBF_C2PA_MANIFEST'));
		const com = makeJpegSegment(0xfe, enc.encode('Camera Comment'));
		const sosAndEoi = new Uint8Array([0xff, 0xda, 0x00, 0x04, 0x11, 0x22, 0xff, 0xd9]);

		const jpeg = concatBytes(soi, app0, app1Exif, app1Xmp, app2Icc, app11C2pa, com, sosAndEoi);
		expect(isJpeg(jpeg)).toBe(true);

		const result = stripJpegMetadata(jpeg);
		expect(result.removedBlocks).toEqual([
			'JPEG:APP1:EXIF',
			'JPEG:APP1:XMP',
			'JPEG:APP11:JUMBF/C2PA',
			'JPEG:COM',
		]);

		const decoded = new TextDecoder().decode(result.buffer);
		expect(decoded).toContain('JFIF');
		expect(decoded).toContain('ICC_PROFILE');
		expect(decoded).not.toContain('FAKE_EXIF_DATA');
		expect(decoded).not.toContain('JUMBF_C2PA_MANIFEST');
		expect(decoded).not.toContain('Camera Comment');
	});

	it('strips PNG eXIf, tEXt, iTXt, zTXt, and caBX while keeping IHDR, iCCP, IDAT, and IEND', () => {
		const enc = new TextEncoder();
		const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
		const ihdr = makePngChunk('IHDR', new Uint8Array(13));
		const iccp = makePngChunk('iCCP', enc.encode('sRGB'));
		const exif = makePngChunk('eXIf', enc.encode('MM\0*EXIF'));
		const text = makePngChunk('tEXt', enc.encode('Software\0Photoshop'));
		const itxt = makePngChunk('iTXt', enc.encode('XML:com.adobe.xmp\0xmp'));
		const cabx = makePngChunk('caBX', enc.encode('c2pa_box'));
		const idat = makePngChunk('IDAT', new Uint8Array([1, 2, 3, 4]));
		const iend = makePngChunk('IEND', new Uint8Array(0));

		const png = concatBytes(sig, ihdr, iccp, exif, text, itxt, cabx, idat, iend);
		expect(isPng(png)).toBe(true);

		const result = stripPngMetadata(png);
		expect(result.removedBlocks).toEqual([
			'PNG:eXIf',
			'PNG:tEXt',
			'PNG:iTXt',
			'PNG:caBX',
		]);

		const decoded = new TextDecoder().decode(result.buffer);
		expect(decoded).toContain('IHDR');
		expect(decoded).toContain('iCCP');
		expect(decoded).toContain('IDAT');
		expect(decoded).toContain('IEND');
		expect(decoded).not.toContain('Photoshop');
		expect(decoded).not.toContain('c2pa_box');
	});

	it('returns non-JPEG/PNG buffers untouched', () => {
		const raw = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00]); // RIFF/WebP header
		const res = stripImageMetadata(raw.buffer);
		expect(res.removedBlocks).toEqual([]);
		expect(res.buffer).toEqual(raw);
	});
});
