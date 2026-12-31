/**
 * The bot check: the server hands out a signed puzzle, the browser finds a number whose SHA-256 starts with enough zero
 * bits, and sends both back. A visitor never notices; a script pays for every single attempt.
 * SHA-256 is written out here because crypto.subtle is asynchronous, far too slow for tens of thousands of tries.
 */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const W = new Uint32Array(64);
const rot = (x: number, n: number) => (x >>> n) | (x << (32 - n));

/** The first 32 bits of SHA-256 of an ASCII string. */
export function sha256Head(text: string): number {
  const blocks = ((text.length + 8) >> 6) + 1;
  const m = new Uint32Array(blocks * 16);
  for (let i = 0; i < text.length; i++) m[i >> 2] |= text.charCodeAt(i) << (24 - (i % 4) * 8);
  m[text.length >> 2] |= 0x80 << (24 - (text.length % 4) * 8);
  m[m.length - 1] = text.length * 8;
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  for (let off = 0; off < m.length; off += 16) {
    for (let i = 0; i < 64; i++) {
      W[i] = i < 16
        ? m[off + i]
        : (rot(W[i - 2], 17) ^ rot(W[i - 2], 19) ^ (W[i - 2] >>> 10)) + W[i - 7] + (rot(W[i - 15], 7) ^ rot(W[i - 15], 18) ^ (W[i - 15] >>> 3)) + W[i - 16];
    }
    let [a, b, c, d, e, f, g, p] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (p + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      p = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    [a, b, c, d, e, f, g, p].forEach((v, i) => (h[i] += v));
  }
  return h[0];
}

/** Fetches a puzzle from `challengeUrl` and solves it. */
export async function proofFrom(challengeUrl: string, signal?: AbortSignal): Promise<string> {
  const res = await fetch(challengeUrl, { signal, headers: { Accept: 'application/json' } });
  const data = (await res.json().catch(() => null)) as { challenge?: string; bits?: number } | null;
  if (!res.ok || !data?.challenge || !data.bits) throw new Error('The security check is unavailable. Please try again.');
  for (let n = 0; ; n++) {
    const proof = `${data.challenge}:${n}`;
    if (sha256Head(proof) >>> (32 - data.bits) === 0) return proof;
    if (n % 5000 === 4999) await new Promise((r) => setTimeout(r)); // the page stays responsive
  }
}
