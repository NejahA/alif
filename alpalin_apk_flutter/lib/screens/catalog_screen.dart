import 'package:material_ui/material_ui.dart';

import '../models/apk_models.dart';
import '../state/transfer_controller.dart';
import '../widgets/apk_detail_sheet.dart';

class CatalogScreen extends StatefulWidget {
  final TransferController controller;
  final VoidCallback onOpenSettings;
  final VoidCallback onOpenTransfers;

  const CatalogScreen({
    super.key,
    required this.controller,
    required this.onOpenSettings,
    required this.onOpenTransfers,
  });

  @override
  State<CatalogScreen> createState() => _CatalogScreenState();
}

class _CatalogScreenState extends State<CatalogScreen> {
  final TextEditingController _searchCtrl = TextEditingController();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _downloadApk(ApkRecord apk) async {
    final messenger = ScaffoldMessenger.of(context);
    messenger.showSnackBar(
      SnackBar(
        content: Text('Downloading ${apk.appName} v${apk.versionName}...'),
        action: SnackBarAction(
          label: 'View',
          onPressed: widget.onOpenTransfers,
        ),
      ),
    );

    final result = await widget.controller.startCatalogDownload(apk);
    if (!mounted) return;

    if (result.status == TransferStatus.completed) {
      final verifiedText = result.checksumVerified == true
          ? ' (SHA-256 verified)'
          : '';
      messenger.showSnackBar(
        SnackBar(
          content: Text('Downloaded ${result.filename}$verifiedText'),
          action: SnackBarAction(
            label: 'Install / Open',
            onPressed: widget.onOpenTransfers,
          ),
        ),
      );
    } else if (result.status == TransferStatus.failed) {
      messenger.showSnackBar(
        SnackBar(
          content: Text(result.error ?? 'Download failed'),
          backgroundColor: Theme.of(context).colorScheme.error,
        ),
      );
    }
  }

  Future<void> _confirmDelete(ApkRecord apk) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete APK?'),
        content: Text(
          'Remove "${apk.appName}" v${apk.versionName} from the server catalog?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: FilledButton.styleFrom(
              backgroundColor: Theme.of(ctx).colorScheme.error,
            ),
            child: const Text('Delete'),
          ),
        ],
      ),
    );

    if (confirmed != true || !mounted) return;
    try {
      await widget.controller.deleteCatalogApk(apk);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Deleted ${apk.appName}')),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString()),
          backgroundColor: Theme.of(context).colorScheme.error,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final theme = Theme.of(context);

    return ListenableBuilder(
      listenable: c,
      builder: (context, _) {
        final channels = ['all', ...kApkChannels];

        return RefreshIndicator(
          onRefresh: c.refreshAll,
          child: CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _ServerStatusCard(
                        online: c.serverOnline,
                        checking: c.serverChecking,
                        baseUrl: c.baseUrl,
                        latencyMs: c.serverLatencyMs,
                        onConfigure: widget.onOpenSettings,
                        onRefresh: c.refreshAll,
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          _StatTile(
                            label: 'APKs',
                            value: '${c.stats.totalApks}',
                            icon: Icons.apps_rounded,
                          ),
                          const SizedBox(width: 8),
                          _StatTile(
                            label: 'Storage',
                            value: formatBytes(c.stats.totalSize),
                            icon: Icons.storage_rounded,
                          ),
                          const SizedBox(width: 8),
                          _StatTile(
                            label: 'Downloads',
                            value: '${c.stats.totalDownloads}',
                            icon: Icons.cloud_download_outlined,
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _searchCtrl,
                        decoration: InputDecoration(
                          hintText: 'Search APKs, packages, versions...',
                          prefixIcon: const Icon(Icons.search),
                          suffixIcon: _searchCtrl.text.isNotEmpty
                              ? IconButton(
                                  icon: const Icon(Icons.clear),
                                  onPressed: () {
                                    _searchCtrl.clear();
                                    c.setSearchQuery('');
                                  },
                                )
                              : null,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                          isDense: true,
                        ),
                        onSubmitted: c.setSearchQuery,
                        onChanged: (val) {
                          setState(() {});
                          if (val.isEmpty) c.setSearchQuery('');
                        },
                      ),
                      const SizedBox(height: 10),
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: channels.map((ch) {
                            final selected = c.selectedChannel == ch;
                            return Padding(
                              padding: const EdgeInsets.only(right: 8),
                              child: FilterChip(
                                label: Text(ch.toUpperCase()),
                                selected: selected,
                                onSelected: (_) => c.setSelectedChannel(ch),
                              ),
                            );
                          }).toList(),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              if (c.catalogLoading && c.apks.isEmpty)
                const SliverFillRemaining(
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (c.catalogError != null && c.apks.isEmpty)
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          Icons.cloud_off_rounded,
                          size: 56,
                          color: theme.colorScheme.outline,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          'Server Unavailable',
                          style: theme.textTheme.titleMedium,
                        ),
                        const SizedBox(height: 6),
                        Text(
                          c.catalogError!,
                          textAlign: TextAlign.center,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                        const SizedBox(height: 16),
                        Wrap(
                          spacing: 10,
                          children: [
                            FilledButton.tonalIcon(
                              onPressed: c.refreshAll,
                              icon: const Icon(Icons.refresh),
                              label: const Text('Retry'),
                            ),
                            OutlinedButton.icon(
                              onPressed: widget.onOpenSettings,
                              icon: const Icon(Icons.settings),
                              label: const Text('Server URL'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                )
              else if (c.apks.isEmpty)
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          Icons.inventory_2_outlined,
                          size: 56,
                          color: theme.colorScheme.outline,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          'No APKs found',
                          style: theme.textTheme.titleMedium,
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Upload an .apk file or import one from a URL in the Upload tab.',
                          textAlign: TextAlign.center,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                )
              else
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                  sliver: SliverList.separated(
                    itemCount: c.apks.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 10),
                    itemBuilder: (context, index) {
                      final apk = c.apks[index];
                      final activeDl = c.activeTransferForApk(apk.id);
                      return _ApkCard(
                        apk: apk,
                        activeDownload: activeDl,
                        onDownload: () => _downloadApk(apk),
                        onCancelDownload: activeDl != null
                            ? () => c.cancelTransfer(activeDl.id)
                            : null,
                        onTap: () {
                          showModalBottomSheet<void>(
                            context: context,
                            isScrollControlled: true,
                            builder: (_) => ApkDetailSheet(
                              apk: apk,
                              onDownload: () => _downloadApk(apk),
                              onDelete: () => _confirmDelete(apk),
                            ),
                          );
                        },
                      );
                    },
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _ServerStatusCard extends StatelessWidget {
  final bool online;
  final bool checking;
  final String baseUrl;
  final int? latencyMs;
  final VoidCallback onConfigure;
  final VoidCallback onRefresh;

  const _ServerStatusCard({
    required this.online,
    required this.checking,
    required this.baseUrl,
    required this.latencyMs,
    required this.onConfigure,
    required this.onRefresh,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final statusColor = checking
        ? Colors.amber
        : (online ? Colors.green : theme.colorScheme.error);

    return Card(
      margin: EdgeInsets.zero,
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onConfigure,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          child: Row(
            children: [
              Container(
                width: 10,
                height: 10,
                decoration: BoxDecoration(
                  color: statusColor,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      checking
                          ? 'Checking server...'
                          : (online
                              ? 'Server Online${latencyMs != null ? ' • ${latencyMs}ms' : ''}'
                              : 'Server Offline'),
                      style: theme.textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Text(
                      baseUrl,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                tooltip: 'Refresh',
                icon: const Icon(Icons.refresh_rounded, size: 20),
                onPressed: onRefresh,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;

  const _StatTile({
    required this.label,
    required this.value,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
        decoration: BoxDecoration(
          color: theme.colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(icon, size: 15, color: theme.colorScheme.primary),
                const SizedBox(width: 5),
                Text(
                  label,
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.titleSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ApkCard extends StatelessWidget {
  final ApkRecord apk;
  final TransferTask? activeDownload;
  final VoidCallback onDownload;
  final VoidCallback? onCancelDownload;
  final VoidCallback onTap;

  const _ApkCard({
    required this.apk,
    required this.activeDownload,
    required this.onDownload,
    required this.onCancelDownload,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isSigned = apk.inspection?.isSigned == true;

    return Card(
      margin: EdgeInsets.zero,
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: theme.colorScheme.primaryContainer,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(
                      Icons.android_rounded,
                      color: theme.colorScheme.onPrimaryContainer,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                apk.appName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: theme.textTheme.titleMedium?.copyWith(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 2,
                              ),
                              decoration: BoxDecoration(
                                color: theme.colorScheme.secondaryContainer,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Text(
                                apk.channel.toUpperCase(),
                                style: theme.textTheme.labelSmall?.copyWith(
                                  color: theme.colorScheme.onSecondaryContainer,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${apk.packageName} • v${apk.versionName}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Icon(
                    Icons.sd_storage_outlined,
                    size: 14,
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    formatBytes(apk.size),
                    style: theme.textTheme.bodySmall,
                  ),
                  const SizedBox(width: 12),
                  Icon(
                    Icons.download_outlined,
                    size: 14,
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    '${apk.downloadCount}',
                    style: theme.textTheme.bodySmall,
                  ),
                  const SizedBox(width: 12),
                  if (isSigned) ...[
                    const Icon(
                      Icons.verified_outlined,
                      size: 14,
                      color: Colors.green,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      'Signed',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: Colors.green,
                      ),
                    ),
                  ],
                  const Spacer(),
                  if (activeDownload != null)
                    TextButton.icon(
                      onPressed: onCancelDownload,
                      icon: const Icon(Icons.close, size: 18),
                      label: const Text('Cancel'),
                    )
                  else
                    FilledButton.tonalIcon(
                      onPressed: onDownload,
                      icon: const Icon(Icons.download_rounded, size: 18),
                      label: const Text('Download'),
                    ),
                ],
              ),
              if (activeDownload != null) ...[
                const SizedBox(height: 8),
                LinearProgressIndicator(
                  value: activeDownload!.totalBytes > 0
                      ? activeDownload!.progress
                      : null,
                  borderRadius: BorderRadius.circular(4),
                ),
                const SizedBox(height: 4),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${formatBytes(activeDownload!.bytesTransferred)} / '
                      '${formatBytes(activeDownload!.totalBytes)}',
                      style: theme.textTheme.labelSmall,
                    ),
                    Text(
                      '${(activeDownload!.progress * 100).toStringAsFixed(0)}% • '
                      '${formatSpeed(activeDownload!.speedBytesPerSec)}',
                      style: theme.textTheme.labelSmall,
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
