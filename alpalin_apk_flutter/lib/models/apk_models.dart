import 'dart:convert';

const List<String> kApkChannels = ['release', 'beta', 'alpha', 'internal'];

String formatBytes(int bytes) {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  var value = bytes.toDouble();
  var unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }
  return '${value.toStringAsFixed(unitIndex == 0 ? 0 : 2)} ${units[unitIndex]}';
}

String formatSpeed(double bytesPerSecond) {
  if (bytesPerSecond <= 0) return '0 B/s';
  return '${formatBytes(bytesPerSecond.round())}/s';
}

String formatDateShort(DateTime? dt) {
  if (dt == null) return '—';
  final local = dt.toLocal();
  final y = local.year.toString().padLeft(4, '0');
  final m = local.month.toString().padLeft(2, '0');
  final d = local.day.toString().padLeft(2, '0');
  final hh = local.hour.toString().padLeft(2, '0');
  final mm = local.minute.toString().padLeft(2, '0');
  return '$y-$m-$d $hh:$mm';
}

class ApkInspection {
  final bool isSigned;
  final String? signatureScheme;
  final String? packageName;
  final String? appLabel;
  final String? versionName;
  final int? versionCode;
  final int? minSdkVersion;
  final int? targetSdkVersion;
  final List<String> permissions;
  final List<String> abis;

  const ApkInspection({
    required this.isSigned,
    this.signatureScheme,
    this.packageName,
    this.appLabel,
    this.versionName,
    this.versionCode,
    this.minSdkVersion,
    this.targetSdkVersion,
    this.permissions = const [],
    this.abis = const [],
  });

  factory ApkInspection.fromJson(Map<String, dynamic> json) {
    final manifest = (json['manifest'] is Map<String, dynamic>)
        ? json['manifest'] as Map<String, dynamic>
        : <String, dynamic>{};

    return ApkInspection(
      isSigned: json['isSigned'] == true,
      signatureScheme: json['signatureScheme']?.toString(),
      packageName: manifest['packageName']?.toString(),
      appLabel: manifest['appLabel']?.toString(),
      versionName: manifest['versionName']?.toString(),
      versionCode: _parseInt(manifest['versionCode']),
      minSdkVersion: _parseInt(manifest['minSdkVersion']),
      targetSdkVersion: _parseInt(manifest['targetSdkVersion']),
      permissions: _parseStringList(manifest['permissions'] ?? json['permissions']),
      abis: _parseStringList(json['abis']),
    );
  }
}

class ApkRecord {
  final String id;
  final String appName;
  final String packageName;
  final String versionName;
  final int? versionCode;
  final String channel;
  final String releaseNotes;
  final String originalFilename;
  final int size;
  final String? sha256;
  final String? md5;
  final int downloadCount;
  final DateTime? uploadedAt;
  final String uploadedBy;
  final ApkInspection? inspection;

  const ApkRecord({
    required this.id,
    required this.appName,
    required this.packageName,
    required this.versionName,
    this.versionCode,
    required this.channel,
    required this.releaseNotes,
    required this.originalFilename,
    required this.size,
    this.sha256,
    this.md5,
    required this.downloadCount,
    this.uploadedAt,
    required this.uploadedBy,
    this.inspection,
  });

  factory ApkRecord.fromJson(Map<String, dynamic> json) {
    return ApkRecord(
      id: json['id']?.toString() ?? '',
      appName: json['appName']?.toString() ?? 'Unnamed APK',
      packageName: json['packageName']?.toString() ?? 'unknown.package',
      versionName: json['versionName']?.toString() ?? '1.0.0',
      versionCode: _parseInt(json['versionCode']),
      channel: (json['channel']?.toString() ?? 'release').toLowerCase(),
      releaseNotes: json['releaseNotes']?.toString() ?? '',
      originalFilename: json['originalFilename']?.toString() ?? 'app.apk',
      size: _parseInt(json['size']) ?? 0,
      sha256: json['sha256']?.toString(),
      md5: json['md5']?.toString(),
      downloadCount: _parseInt(json['downloadCount']) ?? 0,
      uploadedAt: DateTime.tryParse(json['uploadedAt']?.toString() ?? ''),
      uploadedBy: json['uploadedBy']?.toString() ?? 'local',
      inspection: json['inspection'] is Map<String, dynamic>
          ? ApkInspection.fromJson(json['inspection'] as Map<String, dynamic>)
          : null,
    );
  }
}

class CatalogStats {
  final int totalApks;
  final int totalSize;
  final int totalDownloads;
  final int signedCount;
  final List<String> channels;

  const CatalogStats({
    this.totalApks = 0,
    this.totalSize = 0,
    this.totalDownloads = 0,
    this.signedCount = 0,
    this.channels = const [],
  });

  factory CatalogStats.fromJson(Map<String, dynamic> json) {
    return CatalogStats(
      totalApks: _parseInt(json['totalApks']) ?? 0,
      totalSize: _parseInt(json['totalSize']) ?? 0,
      totalDownloads: _parseInt(json['totalDownloads']) ?? 0,
      signedCount: _parseInt(json['signedCount']) ?? 0,
      channels: _parseStringList(json['channels']),
    );
  }
}

enum TransferType { upload, catalogDownload, urlDownload }

enum TransferStatus { running, completed, failed, cancelled }

class TransferTask {
  final String id;
  final TransferType type;
  final String title;
  final String filename;
  final String source;
  final int bytesTransferred;
  final int totalBytes;
  final double speedBytesPerSec;
  final TransferStatus status;
  final String? localPath;
  final String? apkId;
  final String? expectedSha256;
  final String? actualSha256;
  final bool? checksumVerified;
  final String? error;
  final DateTime createdAt;
  final DateTime? completedAt;

  const TransferTask({
    required this.id,
    required this.type,
    required this.title,
    required this.filename,
    required this.source,
    this.bytesTransferred = 0,
    this.totalBytes = 0,
    this.speedBytesPerSec = 0,
    required this.status,
    this.localPath,
    this.apkId,
    this.expectedSha256,
    this.actualSha256,
    this.checksumVerified,
    this.error,
    required this.createdAt,
    this.completedAt,
  });

  double get progress {
    if (status == TransferStatus.completed) return 1.0;
    if (totalBytes <= 0) return 0.0;
    return (bytesTransferred / totalBytes).clamp(0.0, 1.0);
  }

  bool get isApkFile => filename.toLowerCase().endsWith('.apk');

  TransferTask copyWith({
    int? bytesTransferred,
    int? totalBytes,
    double? speedBytesPerSec,
    TransferStatus? status,
    String? localPath,
    String? expectedSha256,
    String? actualSha256,
    bool? checksumVerified,
    String? error,
    DateTime? completedAt,
  }) {
    return TransferTask(
      id: id,
      type: type,
      title: title,
      filename: filename,
      source: source,
      bytesTransferred: bytesTransferred ?? this.bytesTransferred,
      totalBytes: totalBytes ?? this.totalBytes,
      speedBytesPerSec: speedBytesPerSec ?? this.speedBytesPerSec,
      status: status ?? this.status,
      localPath: localPath ?? this.localPath,
      apkId: apkId,
      expectedSha256: expectedSha256 ?? this.expectedSha256,
      actualSha256: actualSha256 ?? this.actualSha256,
      checksumVerified: checksumVerified ?? this.checksumVerified,
      error: error ?? this.error,
      createdAt: createdAt,
      completedAt: completedAt ?? this.completedAt,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'type': type.name,
        'title': title,
        'filename': filename,
        'source': source,
        'bytesTransferred': bytesTransferred,
        'totalBytes': totalBytes,
        'speedBytesPerSec': speedBytesPerSec,
        'status': status.name,
        'localPath': localPath,
        'apkId': apkId,
        'expectedSha256': expectedSha256,
        'actualSha256': actualSha256,
        'checksumVerified': checksumVerified,
        'error': error,
        'createdAt': createdAt.toIso8601String(),
        'completedAt': completedAt?.toIso8601String(),
      };

  factory TransferTask.fromJson(Map<String, dynamic> json) {
    final parsedStatus = TransferStatus.values.firstWhere(
      (e) => e.name == json['status'],
      orElse: () => TransferStatus.failed,
    );
    // Persisted tasks that were interrupted mid-run become failed on restart.
    final normalizedStatus =
        parsedStatus == TransferStatus.running ? TransferStatus.failed : parsedStatus;

    return TransferTask(
      id: json['id']?.toString() ?? '',
      type: TransferType.values.firstWhere(
        (e) => e.name == json['type'],
        orElse: () => TransferType.urlDownload,
      ),
      title: json['title']?.toString() ?? 'Transfer',
      filename: json['filename']?.toString() ?? 'file',
      source: json['source']?.toString() ?? '',
      bytesTransferred: _parseInt(json['bytesTransferred']) ?? 0,
      totalBytes: _parseInt(json['totalBytes']) ?? 0,
      speedBytesPerSec: (json['speedBytesPerSec'] as num?)?.toDouble() ?? 0,
      status: normalizedStatus,
      localPath: json['localPath']?.toString(),
      apkId: json['apkId']?.toString(),
      expectedSha256: json['expectedSha256']?.toString(),
      actualSha256: json['actualSha256']?.toString(),
      checksumVerified: json['checksumVerified'] as bool?,
      error: parsedStatus == TransferStatus.running
          ? 'Interrupted before completion'
          : json['error']?.toString(),
      createdAt:
          DateTime.tryParse(json['createdAt']?.toString() ?? '') ?? DateTime.now(),
      completedAt: DateTime.tryParse(json['completedAt']?.toString() ?? ''),
    );
  }

  static String encodeList(List<TransferTask> tasks) =>
      jsonEncode(tasks.map((t) => t.toJson()).toList());

  static List<TransferTask> decodeList(String raw) {
    final decoded = jsonDecode(raw);
    if (decoded is! List) return [];
    return decoded
        .whereType<Map<String, dynamic>>()
        .map(TransferTask.fromJson)
        .toList();
  }
}

int? _parseInt(dynamic val) {
  if (val == null) return null;
  if (val is int) return val;
  if (val is num) return val.toInt();
  return int.tryParse(val.toString());
}

List<String> _parseStringList(dynamic val) {
  if (val is! List) return const [];
  return val.map((e) => e.toString()).toList();
}
