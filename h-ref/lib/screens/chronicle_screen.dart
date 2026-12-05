import 'package:material_ui/material_ui.dart';

import '../data/deities_catalog.dart';
import '../models/deity.dart';
import '../services/outer_logo_service.dart';
import '../widgets/deity_detail_sheet.dart';
import '../widgets/sacred_emblem_badge.dart';

/// Chronological archive of deities across human history with era filtering
/// and live search.
class ChronicleScreen extends StatefulWidget {
  const ChronicleScreen({
    super.key,
    required this.logoService,
    required this.onLogoApplied,
  });

  final OuterLogoService logoService;
  final void Function(OuterLogoApplyResult result) onLogoApplied;

  @override
  State<ChronicleScreen> createState() => _ChronicleScreenState();
}

class _ChronicleScreenState extends State<ChronicleScreen> {
  final TextEditingController _searchController = TextEditingController();
  HistoricalEra? _selectedEra;
  String _query = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<Deity> get _filteredDeities {
    final q = _query.trim().toLowerCase();
    final items = DeitiesCatalog.deities.where((deity) {
      if (_selectedEra != null && deity.era != _selectedEra) {
        return false;
      }
      if (q.isEmpty) {
        return true;
      }
      return deity.name.toLowerCase().contains(q) ||
          deity.pantheon.toLowerCase().contains(q) ||
          deity.region.toLowerCase().contains(q) ||
          deity.epithet.toLowerCase().contains(q) ||
          deity.domains.any((d) => d.toLowerCase().contains(q)) ||
          deity.sacredSymbols.any((s) => s.toLowerCase().contains(q));
    }).toList()
      ..sort((a, b) => a.sortYear.compareTo(b.sortYear));
    return items;
  }

  void _openDeity(Deity deity) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => DeityDetailSheet(
        deity: deity,
        logoService: widget.logoService,
        onLogoApplied: widget.onLogoApplied,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final deities = _filteredDeities;
    final activeAccent = widget.logoService.activeItem.primaryColor;

    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'CHRONICLE OF THE DIVINE',
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: activeAccent,
                        letterSpacing: 1.6,
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Known Deities Across Time',
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Explore ${DeitiesCatalog.deities.length} historically attested deities and concepts of the divine from 3500 BCE Sumer to fifteenth-century Oyo, and equip sacred relics as the outer logo of h-ref.',
                  style: const TextStyle(
                    color: Color(0xFF94A3B8),
                    height: 1.4,
                    fontSize: 13.5,
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: _searchController,
                  onChanged: (value) => setState(() => _query = value),
                  style: const TextStyle(color: Colors.white),
                  decoration: InputDecoration(
                    hintText: 'Search deity, pantheon, domain, or symbol...',
                    hintStyle: const TextStyle(color: Color(0xFF64748B)),
                    prefixIcon: const Icon(
                      Icons.search_rounded,
                      color: Color(0xFF94A3B8),
                    ),
                    suffixIcon: _query.isNotEmpty
                        ? IconButton(
                            onPressed: () {
                              _searchController.clear();
                              setState(() => _query = '');
                            },
                            icon: const Icon(
                              Icons.close_rounded,
                              color: Color(0xFF94A3B8),
                            ),
                          )
                        : null,
                    filled: true,
                    fillColor: const Color(0xFF111827),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: const BorderSide(color: Color(0xFF1E293B)),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: const BorderSide(color: Color(0xFF1E293B)),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: BorderSide(color: activeAccent),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                SizedBox(
                  height: 40,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: FilterChip(
                          label: const Text('All Eras'),
                          selected: _selectedEra == null,
                          onSelected: (_) => setState(() => _selectedEra = null),
                          selectedColor: activeAccent.withValues(alpha: 0.22),
                          checkmarkColor: activeAccent,
                          backgroundColor: const Color(0xFF111827),
                          side: BorderSide(
                            color: _selectedEra == null
                                ? activeAccent
                                : const Color(0xFF1E293B),
                          ),
                          labelStyle: TextStyle(
                            color: _selectedEra == null
                                ? activeAccent
                                : const Color(0xFFCBD5E1),
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      for (final era in HistoricalEra.values)
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: FilterChip(
                            label: Text(era.label),
                            selected: _selectedEra == era,
                            onSelected: (_) => setState(() {
                              _selectedEra = _selectedEra == era ? null : era;
                            }),
                            selectedColor: activeAccent.withValues(alpha: 0.22),
                            checkmarkColor: activeAccent,
                            backgroundColor: const Color(0xFF111827),
                            side: BorderSide(
                              color: _selectedEra == era
                                  ? activeAccent
                                  : const Color(0xFF1E293B),
                            ),
                            labelStyle: TextStyle(
                              color: _selectedEra == era
                                  ? activeAccent
                                  : const Color(0xFFCBD5E1),
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
                if (_selectedEra != null) ...[
                  const SizedBox(height: 10),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFF111827),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: activeAccent.withValues(alpha: 0.25),
                      ),
                    ),
                    child: Text(
                      '${_selectedEra!.span} — ${_selectedEra!.description}',
                      style: const TextStyle(
                        color: Color(0xFFCBD5E1),
                        fontSize: 12.5,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
        if (deities.isEmpty)
          const SliverFillRemaining(
            hasScrollBody: false,
            child: Center(
              child: Padding(
                padding: EdgeInsets.all(32),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.history_edu_rounded,
                      color: Color(0xFF64748B),
                      size: 44,
                    ),
                    SizedBox(height: 12),
                    Text(
                      'No historical deities match your filter.',
                      style: TextStyle(color: Color(0xFF94A3B8), fontSize: 15),
                    ),
                  ],
                ),
              ),
            ),
          )
        else
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 28),
            sliver: SliverList.builder(
              itemCount: deities.length,
              itemBuilder: (context, index) {
                final deity = deities[index];
                final linkedItem = deity.linkedItemId != null
                    ? DeitiesCatalog.itemById(deity.linkedItemId!)
                    : null;
                final isEquipped = linkedItem != null &&
                    widget.logoService.activeItem.id == linkedItem.id;

                return _TimelineDeityRow(
                  deity: deity,
                  linkedItem: linkedItem,
                  isEquipped: isEquipped,
                  isFirst: index == 0,
                  isLast: index == deities.length - 1,
                  onTap: () => _openDeity(deity),
                );
              },
            ),
          ),
      ],
    );
  }
}

class _TimelineDeityRow extends StatelessWidget {
  const _TimelineDeityRow({
    required this.deity,
    required this.linkedItem,
    required this.isEquipped,
    required this.isFirst,
    required this.isLast,
    required this.onTap,
  });

  final Deity deity;
  final dynamic linkedItem;
  final bool isEquipped;
  final bool isFirst;
  final bool isLast;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            width: 72,
            child: Column(
              children: [
                Container(
                  width: 2,
                  height: 16,
                  color: isFirst ? Colors.transparent : const Color(0xFF1E293B),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: deity.accentColor.withValues(alpha: 0.16),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: deity.accentColor.withValues(alpha: 0.55),
                    ),
                  ),
                  child: Text(
                    DeitiesCatalog.formatYear(deity.sortYear),
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: deity.accentColor,
                      fontSize: 10.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                Expanded(
                  child: Container(
                    width: 2,
                    color: isLast ? Colors.transparent : const Color(0xFF1E293B),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: Material(
                color: const Color(0xFF111827),
                borderRadius: BorderRadius.circular(20),
                child: InkWell(
                  onTap: onTap,
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: isEquipped
                            ? deity.accentColor
                            : const Color(0xFF1E293B),
                        width: isEquipped ? 1.5 : 1,
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '${deity.pantheon.toUpperCase()} · ${deity.region}',
                                    style: TextStyle(
                                      color: deity.accentColor,
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                      letterSpacing: 0.8,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    deity.name,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 18,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    deity.epithet,
                                    style: const TextStyle(
                                      color: Color(0xFF94A3B8),
                                      fontSize: 13,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            if (linkedItem != null) ...[
                              const SizedBox(width: 12),
                              Column(
                                children: [
                                  SacredEmblemBadge(
                                    item: linkedItem,
                                    size: 44,
                                    showGlow: isEquipped,
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    isEquipped ? 'Active Logo' : 'Has Relic',
                                    style: TextStyle(
                                      color: isEquipped
                                          ? deity.accentColor
                                          : const Color(0xFF64748B),
                                      fontSize: 10,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 10),
                        Text(
                          deity.overview,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Color(0xFFCBD5E1),
                            fontSize: 13,
                            height: 1.4,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Wrap(
                          spacing: 6,
                          runSpacing: 6,
                          children: [
                            for (final d in deity.domains)
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 9,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF1E293B),
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Text(
                                  d,
                                  style: const TextStyle(
                                    color: Color(0xFFE2E8F0),
                                    fontSize: 11,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
