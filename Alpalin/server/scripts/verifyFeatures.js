const assert = require('assert');
const crypto = require('crypto');
const http = require('http');
const AdmZip = require('adm-zip');

const app = require('../index');

function buildSyntheticApkBuffer() {
  const zip = new AdmZip();
  const manifestXml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<manifest xmlns:android="http://schemas.android.com/apk/res/android"',
    '  package="com.alpalin.testapp"',
    '  android:versionCode="42"',
    '  android:versionName="2.4.0">',
    '  <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="34" />',
    '  <uses-permission android:name="android.permission.INTERNET" />',
    '  <application android:label="Alpalin Test App" />',
    '</manifest>',
  ].join('\n');

  zip.addFile('AndroidManifest.xml', Buffer.from(manifestXml, 'utf8'));
  zip.addFile('classes.dex', Buffer.from('dex\n035\0synthetic-dex-payload', 'utf8'));
  zip.addFile('lib/arm64-v8a/libnative.so', Buffer.from('ELF-synthetic-so', 'utf8'));
  zip.addFile('META-INF/CERT.RSA', Buffer.from('synthetic-cert-signature', 'utf8'));
  return zip.toBuffer();
}

async function main() {
  const apkBuffer = buildSyntheticApkBuffer();
  const expectedSha256 = crypto.createHash('sha256').update(apkBuffer).digest('hex');

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  // Mini static HTTP server to test /api/apk/import-url
  const fileServer = await new Promise((resolve) => {
    const fsrv = http.createServer((req, res) => {
      res.writeHead(200, {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Length': apkBuffer.length,
      });
      res.end(apkBuffer);
    });
    fsrv.listen(0, '127.0.0.1', () => resolve(fsrv));
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const fileServerUrl = `http://127.0.0.1:${fileServer.address().port}/remote-release.apk`;
  const createdApkIds = [];
  const createdOrderIds = [];

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.strictEqual(healthJson.status, 'ok');

    // 2. Inspect before upload
    const inspectForm = new FormData();
    inspectForm.append(
      'apk',
      new Blob([apkBuffer], { type: 'application/vnd.android.package-archive' }),
      'alpalin-test.apk'
    );
    const inspectRes = await fetch(`${baseUrl}/api/apk/inspect`, {
      method: 'POST',
      body: inspectForm,
    });
    assert.strictEqual(inspectRes.status, 200);
    const inspectJson = await inspectRes.json();
    assert.strictEqual(inspectJson.inspection.isValidZip, true);
    assert.strictEqual(inspectJson.inspection.isSigned, true);
    assert.strictEqual(inspectJson.inspection.dexCount, 1);
    assert.deepStrictEqual(inspectJson.inspection.abis, ['arm64-v8a']);
    assert.strictEqual(inspectJson.inspection.manifest.packageName, 'com.alpalin.testapp');
    assert.strictEqual(inspectJson.inspection.manifest.versionName, '2.4.0');
    assert.strictEqual(inspectJson.inspection.manifest.versionCode, 42);

    // 3. Upload APK
    const uploadForm = new FormData();
    uploadForm.append(
      'apk',
      new Blob([apkBuffer], { type: 'application/vnd.android.package-archive' }),
      'alpalin-test.apk'
    );
    uploadForm.append('channel', 'beta');
    uploadForm.append('releaseNotes', 'Automated verification build');
    const uploadRes = await fetch(`${baseUrl}/api/apk/upload`, {
      method: 'POST',
      body: uploadForm,
    });
    assert.strictEqual(uploadRes.status, 201);
    const uploaded = await uploadRes.json();
    createdApkIds.push(uploaded.id);
    assert.strictEqual(uploaded.sha256, expectedSha256);
    assert.strictEqual(uploaded.appName, 'Alpalin Test App');
    assert.strictEqual(uploaded.channel, 'beta');

    // 4. List & Get APK
    const listRes = await fetch(`${baseUrl}/api/apk?search=com.alpalin.testapp`);
    assert.strictEqual(listRes.status, 200);
    const listJson = await listRes.json();
    assert.ok(listJson.apks.some((a) => a.id === uploaded.id));

    const singleRes = await fetch(`${baseUrl}/api/apk/${uploaded.id}`);
    assert.strictEqual(singleRes.status, 200);

    // 5. Full download + SHA-256 verification
    const dlRes = await fetch(`${baseUrl}/api/apk/${uploaded.id}/download`);
    assert.strictEqual(dlRes.status, 200);
    assert.strictEqual(dlRes.headers.get('x-checksum-sha256'), expectedSha256);
    const dlBuf = Buffer.from(await dlRes.arrayBuffer());
    const dlSha = crypto.createHash('sha256').update(dlBuf).digest('hex');
    assert.strictEqual(dlSha, expectedSha256);

    // 6. Range download (206 Partial Content)
    const rangeRes = await fetch(`${baseUrl}/api/apk/${uploaded.id}/download`, {
      headers: { Range: 'bytes=0-31' },
    });
    assert.strictEqual(rangeRes.status, 206);
    const rangeBuf = Buffer.from(await rangeRes.arrayBuffer());
    assert.strictEqual(rangeBuf.length, 32);
    assert.deepStrictEqual(rangeBuf, apkBuffer.subarray(0, 32));

    // 7. Update metadata
    const patchRes = await fetch(`${baseUrl}/api/apk/${uploaded.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'release', releaseNotes: 'Promoted to release' }),
    });
    assert.strictEqual(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.strictEqual(patched.channel, 'release');
    assert.strictEqual(patched.downloadCount, 2);

    // 8. Import from URL
    const importRes = await fetch(`${baseUrl}/api/apk/import-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: fileServerUrl, channel: 'internal' }),
    });
    assert.strictEqual(importRes.status, 201);
    const imported = await importRes.json();
    createdApkIds.push(imported.id);
    assert.strictEqual(imported.sha256, expectedSha256);
    assert.strictEqual(imported.uploadedBy, 'url-import');

    // 9. ADB devices endpoint
    const adbRes = await fetch(`${baseUrl}/api/apk/adb/devices`);
    assert.strictEqual(adbRes.status, 200);
    const adbJson = await adbRes.json();
    assert.ok(Array.isArray(adbJson.devices));

    // 10. Orders & Activity Log endpoints
    const orderCreateRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Verification Customer',
        customerEmail: 'verify@alpalin.local',
        items: [{ name: 'Pro Widget', price: 25.5, qty: 2 }],
      }),
    });
    assert.strictEqual(orderCreateRes.status, 201);
    const createdOrder = await orderCreateRes.json();
    createdOrderIds.push(createdOrder.id);
    assert.strictEqual(createdOrder.total, 51);

    const orderPatchRes = await fetch(`${baseUrl}/api/orders/${createdOrder.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'paid' }),
    });
    assert.strictEqual(orderPatchRes.status, 200);
    const patchedOrder = await orderPatchRes.json();
    assert.strictEqual(patchedOrder.status, 'paid');

    const actRes = await fetch(`${baseUrl}/api/orders/activity`);
    assert.strictEqual(actRes.status, 200);
    const actJson = await actRes.json();
    assert.ok(actJson.activities.length >= 2);

    console.log('ALL ALPALIN APK + ORDERS + ACTIVITY CHECKS PASSED');
  } finally {
    for (const id of createdApkIds) {
      await fetch(`${baseUrl}/api/apk/${id}`, { method: 'DELETE' }).catch(() => {});
    }
    for (const id of createdOrderIds) {
      await fetch(`${baseUrl}/api/orders/${id}`, { method: 'DELETE' }).catch(() => {});
    }
    await fetch(`${baseUrl}/api/orders/activity/clear`, { method: 'POST' }).catch(() => {});
    server.close();
    fileServer.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
