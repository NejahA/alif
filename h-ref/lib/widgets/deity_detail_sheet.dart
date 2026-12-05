import 'package:material_ui/material_ui.dart';

import '../data/deities_catalog.dart';
import '../models/deity.dart';
import '../models/sacred_item.dart';
import '../services/outer_logo_service.dart';
import 'sacred_emblem_badge.dart';

/// Modal sheet displaying a deity's full historical chronicle and allowing
/// users to equip the deity's sacred item as the outer app logo.
class DeityDetailSheet extends StatelessWidget {
  const DeityDetailSheet({
    super.key,
    required this.deity,
    required this.logoService,
    required this.onLogoApplied,
  });

  final Deity deity;
  final OuterLogoService logoService;
  final void Function(OuterLogoApplyResult result) onLogoApplied;

  @override
  Widget build(BuildContext context) {
    final SacredItem? linkedItem = deity.linkedItemId != null
        ? DeitiesCatalog.itemById(deity.linkedItemId!)
        : null;

    return DraggableScrollableSheet(
      initialChildSize: 0.82,
      minChildSize: 0.55,
      maxChildSize: 0.94,
      expand: false,
      builder: (context, scrollController) {
        return Container(
          decoration: BoxDecoration(
            color: const Color(0xFF0F172A),
            borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
            border: Border.all(
              color: deity.accentColor.withValues(alpha: 0.28),
            ),
          ),
          child: ListenableBuilder(
            listenable: logoService,
            builder: (context, _) {
              final isEquipped =
                  linkedItem != null && logoService.activeItem.id == linkedItem.id;
              return ListView(
                key: const Key('deity_detail_scroll'),
                controller: scrollController,
                padding: const EdgeInsets.fromLTRB(24, 12, 24, 32),
                children: [
                  Center(
                    child: Container(
                      width: 44,
                      height: 4,
                      margin: const EdgeInsets.only(bottom: 20),
                      decoration: BoxDecoration(
                        color: Colors.white24,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (linkedItem != null) ...[
                        SacredEmblemBadge(
                          item: linkedItem,
                          size: 64,
                          showGlow: true,
                        ),
                        const SizedBox(width: 16),
                      ] else
                        Container(
                          width: 56,
                          height: 56,
                          margin: const EdgeInsets.only(right: 16),
                          decoration: BoxDecoration(
                            color: deity.accentColor.withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: deity.accentColor.withValues(alpha: 0.5),
                            ),
                          ),
                          child: Icon(
                            Icons.auto_stories_rounded,
                            color: deity.accentColor,
                            size: 28,
                          ),
                        ),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Wrap(
                              spacing: 8,
                              runSpacing: 6,
                              children: [
                                _Pill(
                                  label: deity.pantheon,
                                  color: deity.accentColor,
                                ),
                                _Pill(
                                  label: deity.dateRange,
                                  color: const Color(0xFF94A3B8),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text(
                              deity.name,
                              style: Theme.of(context)
                                  .textTheme
                                  .headlineSmall
                                  ?.copyWith(
                                    fontWeight: FontWeight.w700,
                                    color: Colors.white,
                                  ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              deity.epithet,
                              style: Theme.of(context)
                                  .textTheme
                                  .bodyMedium
                                  ?.copyWith(
                                    color: deity.accentColor,
                                    fontWeight: FontWeight.w500,
                                  ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  _InfoRow(
                    icon: Icons.public_rounded,
                    label: 'Historical Region',
                    value: deity.region,
                  ),
                  const SizedBox(height: 10),
                  _InfoRow(
                    icon: Icons.menu_book_rounded,
                    label: 'Primary Attestation',
                    value: deity.primarySource,
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'COSMIC DOMAINS',
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: const Color(0xFF94A3B8),
                          letterSpacing: 1.4,
                        ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final domain in deity.domains)
                        Chip(
                          label: Text(domain),
                          backgroundColor: const Color(0xFF1E293B),
                          side: BorderSide(
                            color: deity.accentColor.withValues(alpha: 0.35),
                          ),
                          labelStyle: const TextStyle(color: Colors.white),
                        ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  _SectionBlock(
                    title: 'Chronicle Overview',
                    body: deity.overview,
                  ),
                  const SizedBox(height: 16),
                  _SectionBlock(
                    title: 'Historical Evolution',
                    body: deity.historicalEvolution,
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'SACRED SYMBOLS',
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: const Color(0xFF94A3B8),
                          letterSpacing: 1.4,
                        ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final symbol in deity.sacredSymbols)
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFF1E293B),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            symbol,
                            style: const TextStyle(
                              color: Color(0xFFE2E8F0),
                              fontSize: 13,
                            ),
                          ),
                        ),
                    ],
                  ),
                  if (linkedItem != null) ...[
                    const SizedBox(height: 24),
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            linkedItem.surfaceColor,
                            const Color(0xFF1E293B),
                          ],
                        ),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: linkedItem.primaryColor.withValues(alpha: 0.55),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              SacredEmblemBadge(
                                item: linkedItem,
                                size: 52,
                                showGlow: isEquipped,
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'OUTER LOGO RELIC',
                                      style: TextStyle(
                                        color: linkedItem.primaryColor,
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                        letterSpacing: 1.2,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      linkedItem.name,
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontSize: 17,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                    Text(
                                      linkedItem.material,
                                      style: const TextStyle(
                                        color: Color(0xFF94A3B8),
                                        fontSize: 12,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Text(
                            linkedItem.lore,
                            style: const TextStyle(
                              color: Color(0xFFCBD5E1),
                              height: 1.45,
                              fontSize: 13,
                            ),
                          ),
                          const SizedBox(height: 14),
                          SizedBox(
                            width: double.infinity,
                            child: FilledButton.icon(
                              onPressed: isEquipped
                                  ? null
                                  : () async {
                                      final result =
                                          await logoService.selectItem(linkedItem);
                                      onLogoApplied(result);
                                    },
                              style: FilledButton.styleFrom(
                                backgroundColor: linkedItem.primaryColor,
                                foregroundColor: Colors.black,
                                disabledBackgroundColor:
                                    linkedItem.primaryColor.withValues(alpha: 0.25),
                                disabledForegroundColor: linkedItem.primaryColor,
                                padding: const EdgeInsets.symmetric(vertical: 14),
                              ),
                              icon: Icon(
                                isEquipped
                                    ? Icons.check_circle_rounded
                                    : Icons.app_shortcut_rounded,
                              ),
                              label: Text(
                                isEquipped
                                    ? 'Active Outer Logo of h-ref'
                                    : 'Set as Outer App Logo',
                                style: const TextStyle(fontWeight: FontWeight.w700),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              );
            },
          ),
        );
      },
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withValues(alpha: 0.45)),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontSize: 11,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: const Color(0xFF94A3B8)),
        const SizedBox(width: 10),
        Expanded(
          child: RichText(
            text: TextSpan(
              style: const TextStyle(color: Color(0xFFCBD5E1), fontSize: 13.5),
              children: [
                TextSpan(
                  text: '$label: ',
                  style: const TextStyle(
                    color: Color(0xFF94A3B8),
                    fontWeight: FontWeight.w600,
                  ),
                ),
                TextSpan(text: value),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _SectionBlock extends StatelessWidget {
  const _SectionBlock({required this.title, required this.body});

  final String title;
  final String body;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF1E293B).withValues(alpha: 0.55),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.w700,
              fontSize: 15,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            body,
            style: const TextStyle(
              color: Color(0xFFCBD5E1),
              height: 1.5,
              fontSize: 14,
            ),
          ),
        ],
      ),
    );
  }
}
