import 'dart:async';
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/apk_models.dart';
import '../services/apk_api_service.dart';
import '../services/native_installer.dart';

class TransferController extends ChangeNotifier {
  static const String _prefBaseUrlKey = 'apk_api_base_url';
  static const String _prefHistoryKey = 'apk_transfer_history';
  static const String defaultBaseUrl = 'http://10.0.2.2:5000';

  final ApkApiService _api;
  SharedPreferences? _prefs;
  Directory? _downloadsDir;

  bool _initialized = false;
  bool _serverChecking = false;
  bool _serverOnline = false;
  int? _serverLatencyMs;
  String? _serverError;

  bool _catalogLoading = false;
  String? _catalogError;
  List<ApkRecord> _apks = [];
  CatalogStats _stats = const CatalogStats();
  String _searchQuery = '';
  String _selectedChannel = 'all';

  final List<TransferTask> _tasks = [];
  final Map<String, CancelToken> _cancelTokens = {};
  final Map<String, _SpeedTracker> _speedTrackers = {};

  TransferController({ApkApiService? apiService})
      : _api = apiService ?? ApkApiService(baseUrl: defaultBaseUrl);

  bool get initialized => _initialized;
  String get baseUrl => _api.baseUrl;
  bool get serverChecking => _serverChecking;
  bool get serverOnline => _serverOnline;
  int? get serverLatencyMs => _serverLatencyMs;
  String? get serverError => _serverError;

  bool get catalogLoading => _catalogLoading;
  String? get catalogError => _catalogError;
  List<ApkRecord> get apks => List.unmodifiable(_apks);
  CatalogStats get stats => _stats;
  String get searchQuery => _searchQuery;
  String get selectedChannel => _selectedChannel;
  String get downloadsDirPath => _downloadsDir?.path ?? '';

  List<TransferTask> get tasks => List.unmodifiable(_tasks);

  List<TransferTask> get activeTasks =>
      _tasks.where((t) => t.status == TransferStatus.running).toList();

  List<TransferTask> get finishedTasks =>
      _tasks.where((t) => t.status != TransferStatus.running).toList();

  TransferTask? activeTransferForApk(String apkId) {
    for (final t in _tasks) {
      if (t.apkId == apkId && t.status == TransferStatus.running) {
        return t;
      }
    }
    return null;
  }

  Future<void> init() async {
    if (_initialized) return;
    _prefs = await SharedPreferences.getInstance();

    final savedUrl = _prefs?.getString(_prefBaseUrlKey);
    if (savedUrl != null && savedUrl.trim().isNotEmpty) {
      _api.updateBaseUrl(savedUrl);
    }

    final rawHistory = _prefs?.getString(_prefHistoryKey);
    if (rawHistory != null && rawHistory.isNotEmpty) {
      try {
        _tasks
          ..clear()
          ..addAll(TransferTask.decodeList(rawHistory));
      } catch (_) {
        // Ignore malformed local history
      }
    }

    _downloadsDir = await _resolveDownloadsDirectory();
    _initialized = true;
    notifyListeners();

    await refreshAll();
  }

  Future<Directory> _resolveDownloadsDirectory() async {
    // Support directory maps to Context.getFilesDir() on Android, which matches
    // <files-path> in res/xml/file_paths.xml for FileProvider APK installs.
    final baseDir = await getApplicationSupportDirectory();
    final dir = Directory('${baseDir.path}${Platform.pathSeparator}downloads');
    if (!await dir.exists()) {
      await dir.create(recursive: true);
    }
    return dir;
  }

  Future<void> setApiBaseUrl(String rawUrl) async {
    final normalized = ApkApiService.normalizeBaseUrl(rawUrl);
    _api.updateBaseUrl(normalized);
    await _prefs?.setString(_prefBaseUrlKey, normalized);
    notifyListeners();
    await refreshAll();
  }

  Future<void> checkServerHealth() async {
    _serverChecking = true;
    _serverError = null;
    notifyListeners();

    try {
      final latency = await _api.checkHealth();
      _serverOnline = true;
      _serverLatencyMs = latency;
      _serverError = null;
    } catch (e) {
      _serverOnline = false;
      _serverLatencyMs = null;
      _serverError = e.toString();
    } finally {
      _serverChecking = false;
      notifyListeners();
    }
  }

  Future<void> fetchCatalog() async {
    _catalogLoading = true;
    _catalogError = null;
    notifyListeners();

    try {
      final res = await _api.fetchCatalog(
        search: _searchQuery,
        channel: _selectedChannel,
      );
      _apks = res.apks;
      _stats = res.stats;
      _serverOnline = true;
      _serverError = null;
    } catch (e) {
      _catalogError = e.toString();
      _serverOnline = false;
    } finally {
      _catalogLoading = false;
      notifyListeners();
    }
  }

  Future<void> refreshAll() async {
    await Future.wait([
      checkServerHealth(),
      fetchCatalog(),
    ]);
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    fetchCatalog();
  }

  void setSelectedChannel(String channel) {
    _selectedChannel = channel;
    fetchCatalog();
  }

  Future<ApkInspection> inspectApkFile(File file) {
    return _api.inspectApkFile(file);
  }

  Future<TransferTask> startUpload({
    required File file,
    required String appName,
    required String packageName,
    required String versionName,
    String? versionCode,
    required String channel,
    required String releaseNotes,
  }) async {
    final totalSize = await file.length();
    final filename = file.uri.pathSegments.isNotEmpty
        ? file.uri.pathSegments.last
        : 'upload.apk';
    final taskId = 'up-${DateTime.now().microsecondsSinceEpoch}';
    final cancelToken = CancelToken();

    final initial = TransferTask(
      id: taskId,
      type: TransferType.upload,
      title: appName.trim().isNotEmpty ? appName.trim() : filename,
      filename: filename,
      source: _api.baseUrl,
      bytesTransferred: 0,
      totalBytes: totalSize,
      status: TransferStatus.running,
      localPath: file.path,
      createdAt: DateTime.now(),
    );

    _registerTask(initial, cancelToken);

    try {
      final uploaded = await _api.uploadApk(
        file: file,
        appName: appName,
        packageName: packageName,
        versionName: versionName,
        versionCode: versionCode,
        channel: channel,
        releaseNotes: releaseNotes,
        cancelToken: cancelToken,
        onSendProgress: (sent, total) {
          _updateProgress(taskId, sent, total > 0 ? total : totalSize);
        },
      );

      final done = _finishTask(
        taskId,
        status: TransferStatus.completed,
        bytesTransferred: totalSize,
        totalBytes: totalSize,
        actualSha256: uploaded.sha256,
        checksumVerified: uploaded.sha256 != null,
      );
      await fetchCatalog();
      return done;
    } catch (e) {
      final isCancelled = cancelToken.isCancelled;
      return _finishTask(
        taskId,
        status: isCancelled ? TransferStatus.cancelled : TransferStatus.failed,
        error: isCancelled ? 'Upload cancelled' : e.toString(),
      );
    }
  }

  Future<ApkRecord> importUrlToServer({
    required String url,
    required String appName,
    required String packageName,
    required String versionName,
    String? versionCode,
    required String channel,
    required String releaseNotes,
  }) async {
    final record = await _api.importFromUrl(
      url: url,
      appName: appName,
      packageName: packageName,
      versionName: versionName,
      versionCode: versionCode,
      channel: channel,
      releaseNotes: releaseNotes,
    );
    await fetchCatalog();
    return record;
  }

  Future<TransferTask> startCatalogDownload(ApkRecord apk) async {
    final dir = _downloadsDir ?? await _resolveDownloadsDirectory();
    _downloadsDir = dir;

    final safeName = _sanitizeFilename(
      apk.originalFilename.isNotEmpty
          ? apk.originalFilename
          : '${apk.appName}-${apk.versionName}.apk',
    );
    final savePath = _uniquePath(dir.path, safeName);
    final taskId = 'dl-${DateTime.now().microsecondsSinceEpoch}';
    final cancelToken = CancelToken();

    final initial = TransferTask(
      id: taskId,
      type: TransferType.catalogDownload,
      title: '${apk.appName} v${apk.versionName}',
      filename: safeName,
      source: '${_api.baseUrl}/api/apk/${apk.id}/download',
      bytesTransferred: 0,
      totalBytes: apk.size,
      status: TransferStatus.running,
      localPath: savePath,
      apkId: apk.id,
      expectedSha256: apk.sha256,
      createdAt: DateTime.now(),
    );

    _registerTask(initial, cancelToken);

    try {
      final res = await _api.downloadCatalogApk(
        apk: apk,
        savePath: savePath,
        cancelToken: cancelToken,
        onReceiveProgress: (received, total) {
          _updateProgress(taskId, received, total > 0 ? total : apk.size);
        },
      );

      final fileSize = await File(savePath).length();
      final actualSha = await NativeInstaller.computeFileSha256(savePath);
      final expected = apk.sha256 ?? res.headerSha256;
      final verified = expected != null && expected.isNotEmpty
          ? actualSha.toLowerCase() == expected.toLowerCase()
          : null;

      final done = _finishTask(
        taskId,
        status: TransferStatus.completed,
        bytesTransferred: fileSize,
        totalBytes: fileSize,
        expectedSha256: expected,
        actualSha256: actualSha,
        checksumVerified: verified,
      );
      await fetchCatalog();
      return done;
    } catch (e) {
      final isCancelled = cancelToken.isCancelled;
      return _finishTask(
        taskId,
        status: isCancelled ? TransferStatus.cancelled : TransferStatus.failed,
        error: isCancelled ? 'Download cancelled' : e.toString(),
      );
    }
  }

  Future<TransferTask> startDirectUrlDownload(
    String rawUrl, {
    String? customFilename,
  }) async {
    final trimmedUrl = rawUrl.trim();
    final parsed = Uri.tryParse(trimmedUrl);
    if (parsed == null ||
        (!parsed.isScheme('http') && !parsed.isScheme('https'))) {
      throw const ApkApiException('Enter a valid http:// or https:// URL');
    }

    final dir = _downloadsDir ?? await _resolveDownloadsDirectory();
    _downloadsDir = dir;

    final pathSeg =
        parsed.pathSegments.isNotEmpty ? parsed.pathSegments.last : '';
    final derivedName = (customFilename != null && customFilename.trim().isNotEmpty)
        ? customFilename.trim()
        : (pathSeg.isNotEmpty ? pathSeg : 'download-${DateTime.now().millisecondsSinceEpoch}.apk');
    final safeName = _sanitizeFilename(derivedName);
    final savePath = _uniquePath(dir.path, safeName);

    final taskId = 'url-${DateTime.now().microsecondsSinceEpoch}';
    final cancelToken = CancelToken();

    final initial = TransferTask(
      id: taskId,
      type: TransferType.urlDownload,
      title: safeName,
      filename: safeName,
      source: trimmedUrl,
      bytesTransferred: 0,
      totalBytes: 0,
      status: TransferStatus.running,
      localPath: savePath,
      createdAt: DateTime.now(),
    );

    _registerTask(initial, cancelToken);

    try {
      final res = await _api.downloadDirectUrl(
        url: trimmedUrl,
        savePath: savePath,
        cancelToken: cancelToken,
        onReceiveProgress: (received, total) {
          _updateProgress(taskId, received, total > 0 ? total : 0);
        },
      );

      final fileSize = await File(savePath).length();
      final actualSha = await NativeInstaller.computeFileSha256(savePath);
      final expected = res.headerSha256;
      final verified = expected != null && expected.isNotEmpty
          ? actualSha.toLowerCase() == expected.toLowerCase()
          : null;

      return _finishTask(
        taskId,
        status: TransferStatus.completed,
        bytesTransferred: fileSize,
        totalBytes: fileSize,
        expectedSha256: expected,
        actualSha256: actualSha,
        checksumVerified: verified,
      );
    } catch (e) {
      final isCancelled = cancelToken.isCancelled;
      return _finishTask(
        taskId,
        status: isCancelled ? TransferStatus.cancelled : TransferStatus.failed,
        error: isCancelled ? 'Download cancelled' : e.toString(),
      );
    }
  }

  void cancelTransfer(String taskId) {
    final token = _cancelTokens[taskId];
    if (token != null && !token.isCancelled) {
      token.cancel('Cancelled by user');
    }
  }

  Future<void> deleteCatalogApk(ApkRecord apk) async {
    await _api.deleteApk(apk.id);
    await fetchCatalog();
  }

  Future<void> removeTransfer(String taskId, {bool deleteFile = false}) async {
    final idx = _tasks.indexWhere((t) => t.id == taskId);
    if (idx == -1) return;
    final task = _tasks[idx];
    if (deleteFile && task.localPath != null && task.type != TransferType.upload) {
      final f = File(task.localPath!);
      if (await f.exists()) {
        await f.delete();
      }
    }
    _tasks.removeAt(idx);
    await _persistHistory();
    notifyListeners();
  }

  Future<void> clearFinishedTransfers() async {
    _tasks.removeWhere((t) => t.status != TransferStatus.running);
    await _persistHistory();
    notifyListeners();
  }

  void _registerTask(TransferTask task, CancelToken token) {
    _tasks.insert(0, task);
    _cancelTokens[task.id] = token;
    _speedTrackers[task.id] = _SpeedTracker();
    notifyListeners();
  }

  void _updateProgress(String taskId, int transferred, int total) {
    final idx = _tasks.indexWhere((t) => t.id == taskId);
    if (idx == -1) return;

    final tracker = _speedTrackers[taskId];
    final speed = tracker?.update(transferred) ?? 0.0;

    _tasks[idx] = _tasks[idx].copyWith(
      bytesTransferred: transferred,
      totalBytes: total > 0 ? total : _tasks[idx].totalBytes,
      speedBytesPerSec: speed,
    );
    notifyListeners();
  }

  TransferTask _finishTask(
    String taskId, {
    required TransferStatus status,
    int? bytesTransferred,
    int? totalBytes,
    String? expectedSha256,
    String? actualSha256,
    bool? checksumVerified,
    String? error,
  }) {
    _cancelTokens.remove(taskId);
    _speedTrackers.remove(taskId);

    final idx = _tasks.indexWhere((t) => t.id == taskId);
    if (idx == -1) {
      return TransferTask(
        id: taskId,
        type: TransferType.urlDownload,
        title: 'Transfer',
        filename: 'file',
        source: '',
        status: status,
        createdAt: DateTime.now(),
      );
    }

    final updated = _tasks[idx].copyWith(
      status: status,
      bytesTransferred: bytesTransferred,
      totalBytes: totalBytes,
      speedBytesPerSec: 0,
      expectedSha256: expectedSha256,
      actualSha256: actualSha256,
      checksumVerified: checksumVerified,
      error: error,
      completedAt: DateTime.now(),
    );
    _tasks[idx] = updated;
    _persistHistory();
    notifyListeners();
    return updated;
  }

  Future<void> _persistHistory() async {
    final completedOnly = _tasks
        .where((t) => t.status != TransferStatus.running)
        .take(50)
        .toList();
    await _prefs?.setString(
      _prefHistoryKey,
      TransferTask.encodeList(completedOnly),
    );
  }

  String _sanitizeFilename(String name) {
    return name.replaceAll(RegExp(r'[^a-zA-Z0-9._-]'), '_');
  }

  String _uniquePath(String dirPath, String filename) {
    var candidate = '$dirPath${Platform.pathSeparator}$filename';
    if (!File(candidate).existsSync()) return candidate;
    final dot = filename.lastIndexOf('.');
    final stem = dot > 0 ? filename.substring(0, dot) : filename;
    final ext = dot > 0 ? filename.substring(dot) : '';
    final stamp = DateTime.now().millisecondsSinceEpoch;
    candidate = '$dirPath${Platform.pathSeparator}$stem-$stamp$ext';
    return candidate;
  }
}

class _SpeedTracker {
  DateTime _lastTime = DateTime.now();
  int _lastBytes = 0;
  double _smoothedSpeed = 0;

  double update(int totalBytes) {
    final now = DateTime.now();
    final elapsedMs = now.difference(_lastTime).inMilliseconds;
    if (elapsedMs >= 250) {
      final deltaBytes = totalBytes - _lastBytes;
      if (deltaBytes >= 0 && elapsedMs > 0) {
        final instant = (deltaBytes * 1000) / elapsedMs;
        _smoothedSpeed = _smoothedSpeed == 0
            ? instant
            : (_smoothedSpeed * 0.6) + (instant * 0.4);
      }
      _lastTime = now;
      _lastBytes = totalBytes;
    }
    return _smoothedSpeed;
  }
}
