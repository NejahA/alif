import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';

const DEFAULT_APK_API = import.meta.env.VITE_APK_API_URL || 'http://localhost:5000';
const CHANNELS = ['release', 'beta', 'alpha', 'internal'];

function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(num) / Math.log(1024)), units.length - 1);
  const value = num / Math.pow(1024, idx);
  return `${value.toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`;
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}

async function computeBlobSha256(blob) {
  if (!window.crypto?.subtle) return null;
  const buffer = await blob.arrayBuffer();
  const digest = await window.crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default function ApkManager() {
  const [apiBase, setApiBase] = useState(
    () => localStorage.getItem('apkApiUrl') || DEFAULT_APK_API
  );
  const [apiDraft, setApiDraft] = useState(
    () => localStorage.getItem('apkApiUrl') || DEFAULT_APK_API
  );
  const [serverStatus, setServerStatus] = useState('checking'); // checking | online | offline

  const [apks, setApks] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('all');

  // Upload state
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadForm, setUploadForm] = useState({
    appName: '',
    packageName: '',
    versionName: '',
    versionCode: '',
    channel: 'release',
    releaseNotes: '',
  });
  const [uploadProgress, setUploadProgress] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [inspectingPreview, setInspectingPreview] = useState(false);
  const [previewInspection, setPreviewInspection] = useState(null);
  const [uploadMode, setUploadMode] = useState('file'); // file | url
  const [importUrl, setImportUrl] = useState('');

  // Download state
  const [downloadProgress, setDownloadProgress] = useState({}); // { [id]: { percent, loaded, total } }
  const [downloadHistory, setDownloadHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('apkDownloadHistory') || '[]');
    } catch {
      return [];
    }
  });

  // Inspector & Edit modals
  const [inspectedApk, setInspectedApk] = useState(null);
  const [editingApk, setEditingApk] = useState(null);
  const [editForm, setEditForm] = useState({
    appName: '',
    packageName: '',
    versionName: '',
    versionCode: '',
    channel: 'release',
    releaseNotes: '',
  });

  // ADB Device Transfer state
  const [adbAvailable, setAdbAvailable] = useState(true);
  const [adbDevices, setAdbDevices] = useState([]);
  const [selectedSerial, setSelectedSerial] = useState('');
  const [adbPackages, setAdbPackages] = useState([]);
  const [pullPackage, setPullPackage] = useState('');
  const [pullChannel, setPullChannel] = useState('internal');
  const [adbBusy, setAdbBusy] = useState(false);
  const [adbMessage, setAdbMessage] = useState('');

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const checkHealth = useCallback(async (base) => {
    setServerStatus('checking');
    try {
      await axios.get(`${base}/api/health`, { timeout: 4000 });
      setServerStatus('online');
      return true;
    } catch {
      setServerStatus('offline');
      return false;
    }
  }, []);

  const fetchCatalog = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await axios.get(`${apiBase}/api/apk`, {
        params: {
          search: search || undefined,
          channel: channelFilter !== 'all' ? channelFilter : undefined,
        },
      });
      setApks(res.data.apks || []);
      setStats(res.data.stats || null);
      setServerStatus('online');
    } catch (err) {
      setServerStatus('offline');
      setError(
        err.response?.data?.message ||
          `Could not connect to APK server at ${apiBase}. Start Alpalin/server locally or update the API URL.`
      );
    } finally {
      setLoading(false);
    }
  }, [apiBase, search, channelFilter]);

  const fetchAdbDevices = useCallback(
    async (serialForPackages = '') => {
      try {
        const res = await axios.get(`${apiBase}/api/apk/adb/devices`, {
          params: serialForPackages ? { packagesFor: serialForPackages } : undefined,
        });
        setAdbAvailable(res.data.available !== false);
        const devices = res.data.devices || [];
        setAdbDevices(devices);
        if (res.data.message) setAdbMessage(res.data.message);
        if (serialForPackages && Array.isArray(res.data.packages)) {
          setAdbPackages(res.data.packages);
        } else {
          const ready = devices.find((d) => d.state === 'device');
          if (ready && !selectedSerial) {
            setSelectedSerial(ready.serial);
          }
        }
      } catch {
        setAdbDevices([]);
      }
    },
    [apiBase, selectedSerial]
  );

  useEffect(() => {
    checkHealth(apiBase);
    fetchCatalog();
  }, [apiBase, checkHealth, fetchCatalog]);

  useEffect(() => {
    fetchAdbDevices();
  }, [fetchAdbDevices]);

  const handleSaveApiBase = (e) => {
    e.preventDefault();
    const cleaned = apiDraft.trim().replace(/\/+$/, '');
    if (!cleaned) return;
    localStorage.setItem('apkApiUrl', cleaned);
    setApiBase(cleaned);
    setNotice(`Switched APK server endpoint to ${cleaned}`);
  };

  const applyFileSelection = (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.apk')) {
      setError('Please select a valid .apk file.');
      return;
    }
    setError('');
    setNotice('');
    setSelectedFile(file);
    setPreviewInspection(null);
    const baseName = file.name.replace(/\.apk$/i, '');
    setUploadForm((prev) => ({
      ...prev,
      appName: prev.appName || baseName,
    }));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) applyFileSelection(file);
  };

  const handleInspectBeforeUpload = async () => {
    if (!selectedFile) return;
    try {
      setInspectingPreview(true);
      setError('');
      const formData = new FormData();
      formData.append('apk', selectedFile);
      const res = await axios.post(`${apiBase}/api/apk/inspect`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const ins = res.data.inspection;
      setPreviewInspection(ins);
      setUploadForm((prev) => ({
        ...prev,
        appName: ins?.manifest?.appLabel || prev.appName,
        packageName: ins?.manifest?.packageName || prev.packageName,
        versionName: ins?.manifest?.versionName || prev.versionName,
        versionCode:
          ins?.manifest?.versionCode != null
            ? String(ins.manifest.versionCode)
            : prev.versionCode,
      }));
      setNotice('APK inspected successfully before upload.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to inspect selected APK.');
    } finally {
      setInspectingPreview(false);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please choose an .apk file to upload.');
      return;
    }

    try {
      setUploading(true);
      setUploadProgress({ percent: 0, loaded: 0, total: selectedFile.size });
      setError('');
      setNotice('');

      const formData = new FormData();
      formData.append('apk', selectedFile);
      formData.append('appName', uploadForm.appName);
      formData.append('packageName', uploadForm.packageName);
      formData.append('versionName', uploadForm.versionName);
      formData.append('versionCode', uploadForm.versionCode);
      formData.append('channel', uploadForm.channel);
      formData.append('releaseNotes', uploadForm.releaseNotes);
      formData.append('uploadedBy', user.name || user.email || 'local');

      const res = await axios.post(`${apiBase}/api/apk/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          const total = evt.total || selectedFile.size || 1;
          const percent = Math.min(100, Math.round((evt.loaded * 100) / total));
          setUploadProgress({ percent, loaded: evt.loaded, total });
        },
      });

      setNotice(`Uploaded "${res.data.appName}" (v${res.data.versionName}) to local APK catalog.`);
      setSelectedFile(null);
      setPreviewInspection(null);
      setUploadForm({
        appName: '',
        packageName: '',
        versionName: '',
        versionCode: '',
        channel: 'release',
        releaseNotes: '',
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
      await fetchCatalog();
    } catch (err) {
      setError(err.response?.data?.message || 'APK upload failed.');
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(null), 1500);
    }
  };

  const handleDownload = async (apk) => {
    const startedAt = performance.now();
    setError('');
    try {
      setDownloadProgress((prev) => ({
        ...prev,
        [apk.id]: { percent: 0, loaded: 0, total: apk.size || 0 },
      }));

      const res = await axios.get(`${apiBase}/api/apk/${apk.id}/download`, {
        responseType: 'blob',
        onDownloadProgress: (evt) => {
          const total = evt.total || apk.size || 1;
          const percent = Math.min(100, Math.round((evt.loaded * 100) / total));
          setDownloadProgress((prev) => ({
            ...prev,
            [apk.id]: { percent, loaded: evt.loaded, total },
          }));
        },
      });

      const blob = res.data;
      const computedSha = await computeBlobSha256(blob);
      const verified = computedSha && apk.sha256 ? computedSha === apk.sha256 : null;

      const filename =
        apk.originalFilename || `${apk.appName || 'app'}-${apk.versionName || '1.0'}.apk`;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      const durationMs = Math.round(performance.now() - startedAt);
      const historyItem = {
        id: `${apk.id}-${Date.now()}`,
        apkId: apk.id,
        appName: apk.appName,
        versionName: apk.versionName,
        filename,
        size: blob.size || apk.size,
        verified,
        durationMs,
        at: new Date().toISOString(),
      };
      setDownloadHistory((prev) => {
        const next = [historyItem, ...prev].slice(0, 25);
        localStorage.setItem('apkDownloadHistory', JSON.stringify(next));
        return next;
      });

      setNotice(
        `Downloaded ${filename} (${formatBytes(blob.size || apk.size)})${
          verified === true ? ' — SHA-256 verified' : ''
        }.`
      );
      await fetchCatalog();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to download ${apk.appName}.`);
    } finally {
      setTimeout(() => {
        setDownloadProgress((prev) => {
          const copy = { ...prev };
          delete copy[apk.id];
          return copy;
        });
      }, 1000);
    }
  };

  const handleCopySha = async (sha256) => {
    if (!sha256) return;
    try {
      await navigator.clipboard.writeText(sha256);
      setNotice('Copied SHA-256 checksum to clipboard.');
    } catch {
      setNotice(`SHA-256: ${sha256}`);
    }
  };

  const openEditModal = (apk) => {
    setEditingApk(apk);
    setEditForm({
      appName: apk.appName || '',
      packageName: apk.packageName || '',
      versionName: apk.versionName || '',
      versionCode: apk.versionCode != null ? String(apk.versionCode) : '',
      channel: apk.channel || 'release',
      releaseNotes: apk.releaseNotes || '',
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingApk) return;
    try {
      await axios.patch(`${apiBase}/api/apk/${editingApk.id}`, editForm);
      setEditingApk(null);
      setNotice(`Updated metadata for "${editForm.appName}".`);
      await fetchCatalog();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update APK metadata.');
    }
  };

  const handleDeleteApk = async (apk) => {
    if (!window.confirm(`Delete "${apk.appName}" (${apk.originalFilename}) from disk?`)) return;
    try {
      await axios.delete(`${apiBase}/api/apk/${apk.id}`);
      if (inspectedApk?.id === apk.id) setInspectedApk(null);
      setNotice(`Deleted "${apk.appName}" from local storage.`);
      await fetchCatalog();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete APK.');
    }
  };

  const handleAdbInstall = async (apk) => {
    if (!selectedSerial) {
      setError('Select a connected ADB device first.');
      return;
    }
    try {
      setAdbBusy(true);
      setAdbMessage(`Installing ${apk.appName} onto ${selectedSerial}...`);
      const res = await axios.post(`${apiBase}/api/apk/${apk.id}/adb/install`, {
        serial: selectedSerial,
      });
      setAdbMessage(`Installed ${apk.appName} on ${selectedSerial}: ${res.data.message}`);
      setNotice(`Installed ${apk.appName} onto ${selectedSerial}.`);
      await fetchCatalog();
    } catch (err) {
      const msg = err.response?.data?.message || 'ADB install failed.';
      setAdbMessage(msg);
      setError(msg);
    } finally {
      setAdbBusy(false);
    }
  };

  const handleAdbPull = async (e) => {
    e.preventDefault();
    if (!selectedSerial || !pullPackage.trim()) {
      setError('Select an ADB device and enter/select a package name to pull.');
      return;
    }
    try {
      setAdbBusy(true);
      setError('');
      setAdbMessage(`Pulling ${pullPackage.trim()} from ${selectedSerial}...`);
      const res = await axios.post(`${apiBase}/api/apk/adb/pull`, {
        serial: selectedSerial,
        packageName: pullPackage.trim(),
        channel: pullChannel,
      });
      setAdbMessage(`Pulled ${res.data.apk?.appName} into APK catalog.`);
      setNotice(`Pulled ${pullPackage.trim()} from ${selectedSerial} into local catalog.`);
      setPullPackage('');
      await fetchCatalog();
    } catch (err) {
      const msg = err.response?.data?.message || 'ADB pull failed.';
      setAdbMessage(msg);
      setError(msg);
    } finally {
      setAdbBusy(false);
    }
  };

  const clearClientHistory = () => {
    localStorage.removeItem('apkDownloadHistory');
    setDownloadHistory([]);
  };

  const handleImportUrlSubmit = async (e) => {
    e.preventDefault();
    if (!importUrl.trim()) {
      setError('Please enter an .apk download URL.');
      return;
    }
    try {
      setUploading(true);
      setError('');
      setNotice('');
      const res = await axios.post(`${apiBase}/api/apk/import-url`, {
        url: importUrl.trim(),
        appName: uploadForm.appName,
        packageName: uploadForm.packageName,
        versionName: uploadForm.versionName,
        versionCode: uploadForm.versionCode,
        channel: uploadForm.channel,
        releaseNotes: uploadForm.releaseNotes,
      });
      setNotice(`Imported "${res.data.appName}" (v${res.data.versionName}) from URL.`);
      setImportUrl('');
      setUploadForm({
        appName: '',
        packageName: '',
        versionName: '',
        versionCode: '',
        channel: 'release',
        releaseNotes: '',
      });
      await fetchCatalog();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to import APK from URL.');
    } finally {
      setUploading(false);
    }
  };

  const handleCopyDownloadUrl = async (apk) => {
    const url = `${apiBase}/api/apk/${apk.id}/download`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice(`Copied direct download link for ${apk.appName}.`);
    } catch {
      setNotice(`Direct download link: ${url}`);
    }
  };

  const handleExportCatalogJson = () => {
    const blob = new Blob([JSON.stringify(apks, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `alpalin-apk-catalog-${Date.now()}.json`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const readyDevices = adbDevices.filter((d) => d.state === 'device');

  return (
    <div className="dashboard">
      <Navbar
        subtitle="APK Distribution & Device Hub"
        rightSlot={
          <span className={`server-pill server-${serverStatus}`}>
            <span className="status-dot" />
            {serverStatus === 'online'
              ? 'Local Server Online'
              : serverStatus === 'checking'
                ? 'Checking Server...'
                : 'Server Offline'}
          </span>
        }
      />

      <main className="dash-main">
        {/* Local Server Endpoint Bar */}
        <section className="apk-server-bar">
          <form onSubmit={handleSaveApiBase} className="apk-server-form">
            <label htmlFor="apk-api-url">Local APK API Endpoint</label>
            <input
              id="apk-api-url"
              type="url"
              value={apiDraft}
              onChange={(e) => setApiDraft(e.target.value)}
              placeholder="http://localhost:5000"
            />
            <button type="submit" className="btn btn-secondary">
              Connect
            </button>
            <button type="button" className="btn btn-ghost" onClick={fetchCatalog}>
              ↻ Refresh
            </button>
          </form>
        </section>

        {/* Stats Cards */}
        <section className="stats-grid">
          <div className="stat-card stat-blue">
            <div className="stat-icon">📲</div>
            <div className="stat-info">
              <span className="stat-value">{stats?.totalApks ?? apks.length}</span>
              <span className="stat-label">Stored APKs</span>
            </div>
          </div>
          <div className="stat-card stat-purple">
            <div className="stat-icon">💾</div>
            <div className="stat-info">
              <span className="stat-value">{formatBytes(stats?.totalSize || 0)}</span>
              <span className="stat-label">Disk Usage</span>
            </div>
          </div>
          <div className="stat-card stat-green">
            <div className="stat-icon">⬇️</div>
            <div className="stat-info">
              <span className="stat-value">{stats?.totalDownloads ?? 0}</span>
              <span className="stat-label">Total Downloads</span>
            </div>
          </div>
          <div className="stat-card stat-gold">
            <div className="stat-icon">🛡️</div>
            <div className="stat-info">
              <span className="stat-value">{stats?.signedCount ?? 0}</span>
              <span className="stat-label">Signed Builds</span>
            </div>
          </div>
          <div className="stat-card stat-orange">
            <div className="stat-icon">🔌</div>
            <div className="stat-info">
              <span className="stat-value">{readyDevices.length}</span>
              <span className="stat-label">ADB Devices</span>
            </div>
          </div>
        </section>

        {error && <div className="alert alert-error">{error}</div>}
        {notice && <div className="alert alert-success">{notice}</div>}

        {/* Upload & Inspector Card */}
        <section className="form-card apk-upload-card">
          <div className="form-header">
            <div className="apk-mode-tabs">
              <button
                type="button"
                className={`btn btn-sm ${uploadMode === 'file' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setUploadMode('file')}
              >
                ⬆️ Upload .APK File
              </button>
              <button
                type="button"
                className={`btn btn-sm ${uploadMode === 'url' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setUploadMode('url')}
              >
                🌐 Import from URL
              </button>
            </div>
            {uploadMode === 'file' && selectedFile && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleInspectBeforeUpload}
                disabled={inspectingPreview || uploading}
              >
                {inspectingPreview ? 'Inspecting...' : '🔍 Inspect Before Upload'}
              </button>
            )}
          </div>

          <form
            onSubmit={uploadMode === 'file' ? handleUploadSubmit : handleImportUrlSubmit}
            className="product-form"
          >
            {uploadMode === 'file' ? (
              <div
                className={`apk-dropzone ${dragActive ? 'apk-dropzone-active' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".apk"
                  style={{ display: 'none' }}
                  onChange={(e) => applyFileSelection(e.target.files?.[0])}
                />
                {selectedFile ? (
                  <div className="apk-file-picked">
                    <strong>📦 {selectedFile.name}</strong>
                    <span>{formatBytes(selectedFile.size)} • Ready to inspect or upload</span>
                  </div>
                ) : (
                  <div className="apk-dropzone-prompt">
                    <strong>Drop an .apk file here or click to browse</strong>
                    <span>Supports signed/unsigned Android APKs up to 500 MB</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="form-group">
                <label>Direct APK Download URL</label>
                <input
                  type="url"
                  value={importUrl}
                  onChange={(e) => setImportUrl(e.target.value)}
                  placeholder="https://example.com/releases/app-release.apk"
                  required
                />
              </div>
            )}

            {previewInspection && (
              <div className="apk-preview-strip">
                <span>
                  <strong>ZIP:</strong> {previewInspection.isValidZip ? 'Valid' : 'Non-ZIP'}
                </span>
                <span>
                  <strong>Manifest:</strong>{' '}
                  {previewInspection.manifest?.packageName || (previewInspection.hasManifest ? 'Present' : 'Missing')}
                </span>
                <span>
                  <strong>Signed:</strong> {previewInspection.isSigned ? 'Yes' : 'Unsigned'}
                </span>
                <span>
                  <strong>DEX:</strong> {previewInspection.dexCount}
                </span>
                <span>
                  <strong>ABIs:</strong>{' '}
                  {previewInspection.abis?.length ? previewInspection.abis.join(', ') : 'Universal'}
                </span>
                <span>
                  <strong>SHA-256:</strong> {previewInspection.sha256.slice(0, 12)}…
                </span>
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label>App Name</label>
                <input
                  type="text"
                  value={uploadForm.appName}
                  onChange={(e) => setUploadForm({ ...uploadForm, appName: e.target.value })}
                  placeholder="e.g. Alpalin Mobile"
                />
              </div>
              <div className="form-group">
                <label>Package Name</label>
                <input
                  type="text"
                  value={uploadForm.packageName}
                  onChange={(e) => setUploadForm({ ...uploadForm, packageName: e.target.value })}
                  placeholder="e.g. com.alpalin.mobile"
                />
              </div>
            </div>

            <div className="form-row apk-form-row-3">
              <div className="form-group">
                <label>Version Name</label>
                <input
                  type="text"
                  value={uploadForm.versionName}
                  onChange={(e) => setUploadForm({ ...uploadForm, versionName: e.target.value })}
                  placeholder="1.0.0"
                />
              </div>
              <div className="form-group">
                <label>Version Code</label>
                <input
                  type="number"
                  min="1"
                  value={uploadForm.versionCode}
                  onChange={(e) => setUploadForm({ ...uploadForm, versionCode: e.target.value })}
                  placeholder="1"
                />
              </div>
              <div className="form-group">
                <label>Release Channel</label>
                <select
                  value={uploadForm.channel}
                  onChange={(e) => setUploadForm({ ...uploadForm, channel: e.target.value })}
                >
                  {CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Release Notes</label>
              <textarea
                rows="2"
                value={uploadForm.releaseNotes}
                onChange={(e) => setUploadForm({ ...uploadForm, releaseNotes: e.target.value })}
                placeholder="What changed in this build?"
              />
            </div>

            {uploadProgress && (
              <div className="apk-progress-wrap">
                <div className="apk-progress-meta">
                  <span>Uploading {selectedFile?.name}</span>
                  <span>
                    {uploadProgress.percent}% ({formatBytes(uploadProgress.loaded)} /{' '}
                    {formatBytes(uploadProgress.total)})
                  </span>
                </div>
                <div className="apk-progress-track">
                  <div
                    className="apk-progress-bar"
                    style={{ width: `${uploadProgress.percent}%` }}
                  />
                </div>
              </div>
            )}

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={uploading || (uploadMode === 'file' ? !selectedFile : !importUrl.trim())}
              >
                {uploading
                  ? uploadMode === 'file'
                    ? 'Uploading...'
                    : 'Importing...'
                  : uploadMode === 'file'
                    ? 'Upload APK to Catalog'
                    : 'Fetch & Import APK'}
              </button>
            </div>
          </form>
        </section>

        {/* Catalog Filter Toolbar */}
        <section className="toolbar">
          <input
            className="search-input"
            type="text"
            placeholder="🔍 Search by app name, package, version, or SHA-256..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="toolbar-actions apk-channel-filters">
            {['all', ...CHANNELS].map((ch) => (
              <button
                key={ch}
                type="button"
                className={`btn btn-sm ${
                  channelFilter === ch ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => setChannelFilter(ch)}
              >
                {ch.toUpperCase()}
              </button>
            ))}
            {apks.length > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={handleExportCatalogJson}
              >
                ⬇ Export JSON
              </button>
            )}
          </div>
        </section>

        {/* APK Catalog Table */}
        <section className="table-card">
          {loading ? (
            <div className="loading">Loading APK catalog...</div>
          ) : apks.length === 0 ? (
            <div className="empty-state">
              <p>No APKs stored yet.</p>
              <p className="empty-hint">
                Upload an .apk above or pull one from a connected Android device via ADB.
              </p>
            </div>
          ) : (
            <table className="products-table">
              <thead>
                <tr>
                  <th>Application</th>
                  <th>Version &amp; Build</th>
                  <th>Channel</th>
                  <th>Size &amp; SHA-256</th>
                  <th>Downloads</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {apks.map((apk) => {
                  const dl = downloadProgress[apk.id];
                  return (
                    <tr key={apk.id}>
                      <td>
                        <div className="product-name">{apk.appName}</div>
                        <div className="apk-pkg-line">
                          <code>{apk.packageName || 'unknown.package'}</code>
                        </div>
                        {apk.releaseNotes && (
                          <div className="product-desc">{apk.releaseNotes}</div>
                        )}
                      </td>
                      <td>
                        <div className="apk-version-cell">
                          <strong>v{apk.versionName || '1.0.0'}</strong>
                          {apk.versionCode != null && (
                            <span className="apk-muted"> (build {apk.versionCode})</span>
                          )}
                        </div>
                        <div className="apk-badges-row">
                          <span
                            className={`apk-mini-badge ${
                              apk.inspection?.isSigned ? 'badge-ok' : 'badge-warn'
                            }`}
                          >
                            {apk.inspection?.isSigned ? 'Signed' : 'Unsigned'}
                          </span>
                          {apk.inspection?.isValidZip === false && (
                            <span className="apk-mini-badge badge-danger">Non-ZIP</span>
                          )}
                          {apk.inspection?.abis?.slice(0, 2).map((abi) => (
                            <span key={abi} className="apk-mini-badge badge-neutral">
                              {abi}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span className={`category-badge channel-${apk.channel || 'release'}`}>
                          {(apk.channel || 'release').toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <div className="price">{formatBytes(apk.size)}</div>
                        {apk.sha256 && (
                          <button
                            type="button"
                            className="apk-sha-btn"
                            title={`Copy SHA-256: ${apk.sha256}`}
                            onClick={() => handleCopySha(apk.sha256)}
                          >
                            {apk.sha256.slice(0, 12)}… 📋
                          </button>
                        )}
                      </td>
                      <td>
                        <span className="stock-badge stock-ok">{apk.downloadCount || 0}</span>
                        {dl && (
                          <div className="apk-progress-track apk-progress-inline">
                            <div
                              className="apk-progress-bar"
                              style={{ width: `${dl.percent}%` }}
                            />
                          </div>
                        )}
                      </td>
                      <td className="actions-cell apk-actions-wrap">
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => handleDownload(apk)}
                          disabled={Boolean(dl)}
                          title="Download APK"
                        >
                          {dl ? `${dl.percent}%` : '⬇️ Download'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => handleCopyDownloadUrl(apk)}
                          title="Copy Direct Download Link"
                        >
                          🔗
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => setInspectedApk(apk)}
                          title="Inspect APK Details"
                        >
                          🔍
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-edit"
                          onClick={() => openEditModal(apk)}
                          title="Edit Metadata"
                        >
                          ✏️
                        </button>
                        {selectedSerial && (
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => handleAdbInstall(apk)}
                            disabled={adbBusy}
                            title={`Install to ${selectedSerial}`}
                          >
                            📲 ADB
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm btn-delete"
                          onClick={() => handleDeleteApk(apk)}
                          title="Delete APK"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        {/* Bottom Grid: ADB Device Transfer + Client Download History */}
        <section className="apk-bottom-grid">
          {/* ADB Device Transfer */}
          <div className="form-card">
            <div className="form-header">
              <h3>🔌 Android ADB Device Transfer</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fetchAdbDevices(selectedSerial)}
              >
                ↻ Scan Devices
              </button>
            </div>

            {!adbAvailable ? (
              <p className="apk-muted">
                ADB executable was not detected on this host. Install Android platform-tools or set{' '}
                <code>ADB_PATH</code> on the server to push/pull APKs over USB.
              </p>
            ) : adbDevices.length === 0 ? (
              <p className="apk-muted">
                No Android devices connected via ADB. Enable USB debugging on your phone or start an
                Android emulator, then click Scan Devices.
              </p>
            ) : (
              <div className="product-form">
                <div className="form-group">
                  <label>Connected Device</label>
                  <div className="apk-inline-row">
                    <select
                      value={selectedSerial}
                      onChange={(e) => {
                        setSelectedSerial(e.target.value);
                        fetchAdbDevices(e.target.value);
                      }}
                    >
                      <option value="">Select device...</option>
                      {adbDevices.map((dev) => (
                        <option key={dev.serial} value={dev.serial} disabled={dev.state !== 'device'}>
                          {dev.model || dev.device || dev.serial} ({dev.serial}) — {dev.state}
                          {dev.androidVersion ? ` • Android ${dev.androidVersion}` : ''}
                        </option>
                      ))}
                    </select>
                    {selectedSerial && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => fetchAdbDevices(selectedSerial)}
                      >
                        List Apps
                      </button>
                    )}
                  </div>
                </div>

                <form onSubmit={handleAdbPull} className="product-form">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Pull Installed Package from Device</label>
                      <input
                        type="text"
                        list="adb-installed-packages"
                        value={pullPackage}
                        onChange={(e) => setPullPackage(e.target.value)}
                        placeholder="com.example.app"
                      />
                      <datalist id="adb-installed-packages">
                        {adbPackages.map((pkg) => (
                          <option key={pkg} value={pkg} />
                        ))}
                      </datalist>
                    </div>
                    <div className="form-group">
                      <label>Target Catalog Channel</label>
                      <select
                        value={pullChannel}
                        onChange={(e) => setPullChannel(e.target.value)}
                      >
                        {CHANNELS.map((ch) => (
                          <option key={ch} value={ch}>
                            {ch.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-actions">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={adbBusy || !selectedSerial || !pullPackage.trim()}
                    >
                      {adbBusy ? 'Working...' : '⬇️ Pull APK from Device'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {adbMessage && <div className="apk-adb-log">{adbMessage}</div>}
          </div>

          {/* Client Download History */}
          <div className="form-card">
            <div className="form-header">
              <h3>📜 Recent Downloads</h3>
              {downloadHistory.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={clearClientHistory}
                >
                  Clear
                </button>
              )}
            </div>
            {downloadHistory.length === 0 ? (
              <p className="apk-muted">
                No downloads recorded in this browser yet. Click Download on any APK above to start.
              </p>
            ) : (
              <ul className="apk-history-list">
                {downloadHistory.map((item) => (
                  <li key={item.id} className="apk-history-item">
                    <div>
                      <strong>{item.appName}</strong>{' '}
                      <span className="apk-muted">v{item.versionName}</span>
                      <div className="apk-muted">
                        {item.filename} • {formatBytes(item.size)} • {item.durationMs}ms
                      </div>
                    </div>
                    <div className="apk-history-right">
                      {item.verified === true && (
                        <span className="apk-mini-badge badge-ok">SHA-256 OK</span>
                      )}
                      {item.verified === false && (
                        <span className="apk-mini-badge badge-danger">Hash Mismatch</span>
                      )}
                      <span className="apk-muted">{formatDate(item.at)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Inspector Modal */}
        {inspectedApk && (
          <div className="apk-modal-backdrop" onClick={() => setInspectedApk(null)}>
            <div className="apk-modal" onClick={(e) => e.stopPropagation()}>
              <div className="form-header">
                <h3>🔍 APK Inspection: {inspectedApk.appName}</h3>
                <button className="btn btn-ghost" onClick={() => setInspectedApk(null)}>
                  ✕
                </button>
              </div>

              <div className="apk-inspect-grid">
                <div>
                  <span className="apk-muted">Package Name</span>
                  <div>
                    <code>{inspectedApk.packageName}</code>
                  </div>
                </div>
                <div>
                  <span className="apk-muted">Version</span>
                  <div>
                    v{inspectedApk.versionName} (code {inspectedApk.versionCode ?? '—'})
                  </div>
                </div>
                <div>
                  <span className="apk-muted">SDK Targets</span>
                  <div>
                    minSdk {inspectedApk.inspection?.manifest?.minSdkVersion ?? '—'} / targetSdk{' '}
                    {inspectedApk.inspection?.manifest?.targetSdkVersion ?? '—'}
                  </div>
                </div>
                <div>
                  <span className="apk-muted">Archive &amp; Signing</span>
                  <div>
                    {inspectedApk.inspection?.isValidZip ? 'Valid ZIP' : 'Non-ZIP'} •{' '}
                    {inspectedApk.inspection?.isSigned ? 'Signed' : 'Unsigned'} •{' '}
                    {inspectedApk.inspection?.entryCount ?? 0} entries
                  </div>
                </div>
                <div>
                  <span className="apk-muted">DEX &amp; Native ABIs</span>
                  <div>
                    {inspectedApk.inspection?.dexCount ?? 0} DEX •{' '}
                    {inspectedApk.inspection?.abis?.length
                      ? inspectedApk.inspection.abis.join(', ')
                      : 'No native libs'}
                  </div>
                </div>
                <div>
                  <span className="apk-muted">Uploaded</span>
                  <div>
                    {formatDate(inspectedApk.uploadedAt)} by {inspectedApk.uploadedBy || 'local'}
                  </div>
                </div>
              </div>

              <div className="apk-hash-box">
                <div>
                  <strong>SHA-256:</strong> <code>{inspectedApk.sha256}</code>
                </div>
                <div>
                  <strong>MD5:</strong> <code>{inspectedApk.md5}</code>
                </div>
              </div>

              <div className="apk-inspect-section">
                <strong>
                  Permissions ({inspectedApk.inspection?.manifest?.permissions?.length || 0})
                </strong>
                {inspectedApk.inspection?.manifest?.permissions?.length ? (
                  <div className="apk-perm-list">
                    {inspectedApk.inspection.manifest.permissions.map((p) => (
                      <code key={p}>{p}</code>
                    ))}
                  </div>
                ) : (
                  <p className="apk-muted">No permissions extracted from manifest.</p>
                )}
              </div>

              {inspectedApk.downloadHistory?.length > 0 && (
                <div className="apk-inspect-section">
                  <strong>Server Download Log ({inspectedApk.downloadHistory.length})</strong>
                  <ul className="apk-history-list">
                    {inspectedApk.downloadHistory.slice(0, 8).map((evt, idx) => (
                      <li key={idx} className="apk-history-item">
                        <span>{evt.source || 'web'}</span>
                        <span className="apk-muted">{formatDate(evt.at)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Edit Metadata Modal */}
        {editingApk && (
          <div className="apk-modal-backdrop" onClick={() => setEditingApk(null)}>
            <div className="apk-modal" onClick={(e) => e.stopPropagation()}>
              <div className="form-header">
                <h3>✏️ Edit APK Metadata</h3>
                <button className="btn btn-ghost" onClick={() => setEditingApk(null)}>
                  ✕
                </button>
              </div>
              <form onSubmit={handleEditSubmit} className="product-form">
                <div className="form-row">
                  <div className="form-group">
                    <label>App Name</label>
                    <input
                      type="text"
                      value={editForm.appName}
                      onChange={(e) => setEditForm({ ...editForm, appName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Package Name</label>
                    <input
                      type="text"
                      value={editForm.packageName}
                      onChange={(e) => setEditForm({ ...editForm, packageName: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-row apk-form-row-3">
                  <div className="form-group">
                    <label>Version Name</label>
                    <input
                      type="text"
                      value={editForm.versionName}
                      onChange={(e) => setEditForm({ ...editForm, versionName: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Version Code</label>
                    <input
                      type="number"
                      value={editForm.versionCode}
                      onChange={(e) => setEditForm({ ...editForm, versionCode: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Channel</label>
                    <select
                      value={editForm.channel}
                      onChange={(e) => setEditForm({ ...editForm, channel: e.target.value })}
                    >
                      {CHANNELS.map((ch) => (
                        <option key={ch} value={ch}>
                          {ch.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Release Notes</label>
                  <textarea
                    rows="3"
                    value={editForm.releaseNotes}
                    onChange={(e) => setEditForm({ ...editForm, releaseNotes: e.target.value })}
                  />
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setEditingApk(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
