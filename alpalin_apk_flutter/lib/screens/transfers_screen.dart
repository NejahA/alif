import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import '../models/apk_models.dart';
import '../services/native_installer.dart';
import '../state/transfer_controller.dart';

class TransfersScreen extends StatefulWidget {
  final TransferController controller;

  const TransfersScreen({super.key, required this.controller});

  @override
  State<TransfersScreen> createState() => _TransfersScreenState();
}

class _TransfersScreenState extends State<TransfersScreen> {
  final _urlCtrl = TextEditingController();
  final _filenameCtrl = TextEditingController();
  bool _startingDirect = false;

  @override
  void dispose() {
    _urlCtrl.dispose();
    _filenameCtrl.dispose();
    super.dispose();
  }

  Future<void> _startDirectDownload() async {
    final url = _urlCtrl.text.trim();
    if (url.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a download URL first')),
      );
      return;
    }

    setState(() => _startingDirect = true);
    try {
      final future = widget.controller.startDirectUrlDownload(
        url,
        customFilename: _filenameCtrl.text,
      );
      _urlCtrl.clear();
      _filenameCtrl.clear();
      setState(() => _startingDirect = false);
      final res = await future;
      if (!mounted) return;
      if (res.status == TransferStatus.completed) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Downloaded ${res.filename}')),
        );
      } else if (res.status == TransferStatus.failed) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(res.error ?? 'Download failed'),
            backgroundColor: Theme.of(context).colorScheme.error,
          ),
        );
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _startingDirect = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString()),
          backgroundColor: Theme.of(context).colorScheme.error,
        ),
      );
    }
  }

  Future<void> _installOrOpen(TransferTask task) async {
    final path = task.localPath;
    if (path == null || !File(path).existsSync()) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Local file no longer exists on disk')),
      );
      return;
    }

    try {
      if (task.isApkFile) {
        final result = await NativeInstaller.installApk(path);
        if (!mounted) return;
        if (result == InstallLaunchResult.permissionRequired) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text(
                'Enable "Install unknown apps" for this app, then tap Install again.',
              ),
            ),
          );
        } else if (result == InstallLaunchResult.unsupported) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Saved at $path')),
          );
        }
      } else {
        await NativeInstaller.openFile(path);
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Unable to open file: $e'),
          backgroundColor: Theme.of(context).colorScheme.error,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final c = widget.controller;

    return ListenableBuilder(
      listenable: c,
      builder: (context, _) {
        final active = c.activeTasks;
        final finished = c.finishedTasks;

        return ListView(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 32),
          children: [
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          Icons.downloading_rounded,
                          color: theme.colorScheme.primary,
                        ),
                        const SizedBox(width: 8),
                        Text(
                          'Direct URL Downloader',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Download any .apk or file directly to this device with live speed & SHA-256 checksum.',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _urlCtrl,
                      keyboardType: TextInputType.url,
                      decoration: InputDecoration(
                        labelText: 'Download URL',
                        hintText: 'https://example.com/app-release.apk',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _filenameCtrl,
                            decoration: InputDecoration(
                              labelText: 'Save As (optional)',
                              hintText: 'app.apk',
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                              isDense: true,
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        FilledButton.icon(
                          onPressed:
                              _startingDirect ? null : _startDirectDownload,
                          icon: const Icon(Icons.download_rounded),
                          label: const Text('Download'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 18),
            if (active.isNotEmpty) ...[
              Text(
                'Active Transfers (${active.length})',
                style: theme.textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 8),
              ...active.map(
                (task) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: _ActiveTransferCard(
                    task: task,
                    onCancel: () => c.cancelTransfer(task.id),
                  ),
                ),
              ),
              const SizedBox(height: 10),
            ],
            Row(
              children: [
                Text(
                  'History & Downloads (${finished.length})',
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const Spacer(),
                if (finished.isNotEmpty)
                  TextButton(
                    onPressed: c.clearFinishedTransfers,
                    child: const Text('Clear History'),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            if (finished.isEmpty && active.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 42),
                child: Column(
                  children: [
                    Icon(
                      Icons.swap_vert_circle_outlined,
                      size: 52,
                      color: theme.colorScheme.outline,
                    ),
                    const SizedBox(height: 10),
                    Text(
                      'No transfers yet',
                      style: theme.textTheme.titleMedium,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Downloads and uploads will appear here with SHA-256 verification.',
                      textAlign: TextAlign.center,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              )
            else
              ...finished.map(
                (task) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: _FinishedTransferCard(
                    task: task,
                    onInstallOrOpen: () => _installOrOpen(task),
                    onRemove: (deleteFile) =>
                        c.removeTransfer(task.id, deleteFile: deleteFile),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}

class _ActiveTransferCard extends StatelessWidget {
  final TransferTask task;
  final VoidCallback onCancel;

  const _ActiveTransferCard({
    required this.task,
    required this.onCancel,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isUpload = task.type == TransferType.upload;

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  isUpload ? Icons.upload_rounded : Icons.download_rounded,
                  color: theme.colorScheme.primary,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    task.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                IconButton(
                  tooltip: 'Cancel',
                  icon: const Icon(Icons.close_rounded, size: 20),
                  onPressed: onCancel,
                ),
              ],
            ),
            LinearProgressIndicator(
              value: task.totalBytes > 0 ? task.progress : null,
              borderRadius: BorderRadius.circular(4),
            ),
            const SizedBox(height: 6),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  task.totalBytes > 0
                      ? '${formatBytes(task.bytesTransferred)} / ${formatBytes(task.totalBytes)}'
                      : formatBytes(task.bytesTransferred),
                  style: theme.textTheme.labelSmall,
                ),
                Text(
                  '${task.totalBytes > 0 ? '${(task.progress * 100).toStringAsFixed(0)}% • ' : ''}'
                  '${formatSpeed(task.speedBytesPerSec)}',
                  style: theme.textTheme.labelSmall,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _FinishedTransferCard extends StatelessWidget {
  final TransferTask task;
  final VoidCallback onInstallOrOpen;
  final void Function(bool deleteFile) onRemove;

  const _FinishedTransferCard({
    required this.task,
    required this.onInstallOrOpen,
    required this.onRemove,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isUpload = task.type == TransferType.upload;
    final isCompleted = task.status == TransferStatus.completed;
    final hasLocalDownload = !isUpload &&
        isCompleted &&
        task.localPath != null &&
        File(task.localPath!).existsSync();

    Color badgeColor;
    String statusText;
    switch (task.status) {
      case TransferStatus.completed:
        badgeColor = Colors.green;
        statusText = isUpload ? 'Uploaded' : 'Downloaded';
      case TransferStatus.cancelled:
        badgeColor = Colors.orange;
        statusText = 'Cancelled';
      case TransferStatus.failed:
        badgeColor = theme.colorScheme.error;
        statusText = 'Failed';
      case TransferStatus.running:
        badgeColor = theme.colorScheme.primary;
        statusText = 'Running';
    }

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  isUpload
                      ? Icons.cloud_done_outlined
                      : Icons.file_download_done_rounded,
                  color: badgeColor,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        task.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        '${task.filename} • ${formatBytes(task.totalBytes > 0 ? task.totalBytes : task.bytesTransferred)} • ${formatDateShort(task.completedAt ?? task.createdAt)}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: badgeColor.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    statusText,
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: badgeColor,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
            if (task.error != null && task.error!.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(
                task.error!,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.error,
                ),
              ),
            ],
            if (task.actualSha256 != null && task.actualSha256!.isNotEmpty) ...[
              const SizedBox(height: 8),
              Row(
                children: [
                  Icon(
                    task.checksumVerified == true
                        ? Icons.verified_user_rounded
                        : Icons.fingerprint_rounded,
                    size: 15,
                    color: task.checksumVerified == true
                        ? Colors.green
                        : theme.colorScheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      '${task.checksumVerified == true ? 'Verified ' : ''}SHA-256: ${task.actualSha256!.substring(0, 16)}...',
                      style: theme.textTheme.labelSmall?.copyWith(
                        fontFamily: 'monospace',
                        color: task.checksumVerified == true
                            ? Colors.green
                            : theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Copy full SHA-256',
                    visualDensity: VisualDensity.compact,
                    icon: const Icon(Icons.copy_rounded, size: 16),
                    onPressed: () {
                      Clipboard.setData(
                        ClipboardData(text: task.actualSha256!),
                      );
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('SHA-256 copied')),
                      );
                    },
                  ),
                ],
              ),
            ],
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(
                  onPressed: () => onRemove(hasLocalDownload),
                  child: Text(hasLocalDownload ? 'Delete File' : 'Remove'),
                ),
                if (hasLocalDownload) ...[
                  const SizedBox(width: 8),
                  FilledButton.tonalIcon(
                    onPressed: onInstallOrOpen,
                    icon: Icon(
                      task.isApkFile
                          ? Icons.install_mobile_rounded
                          : Icons.open_in_new_rounded,
                      size: 18,
                    ),
                    label: Text(task.isApkFile ? 'Install APK' : 'Open'),
                  ),
                ],
              ],
            ),
          ],
        ),
      ),
    );
  }
}
