import 'package:material_ui/material_ui.dart';

import '../data/deities_catalog.dart';
import '../models/sacred_item.dart';
import '../services/outer_logo_service.dart';
import '../widgets/sacred_emblem_badge.dart';

/// Studio for customizing the outer application logo of h-ref by selecting
/// a sacred mythological item.
class LogoVaultScreen extends StatelessWidget {
  const LogoVaultScreen({
    super.key,
    required this.logoService,
    required this.onLogoApplied,
  });

  final OuterLogoService logoService;
  final void Function(OuterLogoApplyResult result) onLogoApplied;

  Future<void> _selectItem(SacredItem item) async {
    final result = await logoService.selectItem(item);
    onLogoApplied(result);
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: logoService,
      builder: (context, _) {
        final active = logoService.activeItem;

        return CustomScrollView(
          key: const Key('logo_vault_scroll'),
          slivers: [
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'OUTER LOGO STUDIO',
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: active.primaryColor,
                            letterSpacing: 1.6,
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Choose a Sacred Item',
                      style:
                          Theme.of(context).textTheme.headlineMedium?.copyWith(
                                color: Colors.white,
                                fontWeight: FontWeight.w700,
                              ),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Pick any relic below to transform the outer app icon of h-ref across your device launcher, browser tab, or desktop window frame.',
                      style: TextStyle(
                        color: Color(0xFF94A3B8),
                        height: 1.4,
                        fontSize: 13.5,
                      ),
                    ),
                    const SizedBox(height: 18),
                    _ActiveOuterPreviewCard(
                      activeItem: active,
                      statusMessage: logoService.lastStatusMessage,
                      platformTarget: logoService.platformTargetDescription,
                    ),
                  ],
                ),
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 28),
              sliver: SliverGrid(
                gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                  maxCrossAxisExtent: 340,
                  mainAxisSpacing: 14,
                  crossAxisSpacing: 14,
                  mainAxisExtent: 232,
                ),
                delegate: SliverChildBuilderDelegate(
                  (context, index) {
                    final item = DeitiesCatalog.sacredItems[index];
                    final isSelected = item.id == active.id;

                    return _SacredItemCard(
                      item: item,
                      isSelected: isSelected,
                      onSelect: () => _selectItem(item),
                    );
                  },
                  childCount: DeitiesCatalog.sacredItems.length,
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

class _ActiveOuterPreviewCard extends StatelessWidget {
  const _ActiveOuterPreviewCard({
    required this.activeItem,
    required this.statusMessage,
    required this.platformTarget,
  });

  final SacredItem activeItem;
  final String statusMessage;
  final String platformTarget;

  @override
  Widget build(BuildContext context) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 280),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            activeItem.surfaceColor,
            const Color(0xFF111827),
          ],
        ),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: activeItem.primaryColor.withValues(alpha: 0.55),
          width: 1.4,
        ),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isWide = constraints.maxWidth > 540;
          final launcherPreview = _LauncherMockup(activeItem: activeItem);
          final details = Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  SacredEmblemBadge(
                    item: activeItem,
                    size: 56,
                    showGlow: true,
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color:
                                activeItem.primaryColor.withValues(alpha: 0.16),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            'ACTIVE OUTER LOGO',
                            style: TextStyle(
                              color: activeItem.primaryColor,
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 1.0,
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          activeItem.name,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          '${activeItem.deityName} · ${activeItem.tradition} (${activeItem.eraLabel})',
                          style: const TextStyle(
                            color: Color(0xFFCBD5E1),
                            fontSize: 12.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                activeItem.lore,
                style: const TextStyle(
                  color: Color(0xFFCBD5E1),
                  fontSize: 13,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: Colors.black.withValues(alpha: 0.28),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.devices_rounded,
                      size: 16,
                      color: activeItem.primaryColor,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        '$platformTarget · $statusMessage',
                        style: const TextStyle(
                          color: Color(0xFFE2E8F0),
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          );

          if (isWide) {
            return Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Expanded(flex: 3, child: details),
                const SizedBox(width: 18),
                SizedBox(width: 220, child: launcherPreview),
              ],
            );
          }

          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              details,
              const SizedBox(height: 14),
              launcherPreview,
            ],
          );
        },
      ),
    );
  }
}

class _LauncherMockup extends StatelessWidget {
  const _LauncherMockup({required this.activeItem});

  final SacredItem activeItem;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFF020617).withValues(alpha: 0.72),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.white12),
      ),
      child: Column(
        children: [
          const Text(
            'LAUNCHER PREVIEW',
            style: TextStyle(
              color: Color(0xFF94A3B8),
              fontSize: 9.5,
              fontWeight: FontWeight.w700,
              letterSpacing: 1.2,
            ),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              const Expanded(
                child: _DummyHomeApp(
                  icon: Icons.calendar_today_rounded,
                  label: 'Calendar',
                  color: Color(0xFF334155),
                ),
              ),
              Expanded(
                child: Column(
                  children: [
                    SacredEmblemBadge(
                      item: activeItem,
                      size: 46,
                      showGlow: true,
                      borderRadius: 12,
                    ),
                    const SizedBox(height: 5),
                    const Text(
                      'h-ref',
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
              const Expanded(
                child: _DummyHomeApp(
                  icon: Icons.explore_rounded,
                  label: 'Atlas',
                  color: Color(0xFF334155),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _DummyHomeApp extends StatelessWidget {
  const _DummyHomeApp({
    required this.icon,
    required this.label,
    required this.color,
  });

  final IconData icon;
  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Opacity(
      opacity: 0.45,
      child: Column(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: color,
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(icon, color: Colors.white70, size: 20),
          ),
          const SizedBox(height: 5),
          Text(
            label,
            style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 10),
          ),
        ],
      ),
    );
  }
}

class _SacredItemCard extends StatelessWidget {
  const _SacredItemCard({
    required this.item,
    required this.isSelected,
    required this.onSelect,
  });

  final SacredItem item;
  final bool isSelected;
  final VoidCallback onSelect;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFF111827),
      borderRadius: BorderRadius.circular(22),
      child: InkWell(
        onTap: onSelect,
        borderRadius: BorderRadius.circular(22),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(22),
            gradient: isSelected
                ? LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      item.surfaceColor,
                      const Color(0xFF111827),
                    ],
                  )
                : null,
            border: Border.all(
              color: isSelected
                  ? item.primaryColor
                  : const Color(0xFF1E293B),
              width: isSelected ? 1.8 : 1,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  SacredEmblemBadge(
                    item: item,
                    size: 54,
                    showGlow: isSelected,
                  ),
                  const Spacer(),
                  if (isSelected)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: item.primaryColor,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.check_rounded,
                            size: 14,
                            color: Colors.black,
                          ),
                          SizedBox(width: 4),
                          Text(
                            'Active',
                            style: TextStyle(
                              color: Colors.black,
                              fontWeight: FontWeight.w800,
                              fontSize: 11.5,
                            ),
                          ),
                        ],
                      ),
                    )
                  else
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFF1E293B),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: const Text(
                        'Equip Logo',
                        style: TextStyle(
                          color: Color(0xFFCBD5E1),
                          fontWeight: FontWeight.w600,
                          fontSize: 11.5,
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                item.name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                item.subtitle,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: item.primaryColor,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                '${item.deityName} · ${item.tradition}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Color(0xFFE2E8F0),
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                ),
              ),
              const Spacer(),
              Text(
                '${item.eraLabel} · ${item.material}',
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Color(0xFF94A3B8),
                  fontSize: 11.5,
                  height: 1.3,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
