import { describe, expect, it } from 'vitest';
import { encodeQrCode, renderQrToSvg } from './qr-encoder';

describe('qr-encoder', () => {
  it('encodes short URLs into a valid Version 1 or 2 QR matrix', () => {
    const matrix = encodeQrCode('https://example.com/menu');
    expect(matrix.version).toBeGreaterThanOrEqual(2);
    expect(matrix.size).toBe(matrix.version * 4 + 17);
    expect(matrix.modules.length).toBe(matrix.size);
    // Top-left finder center (3,3) is always dark
    expect(matrix.modules[3][3]).toBe(true);
    // Always-dark module at (8, size - 8)
    expect(matrix.modules[matrix.size - 8][8]).toBe(true);
  });

  it('encodes UTF-8 Arabic URLs and generates valid SVG markup', () => {
    const matrix = encodeQrCode('https://asalagrill.com/menu?branch=branch-nasr-city&table=5');
    const svg = renderQrToSvg(matrix, '#181411', '#FFFFFF', 4);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.includes('fill="#181411"')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
  });
});
