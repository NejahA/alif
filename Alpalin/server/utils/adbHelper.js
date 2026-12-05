const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

const SAFE_SERIAL_RE = /^[A-Za-z0-9._:-]{1,128}$/;
const SAFE_PACKAGE_RE = /^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+$/;

function resolveAdbExecutable() {
  if (process.env.ADB_PATH && fs.existsSync(process.env.ADB_PATH)) {
    return process.env.ADB_PATH;
  }
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    const candidate = path.join(
      process.env.LOCALAPPDATA,
      'Android',
      'Sdk',
      'platform-tools',
      'adb.exe'
    );
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return 'adb';
}

async function runAdb(args, timeoutMs = 60000) {
  const adbBin = resolveAdbExecutable();
  return execFileAsync(adbBin, args, {
    timeout: timeoutMs,
    maxBuffer: 10 * 1024 * 1024,
  });
}

function parseDevicesOutput(stdout) {
  const lines = String(stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('List of devices attached'));

  return lines.map((line) => {
    const parts = line.split(/\s+/);
    const serial = parts[0];
    const state = parts[1] || 'unknown';
    const props = {};
    for (const token of parts.slice(2)) {
      const idx = token.indexOf(':');
      if (idx > 0) {
        props[token.slice(0, idx)] = token.slice(idx + 1);
      }
    }
    return {
      serial,
      state,
      model: props.model ? props.model.replace(/_/g, ' ') : '',
      device: props.device || '',
      product: props.product || '',
      transportId: props.transport_id || '',
    };
  });
}

async function listDevices() {
  try {
    const { stdout } = await runAdb(['devices', '-l'], 10000);
    const devices = parseDevicesOutput(stdout);

    // Enrich ready devices with Android release version
    const enriched = await Promise.all(
      devices.map(async (dev) => {
        if (dev.state !== 'device') return dev;
        try {
          const { stdout: verOut } = await runAdb(
            ['-s', dev.serial, 'shell', 'getprop', 'ro.build.version.release'],
            5000
          );
          const { stdout: sdkOut } = await runAdb(
            ['-s', dev.serial, 'shell', 'getprop', 'ro.build.version.sdk'],
            5000
          );
          return {
            ...dev,
            androidVersion: verOut.trim(),
            sdkVersion: Number(sdkOut.trim()) || null,
          };
        } catch {
          return dev;
        }
      })
    );

    return { available: true, devices: enriched };
  } catch (error) {
    const notFound = error.code === 'ENOENT';
    return {
      available: !notFound,
      devices: [],
      message: notFound
        ? 'ADB executable not found on this machine.'
        : error.message || 'Unable to query ADB devices.',
    };
  }
}

async function listInstalledPackages(serial) {
  if (!SAFE_SERIAL_RE.test(serial || '')) {
    throw new Error('Invalid ADB device serial.');
  }
  const { stdout } = await runAdb(
    ['-s', serial, 'shell', 'pm', 'list', 'packages', '-3'],
    15000
  );
  return String(stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('package:'))
    .map((line) => line.slice('package:'.length))
    .sort();
}

async function installApkToDevice(serial, apkPath) {
  if (!SAFE_SERIAL_RE.test(serial || '')) {
    throw new Error('Invalid ADB device serial.');
  }
  if (!fs.existsSync(apkPath)) {
    throw new Error('APK file does not exist on disk.');
  }
  const { stdout, stderr } = await runAdb(
    ['-s', serial, 'install', '-r', apkPath],
    180000
  );
  const output = `${stdout || ''}\n${stderr || ''}`.trim();
  if (!/Success/i.test(output)) {
    throw new Error(output || 'ADB install failed.');
  }
  return output;
}

async function pullApkFromDevice(serial, packageName, destPath) {
  if (!SAFE_SERIAL_RE.test(serial || '')) {
    throw new Error('Invalid ADB device serial.');
  }
  if (!SAFE_PACKAGE_RE.test(packageName || '')) {
    throw new Error('Invalid Android package name.');
  }

  const { stdout: pathOut } = await runAdb(
    ['-s', serial, 'shell', 'pm', 'path', packageName],
    15000
  );
  const apkLines = String(pathOut || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('package:'))
    .map((line) => line.slice('package:'.length));

  if (apkLines.length === 0) {
    throw new Error(`No APK path found on device for package "${packageName}".`);
  }

  // Prefer base.apk if split APKs are present
  const remotePath = apkLines.find((p) => p.endsWith('base.apk')) || apkLines[0];
  const { stdout, stderr } = await runAdb(
    ['-s', serial, 'pull', remotePath, destPath],
    180000
  );
  if (!fs.existsSync(destPath)) {
    throw new Error(`${stdout || ''}\n${stderr || ''}`.trim() || 'ADB pull failed.');
  }
  return { remotePath, output: `${stdout || ''}\n${stderr || ''}`.trim() };
}

module.exports = {
  listDevices,
  listInstalledPackages,
  installApkToDevice,
  pullApkFromDevice,
};
