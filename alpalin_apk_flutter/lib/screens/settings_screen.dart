import 'package:material_ui/material_ui.dart';

import '../state/transfer_controller.dart';

class SettingsScreen extends StatefulWidget {
  final TransferController controller;

  const SettingsScreen({super.key, required this.controller});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  late final TextEditingController _urlCtrl;
  bool _saving = false;

  static const List<({String label, String url})> _presets = [
    (label: 'Android Emulator', url: 'http://10.0.2.2:5000'),
    (label: 'ADB Reverse / Local', url: 'http://127.0.0.1:5000'),
    (label: 'LAN Template', url: 'http://192.168.1.100:5000'),
  ];

  @override
  void initState() {
    super.initState();
    _urlCtrl = TextEditingController(text: widget.controller.baseUrl);
  }

  @override
  void dispose() {
    _urlCtrl.dispose();
    super.dispose();
  }

  Future<void> _saveAndTest() async {
    setState(() => _saving = true);
    await widget.controller.setApiBaseUrl(_urlCtrl.text);
    if (!mounted) return;
    setState(() => _saving = false);

    final online = widget.controller.serverOnline;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          online
              ? 'Connected to ${widget.controller.baseUrl} (${widget.controller.serverLatencyMs ?? 0}ms)'
              : 'Saved URL, but server is currently unreachable',
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final c = widget.controller;

    return ListenableBuilder(
      listenable: c,
      builder: (context, _) {
        return ListView(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 32),
          children: [
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'APK Server Endpoint',
                      style: theme.textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Connect to your Alpalin server (/api/apk) for uploading, inspecting, and downloading APKs.',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _urlCtrl,
                      keyboardType: TextInputType.url,
                      decoration: InputDecoration(
                        labelText: 'Server Base URL',
                        hintText: 'http://10.0.2.2:5000',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: _presets.map((p) {
                        return ActionChip(
                          label: Text(p.label),
                          onPressed: () {
                            _urlCtrl.text = p.url;
                          },
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 14),
                    FilledButton.icon(
                      onPressed: _saving ? null : _saveAndTest,
                      icon: _saving
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Icon(Icons.save_rounded),
                      label: Text(_saving ? 'Testing...' : 'Save & Test'),
                      style: FilledButton.styleFrom(
                        minimumSize: const Size.fromHeight(46),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Local Storage',
                      style: theme.textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      c.downloadsDirPath.isNotEmpty
                          ? c.downloadsDirPath
                          : 'Initializing...',
                      style: theme.textTheme.bodySmall?.copyWith(
                        fontFamily: 'monospace',
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: c.finishedTasks.isEmpty
                          ? null
                          : () async {
                              await c.clearFinishedTransfers();
                              if (!context.mounted) return;
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Transfer history cleared'),
                                ),
                              );
                            },
                      icon: const Icon(Icons.cleaning_services_outlined),
                      label: const Text('Clear Transfer History'),
                    ),
                  ],
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}
