import { bytesToDataUrl, dataUrlToBytes, isBinaryAssetPath, isDataUrl, isUtf8Bytes, mimeOf } from './assets';

const encodeUtf8 = value => {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value);
  }
  return Uint8Array.from(Buffer.from(String(value), 'utf8'));
};

const decodeUtf8 = bytes => {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(bytes).toString('utf8');
};

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let crc = i;
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
    table[i] = crc >>> 0;
  }
  return table;
})();

const crc32 = bytes => {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const concatBytes = chunks => {
  const total = chunks.reduce((sum, item) => sum + item.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  chunks.forEach(item => {
    out.set(item, offset);
    offset += item.length;
  });
  return out;
};

const u16 = value => {
  const bytes = new Uint8Array(2);
  bytes[0] = value & 0xff;
  bytes[1] = (value >>> 8) & 0xff;
  return bytes;
};

const u32 = value => {
  const bytes = new Uint8Array(4);
  bytes[0] = value & 0xff;
  bytes[1] = (value >>> 8) & 0xff;
  bytes[2] = (value >>> 16) & 0xff;
  bytes[3] = (value >>> 24) & 0xff;
  return bytes;
};

const readU16 = (view, offset) => view.getUint16(offset, true);
const readU32 = (view, offset) => view.getUint32(offset, true);

const toUint8Array = input => {
  if (!input) {
    return new Uint8Array();
  }
  if (input instanceof Uint8Array) {
    return input;
  }
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  return new Uint8Array();
};

export const isZipBytes = input => {
  const bytes = toUint8Array(input);
  return bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;
};

const inflateRaw = async bytes => {
  if (typeof DecompressionStream === 'function') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  throw new Error('当前环境不支持解压 ZIP');
};

export const packLiveZip = files => {
  const entries = Object.keys(files || {})
    .sort()
    .map(name => {
      const nameBytes = encodeUtf8(name);
      const value = files[name];
      const data = isDataUrl(value) ? dataUrlToBytes(value) : encodeUtf8(String(value ?? ''));
      return { name, nameBytes, data, crc: crc32(data) };
    });

  const locals = [];
  const centrals = [];
  let offset = 0;

  entries.forEach(entry => {
    const local = concatBytes([
      u32(0x04034b50),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(entry.crc),
      u32(entry.data.length),
      u32(entry.data.length),
      u16(entry.nameBytes.length),
      u16(0),
      entry.nameBytes,
      entry.data
    ]);
    locals.push(local);
    centrals.push(
      concatBytes([
        u32(0x02014b50),
        u16(20),
        u16(20),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(entry.crc),
        u32(entry.data.length),
        u32(entry.data.length),
        u16(entry.nameBytes.length),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offset),
        entry.nameBytes
      ])
    );
    offset += local.length;
  });

  const central = concatBytes(centrals);
  const eocd = concatBytes([u32(0x06054b50), u16(0), u16(0), u16(entries.length), u16(entries.length), u32(central.length), u32(offset), u16(0)]);

  return concatBytes([...locals, central, eocd]);
};

export const unpackLiveZip = async input => {
  const bytes = toUint8Array(input);
  if (!isZipBytes(bytes)) {
    throw new Error('不是有效的 .live ZIP 包');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0; i -= 1) {
    if (readU32(view, i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) {
    throw new Error('ZIP 目录损坏');
  }

  const count = readU16(view, eocd + 10);
  let cursor = readU32(view, eocd + 16);
  const files = {};

  for (let i = 0; i < count; i += 1) {
    if (readU32(view, cursor) !== 0x02014b50) {
      throw new Error('ZIP 中央目录损坏');
    }
    const method = readU16(view, cursor + 10);
    const compressedSize = readU32(view, cursor + 20);
    const nameLength = readU16(view, cursor + 28);
    const extraLength = readU16(view, cursor + 30);
    const commentLength = readU16(view, cursor + 32);
    const localOffset = readU32(view, cursor + 42);
    const name = decodeUtf8(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    cursor += 46 + nameLength + extraLength + commentLength;

    if (!name || name.endsWith('/')) {
      continue;
    }
    if (readU32(view, localOffset) !== 0x04034b50) {
      throw new Error(`ZIP 本地头损坏: ${name}`);
    }
    const localNameLength = readU16(view, localOffset + 26);
    const localExtraLength = readU16(view, localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = bytes.subarray(dataStart, dataStart + compressedSize);
    let data = compressed;
    if (method === 8) {
      data = await inflateRaw(compressed);
    } else if (method !== 0) {
      throw new Error(`不支持的 ZIP 压缩方式: ${method}`);
    }
    const path = name.replace(/\\/g, '/');
    files[path] = isBinaryAssetPath(path) || !isUtf8Bytes(data) ? bytesToDataUrl(data, mimeOf(path)) : decodeUtf8(data);
  }

  return files;
};

export const encodeLiveStorage = async pkg => {
  const bytes = packLiveZip(pkg.files);
  let binary = '';
  bytes.forEach(value => {
    binary += String.fromCharCode(value);
  });
  const encodeBase64 = typeof btoa === 'function' ? btoa : value => Buffer.from(value, 'binary').toString('base64');
  return `LIVEPKG1:${encodeBase64(binary)}`;
};

export const decodeLiveStorage = async text => {
  const raw = String(text || '');
  if (!raw.startsWith('LIVEPKG1:')) {
    return null;
  }
  const decodeBase64 = typeof atob === 'function' ? atob : value => Buffer.from(value, 'base64').toString('binary');
  const binary = decodeBase64(raw.slice('LIVEPKG1:'.length));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return unpackLiveZip(bytes);
};
