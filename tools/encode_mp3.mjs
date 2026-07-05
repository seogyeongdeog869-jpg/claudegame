// Encode the generated 16-bit stereo WAV soundtrack to MP3 (pure JS, no natives).
import { Mp3Encoder } from '@breezystack/lamejs';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const DIR = join(process.cwd(), 'assets', 'audio');
const KBPS = 192;

function wavToPcm(buf) {
  // assumes canonical 44-byte header, 16-bit PCM. Find 'data' chunk to be safe.
  let off = 12, sr = 44100, ch = 2;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'fmt ') { ch = buf.readUInt16LE(off + 10); sr = buf.readUInt32LE(off + 12); }
    if (id === 'data') return { sr, ch, start: off + 8, size };
    off += 8 + size + (size & 1);
  }
  throw new Error('no data chunk');
}

function encode(name) {
  const wav = readFileSync(join(DIR, name + '.wav'));
  const { sr, ch, start, size } = wavToPcm(wav);
  const frames = (size / 2 / ch) | 0;
  const left = new Int16Array(frames), right = new Int16Array(frames);
  for (let i = 0; i < frames; i++) {
    left[i] = wav.readInt16LE(start + i * ch * 2);
    right[i] = ch > 1 ? wav.readInt16LE(start + i * ch * 2 + 2) : left[i];
  }
  const enc = new Mp3Encoder(2, sr, KBPS);
  const block = 1152;
  const out = [];
  for (let i = 0; i < frames; i += block) {
    const l = left.subarray(i, i + block);
    const r = right.subarray(i, i + block);
    const chunk = enc.encodeBuffer(l, r);
    if (chunk.length) out.push(Buffer.from(chunk));
  }
  const tail = enc.flush();
  if (tail.length) out.push(Buffer.from(tail));
  const mp3 = Buffer.concat(out);
  writeFileSync(join(DIR, name + '.mp3'), mp3);
  console.log(`${name}.mp3  ${(mp3.length / 1048576).toFixed(2)} MiB  (from ${(wav.length / 1048576).toFixed(1)} MiB wav)`);
}

encode('theme_main');
encode('theme_combat');
console.log('done');
