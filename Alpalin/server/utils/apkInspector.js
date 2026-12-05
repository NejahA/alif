const crypto = require('crypto');
const fs = require('fs');
const AdmZip = require('adm-zip');

const RES_XML_TYPE = 0x0003;
const RES_STRING_POOL_TYPE = 0x0001;
const RES_XML_START_ELEMENT_TYPE = 0x0102;

const TYPE_INT_DEC = 0x10;
const TYPE_INT_HEX = 0x11;
const TYPE_INT_BOOLEAN = 0x12;
const TYPE_STRING = 0x03;

function readStringPool(buffer, offset, chunkSize) {
  const stringCount = buffer.readUInt32LE(offset + 8);
  const flags = buffer.readUInt32LE(offset + 16);
  const stringsStart = buffer.readUInt32LE(offset + 20);
  const isUtf8 = (flags & (1 << 8)) !== 0;

  const offsetsBase = offset + 28;
  const dataBase = offset + stringsStart;
  const strings = [];

  for (let i = 0; i < stringCount; i++) {
    const relOff = buffer.readUInt32LE(offsetsBase + i * 4);
    let pos = dataBase + relOff;
    if (pos >= offset + chunkSize) {
      strings.push('');
      continue;
    }

    if (isUtf8) {
      // UTF-8 string pool entries store charLen then byteLen (1 or 2 bytes each)
      let charLen = buffer[pos++];
      if ((charLen & 0x80) !== 0) {
        charLen = ((charLen & 0x7f) << 8) | buffer[pos++];
      }
      let byteLen = buffer[pos++];
      if ((byteLen & 0x80) !== 0) {
        byteLen = ((byteLen & 0x7f) << 8) | buffer[pos++];
      }
      const end = Math.min(pos + byteLen, offset + chunkSize);
      strings.push(buffer.toString('utf8', pos, end));
    } else {
      let charLen = buffer.readUInt16LE(pos);
      pos += 2;
      if ((charLen & 0x8000) !== 0) {
        charLen = ((charLen & 0x7fff) << 16) | buffer.readUInt16LE(pos);
        pos += 2;
      }
      const end = Math.min(pos + charLen * 2, offset + chunkSize);
      strings.push(buffer.toString('utf16le', pos, end));
    }
  }

  return strings;
}

function parseBinaryManifest(buffer) {
  const result = {
    format: 'unknown',
    packageName: null,
    versionName: null,
    versionCode: null,
    minSdkVersion: null,
    targetSdkVersion: null,
    appLabel: null,
    permissions: [],
  };

  if (!buffer || buffer.length < 8) return result;

  // Support plain-text XML manifests in case a dev/test archive contains one
  const head = buffer.slice(0, 128).toString('utf8').trimStart();
  if (head.startsWith('<')) {
    const xml = buffer.toString('utf8');
    result.format = 'xml';
    const pkgMatch = xml.match(/package\s*=\s*"([^"]+)"/);
    const vNameMatch = xml.match(/android:versionName\s*=\s*"([^"]+)"/);
    const vCodeMatch = xml.match(/android:versionCode\s*=\s*"([^"]+)"/);
    const minSdkMatch = xml.match(/android:minSdkVersion\s*=\s*"([^"]+)"/);
    const targetSdkMatch = xml.match(/android:targetSdkVersion\s*=\s*"([^"]+)"/);
    const labelMatch = xml.match(/<application[^>]*android:label\s*=\s*"([^"@][^"]*)"/);
    if (pkgMatch) result.packageName = pkgMatch[1];
    if (vNameMatch) result.versionName = vNameMatch[1];
    if (vCodeMatch) result.versionCode = Number(vCodeMatch[1]) || vCodeMatch[1];
    if (minSdkMatch) result.minSdkVersion = Number(minSdkMatch[1]) || minSdkMatch[1];
    if (targetSdkMatch) result.targetSdkVersion = Number(targetSdkMatch[1]) || targetSdkMatch[1];
    if (labelMatch) result.appLabel = labelMatch[1];

    const permRegex = /<uses-permission[^>]*android:name\s*=\s*"([^"]+)"/g;
    let m;
    while ((m = permRegex.exec(xml)) !== null) {
      if (!result.permissions.includes(m[1])) result.permissions.push(m[1]);
    }
    return result;
  }

  const fileType = buffer.readUInt16LE(0);
  if (fileType !== RES_XML_TYPE) return result;

  result.format = 'axml';
  const fileSize = Math.min(buffer.readUInt32LE(4), buffer.length);
  let offset = buffer.readUInt16LE(2); // header size (typically 8)
  let strings = [];

  const getStr = (idx) => (idx >= 0 && idx < strings.length ? strings[idx] : null);

  while (offset + 8 <= fileSize) {
    const chunkType = buffer.readUInt16LE(offset);
    const headerSize = buffer.readUInt16LE(offset + 2);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    if (chunkSize < 8 || offset + chunkSize > fileSize) break;

    if (chunkType === RES_STRING_POOL_TYPE) {
      strings = readStringPool(buffer, offset, chunkSize);
    } else if (chunkType === RES_XML_START_ELEMENT_TYPE && offset + headerSize + 20 <= offset + chunkSize) {
      const extOffset = offset + headerSize;
      const nameIdx = buffer.readInt32LE(extOffset + 4);
      const attrStart = buffer.readUInt16LE(extOffset + 8);
      const attrSize = buffer.readUInt16LE(extOffset + 10);
      const attrCount = buffer.readUInt16LE(extOffset + 12);
      const tagName = getStr(nameIdx);

      const attrs = {};
      const attrBase = extOffset + attrStart;
      for (let i = 0; i < attrCount; i++) {
        const aOff = attrBase + i * attrSize;
        if (aOff + 20 > offset + chunkSize) break;
        const attrNameIdx = buffer.readInt32LE(aOff + 4);
        const rawValueIdx = buffer.readInt32LE(aOff + 8);
        const dataType = buffer[aOff + 15];
        const dataVal = buffer.readInt32LE(aOff + 16);

        const attrName = getStr(attrNameIdx);
        if (!attrName) continue;

        let value = null;
        if (rawValueIdx >= 0) {
          value = getStr(rawValueIdx);
        } else if (dataType === TYPE_STRING) {
          value = getStr(dataVal);
        } else if (dataType === TYPE_INT_DEC || dataType === TYPE_INT_HEX) {
          value = dataVal;
        } else if (dataType === TYPE_INT_BOOLEAN) {
          value = dataVal !== 0;
        }
        attrs[attrName] = value;
      }

      if (tagName === 'manifest') {
        if (attrs.package) result.packageName = String(attrs.package);
        if (attrs.versionName !== undefined && attrs.versionName !== null) {
          result.versionName = String(attrs.versionName);
        }
        if (attrs.versionCode !== undefined && attrs.versionCode !== null) {
          result.versionCode = attrs.versionCode;
        }
      } else if (tagName === 'uses-sdk') {
        if (attrs.minSdkVersion !== undefined && attrs.minSdkVersion !== null) {
          result.minSdkVersion = attrs.minSdkVersion;
        }
        if (attrs.targetSdkVersion !== undefined && attrs.targetSdkVersion !== null) {
          result.targetSdkVersion = attrs.targetSdkVersion;
        }
      } else if (tagName === 'uses-permission' && attrs.name) {
        const perm = String(attrs.name);
        if (!result.permissions.includes(perm)) {
          result.permissions.push(perm);
        }
      } else if (tagName === 'application' && typeof attrs.label === 'string' && attrs.label) {
        result.appLabel = attrs.label;
      }
    }

    offset += chunkSize;
  }

  return result;
}

function computeFileHashes(filePath) {
  return new Promise((resolve, reject) => {
    const sha256 = crypto.createHash('sha256');
    const md5 = crypto.createHash('md5');
    let size = 0;

    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => {
      size += chunk.length;
      sha256.update(chunk);
      md5.update(chunk);
    });
    stream.on('end', () => {
      resolve({
        size,
        sha256: sha256.digest('hex'),
        md5: md5.digest('hex'),
      });
    });
    stream.on('error', reject);
  });
}

async function inspectApkFile(filePath) {
  const { size, sha256, md5 } = await computeFileHashes(filePath);

  const inspection = {
    size,
    sha256,
    md5,
    isValidZip: false,
    hasManifest: false,
    isSigned: false,
    dexCount: 0,
    entryCount: 0,
    uncompressedSize: 0,
    abis: [],
    signingFiles: [],
    manifest: {
      format: 'none',
      packageName: null,
      versionName: null,
      versionCode: null,
      minSdkVersion: null,
      targetSdkVersion: null,
      appLabel: null,
      permissions: [],
    },
  };

  try {
    const zip = new AdmZip(filePath);
    const entries = zip.getEntries();
    inspection.isValidZip = true;
    inspection.entryCount = entries.length;

    const abiSet = new Set();

    for (const entry of entries) {
      const name = entry.entryName;
      inspection.uncompressedSize += entry.header ? entry.header.size : 0;

      if (name === 'AndroidManifest.xml') {
        inspection.hasManifest = true;
        try {
          const manifestBuf = entry.getData();
          inspection.manifest = parseBinaryManifest(manifestBuf);
        } catch {
          // Keep default manifest fields if manifest cannot be decompressed
        }
      } else if (/^classes\d*\.dex$/i.test(name)) {
        inspection.dexCount += 1;
      } else if (/^lib\/([^/]+)\/[^/]+\.so$/i.test(name)) {
        const match = name.match(/^lib\/([^/]+)\//i);
        if (match) abiSet.add(match[1]);
      } else if (/^META-INF\/.+\.(RSA|DSA|EC|SF)$/i.test(name)) {
        inspection.isSigned = true;
        inspection.signingFiles.push(name);
      }
    }

    inspection.abis = Array.from(abiSet).sort();
  } catch {
    inspection.isValidZip = false;
  }

  return inspection;
}

module.exports = {
  inspectApkFile,
  parseBinaryManifest,
  computeFileHashes,
};
