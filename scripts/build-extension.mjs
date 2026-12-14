import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JavaScriptObfuscator from 'javascript-obfuscator';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const extDir = path.join(rootDir, 'extension');
const rawDir = path.join(extDir, 'src-raw');
const outDir = path.join(extDir, 'src');
const bundleOut = path.join(rootDir, 'frontend', 'src', 'utils', 'extensionBundle.js');

const obfOptions = {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.75,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.3,
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,
  splitStrings: true,
  splitStringsChunkLength: 8,
  stringArray: true,
  stringArrayEncoding: ['rc4'],
  stringArrayThreshold: 0.85,
  target: 'browser',
  unicodeEscapeSequence: false
};

const manifestRaw = fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8').trim();
const bgRaw = fs.readFileSync(path.join(rawDir, 'bg.js'), 'utf8');
const contentRaw = fs.readFileSync(path.join(rawDir, 'content.js'), 'utf8');

const bgObf = JavaScriptObfuscator.obfuscate(bgRaw, obfOptions).getObfuscatedCode();
const contentObf = JavaScriptObfuscator.obfuscate(contentRaw, obfOptions).getObfuscatedCode();

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'bg.js'), bgObf, 'utf8');
fs.writeFileSync(path.join(outDir, 'content.js'), contentObf, 'utf8');

const bundleSource = `// Auto-generated obfuscated ToolsBar v4.0.0 Extension Bundle
export const MANIFEST_CODE = ${JSON.stringify(manifestRaw)};

export const CONTENT_JS = ${JSON.stringify(contentObf)};

export const BG_JS = ${JSON.stringify(bgObf)};

function buildZipBlob(files) {
  const enc = new TextEncoder();
  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[i] = c;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };

  const parts = [];
  const centrals = [];
  let offset = 0;

  for (const { name, content } of files) {
    const nameBytes = enc.encode(name);
    const dataBytes = enc.encode(content);
    const crc = crc32(dataBytes);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    parts.push(local, dataBytes);
    centrals.push(central);
    offset += local.length + dataBytes.length;
  }

  const centralSize = centrals.reduce((s, c) => s + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  return new Blob([...parts, ...centrals, eocd], { type: 'application/zip' });
}

export function downloadToolsbarExtensionZip() {
  const blob = buildZipBlob([
    { name: 'manifest.json', content: MANIFEST_CODE },
    { name: 'src/content.js', content: CONTENT_JS },
    { name: 'src/bg.js', content: BG_JS }
  ]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'toolsbar-chrome-extension-v4.0.0.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
`;

fs.writeFileSync(bundleOut, bundleSource, 'utf8');
console.log('Obfuscated v4.0.0 extension built:', { bgBytes: bgObf.length, contentBytes: contentObf.length });
