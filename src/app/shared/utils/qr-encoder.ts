/**
 * Pure TypeScript ISO/IEC 18004 QR Code encoder (Byte mode, ECC Level M, Versions 1..15).
 * Produces scannable QR matrices with zero external dependencies.
 */

export interface QrMatrix {
  version: number;
  size: number;
  modules: boolean[][];
}

const ECC_CODEWORDS_PER_BLOCK_M = [
  0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24,
];

const NUM_ERROR_CORRECTION_BLOCKS_M = [
  0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10,
];

const MIN_VERSION = 1;
const MAX_VERSION = 15;
const ECC_FORMAT_BITS_M = 0; // 00 = Level M in ISO/IEC 18004

export function encodeQrCode(text: string): QrMatrix {
  const dataBytes = Array.from(new TextEncoder().encode(text || ' '));

  let version = -1;
  let dataCapacityBits = 0;
  for (let v = MIN_VERSION; v <= MAX_VERSION; v++) {
    const capacity = getNumDataCodewords(v) * 8;
    const countBits = v <= 9 ? 8 : 16;
    const requiredBits = 4 + countBits + dataBytes.length * 8;
    if (requiredBits <= capacity) {
      version = v;
      dataCapacityBits = capacity;
      break;
    }
  }

  if (version === -1) {
    throw new Error('النص طويل جداً لتوليد رمز QR.');
  }

  // Build data bit stream: mode (0100) + char count + bytes
  const bb: number[] = [];
  appendBits(0b0100, 4, bb);
  appendBits(dataBytes.length, version <= 9 ? 8 : 16, bb);
  for (const b of dataBytes) {
    appendBits(b, 8, bb);
  }

  // Terminator and byte alignment padding
  appendBits(0, Math.min(4, dataCapacityBits - bb.length), bb);
  appendBits(0, (8 - (bb.length % 8)) % 8, bb);

  for (let padByte = 0xec; bb.length < dataCapacityBits; padByte ^= 0xec ^ 0x11) {
    appendBits(padByte, 8, bb);
  }

  // Pack bits into data codewords
  const dataCodewords: number[] = new Array(bb.length / 8).fill(0);
  for (let i = 0; i < bb.length; i++) {
    dataCodewords[i >>> 3] |= bb[i] << (7 - (i & 7));
  }

  // Add Reed-Solomon error correction and interleave blocks
  const allCodewords = addEccAndInterleave(dataCodewords, version);

  // Initialize matrix & function patterns
  const size = version * 4 + 17;
  const modules: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false),
  );

  drawFunctionPatterns(version, size, modules, isFunction);
  drawCodewords(allCodewords, size, modules, isFunction);

  // Choose the mask pattern (0..7) with the lowest penalty score
  let bestMask = 0;
  let minPenalty = Number.MAX_SAFE_INTEGER;
  for (let mask = 0; mask < 8; mask++) {
    applyMask(mask, size, modules, isFunction);
    drawFormatBits(mask, size, modules, isFunction);
    const penalty = getPenaltyScore(size, modules);
    if (penalty < minPenalty) {
      bestMask = mask;
      minPenalty = penalty;
    }
    applyMask(mask, size, modules, isFunction); // undo mask
  }

  applyMask(bestMask, size, modules, isFunction);
  drawFormatBits(bestMask, size, modules, isFunction);

  return { version, size, modules };
}

export function renderQrToSvg(
  matrix: QrMatrix,
  fgColor = '#181411',
  bgColor = '#FFFFFF',
  borderModules = 4,
): string {
  const fullSize = matrix.size + borderModules * 2;
  const parts: string[] = [];
  for (let y = 0; y < matrix.size; y++) {
    for (let x = 0; x < matrix.size; x++) {
      if (matrix.modules[y][x]) {
        parts.push(`M${x + borderModules},${y + borderModules}h1v1h-1z`);
      }
    }
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fullSize} ${fullSize}" shape-rendering="crispEdges">`,
    `<rect width="100%" height="100%" fill="${bgColor}"/>`,
    `<path d="${parts.join(' ')}" fill="${fgColor}"/>`,
    `</svg>`,
  ].join('');
}

function appendBits(val: number, len: number, out: number[]): void {
  for (let i = len - 1; i >= 0; i--) {
    out.push((val >>> i) & 1);
  }
}

function getNumRawDataModules(ver: number): number {
  let result = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const numAlign = Math.floor(ver / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (ver >= 7) {
      result -= 36;
    }
  }
  return result;
}

function getNumDataCodewords(ver: number): number {
  return (
    Math.floor(getNumRawDataModules(ver) / 8) -
    ECC_CODEWORDS_PER_BLOCK_M[ver] * NUM_ERROR_CORRECTION_BLOCKS_M[ver]
  );
}

function addEccAndInterleave(data: number[], ver: number): number[] {
  const numBlocks = NUM_ERROR_CORRECTION_BLOCKS_M[ver];
  const blockEccLen = ECC_CODEWORDS_PER_BLOCK_M[ver];
  const rawCodewords = Math.floor(getNumRawDataModules(ver) / 8);
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
  const shortBlockLen = Math.floor(rawCodewords / numBlocks);

  const blocks: number[][] = [];
  const rsDiv = reedSolomonComputeDivisor(blockEccLen);

  let k = 0;
  for (let i = 0; i < numBlocks; i++) {
    const datLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
    const dat = data.slice(k, k + datLen);
    k += datLen;
    const ecc = reedSolomonComputeRemainder(dat, rsDiv);
    if (i < numShortBlocks) {
      dat.push(0);
    }
    blocks.push(dat.concat(ecc));
  }

  const result: number[] = [];
  for (let i = 0; i < blocks[0].length; i++) {
    for (let j = 0; j < blocks.length; j++) {
      if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) {
        result.push(blocks[j][i]);
      }
    }
  }
  return result;
}

function reedSolomonComputeDivisor(degree: number): number[] {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;

  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = reedSolomonMultiply(result[j], root);
      if (j + 1 < result.length) {
        result[j] ^= result[j + 1];
      }
    }
    root = reedSolomonMultiply(root, 0x02);
  }
  return result;
}

function reedSolomonComputeRemainder(data: number[], divisor: number[]): number[] {
  const result = new Array<number>(divisor.length).fill(0);
  for (const b of data) {
    const factor = b ^ result.shift()!;
    result.push(0);
    for (let i = 0; i < divisor.length; i++) {
      result[i] ^= reedSolomonMultiply(divisor[i], factor);
    }
  }
  return result;
}

function reedSolomonMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function setFunctionModule(
  x: number,
  y: number,
  isDark: boolean,
  modules: boolean[][],
  isFunction: boolean[][],
): void {
  modules[y][x] = isDark;
  isFunction[y][x] = true;
}

function drawFunctionPatterns(
  ver: number,
  size: number,
  modules: boolean[][],
  isFunction: boolean[][],
): void {
  // Timing patterns
  for (let i = 0; i < size; i++) {
    setFunctionModule(6, i, i % 2 === 0, modules, isFunction);
    setFunctionModule(i, 6, i % 2 === 0, modules, isFunction);
  }

  // Finder patterns (3 corners)
  drawFinderPattern(3, 3, size, modules, isFunction);
  drawFinderPattern(size - 4, 3, size, modules, isFunction);
  drawFinderPattern(3, size - 4, size, modules, isFunction);

  // Alignment patterns
  const alignPos = getAlignmentPatternPositions(ver, size);
  const numAlign = alignPos.length;
  for (let i = 0; i < numAlign; i++) {
    for (let j = 0; j < numAlign; j++) {
      if (
        !(
          (i === 0 && j === 0) ||
          (i === 0 && j === numAlign - 1) ||
          (i === numAlign - 1 && j === 0)
        )
      ) {
        drawAlignmentPattern(alignPos[i], alignPos[j], modules, isFunction);
      }
    }
  }

  // Reserve format & version information modules
  drawFormatBits(0, size, modules, isFunction);
  drawVersion(ver, size, modules, isFunction);
}

function drawFinderPattern(
  cx: number,
  cy: number,
  size: number,
  modules: boolean[][],
  isFunction: boolean[][],
): void {
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      const xx = cx + dx;
      const yy = cy + dy;
      if (xx >= 0 && xx < size && yy >= 0 && yy < size) {
        setFunctionModule(xx, yy, dist !== 2 && dist !== 4, modules, isFunction);
      }
    }
  }
}

function drawAlignmentPattern(
  cx: number,
  cy: number,
  modules: boolean[][],
  isFunction: boolean[][],
): void {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      setFunctionModule(
        cx + dx,
        cy + dy,
        Math.max(Math.abs(dx), Math.abs(dy)) !== 1,
        modules,
        isFunction,
      );
    }
  }
}

function getAlignmentPatternPositions(ver: number, size: number): number[] {
  if (ver === 1) {
    return [];
  }
  const numAlign = Math.floor(ver / 7) + 2;
  const step = Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < numAlign; pos -= step) {
    result.splice(1, 0, pos);
  }
  return result;
}

function drawFormatBits(
  mask: number,
  size: number,
  modules: boolean[][],
  isFunction: boolean[][],
): void {
  const data = (ECC_FORMAT_BITS_M << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) {
    rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  }
  const bits = ((data << 10) | rem) ^ 0x5412;

  for (let i = 0; i <= 5; i++) {
    setFunctionModule(8, i, getBit(bits, i), modules, isFunction);
  }
  setFunctionModule(8, 7, getBit(bits, 6), modules, isFunction);
  setFunctionModule(8, 8, getBit(bits, 7), modules, isFunction);
  setFunctionModule(7, 8, getBit(bits, 8), modules, isFunction);
  for (let i = 9; i < 15; i++) {
    setFunctionModule(14 - i, 8, getBit(bits, i), modules, isFunction);
  }

  for (let i = 0; i < 8; i++) {
    setFunctionModule(size - 1 - i, 8, getBit(bits, i), modules, isFunction);
  }
  for (let i = 8; i < 15; i++) {
    setFunctionModule(8, size - 15 + i, getBit(bits, i), modules, isFunction);
  }
  setFunctionModule(8, size - 8, true, modules, isFunction);
}

function drawVersion(
  ver: number,
  size: number,
  modules: boolean[][],
  isFunction: boolean[][],
): void {
  if (ver < 7) {
    return;
  }
  let rem = ver;
  for (let i = 0; i < 12; i++) {
    rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  }
  const bits = (ver << 12) | rem;

  for (let i = 0; i < 18; i++) {
    const color = getBit(bits, i);
    const a = size - 11 + (i % 3);
    const b = Math.floor(i / 3);
    setFunctionModule(a, b, color, modules, isFunction);
    setFunctionModule(b, a, color, modules, isFunction);
  }
}

function drawCodewords(
  data: number[],
  size: number,
  modules: boolean[][],
  isFunction: boolean[][],
): void {
  let bitIdx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) {
      right = 5;
    }
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFunction[y][x] && bitIdx < data.length * 8) {
          modules[y][x] = getBit(data[bitIdx >>> 3], 7 - (bitIdx & 7));
          bitIdx++;
        }
      }
    }
  }
}

function applyMask(
  mask: number,
  size: number,
  modules: boolean[][],
  isFunction: boolean[][],
): void {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (isFunction[y][x]) {
        continue;
      }
      let invert = false;
      switch (mask) {
        case 0:
          invert = (x + y) % 2 === 0;
          break;
        case 1:
          invert = y % 2 === 0;
          break;
        case 2:
          invert = x % 3 === 0;
          break;
        case 3:
          invert = (x + y) % 3 === 0;
          break;
        case 4:
          invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
          break;
        case 5:
          invert = ((x * y) % 2) + ((x * y) % 3) === 0;
          break;
        case 6:
          invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
          break;
        case 7:
          invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
          break;
      }
      if (invert) {
        modules[y][x] = !modules[y][x];
      }
    }
  }
}

function getPenaltyScore(size: number, modules: boolean[][]): number {
  let result = 0;

  // Adjacent same-color modules in rows
  for (let y = 0; y < size; y++) {
    let runColor = false;
    let runX = 0;
    const runHistory = [0, 0, 0, 0, 0, 0, 0];
    for (let x = 0; x < size; x++) {
      if (modules[y][x] === runColor) {
        runX++;
        if (runX === 5) {
          result += 3;
        } else if (runX > 5) {
          result++;
        }
      } else {
        finderPenaltyAddHistory(runX, runHistory);
        if (!runColor) {
          result += finderPenaltyCountPatterns(runHistory) * 40;
        }
        runColor = modules[y][x];
        runX = 1;
      }
    }
    result += finderPenaltyTerminateAndCount(runColor, runX, runHistory, size) * 40;
  }

  // Adjacent same-color modules in columns
  for (let x = 0; x < size; x++) {
    let runColor = false;
    let runY = 0;
    const runHistory = [0, 0, 0, 0, 0, 0, 0];
    for (let y = 0; y < size; y++) {
      if (modules[y][x] === runColor) {
        runY++;
        if (runY === 5) {
          result += 3;
        } else if (runY > 5) {
          result++;
        }
      } else {
        finderPenaltyAddHistory(runY, runHistory);
        if (!runColor) {
          result += finderPenaltyCountPatterns(runHistory) * 40;
        }
        runColor = modules[y][x];
        runY = 1;
      }
    }
    result += finderPenaltyTerminateAndCount(runColor, runY, runHistory, size) * 40;
  }

  // 2x2 blocks of same color
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = modules[y][x];
      if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) {
        result += 3;
      }
    }
  }

  // Balance of dark and light modules
  let dark = 0;
  for (const row of modules) {
    for (const color of row) {
      if (color) {
        dark++;
      }
    }
  }
  const total = size * size;
  const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
  result += k * 10;

  return result;
}

function finderPenaltyAddHistory(currentRunLength: number, runHistory: number[]): void {
  runHistory.pop();
  runHistory.unshift(currentRunLength);
}

function finderPenaltyCountPatterns(runHistory: number[]): number {
  const n = runHistory[1];
  const core =
    n > 0 &&
    runHistory[2] === n &&
    runHistory[3] === n * 3 &&
    runHistory[4] === n &&
    runHistory[5] === n;
  return (
    (core && runHistory[0] >= n * 4 && runHistory[6] >= n ? 1 : 0) +
    (core && runHistory[6] >= n * 4 && runHistory[0] >= n ? 1 : 0)
  );
}

function finderPenaltyTerminateAndCount(
  currentRunColor: boolean,
  currentRunLength: number,
  runHistory: number[],
  size: number,
): number {
  let len = currentRunLength;
  if (currentRunColor) {
    finderPenaltyAddHistory(len, runHistory);
    len = 0;
  }
  len += size;
  finderPenaltyAddHistory(len, runHistory);
  return finderPenaltyCountPatterns(runHistory);
}

function getBit(x: number, i: number): boolean {
  return ((x >>> i) & 1) !== 0;
}
