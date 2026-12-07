import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:file_picker/file_picker.dart';
import 'package:path_provider/path_provider.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const RestateApp());
}

class RestateApp extends StatelessWidget {
  const RestateApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'restate',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF3F51B5)),
        useMaterial3: true,
      ),
      home: const HomePage(),
    );
  }
}

/// Local storage that emulates a "cloud bucket": every uploaded file is
/// copied into a private folder inside the app document directory.
class CloudStore {
  static const String _folder = 'restate_cloud';

  static Future<Directory> _root() async {
    final base = await getApplicationDocumentsDirectory();
    final dir = Directory('${base.path}/$_folder');
    if (!dir.existsSync()) {
      dir.createSync(recursive: true);
    }
    return dir;
  }

  static Future<List<File>> list() async {
    final dir = await _root();
    final files = dir
        .listSync()
        .whereType<File>()
        .where((f) => !f.path.endsWith('.part'))
        .toList();
    files.sort(
      (a, b) => b.statSync().modified.compareTo(a.statSync().modified),
    );
    return files;
  }

  /// Store [bytes] under a unique name derived from [name].
  static Future<File> upload(String name, List<int> bytes) async {
    final dir = await _root();
    var target = File('${dir.path}/$name');
    if (target.existsSync()) {
      final dot = name.lastIndexOf('.');
      final stem = dot > 0 ? name.substring(0, dot) : name;
      final ext = dot > 0 ? name.substring(dot) : '';
      var i = 1;
      while (target.existsSync()) {
        target = File('${dir.path}/$stem ($i)$ext');
        i++;
      }
    }
    await target.writeAsBytes(bytes, flush: true);
    return target;
  }

  static Future<void> delete(File file) async {
    if (file.existsSync()) {
      await file.delete();
    }
  }
}

String formatBytes(int bytes) {
  if (bytes < 1024) return '$bytes B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  var size = bytes / 1024;
  var unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return '${size.toStringAsFixed(size >= 10 ? 0 : 1)} ${units[unit]}';
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  List<File> _files = const [];
  bool _busy = false;
  String? _status;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  Future<void> _reload() async {
    final files = await CloudStore.list();
    if (!mounted) return;
    setState(() => _files = files);
  }

  Future<void> _pickAndUpload() async {
    setState(() {
      _busy = true;
      _status = null;
    });
    try {
      final result = await FilePicker.platform.pickFiles(
        allowMultiple: true,
        withData: true,
      );
      if (result == null || result.files.isEmpty) {
        return;
      }
      var count = 0;
      for (final picked in result.files) {
        List<int>? bytes = picked.bytes;
        if (bytes == null && picked.path != null) {
          bytes = await File(picked.path!).readAsBytes();
        }
        if (bytes == null) continue;
        await CloudStore.upload(picked.name, bytes);
        count++;
      }
      await _reload();
      if (mounted) {
        setState(() => _status = 'Uploaded $count file(s)');
      }
    } catch (e) {
      if (mounted) setState(() => _status = 'Upload failed: $e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _download(File file) async {
    final name = file.uri.pathSegments.last;
    try {
      final bytes = await file.readAsBytes();
      final savedPath = await FilePicker.platform.saveFile(
        fileName: name,
        bytes: bytes,
      );
      if (!mounted) return;
      setState(() {
        _status = savedPath == null
            ? 'Download cancelled'
            : 'Downloaded "$name"';
      });
    } catch (e) {
      if (mounted) setState(() => _status = 'Download failed: $e');
    }
  }

  Future<void> _delete(File file) async {
    final name = file.uri.pathSegments.last;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete file'),
        content: Text('Remove "$name" from storage?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    await CloudStore.delete(file);
    await _reload();
    if (mounted) setState(() => _status = 'Deleted "$name"');
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        backgroundColor: theme.colorScheme.inversePrimary,
        title: const Text('restate'),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: _busy ? null : _reload,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: Column(
        children: [
          _Header(count: _files.length),
          if (_status != null)
            Container(
              width: double.infinity,
              color: theme.colorScheme.surfaceContainerHighest,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Text(_status!),
            ),
          if (_busy) const LinearProgressIndicator(),
          Expanded(
            child: _files.isEmpty
                ? const _EmptyState()
                : ListView.separated(
                    itemCount: _files.length,
                    separatorBuilder: (_, _) => const Divider(height: 1),
                    itemBuilder: (context, index) {
                      final file = _files[index];
                      return _FileTile(
                        file: file,
                        onDownload: () => _download(file),
                        onDelete: () => _delete(file),
                      );
                    },
                  ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _busy ? null : _pickAndUpload,
        icon: const Icon(Icons.upload_file),
        label: const Text('Upload'),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.count});

  final int count;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      color: theme.colorScheme.primaryContainer,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Your storage',
            style: theme.textTheme.titleMedium?.copyWith(
              color: theme.colorScheme.onPrimaryContainer,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            '$count file${count == 1 ? '' : 's'}',
            style: theme.textTheme.headlineSmall?.copyWith(
              color: theme.colorScheme.onPrimaryContainer,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.cloud_upload_outlined,
            size: 72,
            color: theme.colorScheme.outline,
          ),
          const SizedBox(height: 12),
          Text('Nothing here yet', style: theme.textTheme.titleMedium),
          const SizedBox(height: 4),
          Text(
            'Tap Upload to add files',
            style: theme.textTheme.bodyMedium?.copyWith(
              color: theme.colorScheme.outline,
            ),
          ),
        ],
      ),
    );
  }
}

class _FileTile extends StatelessWidget {
  const _FileTile({
    required this.file,
    required this.onDownload,
    required this.onDelete,
  });

  final File file;
  final VoidCallback onDownload;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final name = file.uri.pathSegments.last;
    final stat = file.statSync();
    final modified = stat.modified;
    final subtitle =
        '${formatBytes(stat.size)} · '
        '${modified.year}-${modified.month.toString().padLeft(2, '0')}-'
        '${modified.day.toString().padLeft(2, '0')}';
    return ListTile(
      leading: const CircleAvatar(child: Icon(Icons.insert_drive_file)),
      title: Text(name, maxLines: 1, overflow: TextOverflow.ellipsis),
      subtitle: Text(subtitle),
      trailing: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          IconButton(
            tooltip: 'Download',
            onPressed: onDownload,
            icon: const Icon(Icons.download),
          ),
          IconButton(
            tooltip: 'Delete',
            onPressed: onDelete,
            icon: const Icon(Icons.delete_outline),
          ),
        ],
      ),
    );
  }
}
