import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../models/capsule.dart';
import '../services/api_client.dart';
import '../theme/timejar_theme.dart';
import '../widgets/capsule_card.dart';
import '../widgets/capsule_detail_sheet.dart';
import '../widgets/create_capsule_sheet.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, required this.api});

  final TimeJarApiClient api;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Capsule> _capsules = const [];
  List<String> _prompts = const [];
  CapsuleStats? _stats;
  CapsuleStatus? _statusFilter;
  CapsuleMood? _moodFilter;

  bool _loading = true;
  bool _connected = false;
  String? _error;
  DateTime _now = DateTime.now();
  Timer? _ticker;

  @override
  void initState() {
    super.initState();
    _loadAll();
    _ticker = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() {
        _now = DateTime.now();
      });
    });
  }

  @override
  void dispose() {
    _ticker?.cancel();
    super.dispose();
  }

  Future<void> _loadAll() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final results = await Future.wait([
        widget.api.fetchCapsules(status: _statusFilter, mood: _moodFilter),
        widget.api.fetchStats(),
        widget.api.fetchPrompts(),
      ]);

      if (!mounted) return;
      setState(() {
        _capsules = results[0] as List<Capsule>;
        _stats = results[1] as CapsuleStats;
        _prompts = results[2] as List<String>;
        _connected = true;
        _loading = false;
        _now = DateTime.now();
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _connected = false;
        _loading = false;
        _error = e.toString();
      });
    }
  }

  Future<void> _openCreateSheet() async {
    final created = await showModalBottomSheet<Capsule>(
      context: context,
      isScrollControlled: true,
      backgroundColor: TimeJarTheme.card,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => CreateCapsuleSheet(
        api: widget.api,
        prompts: _prompts,
      ),
    );

    if (created != null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Sealed "${created.title}"')),
      );
      await _loadAll();
    }
  }

  Future<void> _openDetailSheet(Capsule capsule) async {
    final result = await showModalBottomSheet<CapsuleDetailResult>(
      context: context,
      isScrollControlled: true,
      backgroundColor: TimeJarTheme.card,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => CapsuleDetailSheet(
        capsule: capsule,
        api: widget.api,
      ),
    );

    if (result != null && mounted) {
      if (result.deletedId != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Capsule deleted')),
        );
      }
      await _loadAll();
    }
  }

  Future<void> _openServerSettings() async {
    final controller = TextEditingController(text: widget.api.baseUrl);
    final updated = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: TimeJarTheme.card,
        title: const Text('Express Server URL'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TextField(
              controller: controller,
              decoration: const InputDecoration(
                labelText: 'Base URL',
                hintText: 'http://localhost:3001',
              ),
            ),
            const SizedBox(height: 10),
            Text(
              'Tip: Android emulator uses http://10.0.2.2:3001; desktop & web use http://localhost:3001.',
              style: Theme.of(ctx)
                  .textTheme
                  .bodySmall
                  ?.copyWith(color: TimeJarTheme.textMuted),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(controller.text.trim()),
            child: const Text('Save & Connect'),
          ),
        ],
      ),
    );
    controller.dispose();

    if (updated != null && updated.isNotEmpty) {
      widget.api.baseUrl = updated;
      await _loadAll();
    }
  }

  @override
  Widget build(BuildContext context) {
    final stats = _stats;

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _loadAll,
          color: TimeJarTheme.primaryGold,
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 18, 20, 12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: TimeJarTheme.primaryGold
                                  .withValues(alpha: 0.16),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: const Icon(
                              Icons.hourglass_bottom_rounded,
                              color: TimeJarTheme.primaryGold,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'TimeJar',
                                  style: Theme.of(context)
                                      .textTheme
                                      .headlineSmall
                                      ?.copyWith(
                                        fontWeight: FontWeight.w800,
                                        letterSpacing: -0.4,
                                      ),
                                ),
                                Text(
                                  'Letters & snapshots for your future self',
                                  style: Theme.of(context)
                                      .textTheme
                                      .bodySmall
                                      ?.copyWith(color: TimeJarTheme.textMuted),
                                ),
                              ],
                            ),
                          ),
                          ActionChip(
                            avatar: Icon(
                              _connected
                                  ? Icons.cloud_done_rounded
                                  : Icons.cloud_off_rounded,
                              size: 16,
                              color: _connected
                                  ? const Color(0xFF38D399)
                                  : const Color(0xFFFF7A90),
                            ),
                            label: Text(_connected ? 'Live' : 'Offline'),
                            side: const BorderSide(
                              color: TimeJarTheme.cardBorder,
                            ),
                            onPressed: _openServerSettings,
                          ),
                        ],
                      ),
                      const SizedBox(height: 18),
                      if (stats != null) _StatsBanner(stats: stats),
                      const SizedBox(height: 14),
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: [
                            _FilterChipItem(
                              label: 'All',
                              selected: _statusFilter == null,
                              onTap: () {
                                setState(() => _statusFilter = null);
                                _loadAll();
                              },
                            ),
                            const SizedBox(width: 8),
                            _FilterChipItem(
                              label: 'Ready',
                              selected: _statusFilter == CapsuleStatus.ready,
                              onTap: () {
                                setState(
                                    () => _statusFilter = CapsuleStatus.ready);
                                _loadAll();
                              },
                            ),
                            const SizedBox(width: 8),
                            _FilterChipItem(
                              label: 'Sealed',
                              selected: _statusFilter == CapsuleStatus.sealed,
                              onTap: () {
                                setState(
                                    () => _statusFilter = CapsuleStatus.sealed);
                                _loadAll();
                              },
                            ),
                            const SizedBox(width: 8),
                            _FilterChipItem(
                              label: 'Opened',
                              selected: _statusFilter == CapsuleStatus.unsealed,
                              onTap: () {
                                setState(() =>
                                    _statusFilter = CapsuleStatus.unsealed);
                                _loadAll();
                              },
                            ),
                            const SizedBox(width: 12),
                            ...CapsuleMood.values.map(
                              (mood) => Padding(
                                padding: const EdgeInsets.only(right: 8),
                                child: FilterChip(
                                  selected: _moodFilter == mood,
                                  label: Text(mood.label),
                                  avatar: Icon(
                                    mood.icon,
                                    size: 15,
                                    color: mood.color,
                                  ),
                                  selectedColor:
                                      mood.color.withValues(alpha: 0.2),
                                  side: BorderSide(
                                    color: _moodFilter == mood
                                        ? mood.color
                                        : TimeJarTheme.cardBorder,
                                  ),
                                  onSelected: (isSelected) {
                                    setState(() {
                                      _moodFilter = isSelected ? mood : null;
                                    });
                                    _loadAll();
                                  },
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              if (_loading && _capsules.isEmpty)
                const SliverFillRemaining(
                  hasScrollBody: false,
                  child: Center(
                    child: CircularProgressIndicator(
                      color: TimeJarTheme.primaryGold,
                    ),
                  ),
                )
              else if (_error != null && !_connected)
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: _OfflineCard(
                    serverUrl: widget.api.baseUrl,
                    error: _error!,
                    onRetry: _loadAll,
                    onConfigure: _openServerSettings,
                  ),
                )
              else if (_capsules.isEmpty)
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.all(32),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.mark_email_unread_outlined,
                            size: 52,
                            color: TimeJarTheme.textMuted,
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'No capsules match this filter',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Seal a new letter for your future self or clear filters.',
                            textAlign: TextAlign.center,
                            style: Theme.of(context)
                                .textTheme
                                .bodySmall
                                ?.copyWith(color: TimeJarTheme.textMuted),
                          ),
                        ],
                      ),
                    ),
                  ),
                )
              else
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(20, 4, 20, 100),
                  sliver: SliverList.separated(
                    itemCount: _capsules.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final capsule = _capsules[index];
                      return CapsuleCard(
                        capsule: capsule,
                        now: _now,
                        onTap: () => _openDetailSheet(capsule),
                      );
                    },
                  ),
                ),
            ],
          ),
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _connected ? _openCreateSheet : null,
        backgroundColor: _connected
            ? TimeJarTheme.primaryGold
            : TimeJarTheme.cardBorder,
        foregroundColor: const Color(0xFF1A1205),
        icon: const Icon(Icons.add_rounded),
        label: const Text(
          'Seal Capsule',
          style: TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
    );
  }
}

class _StatsBanner extends StatelessWidget {
  const _StatsBanner({required this.stats});

  final CapsuleStats stats;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: TimeJarTheme.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TimeJarTheme.cardBorder),
      ),
      child: Row(
        children: [
          _StatCell(
            label: 'Ready',
            value: stats.ready.toString(),
            color: TimeJarTheme.primaryGold,
          ),
          _StatDivider(),
          _StatCell(
            label: 'Sealed',
            value: stats.sealed.toString(),
            color: TimeJarTheme.secondaryIndigo,
          ),
          _StatDivider(),
          _StatCell(
            label: 'Opened',
            value: stats.unsealed.toString(),
            color: const Color(0xFF38D399),
          ),
          _StatDivider(),
          _StatCell(
            label: 'Reflected',
            value: stats.reflected.toString(),
            color: const Color(0xFF9F8BFF),
          ),
        ],
      ),
    );
  }
}

class _StatCell extends StatelessWidget {
  const _StatCell({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(
              color: color,
              fontSize: 20,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: const TextStyle(
              color: TimeJarTheme.textMuted,
              fontSize: 11,
            ),
          ),
        ],
      ),
    );
  }
}

class _StatDivider extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      width: 1,
      height: 28,
      color: TimeJarTheme.cardBorder,
    );
  }
}

class _FilterChipItem extends StatelessWidget {
  const _FilterChipItem({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return ChoiceChip(
      label: Text(label),
      selected: selected,
      selectedColor: TimeJarTheme.primaryGold.withValues(alpha: 0.2),
      side: BorderSide(
        color: selected ? TimeJarTheme.primaryGold : TimeJarTheme.cardBorder,
      ),
      onSelected: (_) => onTap(),
    );
  }
}

class _OfflineCard extends StatelessWidget {
  const _OfflineCard({
    required this.serverUrl,
    required this.error,
    required this.onRetry,
    required this.onConfigure,
  });

  final String serverUrl;
  final String error;
  final VoidCallback onRetry;
  final VoidCallback onConfigure;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            color: TimeJarTheme.card,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: TimeJarTheme.cardBorder),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.cloud_off_rounded,
                size: 44,
                color: Color(0xFFFF7A90),
              ),
              const SizedBox(height: 12),
              Text(
                'Cannot reach TimeJar Express Server',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
              const SizedBox(height: 8),
              Text(
                'Tried: $serverUrl\nRun `npm run dev` inside `server/` or update the URL.',
                textAlign: TextAlign.center,
                style: Theme.of(context)
                    .textTheme
                    .bodySmall
                    ?.copyWith(color: TimeJarTheme.textMuted),
              ),
              const SizedBox(height: 8),
              Text(
                error,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 11,
                  color: TimeJarTheme.textMuted,
                ),
              ),
              const SizedBox(height: 16),
              Wrap(
                spacing: 10,
                children: [
                  OutlinedButton(
                    onPressed: onConfigure,
                    child: const Text('Change URL'),
                  ),
                  FilledButton.icon(
                    onPressed: onRetry,
                    icon: const Icon(Icons.refresh_rounded, size: 18),
                    label: const Text('Retry'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
