// Run with Node.js. Pass skull.glb and the path to Three's meshopt_decoder.module.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const [source, decoder] = process.argv.slice(2);
const { MeshoptDecoder } = await import(pathToFileURL(resolve(decoder)));
await MeshoptDecoder.ready;
const raw = readFileSync(source);
const end = 20 + raw.readUInt32LE(12);
const catalog = JSON.parse(raw.subarray(20, end));
const data = raw.subarray(end + 8);

function decode(i) {
  const accessor = catalog.accessors[i];
  const view = catalog.bufferViews[accessor.bufferView].extensions.EXT_meshopt_compression;
  const { byteOffset, byteLength, count, byteStride, mode, filter } = view;
  const a = new Uint8Array(count * byteStride);
  MeshoptDecoder.decodeGltfBuffer(a, count, byteStride, data.subarray(byteOffset, byteOffset + byteLength), mode, filter);
  if (accessor.componentType === 5126) return new Float32Array(a.buffer);
  if (accessor.componentType === 5123) return new Uint16Array(a.buffer);
  throw Error('Unexpected mesh format');
}

const out = [];
for (const name of ['Cranium', 'Mandible']) {
  const { attributes, indices } = catalog.meshes.find((m) => m.name === name).primitives[0];
  const positions = Int16Array.from(decode(attributes.POSITION), (x) => Math.round(x * 8192));
  const normals = Int8Array.from(decode(attributes.NORMAL), (x) => Math.round(x * 127));
  const ids = decode(indices);
  // Zigzag varints keep adjacent triangle indices small without changing topology.
  const deltas = [];
  let previous = 0;
  for (const index of ids) {
    const delta = index - previous;
    previous = index;
    let value = (delta << 1) ^ (delta >> 31);
    while (value >= 128) {
      deltas.push((value & 127) | 128);
      value >>= 7;
    }
    deltas.push(value);
  }
  const counts = new Uint32Array([positions.length / 3, ids.length]);
  out.push(Buffer.from(counts.buffer), Buffer.from(positions.buffer), Buffer.from(normals.buffer), Buffer.from(deltas));
}
writeFileSync(new URL('skull.bin', import.meta.url), gzipSync(Buffer.concat(out), { level: 9 }));
