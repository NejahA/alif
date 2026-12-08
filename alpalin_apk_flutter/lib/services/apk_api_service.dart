import 'dart:io';

import 'package:dio/dio.dart';

import '../models/apk_models.dart';

class ApkApiException implements Exception {
  final String message;
  final int? statusCode;

  const ApkApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

class ApkApiService {
  late Dio _dio;
  String _baseUrl;

  ApkApiService({required String baseUrl})
      : _baseUrl = normalizeBaseUrl(baseUrl) {
    _dio = _buildDio(_baseUrl);
  }

  String get baseUrl => _baseUrl;

  static String normalizeBaseUrl(String raw) {
    final trimmed = raw.trim().replaceAll(RegExp(r'/+$'), '');
    if (trimmed.isEmpty) return 'http://10.0.2.2:5000';
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      return 'http://$trimmed';
    }
    return trimmed;
  }

  void updateBaseUrl(String newUrl) {
    _baseUrl = normalizeBaseUrl(newUrl);
    _dio = _buildDio(_baseUrl);
  }

  Dio _buildDio(String baseUrl) {
    return Dio(
      BaseOptions(
        baseUrl: baseUrl,
        connectTimeout: const Duration(seconds: 10),
        receiveTimeout: const Duration(minutes: 10),
        sendTimeout: const Duration(minutes: 10),
      ),
    );
  }

  Future<int> checkHealth() async {
    final sw = Stopwatch()..start();
    try {
      await _dio.get<dynamic>('/api/health');
      sw.stop();
      return sw.elapsedMilliseconds;
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'Server unreachable at $_baseUrl');
    }
  }

  Future<({List<ApkRecord> apks, CatalogStats stats})> fetchCatalog({
    String search = '',
    String channel = 'all',
  }) async {
    try {
      final res = await _dio.get<Map<String, dynamic>>(
        '/api/apk',
        queryParameters: {
          if (search.trim().isNotEmpty) 'search': search.trim(),
          if (channel.isNotEmpty && channel != 'all') 'channel': channel,
        },
      );
      final data = res.data ?? <String, dynamic>{};
      final rawList = (data['apks'] as List?) ?? const [];
      final apks = rawList
          .whereType<Map<String, dynamic>>()
          .map(ApkRecord.fromJson)
          .toList();
      final stats = data['stats'] is Map<String, dynamic>
          ? CatalogStats.fromJson(data['stats'] as Map<String, dynamic>)
          : const CatalogStats();
      return (apks: apks, stats: stats);
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'Failed to load APK catalog');
    }
  }

  Future<ApkInspection> inspectApkFile(File file) async {
    try {
      final filename = file.uri.pathSegments.isNotEmpty
          ? file.uri.pathSegments.last
          : 'app.apk';
      final form = FormData.fromMap({
        'apk': await MultipartFile.fromFile(file.path, filename: filename),
      });
      final res = await _dio.post<Map<String, dynamic>>(
        '/api/apk/inspect',
        data: form,
      );
      final inspectionJson = res.data?['inspection'];
      if (inspectionJson is Map<String, dynamic>) {
        return ApkInspection.fromJson(inspectionJson);
      }
      throw const ApkApiException('Unexpected inspection response');
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'Failed to inspect APK file');
    }
  }

  Future<ApkRecord> uploadApk({
    required File file,
    required String appName,
    required String packageName,
    required String versionName,
    String? versionCode,
    required String channel,
    required String releaseNotes,
    String uploadedBy = 'restate-apk',
    ProgressCallback? onSendProgress,
    CancelToken? cancelToken,
  }) async {
    try {
      final filename = file.uri.pathSegments.isNotEmpty
          ? file.uri.pathSegments.last
          : 'app.apk';
      final form = FormData.fromMap({
        'apk': await MultipartFile.fromFile(file.path, filename: filename),
        'appName': appName.trim(),
        'packageName': packageName.trim(),
        'versionName': versionName.trim(),
        if (versionCode != null && versionCode.trim().isNotEmpty)
          'versionCode': versionCode.trim(),
        'channel': channel.trim(),
        'releaseNotes': releaseNotes.trim(),
        'uploadedBy': uploadedBy,
      });

      final res = await _dio.post<Map<String, dynamic>>(
        '/api/apk/upload',
        data: form,
        onSendProgress: onSendProgress,
        cancelToken: cancelToken,
      );
      if (res.data == null) {
        throw const ApkApiException('Server returned empty upload response');
      }
      return ApkRecord.fromJson(res.data!);
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'APK upload failed');
    }
  }

  Future<ApkRecord> importFromUrl({
    required String url,
    required String appName,
    required String packageName,
    required String versionName,
    String? versionCode,
    required String channel,
    required String releaseNotes,
  }) async {
    try {
      final res = await _dio.post<Map<String, dynamic>>(
        '/api/apk/import-url',
        data: {
          'url': url.trim(),
          'appName': appName.trim(),
          'packageName': packageName.trim(),
          'versionName': versionName.trim(),
          if (versionCode != null && versionCode.trim().isNotEmpty)
            'versionCode': versionCode.trim(),
          'channel': channel.trim(),
          'releaseNotes': releaseNotes.trim(),
        },
      );
      if (res.data == null) {
        throw const ApkApiException('Empty response from URL import');
      }
      return ApkRecord.fromJson(res.data!);
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'Failed to import APK from URL');
    }
  }

  Future<({String? headerSha256})> downloadCatalogApk({
    required ApkRecord apk,
    required String savePath,
    ProgressCallback? onReceiveProgress,
    CancelToken? cancelToken,
  }) async {
    try {
      final response = await _dio.download(
        '/api/apk/${apk.id}/download',
        savePath,
        queryParameters: {'source': 'flutter-app'},
        onReceiveProgress: onReceiveProgress,
        cancelToken: cancelToken,
        deleteOnError: true,
      );
      final shaHeader = response.headers.value('x-checksum-sha256');
      return (headerSha256: shaHeader);
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'Failed to download ${apk.appName}');
    }
  }

  Future<({String? headerSha256, String? contentDisposition})> downloadDirectUrl({
    required String url,
    required String savePath,
    ProgressCallback? onReceiveProgress,
    CancelToken? cancelToken,
  }) async {
    final standaloneDio = Dio(
      BaseOptions(
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(minutes: 15),
        followRedirects: true,
        maxRedirects: 5,
      ),
    );
    try {
      final response = await standaloneDio.download(
        url.trim(),
        savePath,
        onReceiveProgress: onReceiveProgress,
        cancelToken: cancelToken,
        deleteOnError: true,
      );
      return (
        headerSha256: response.headers.value('x-checksum-sha256'),
        contentDisposition: response.headers.value('content-disposition'),
      );
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'Direct URL download failed');
    }
  }

  Future<void> deleteApk(String id) async {
    try {
      await _dio.delete<dynamic>('/api/apk/$id');
    } on DioException catch (e) {
      throw _mapError(e, fallback: 'Failed to delete APK');
    }
  }

  ApkApiException _mapError(DioException e, {required String fallback}) {
    if (e.type == DioExceptionType.cancel) {
      return const ApkApiException('Transfer cancelled');
    }
    final data = e.response?.data;
    if (data is Map && data['message'] != null) {
      return ApkApiException(
        data['message'].toString(),
        statusCode: e.response?.statusCode,
      );
    }
    if (e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.connectionError) {
      return ApkApiException(
        'Cannot connect to $_baseUrl. Verify server is running and reachable.',
        statusCode: e.response?.statusCode,
      );
    }
    return ApkApiException(
      e.message ?? fallback,
      statusCode: e.response?.statusCode,
    );
  }
}
