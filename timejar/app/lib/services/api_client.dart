import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import '../models/capsule.dart';

class ApiException implements Exception {
  ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

class TimeJarApiClient {
  TimeJarApiClient({String? baseUrl, http.Client? httpClient})
      : baseUrl = baseUrl ?? defaultBaseUrl(),
        _client = httpClient ?? http.Client();

  String baseUrl;
  final http.Client _client;

  static String defaultBaseUrl() {
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:3001';
    }
    return 'http://localhost:3001';
  }

  Uri _uri(String path, [Map<String, String>? queryParameters]) {
    final normalized = baseUrl.endsWith('/')
        ? baseUrl.substring(0, baseUrl.length - 1)
        : baseUrl;
    return Uri.parse('$normalized$path')
        .replace(queryParameters: queryParameters);
  }

  Future<Map<String, dynamic>> _decodeResponse(http.Response res) async {
    final body = res.body.isEmpty
        ? <String, dynamic>{}
        : jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return body;
    }
    final errorMsg =
        (body['error'] as String?) ?? 'Request failed (${res.statusCode})';
    throw ApiException(errorMsg, statusCode: res.statusCode);
  }

  Future<bool> checkHealth() async {
    try {
      final res = await _client
          .get(_uri('/api/health'))
          .timeout(const Duration(seconds: 4));
      return res.statusCode == 200;
    } catch (_) {
      return false;
    }
  }

  Future<List<String>> fetchPrompts() async {
    final res = await _client
        .get(_uri('/api/prompts'))
        .timeout(const Duration(seconds: 6));
    final body = await _decodeResponse(res);
    final raw = (body['prompts'] as List<dynamic>?) ?? const [];
    return raw.map((e) => e.toString()).toList();
  }

  Future<List<Capsule>> fetchCapsules({
    CapsuleStatus? status,
    CapsuleMood? mood,
  }) async {
    final query = <String, String>{};
    if (status != null) query['status'] = status.name;
    if (mood != null) query['mood'] = mood.name;

    final res = await _client
        .get(_uri('/api/capsules', query.isEmpty ? null : query))
        .timeout(const Duration(seconds: 6));
    final body = await _decodeResponse(res);
    final rawList = (body['capsules'] as List<dynamic>?) ?? const [];
    return rawList
        .map((e) => Capsule.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<CapsuleStats> fetchStats() async {
    final res = await _client
        .get(_uri('/api/stats'))
        .timeout(const Duration(seconds: 6));
    final body = await _decodeResponse(res);
    return CapsuleStats.fromJson(body);
  }

  Future<Capsule> createCapsule({
    required String title,
    required String message,
    required CapsuleMood mood,
    String? prompt,
    DateTime? unlockAt,
    int? unlockInSeconds,
  }) async {
    final payload = <String, dynamic>{
      'title': title,
      'message': message,
      'mood': mood.name,
      if (prompt != null && prompt.trim().isNotEmpty) 'prompt': prompt.trim(),
      if (unlockInSeconds != null)
        'unlockInSeconds': unlockInSeconds
      else if (unlockAt != null)
        'unlockAt': unlockAt.toUtc().toIso8601String(),
    };

    final res = await _client
        .post(
          _uri('/api/capsules'),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode(payload),
        )
        .timeout(const Duration(seconds: 6));
    final body = await _decodeResponse(res);
    return Capsule.fromJson(body['capsule'] as Map<String, dynamic>);
  }

  Future<Capsule> unsealCapsule(String id) async {
    final res = await _client
        .post(_uri('/api/capsules/$id/unseal'))
        .timeout(const Duration(seconds: 6));
    final body = await _decodeResponse(res);
    return Capsule.fromJson(body['capsule'] as Map<String, dynamic>);
  }

  Future<Capsule> reflectOnCapsule(String id, String reflection) async {
    final res = await _client
        .post(
          _uri('/api/capsules/$id/reflect'),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode({'reflection': reflection}),
        )
        .timeout(const Duration(seconds: 6));
    final body = await _decodeResponse(res);
    return Capsule.fromJson(body['capsule'] as Map<String, dynamic>);
  }

  Future<void> deleteCapsule(String id) async {
    final res = await _client
        .delete(_uri('/api/capsules/$id'))
        .timeout(const Duration(seconds: 6));
    await _decodeResponse(res);
  }

  void dispose() {
    _client.close();
  }
}
