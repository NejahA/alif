import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import '../models/apk_models.dart';

class ApkDetailSheet extends StatelessWidget {
  final ApkRecord apk;
  final VoidCallback onDownload;
  final VoidCallback onDelete;

  const ApkDetailSheet({
    super.key,
    required this.apk,
    required this.onDownload,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final ins = apk.inspection;

    return DraggableScrollableSheet(
      initialChildSize: 0.72,
      minChildSize: 0.45,
      maxChildSize: 0.94,
      expand: false,
      builder: (context, scrollController) {
        return Container(
          decoration: BoxDecoration(
            color: theme.colorScheme.surface,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            children: [
              const SizedBox(height: 10),
              Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: theme.colorScheme.outlineVariant,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
                  children: [
                    Row(
                      children: [
                        CircleAvatar(
                          radius: 24,
                          backgroundColor: theme.colorScheme.primaryContainer,
                          child: Icon(
                            Icons.android_rounded,
                            color: theme.colorScheme.onPrimaryContainer,
                            size: 28,
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                apk.appName,
                                style: theme.textTheme.titleLarge?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(
                                apk.packageName,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Chip(
                          label: Text(apk.channel.toUpperCase()),
                          visualDensity: VisualDensity.compact,
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        _InfoChip(
                          icon: Icons.tag,
                          label: 'v${apk.versionName}'
                              '${apk.versionCode != null ? ' (${apk.versionCode})' : ''}',
                        ),
                        _InfoChip(
                          icon: Icons.sd_storage_outlined,
                          label: formatBytes(apk.size),
                        ),
                        _InfoChip(
                          icon: Icons.download_outlined,
                          label: '${apk.downloadCount} downloads',
                        ),
                        if (ins != null)
                          _InfoChip(
                            icon: ins.isSigned
                                ? Icons.verified_user_outlined
                                : Icons.gpp_maybe_outlined,
                            label: ins.isSigned
                                ? 'Signed (${ins.signatureScheme ?? 'APK'})'
                                : 'Unsigned',
                          ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    _DetailRow(
                      label: 'Filename',
                      value: apk.originalFilename,
                    ),
                    _DetailRow(
                      label: 'Uploaded',
                      value:
                          '${formatDateShort(apk.uploadedAt)} by ${apk.uploadedBy}',
                    ),
                    if (ins?.minSdkVersion != null ||
                        ins?.targetSdkVersion != null)
                      _DetailRow(
                        label: 'Android SDK',
                        value:
                            'Min ${ins?.minSdkVersion ?? '?'} • Target ${ins?.targetSdkVersion ?? '?'}',
                      ),
                    if (ins != null && ins.abis.isNotEmpty)
                      _DetailRow(
                        label: 'ABIs',
                        value: ins.abis.join(', '),
                      ),
                    if (apk.sha256 != null && apk.sha256!.isNotEmpty) ...[
                      const SizedBox(height: 10),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: theme.colorScheme.surfaceContainerHighest
                              .withValues(alpha: 0.5),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'SHA-256 Checksum',
                                    style: theme.textTheme.labelSmall,
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    apk.sha256!,
                                    style: theme.textTheme.bodySmall?.copyWith(
                                      fontFamily: 'monospace',
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              tooltip: 'Copy SHA-256',
                              icon: const Icon(Icons.copy_rounded, size: 20),
                              onPressed: () {
                                Clipboard.setData(
                                  ClipboardData(text: apk.sha256!),
                                );
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content: Text('SHA-256 copied to clipboard'),
                                  ),
                                );
                              },
                            ),
                          ],
                        ),
                      ),
                    ],
                    if (apk.releaseNotes.isNotEmpty) ...[
                      const SizedBox(height: 16),
                      Text(
                        'Release Notes',
                        style: theme.textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        apk.releaseNotes,
                        style: theme.textTheme.bodyMedium,
                      ),
                    ],
                    if (ins != null && ins.permissions.isNotEmpty) ...[
                      const SizedBox(height: 16),
                      Text(
                        'Permissions (${ins.permissions.length})',
                        style: theme.textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: ins.permissions
                            .take(20)
                            .map(
                              (p) => Chip(
                                label: Text(
                                  p.replaceFirst('android.permission.', ''),
                                  style: theme.textTheme.labelSmall,
                                ),
                                visualDensity: VisualDensity.compact,
                              ),
                            )
                            .toList(),
                      ),
                    ],
                    const SizedBox(height: 24),
                    Row(
                      children: [
                        OutlinedButton.icon(
                          onPressed: () {
                            Navigator.of(context).pop();
                            onDelete();
                          },
                          icon: const Icon(Icons.delete_outline),
                          label: const Text('Delete'),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: theme.colorScheme.error,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: FilledButton.icon(
                            onPressed: () {
                              Navigator.of(context).pop();
                              onDownload();
                            },
                            icon: const Icon(Icons.download_rounded),
                            label: const Text('Download APK'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _InfoChip extends StatelessWidget {
  final IconData icon;
  final String label;

  const _InfoChip({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerHighest.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: theme.colorScheme.primary),
          const SizedBox(width: 6),
          Text(label, style: theme.textTheme.labelMedium),
        ],
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  final String label;
  final String value;

  const _DetailRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 96,
            child: Text(
              label,
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: theme.textTheme.bodyMedium,
            ),
          ),
        ],
      ),
    );
  }
}
