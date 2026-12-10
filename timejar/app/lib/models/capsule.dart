import 'package:material_ui/material_ui.dart';

enum CapsuleMood {
  hopeful,
  curious,
  grateful,
  ambitious,
  reflective;

  String get label => switch (this) {
        CapsuleMood.hopeful => 'Hopeful',
        CapsuleMood.curious => 'Curious',
        CapsuleMood.grateful => 'Grateful',
        CapsuleMood.ambitious => 'Ambitious',
        CapsuleMood.reflective => 'Reflective',
      };

  IconData get icon => switch (this) {
        CapsuleMood.hopeful => Icons.wb_twilight_rounded,
        CapsuleMood.curious => Icons.explore_rounded,
        CapsuleMood.grateful => Icons.favorite_rounded,
        CapsuleMood.ambitious => Icons.rocket_launch_rounded,
        CapsuleMood.reflective => Icons.auto_awesome_rounded,
      };

  Color get color => switch (this) {
        CapsuleMood.hopeful => const Color(0xFFF4B860),
        CapsuleMood.curious => const Color(0xFF56CCF2),
        CapsuleMood.grateful => const Color(0xFF38D399),
        CapsuleMood.ambitious => const Color(0xFFFF7A90),
        CapsuleMood.reflective => const Color(0xFF9F8BFF),
      };

  static CapsuleMood fromString(String value) {
    return CapsuleMood.values.firstWhere(
      (m) => m.name == value,
      orElse: () => CapsuleMood.hopeful,
    );
  }
}

enum CapsuleStatus {
  sealed,
  ready,
  unsealed;

  static CapsuleStatus fromString(String value) {
    return CapsuleStatus.values.firstWhere(
      (s) => s.name == value,
      orElse: () => CapsuleStatus.sealed,
    );
  }
}

class Capsule {
  const Capsule({
    required this.id,
    required this.title,
    required this.message,
    required this.prompt,
    required this.mood,
    required this.status,
    required this.createdAt,
    required this.unlockAt,
    required this.unsealedAt,
    required this.reflection,
    required this.reflectedAt,
    required this.remainingMs,
    required this.progress,
  });

  final String id;
  final String title;
  final String? message;
  final String? prompt;
  final CapsuleMood mood;
  final CapsuleStatus status;
  final DateTime createdAt;
  final DateTime unlockAt;
  final DateTime? unsealedAt;
  final String? reflection;
  final DateTime? reflectedAt;
  final int remainingMs;
  final double progress;

  factory Capsule.fromJson(Map<String, dynamic> json) {
    return Capsule(
      id: json['id'] as String,
      title: json['title'] as String,
      message: json['message'] as String?,
      prompt: json['prompt'] as String?,
      mood: CapsuleMood.fromString(json['mood'] as String),
      status: CapsuleStatus.fromString(json['status'] as String),
      createdAt: DateTime.parse(json['createdAt'] as String),
      unlockAt: DateTime.parse(json['unlockAt'] as String),
      unsealedAt: json['unsealedAt'] != null
          ? DateTime.parse(json['unsealedAt'] as String)
          : null,
      reflection: json['reflection'] as String?,
      reflectedAt: json['reflectedAt'] != null
          ? DateTime.parse(json['reflectedAt'] as String)
          : null,
      remainingMs: (json['remainingMs'] as num?)?.toInt() ?? 0,
      progress: (json['progress'] as num?)?.toDouble() ?? 0.0,
    );
  }

  CapsuleStatus effectiveStatus(DateTime now) {
    if (unsealedAt != null || status == CapsuleStatus.unsealed) {
      return CapsuleStatus.unsealed;
    }
    return now.isBefore(unlockAt) ? CapsuleStatus.sealed : CapsuleStatus.ready;
  }

  Duration effectiveRemaining(DateTime now) {
    if (effectiveStatus(now) != CapsuleStatus.sealed) {
      return Duration.zero;
    }
    final diff = unlockAt.difference(now);
    return diff.isNegative ? Duration.zero : diff;
  }

  double effectiveProgress(DateTime now) {
    if (effectiveStatus(now) != CapsuleStatus.sealed) {
      return 1.0;
    }
    final totalMs = unlockAt.difference(createdAt).inMilliseconds;
    if (totalMs <= 0) return 1.0;
    final elapsedMs = now.difference(createdAt).inMilliseconds;
    return (elapsedMs / totalMs).clamp(0.0, 1.0);
  }
}

class NextUnlockSummary {
  const NextUnlockSummary({
    required this.id,
    required this.title,
    required this.unlockAt,
    required this.remainingMs,
  });

  final String id;
  final String title;
  final DateTime unlockAt;
  final int remainingMs;

  factory NextUnlockSummary.fromJson(Map<String, dynamic> json) {
    return NextUnlockSummary(
      id: json['id'] as String,
      title: json['title'] as String,
      unlockAt: DateTime.parse(json['unlockAt'] as String),
      remainingMs: (json['remainingMs'] as num).toInt(),
    );
  }
}

class CapsuleStats {
  const CapsuleStats({
    required this.total,
    required this.sealed,
    required this.ready,
    required this.unsealed,
    required this.reflected,
    required this.byMood,
    required this.nextUnlock,
  });

  final int total;
  final int sealed;
  final int ready;
  final int unsealed;
  final int reflected;
  final Map<CapsuleMood, int> byMood;
  final NextUnlockSummary? nextUnlock;

  factory CapsuleStats.fromJson(Map<String, dynamic> json) {
    final rawMoods = (json['byMood'] as Map<String, dynamic>?) ?? {};
    final moodMap = <CapsuleMood, int>{
      for (final mood in CapsuleMood.values)
        mood: (rawMoods[mood.name] as num?)?.toInt() ?? 0,
    };

    return CapsuleStats(
      total: (json['total'] as num?)?.toInt() ?? 0,
      sealed: (json['sealed'] as num?)?.toInt() ?? 0,
      ready: (json['ready'] as num?)?.toInt() ?? 0,
      unsealed: (json['unsealed'] as num?)?.toInt() ?? 0,
      reflected: (json['reflected'] as num?)?.toInt() ?? 0,
      byMood: moodMap,
      nextUnlock: json['nextUnlock'] != null
          ? NextUnlockSummary.fromJson(
              json['nextUnlock'] as Map<String, dynamic>,
            )
          : null,
    );
  }
}
