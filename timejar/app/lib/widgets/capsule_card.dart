import 'package:material_ui/material_ui.dart';
import '../models/capsule.dart';
import '../theme/timejar_theme.dart';

class CapsuleCard extends StatelessWidget {
  const CapsuleCard({
    super.key,
    required this.capsule,
    required this.now,
    required this.onTap,
  });

  final Capsule capsule;
  final DateTime now;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final status = capsule.effectiveStatus(now);
    final remaining = capsule.effectiveRemaining(now);
    final progress = capsule.effectiveProgress(now);
    final moodColor = capsule.mood.color;

    final isReady = status == CapsuleStatus.ready;
    final isSealed = status == CapsuleStatus.sealed;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(20),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 250),
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(20),
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: isReady
                ? [
                    TimeJarTheme.primaryGold.withValues(alpha: 0.16),
                    TimeJarTheme.card,
                  ]
                : [
                    moodColor.withValues(alpha: 0.08),
                    TimeJarTheme.card,
                  ],
          ),
          border: Border.all(
            color: isReady
                ? TimeJarTheme.primaryGold.withValues(alpha: 0.65)
                : TimeJarTheme.cardBorder,
            width: isReady ? 1.5 : 1,
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            _StatusEmblem(
              status: status,
              mood: capsule.mood,
              progress: progress,
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      _MoodPill(mood: capsule.mood),
                      const SizedBox(width: 8),
                      _StatusPill(status: status),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    capsule.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: TimeJarTheme.textPrimary,
                        ),
                  ),
                  const SizedBox(height: 6),
                  if (isSealed)
                    Text(
                      'Unlocks in ${formatCountdown(remaining)} • ${formatFriendlyDate(capsule.unlockAt)}',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: TimeJarTheme.textMuted,
                          ),
                    )
                  else if (isReady)
                    Text(
                      'Time-lock reached! Tap to break the seal.',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: TimeJarTheme.primaryGold,
                            fontWeight: FontWeight.w600,
                          ),
                    )
                  else
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (capsule.message != null)
                          Text(
                            capsule.message!,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context)
                                .textTheme
                                .bodySmall
                                ?.copyWith(color: TimeJarTheme.textMuted),
                          ),
                        const SizedBox(height: 6),
                        Row(
                          children: [
                            Icon(
                              capsule.reflection != null
                                  ? Icons.edit_note_rounded
                                  : Icons.lock_open_rounded,
                              size: 14,
                              color: capsule.reflection != null
                                  ? const Color(0xFF38D399)
                                  : TimeJarTheme.textMuted,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              capsule.reflection != null
                                  ? 'Reflected'
                                  : 'Unsealed ${capsule.unsealedAt != null ? formatFriendlyDate(capsule.unsealedAt!) : ''}',
                              style: Theme.of(context)
                                  .textTheme
                                  .labelSmall
                                  ?.copyWith(
                                    color: capsule.reflection != null
                                        ? const Color(0xFF38D399)
                                        : TimeJarTheme.textMuted,
                                  ),
                            ),
                          ],
                        ),
                      ],
                    ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Icon(
              isReady
                  ? Icons.auto_awesome_rounded
                  : Icons.chevron_right_rounded,
              color: isReady
                  ? TimeJarTheme.primaryGold
                  : TimeJarTheme.textMuted,
            ),
          ],
        ),
      ),
    );
  }
}

class _StatusEmblem extends StatelessWidget {
  const _StatusEmblem({
    required this.status,
    required this.mood,
    required this.progress,
  });

  final CapsuleStatus status;
  final CapsuleMood mood;
  final double progress;

  @override
  Widget build(BuildContext context) {
    final ringColor = status == CapsuleStatus.ready
        ? TimeJarTheme.primaryGold
        : mood.color;

    return SizedBox(
      width: 54,
      height: 54,
      child: Stack(
        alignment: Alignment.center,
        children: [
          CircularProgressIndicator(
            value: status == CapsuleStatus.sealed ? progress : 1.0,
            strokeWidth: 3.5,
            backgroundColor: TimeJarTheme.cardBorder,
            valueColor: AlwaysStoppedAnimation<Color>(ringColor),
          ),
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: ringColor.withValues(alpha: 0.14),
            ),
            child: Icon(
              switch (status) {
                CapsuleStatus.sealed => Icons.hourglass_top_rounded,
                CapsuleStatus.ready => Icons.lock_open_rounded,
                CapsuleStatus.unsealed => mood.icon,
              },
              size: 20,
              color: ringColor,
            ),
          ),
        ],
      ),
    );
  }
}

class _MoodPill extends StatelessWidget {
  const _MoodPill({required this.mood});

  final CapsuleMood mood;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: mood.color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(mood.icon, size: 12, color: mood.color),
          const SizedBox(width: 4),
          Text(
            mood.label,
            style: TextStyle(
              color: mood.color,
              fontSize: 11,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.status});

  final CapsuleStatus status;

  @override
  Widget build(BuildContext context) {
    final (label, color) = switch (status) {
      CapsuleStatus.sealed => ('SEALED', TimeJarTheme.secondaryIndigo),
      CapsuleStatus.ready => ('READY', TimeJarTheme.primaryGold),
      CapsuleStatus.unsealed => ('OPENED', const Color(0xFF38D399)),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withValues(alpha: 0.45)),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontSize: 10,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.6,
        ),
      ),
    );
  }
}
