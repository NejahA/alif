const fs = require('fs');
const path = require('path');

const STORAGE_DIR = path.join(__dirname, '..', 'storage', 'apk');
const FILES_DIR = path.join(STORAGE_DIR, 'files');
const TEMP_DIR = path.join(STORAGE_DIR, 'tmp');
const CATALOG_PATH = path.join(STORAGE_DIR, 'catalog.json');

function ensureStorageDirs() {
  for (const dir of [STORAGE_DIR, FILES_DIR, TEMP_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
  if (!fs.existsSync(CATALOG_PATH)) {
    fs.writeFileSync(CATALOG_PATH, JSON.stringify({ apks: [] }, null, 2), 'utf8');
  }
}

function readCatalog() {
  ensureStorageDirs();
  try {
    const raw = fs.readFileSync(CATALOG_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.apks) ? parsed.apks : [];
  } catch {
    return [];
  }
}

function writeCatalog(apks) {
  ensureStorageDirs();
  const tmpPath = `${CATALOG_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify({ apks }, null, 2), 'utf8');
  fs.renameSync(tmpPath, CATALOG_PATH);
}

function listApks({ search = '', channel = '' } = {}) {
  const apks = readCatalog();
  const q = String(search || '').trim().toLowerCase();
  const ch = String(channel || '').trim().toLowerCase();

  return apks
    .filter((item) => {
      if (ch && ch !== 'all' && String(item.channel || '').toLowerCase() !== ch) {
        return false;
      }
      if (!q) return true;
      return (
        (item.appName && item.appName.toLowerCase().includes(q)) ||
        (item.packageName && item.packageName.toLowerCase().includes(q)) ||
        (item.versionName && item.versionName.toLowerCase().includes(q)) ||
        (item.originalFilename && item.originalFilename.toLowerCase().includes(q)) ||
        (item.sha256 && item.sha256.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
}

function getStats(apks = readCatalog()) {
  const totalApks = apks.length;
  const totalSize = apks.reduce((sum, item) => sum + (Number(item.size) || 0), 0);
  const totalDownloads = apks.reduce((sum, item) => sum + (Number(item.downloadCount) || 0), 0);
  const signedCount = apks.filter((item) => Boolean(item.inspection?.isSigned)).length;
  const channels = [...new Set(apks.map((item) => item.channel).filter(Boolean))];

  return {
    totalApks,
    totalSize,
    totalDownloads,
    signedCount,
    channels,
  };
}

function getApkById(id) {
  const apks = readCatalog();
  return apks.find((item) => item.id === id) || null;
}

function addApk(record) {
  const apks = readCatalog();
  apks.unshift(record);
  writeCatalog(apks);
  return record;
}

function updateApk(id, patch) {
  const apks = readCatalog();
  const idx = apks.findIndex((item) => item.id === id);
  if (idx === -1) return null;

  const allowed = ['appName', 'packageName', 'versionName', 'versionCode', 'channel', 'releaseNotes'];
  const updated = { ...apks[idx] };
  for (const key of allowed) {
    if (patch[key] !== undefined) {
      updated[key] = patch[key];
    }
  }
  updated.updatedAt = new Date().toISOString();
  apks[idx] = updated;
  writeCatalog(apks);
  return updated;
}

function recordDownload(id, clientInfo = {}) {
  const apks = readCatalog();
  const idx = apks.findIndex((item) => item.id === id);
  if (idx === -1) return null;

  const entry = {
    at: new Date().toISOString(),
    source: clientInfo.source || 'web',
    userAgent: clientInfo.userAgent || '',
  };

  const current = apks[idx];
  const history = Array.isArray(current.downloadHistory) ? current.downloadHistory : [];
  current.downloadCount = (Number(current.downloadCount) || 0) + 1;
  current.lastDownloadedAt = entry.at;
  current.downloadHistory = [entry, ...history].slice(0, 50);

  apks[idx] = current;
  writeCatalog(apks);
  return current;
}

function getFilePath(record) {
  if (!record || !record.storedFilename) return null;
  const safeName = path.basename(record.storedFilename);
  return path.join(FILES_DIR, safeName);
}

function deleteApk(id) {
  const apks = readCatalog();
  const idx = apks.findIndex((item) => item.id === id);
  if (idx === -1) return null;

  const [removed] = apks.splice(idx, 1);
  writeCatalog(apks);

  const filePath = getFilePath(removed);
  if (filePath && fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  return removed;
}

module.exports = {
  STORAGE_DIR,
  FILES_DIR,
  TEMP_DIR,
  ensureStorageDirs,
  listApks,
  getStats,
  getApkById,
  addApk,
  updateApk,
  recordDownload,
  getFilePath,
  deleteApk,
};
