const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const https = require('https');
const path = require('path');
const multer = require('multer');

const apkStore = require('../utils/apkStore');
const { inspectApkFile } = require('../utils/apkInspector');
const adbHelper = require('../utils/adbHelper');
const { logActivity } = require('../utils/localDataStore');

const router = express.Router();

apkStore.ensureStorageDirs();

const MAX_APK_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB

function sanitizeFilename(name) {
  return path
    .basename(name || 'app.apk')
    .replace(/[^a-zA-Z0-9._-]/g, '_');
}

const uploadStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    apkStore.ensureStorageDirs();
    cb(null, apkStore.FILES_DIR);
  },
  filename: (req, file, cb) => {
    const id = crypto.randomUUID();
    const safeOrig = sanitizeFilename(file.originalname);
    const ext = safeOrig.toLowerCase().endsWith('.apk') ? '' : '.apk';
    cb(null, `${id}-${safeOrig}${ext}`);
  },
});

const tempStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    apkStore.ensureStorageDirs();
    cb(null, apkStore.TEMP_DIR);
  },
  filename: (req, file, cb) => {
    cb(null, `inspect-${crypto.randomUUID()}.apk`);
  },
});

function apkFileFilter(req, file, cb) {
  const name = (file.originalname || '').toLowerCase();
  if (!name.endsWith('.apk')) {
    return cb(new Error('Only .apk files are supported.'));
  }
  cb(null, true);
}

const uploadApk = multer({
  storage: uploadStorage,
  fileFilter: apkFileFilter,
  limits: { fileSize: MAX_APK_SIZE_BYTES },
});

const uploadInspectTemp = multer({
  storage: tempStorage,
  fileFilter: apkFileFilter,
  limits: { fileSize: MAX_APK_SIZE_BYTES },
});

function runMulter(middleware) {
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (err) {
        const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        return res.status(status).json({ message: err.message || 'Upload failed.' });
      }
      next();
    });
  };
}

function removeFileQuietly(filePath) {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore cleanup error
    }
  }
}

function deriveAppName(bodyAppName, inspection, originalFilename) {
  if (bodyAppName && String(bodyAppName).trim()) {
    return String(bodyAppName).trim();
  }
  if (inspection?.manifest?.appLabel) {
    return inspection.manifest.appLabel;
  }
  if (inspection?.manifest?.packageName) {
    return inspection.manifest.packageName;
  }
  return path.basename(originalFilename || 'Unnamed App', '.apk');
}

// GET /api/apk — list APKs and catalog stats
router.get('/', (req, res) => {
  try {
    const { search = '', channel = '' } = req.query;
    const apks = apkStore.listApks({ search, channel });
    const stats = apkStore.getStats();
    res.json({ apks, stats });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Unable to list APKs.' });
  }
});

// GET /api/apk/adb/devices — list connected Android devices (and optionally packages)
router.get('/adb/devices', async (req, res) => {
  try {
    const result = await adbHelper.listDevices();
    let packages = [];
    const serial = req.query.packagesFor;
    if (serial && result.devices.some((d) => d.serial === serial && d.state === 'device')) {
      packages = await adbHelper.listInstalledPackages(String(serial));
    }
    res.json({ ...result, packages });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Unable to query ADB devices.' });
  }
});

// POST /api/apk/adb/pull — pull APK from a connected Android device into local catalog
router.post('/adb/pull', async (req, res) => {
  const { serial, packageName, appName, channel = 'internal', releaseNotes = '' } = req.body || {};
  if (!serial || !packageName) {
    return res.status(400).json({ message: 'Device serial and packageName are required.' });
  }

  const id = crypto.randomUUID();
  const safePkg = String(packageName).replace(/[^a-zA-Z0-9._-]/g, '_');
  const storedFilename = `${id}-${safePkg}.apk`;
  const destPath = path.join(apkStore.FILES_DIR, storedFilename);

  try {
    apkStore.ensureStorageDirs();
    const pullResult = await adbHelper.pullApkFromDevice(String(serial), String(packageName), destPath);
    const inspection = await inspectApkFile(destPath);

    const record = {
      id,
      appName: deriveAppName(appName, inspection, `${safePkg}.apk`),
      packageName: inspection.manifest.packageName || String(packageName),
      versionName: inspection.manifest.versionName || '1.0.0',
      versionCode: inspection.manifest.versionCode ?? null,
      channel: String(channel || 'internal').toLowerCase(),
      releaseNotes: String(releaseNotes || `Pulled via ADB from ${serial} (${pullResult.remotePath})`),
      originalFilename: `${safePkg}.apk`,
      storedFilename,
      size: inspection.size,
      sha256: inspection.sha256,
      md5: inspection.md5,
      downloadCount: 0,
      downloadHistory: [],
      uploadedAt: new Date().toISOString(),
      uploadedBy: `adb:${serial}`,
      inspection,
    };

    apkStore.addApk(record);
    res.status(201).json({ apk: record, adb: pullResult });
  } catch (error) {
    removeFileQuietly(destPath);
    res.status(400).json({ message: error.message || 'Failed to pull APK from device.' });
  }
});

// POST /api/apk/inspect — inspect an APK file without saving it to the catalog
router.post('/inspect', runMulter(uploadInspectTemp.single('apk')), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'APK file field "apk" is required.' });
  }

  try {
    if (req.file.size === 0) {
      return res.status(400).json({ message: 'Uploaded APK file is empty.' });
    }
    const inspection = await inspectApkFile(req.file.path);
    res.json({
      originalFilename: req.file.originalname,
      size: req.file.size,
      inspection,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to inspect APK.' });
  } finally {
    removeFileQuietly(req.file.path);
  }
});

// POST /api/apk/upload — upload an APK binary + metadata into local disk catalog
router.post('/upload', runMulter(uploadApk.single('apk')), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'APK file field "apk" is required.' });
  }

  try {
    if (req.file.size === 0) {
      removeFileQuietly(req.file.path);
      return res.status(400).json({ message: 'Uploaded APK file is empty.' });
    }

    const inspection = await inspectApkFile(req.file.path);
    const body = req.body || {};
    const id = path.basename(req.file.filename).split('-').slice(0, 5).join('-') || crypto.randomUUID();

    const parsedVersionCode =
      body.versionCode !== undefined && body.versionCode !== ''
        ? Number(body.versionCode)
        : inspection.manifest.versionCode;

    const record = {
      id,
      appName: deriveAppName(body.appName, inspection, req.file.originalname),
      packageName: String(body.packageName || inspection.manifest.packageName || '').trim() || 'unknown.package',
      versionName: String(body.versionName || inspection.manifest.versionName || '1.0.0').trim(),
      versionCode: Number.isFinite(parsedVersionCode) ? parsedVersionCode : null,
      channel: String(body.channel || 'release').trim().toLowerCase(),
      releaseNotes: String(body.releaseNotes || '').trim(),
      originalFilename: req.file.originalname,
      storedFilename: req.file.filename,
      size: inspection.size,
      sha256: inspection.sha256,
      md5: inspection.md5,
      downloadCount: 0,
      downloadHistory: [],
      uploadedAt: new Date().toISOString(),
      uploadedBy: String(body.uploadedBy || 'local').trim(),
      inspection,
    };

    apkStore.addApk(record);
    logActivity('apk', 'uploaded', `Uploaded ${record.appName} v${record.versionName}`);
    res.status(201).json(record);
  } catch (error) {
    removeFileQuietly(req.file.path);
    res.status(500).json({ message: error.message || 'Failed to store uploaded APK.' });
  }
});

function downloadUrlToFile(targetUrl, destPath, redirectsLeft = 3) {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(targetUrl);
    } catch {
      return reject(new Error('Invalid URL.'));
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return reject(new Error('Only http and https URLs are supported.'));
    }

    const client = parsed.protocol === 'https:' ? https : http;
    const req = client.get(parsed, { timeout: 30000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (redirectsLeft <= 0) {
          return reject(new Error('Too many redirects.'));
        }
        const nextUrl = new URL(res.headers.location, parsed).toString();
        return downloadUrlToFile(nextUrl, destPath, redirectsLeft - 1).then(resolve, reject);
      }

      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return reject(new Error(`Remote server responded with HTTP ${res.statusCode}.`));
      }

      let bytes = 0;
      const out = fs.createWriteStream(destPath);
      res.on('data', (chunk) => {
        bytes += chunk.length;
        if (bytes > MAX_APK_SIZE_BYTES) {
          req.destroy(new Error('Remote APK exceeds 500 MB limit.'));
        }
      });
      res.pipe(out);
      out.on('finish', () => resolve({ bytes, contentDisposition: res.headers['content-disposition'] || '' }));
      out.on('error', (err) => {
        removeFileQuietly(destPath);
        reject(err);
      });
    });

    req.on('timeout', () => {
      req.destroy(new Error('Download timed out.'));
    });
    req.on('error', (err) => {
      removeFileQuietly(destPath);
      reject(err);
    });
  });
}

// POST /api/apk/import-url — fetch an APK from a direct URL into local catalog
router.post('/import-url', async (req, res) => {
  const { url, appName, packageName, versionName, versionCode, channel = 'release', releaseNotes = '' } = req.body || {};
  if (!url || !String(url).trim()) {
    return res.status(400).json({ message: 'APK download URL is required.' });
  }

  const id = crypto.randomUUID();
  let urlFilename = 'imported.apk';
  try {
    const parsed = new URL(String(url).trim());
    const base = path.basename(parsed.pathname || '') || 'imported.apk';
    urlFilename = sanitizeFilename(base.toLowerCase().endsWith('.apk') ? base : `${base}.apk`);
  } catch {
    return res.status(400).json({ message: 'Invalid URL format.' });
  }

  const storedFilename = `${id}-${urlFilename}`;
  const destPath = path.join(apkStore.FILES_DIR, storedFilename);

  try {
    apkStore.ensureStorageDirs();
    const dlInfo = await downloadUrlToFile(String(url).trim(), destPath);
    if (dlInfo.bytes === 0) {
      removeFileQuietly(destPath);
      return res.status(400).json({ message: 'Downloaded file is empty.' });
    }

    const inspection = await inspectApkFile(destPath);
    const parsedVersionCode =
      versionCode !== undefined && versionCode !== ''
        ? Number(versionCode)
        : inspection.manifest.versionCode;

    const record = {
      id,
      appName: deriveAppName(appName, inspection, urlFilename),
      packageName: String(packageName || inspection.manifest.packageName || '').trim() || 'unknown.package',
      versionName: String(versionName || inspection.manifest.versionName || '1.0.0').trim(),
      versionCode: Number.isFinite(parsedVersionCode) ? parsedVersionCode : null,
      channel: String(channel || 'release').trim().toLowerCase(),
      releaseNotes: String(releaseNotes || `Imported from ${String(url).trim()}`).trim(),
      originalFilename: urlFilename,
      storedFilename,
      size: inspection.size,
      sha256: inspection.sha256,
      md5: inspection.md5,
      downloadCount: 0,
      downloadHistory: [],
      uploadedAt: new Date().toISOString(),
      uploadedBy: 'url-import',
      inspection,
    };

    apkStore.addApk(record);
    logActivity('apk', 'imported', `Imported ${record.appName} v${record.versionName} from URL`);
    res.status(201).json(record);
  } catch (error) {
    removeFileQuietly(destPath);
    res.status(400).json({ message: error.message || 'Failed to import APK from URL.' });
  }
});

// GET /api/apk/:id — fetch single APK metadata & inspection details
router.get('/:id', (req, res) => {
  const record = apkStore.getApkById(req.params.id);
  if (!record) {
    return res.status(404).json({ message: 'APK not found.' });
  }
  res.json(record);
});

// GET /api/apk/:id/download — stream APK binary (supports HTTP Range requests)
router.get('/:id/download', (req, res) => {
  const record = apkStore.getApkById(req.params.id);
  if (!record) {
    return res.status(404).json({ message: 'APK not found.' });
  }

  const filePath = apkStore.getFilePath(record);
  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'APK binary missing from local storage.' });
  }

  const stat = fs.statSync(filePath);
  const totalSize = stat.size;
  const downloadName = sanitizeFilename(record.originalFilename || `${record.appName}-${record.versionName}.apk`);
  const rangeHeader = req.headers.range;

  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
  res.setHeader('Accept-Ranges', 'bytes');
  if (record.sha256) {
    res.setHeader('X-Checksum-SHA256', record.sha256);
  }

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (!match) {
      return res.status(416).set('Content-Range', `bytes */${totalSize}`).end();
    }
    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
      return res.status(416).set('Content-Range', `bytes */${totalSize}`).end();
    }

    if (start === 0) {
      apkStore.recordDownload(record.id, {
        source: req.query.source || 'web',
        userAgent: req.headers['user-agent'] || '',
      });
    }

    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
    res.setHeader('Content-Length', end - start + 1);
    return fs.createReadStream(filePath, { start, end }).pipe(res);
  }

  apkStore.recordDownload(record.id, {
    source: req.query.source || 'web',
    userAgent: req.headers['user-agent'] || '',
  });

  res.setHeader('Content-Length', totalSize);
  return fs.createReadStream(filePath).pipe(res);
});

// PATCH /api/apk/:id — update APK metadata
router.patch('/:id', (req, res) => {
  const body = req.body || {};
  const patch = {};
  if (body.appName !== undefined) patch.appName = String(body.appName).trim();
  if (body.packageName !== undefined) patch.packageName = String(body.packageName).trim();
  if (body.versionName !== undefined) patch.versionName = String(body.versionName).trim();
  if (body.versionCode !== undefined) {
    const vc = body.versionCode === '' || body.versionCode === null ? null : Number(body.versionCode);
    patch.versionCode = Number.isFinite(vc) ? vc : null;
  }
  if (body.channel !== undefined) patch.channel = String(body.channel).trim().toLowerCase();
  if (body.releaseNotes !== undefined) patch.releaseNotes = String(body.releaseNotes);

  const updated = apkStore.updateApk(req.params.id, patch);
  if (!updated) {
    return res.status(404).json({ message: 'APK not found.' });
  }
  res.json(updated);
});

// DELETE /api/apk/:id — delete APK from catalog and disk
router.delete('/:id', (req, res) => {
  const removed = apkStore.deleteApk(req.params.id);
  if (!removed) {
    return res.status(404).json({ message: 'APK not found.' });
  }
  logActivity('apk', 'deleted', `Deleted APK ${removed.appName} v${removed.versionName}`);
  res.json({ message: 'APK deleted successfully.', id: removed.id });
});

// POST /api/apk/:id/adb/install — install catalog APK onto a connected Android device
router.post('/:id/adb/install', async (req, res) => {
  const { serial } = req.body || {};
  if (!serial) {
    return res.status(400).json({ message: 'Target device serial is required.' });
  }

  const record = apkStore.getApkById(req.params.id);
  if (!record) {
    return res.status(404).json({ message: 'APK not found.' });
  }

  const filePath = apkStore.getFilePath(record);
  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'APK binary missing from local storage.' });
  }

  try {
    const output = await adbHelper.installApkToDevice(String(serial), filePath);
    const updated = apkStore.recordDownload(record.id, {
      source: `adb:${serial}`,
      userAgent: 'adb-install',
    });
    res.json({ message: output, apk: updated });
  } catch (error) {
    res.status(400).json({ message: error.message || 'ADB install failed.' });
  }
});

module.exports = router;
