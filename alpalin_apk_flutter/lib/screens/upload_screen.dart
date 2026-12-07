import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';

import '../models/apk_models.dart';
import '../state/transfer_controller.dart';

enum _UploadMode { file, url }

class UploadScreen extends StatefulWidget {
  final TransferController controller;
  final VoidCallback onUploaded;

  const UploadScreen({
    super.key,
    required this.controller,
    required this.onUploaded,
  });

  @override
  State<UploadScreen> createState() => _UploadScreenState();
}

class _UploadScreenState extends State<UploadScreen> {
  _UploadMode _mode = _UploadMode.file;

  File? _selectedFile;
  int _selectedFileSize = 0;
  ApkInspection? _previewInspection;
  bool _inspecting = false;
  bool _submitting = false;

  final _urlCtrl = TextEditingController();
  final _appNameCtrl = TextEditingController();
  final _packageCtrl = TextEditingController();
  final _versionNameCtrl = TextEditingController();
  final _versionCodeCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  String _channel = 'release';

  @override
  void dispose() {
    _urlCtrl.dispose();
    _appNameCtrl.dispose();
    _packageCtrl.dispose();
    _versionNameCtrl.dispose();
    _versionCodeCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickApkFile() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: const ['apk'],
      withData: false,
    );
    if (result == null || result.files.isEmpty) return;

    final picked = result.files.first;
    final path = picked.path;
    if (path == null) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not read file path from picker')),
      );
      return;
    }

    final file = File(path);
    final size = await file.length();
    final stem = picked.name.replaceAll(RegExp(r'\.apk$', caseSensitive: false), '');

    setState(() {
      _selectedFile = file;
      _selectedFileSize = size;
      _previewInspection = null;
      if (_appNameCtrl.text.trim().isEmpty) {
        _appNameCtrl.text = stem;
      }
    });
  }

  Future<void> _inspectSelectedFile() async {
    if (_selectedFile == null) return;
    setState(() => _inspecting = true);
    try {
      final ins = await widget.controller.inspectApkFile(_selectedFile!);
      if (!mounted) return;
      setState(() {
        _previewInspection = ins;
        if ((ins.appLabel ?? '').isNotEmpty) {
          _appNameCtrl.text = ins.appLabel!;
        }
        if ((ins.packageName ?? '').isNotEmpty) {
          _packageCtrl.text = ins.packageName!;
        }
        if ((ins.versionName ?? '').isNotEmpty) {
          _versionNameCtrl.text = ins.versionName!;
        }
        if (ins.versionCode != null) {
          _versionCodeCtrl.text = ins.versionCode.toString();
        }
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Manifest inspected and fields populated')),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString()),
          backgroundColor: Theme.of(context).colorScheme.error,
        ),
      );
    } finally {
      if (mounted) setState(() => _inspecting = false);
    }
  }

  Future<void> _submit() async {
    if (_mode == _UploadMode.file) {
      if (_selectedFile == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Please choose an .apk file first')),
        );
        return;
      }
      setState(() => _submitting = true);
      final task = await widget.controller.startUpload(
        file: _selectedFile!,
        appName: _appNameCtrl.text,
        packageName: _packageCtrl.text,
        versionName: _versionNameCtrl.text,
        versionCode: _versionCodeCtrl.text,
        channel: _channel,
        releaseNotes: _notesCtrl.text,
      );
      if (!mounted) return;
      setState(() => _submitting = false);

      if (task.status == TransferStatus.completed) {
        _resetForm();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Uploaded ${task.title} successfully')),
        );
        widget.onUploaded();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(task.error ?? 'Upload failed'),
            backgroundColor: Theme.of(context).colorScheme.error,
          ),
        );
      }
    } else {
      final url = _urlCtrl.text.trim();
      if (url.isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Enter an .apk download URL')),
        );
        return;
      }
      setState(() => _submitting = true);
      try {
        final record = await widget.controller.importUrlToServer(
          url: url,
          appName: _appNameCtrl.text,
          packageName: _packageCtrl.text,
          versionName: _versionNameCtrl.text,
          versionCode: _versionCodeCtrl.text,
          channel: _channel,
          releaseNotes: _notesCtrl.text,
        );
        if (!mounted) return;
        _resetForm();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Imported ${record.appName} v${record.versionName}'),
          ),
        );
        widget.onUploaded();
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(e.toString()),
            backgroundColor: Theme.of(context).colorScheme.error,
          ),
        );
      } finally {
        if (mounted) setState(() => _submitting = false);
      }
    }
  }

  void _resetForm() {
    setState(() {
      _selectedFile = null;
      _selectedFileSize = 0;
      _previewInspection = null;
      _urlCtrl.clear();
      _appNameCtrl.clear();
      _packageCtrl.clear();
      _versionNameCtrl.clear();
      _versionCodeCtrl.clear();
      _notesCtrl.clear();
      _channel = 'release';
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final activeUploads = widget.controller.activeTasks
        .where((t) => t.type == TransferType.upload)
        .toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 32),
      children: [
        SegmentedButton<_UploadMode>(
          segments: const [
            ButtonSegment(
              value: _UploadMode.file,
              icon: Icon(Icons.upload_file_rounded),
              label: Text('Upload .APK'),
            ),
            ButtonSegment(
              value: _UploadMode.url,
              icon: Icon(Icons.link_rounded),
              label: Text('Import URL'),
            ),
          ],
          selected: {_mode},
          onSelectionChanged: _submitting
              ? null
              : (selection) => setState(() => _mode = selection.first),
        ),
        const SizedBox(height: 16),
        if (_mode == _UploadMode.file) ...[
          Card(
            margin: EdgeInsets.zero,
            child: InkWell(
              borderRadius: BorderRadius.circular(12),
              onTap: _submitting ? null : _pickApkFile,
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Column(
                  children: [
                    Icon(
                      _selectedFile != null
                          ? Icons.android_rounded
                          : Icons.cloud_upload_outlined,
                      size: 42,
                      color: theme.colorScheme.primary,
                    ),
                    const SizedBox(height: 10),
                    Text(
                      _selectedFile != null
                          ? _selectedFile!.uri.pathSegments.last
                          : 'Tap to select an .apk file',
                      textAlign: TextAlign.center,
                      style: theme.textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _selectedFile != null
                          ? formatBytes(_selectedFileSize)
                          : 'Supports APK files up to 500 MB',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                    if (_selectedFile != null) ...[
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 8,
                        children: [
                          OutlinedButton.icon(
                            onPressed: _submitting ? null : _pickApkFile,
                            icon: const Icon(Icons.swap_horiz, size: 18),
                            label: const Text('Change'),
                          ),
                          FilledButton.tonalIcon(
                            onPressed: (_inspecting || _submitting)
                                ? null
                                : _inspectSelectedFile,
                            icon: _inspecting
                                ? const SizedBox(
                                    width: 16,
                                    height: 16,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  )
                                : const Icon(Icons.biotech_outlined, size: 18),
                            label: Text(
                              _inspecting ? 'Inspecting...' : 'Inspect Manifest',
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
          if (_previewInspection != null) ...[
            const SizedBox(height: 12),
            Card(
              margin: EdgeInsets.zero,
              color: theme.colorScheme.secondaryContainer.withValues(alpha: 0.45),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'APK Inspection Summary',
                      style: theme.textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Signed: ${_previewInspection!.isSigned ? 'Yes (${_previewInspection!.signatureScheme ?? 'APK'})' : 'No'} • '
                      'Min SDK: ${_previewInspection!.minSdkVersion ?? '?'} • '
                      'Target SDK: ${_previewInspection!.targetSdkVersion ?? '?'}',
                      style: theme.textTheme.bodySmall,
                    ),
                    if (_previewInspection!.abis.isNotEmpty)
                      Text(
                        'ABIs: ${_previewInspection!.abis.join(', ')}',
                        style: theme.textTheme.bodySmall,
                      ),
                  ],
                ),
              ),
            ),
          ],
        ] else ...[
          TextField(
            controller: _urlCtrl,
            keyboardType: TextInputType.url,
            decoration: InputDecoration(
              labelText: 'Remote APK URL',
              hintText: 'https://example.com/builds/app-release.apk',
              prefixIcon: const Icon(Icons.link),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
          ),
        ],
        const SizedBox(height: 16),
        Text(
          'Metadata (optional — auto-detected from APK when blank)',
          style: theme.textTheme.labelMedium?.copyWith(
            color: theme.colorScheme.onSurfaceVariant,
          ),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _appNameCtrl,
          decoration: InputDecoration(
            labelText: 'App Name',
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
          ),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _packageCtrl,
          decoration: InputDecoration(
            labelText: 'Package Name (e.g. com.example.app)',
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
          ),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _versionNameCtrl,
                decoration: InputDecoration(
                  labelText: 'Version Name',
                  hintText: '1.0.0',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: TextField(
                controller: _versionCodeCtrl,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(
                  labelText: 'Version Code',
                  hintText: '1',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        DropdownButtonFormField<String>(
          initialValue: _channel,
          decoration: InputDecoration(
            labelText: 'Release Channel',
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
          ),
          items: kApkChannels
              .map(
                (ch) => DropdownMenuItem(
                  value: ch,
                  child: Text(ch.toUpperCase()),
                ),
              )
              .toList(),
          onChanged: _submitting
              ? null
              : (val) {
                  if (val != null) setState(() => _channel = val);
                },
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _notesCtrl,
          maxLines: 3,
          decoration: InputDecoration(
            labelText: 'Release Notes',
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
          ),
        ),
        const SizedBox(height: 16),
        ListenableBuilder(
          listenable: widget.controller,
          builder: (context, _) {
            final current = activeUploads.isNotEmpty
                ? activeUploads.first
                : (widget.controller.activeTasks
                        .where((t) => t.type == TransferType.upload)
                        .isNotEmpty
                    ? widget.controller.activeTasks
                        .firstWhere((t) => t.type == TransferType.upload)
                    : null);
            if (current == null) return const SizedBox.shrink();
            return Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: Card(
                margin: EdgeInsets.zero,
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              'Uploading ${current.filename}',
                              style: theme.textTheme.labelLarge,
                            ),
                          ),
                          TextButton(
                            onPressed: () =>
                                widget.controller.cancelTransfer(current.id),
                            child: const Text('Cancel'),
                          ),
                        ],
                      ),
                      LinearProgressIndicator(value: current.progress),
                      const SizedBox(height: 6),
                      Text(
                        '${(current.progress * 100).toStringAsFixed(0)}% • '
                        '${formatBytes(current.bytesTransferred)} / '
                        '${formatBytes(current.totalBytes)} • '
                        '${formatSpeed(current.speedBytesPerSec)}',
                        style: theme.textTheme.labelSmall,
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
        FilledButton.icon(
          onPressed: _submitting ? null : _submit,
          icon: _submitting
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Icon(
                  _mode == _UploadMode.file
                      ? Icons.cloud_upload_rounded
                      : Icons.download_for_offline_rounded,
                ),
          label: Text(
            _submitting
                ? (_mode == _UploadMode.file ? 'Uploading...' : 'Importing...')
                : (_mode == _UploadMode.file
                    ? 'Upload APK to Catalog'
                    : 'Import APK from URL'),
          ),
          style: FilledButton.styleFrom(
            minimumSize: const Size.fromHeight(48),
          ),
        ),
      ],
    );
  }
}
