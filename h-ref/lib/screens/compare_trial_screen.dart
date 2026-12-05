import 'package:material_ui/material_ui.dart';

import '../data/deities_catalog.dart';
import '../models/deity.dart';
import '../models/sacred_item.dart';
import '../services/outer_logo_service.dart';
import '../widgets/sacred_emblem_badge.dart';

/// Comparative study tool allowing users to compare any two historical deities
/// side-by-side and test their knowledge in a quick Relic Trial.
class CompareTrialScreen extends StatefulWidget {
  const CompareTrialScreen({super.key, required this.logoService});

  final OuterLogoService logoService;

  @override
  State<CompareTrialScreen> createState() => _CompareTrialScreenState();
}

class _CompareTrialScreenState extends State<CompareTrialScreen> {
  Deity _leftDeity = DeitiesCatalog.deityById('ra')!;
  Deity _rightDeity = DeitiesCatalog.deityById('amaterasu')!;

  int _questionIndex = 0;
  int _score = 0;
  String? _selectedAnswerId;

  List<SacredItem> get _quizItems => DeitiesCatalog.sacredItems;

  void _answerQuestion(String deityId) {
    if (_selectedAnswerId != null) return;
    final currentItem = _quizItems[_questionIndex];
    setState(() {
      _selectedAnswerId = deityId;
      if (deityId == currentItem.deityId) {
        _score++;
      }
    });
  }

  void _nextQuestion() {
    setState(() {
      _selectedAnswerId = null;
      if (_questionIndex + 1 < _quizItems.length) {
        _questionIndex++;
      } else {
        _questionIndex = 0;
        _score = 0;
      }
    });
  }

  List<Deity> _optionsFor(SacredItem item) {
    final correct = DeitiesCatalog.deityById(item.deityId)!;
    final others = DeitiesCatalog.deities
        .where((d) => d.id != correct.id)
        .toList();
    final idx = item.id.hashCode.abs() % (others.length - 3);
    final picks = [correct, others[idx], others[idx + 1], others[idx + 2]];
    picks.sort((a, b) => a.name.compareTo(b.name));
    return picks;
  }

  @override
  Widget build(BuildContext context) {
    final accent = widget.logoService.activeItem.primaryColor;
    final currentItem = _quizItems[_questionIndex];
    final options = _optionsFor(currentItem);
    final gapYears = (_rightDeity.sortYear - _leftDeity.sortYear).abs();

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
      children: [
        Text(
          'COMPARATIVE ARCHIVE',
          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: accent,
                letterSpacing: 1.6,
                fontWeight: FontWeight.w700,
              ),
        ),
        const SizedBox(height: 6),
        Text(
          'Cross-Era Deity Comparator',
          style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                color: Colors.white,
                fontWeight: FontWeight.w700,
              ),
        ),
        const SizedBox(height: 6),
        const Text(
          'Compare traditions across millennia to trace shared sky, storm, wisdom, and justice archetypes.',
          style: TextStyle(color: Color(0xFF94A3B8), fontSize: 13.5),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: const Color(0xFF111827),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: const Color(0xFF1E293B)),
          ),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    child: _DeityDropdown(
                      label: 'First Deity',
                      value: _leftDeity,
                      onChanged: (d) {
                        if (d != null) setState(() => _leftDeity = d);
                      },
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _DeityDropdown(
                      label: 'Second Deity',
                      value: _rightDeity,
                      onChanged: (d) {
                        if (d != null) setState(() => _rightDeity = d);
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: accent.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.timeline_rounded, size: 16, color: accent),
                    const SizedBox(width: 8),
                    Text(
                      'Chronological separation: ~$gapYears years',
                      style: TextStyle(
                        color: accent,
                        fontWeight: FontWeight.w700,
                        fontSize: 12.5,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: _CompareColumn(deity: _leftDeity)),
                  const SizedBox(width: 12),
                  Expanded(child: _CompareColumn(deity: _rightDeity)),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        Text(
          'RELIC ATTRIBUTION TRIAL',
          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: accent,
                letterSpacing: 1.6,
                fontWeight: FontWeight.w700,
              ),
        ),
        const SizedBox(height: 6),
        Row(
          children: [
            const Expanded(
              child: Text(
                'Match the Sacred Outer Relic',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 20,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: const Color(0xFF1E293B),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Text(
                'Score: $_score / ${_quizItems.length}',
                style: TextStyle(
                  color: accent,
                  fontWeight: FontWeight.w700,
                  fontSize: 12.5,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: const Color(0xFF111827),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: accent.withValues(alpha: 0.3)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  SacredEmblemBadge(
                    item: currentItem,
                    size: 56,
                    showGlow: true,
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Relic ${_questionIndex + 1} of ${_quizItems.length}',
                          style: const TextStyle(
                            color: Color(0xFF94A3B8),
                            fontSize: 12,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Which deity is historically associated with the ${currentItem.name}?',
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                            fontSize: 15,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                currentItem.lore,
                style: const TextStyle(
                  color: Color(0xFFCBD5E1),
                  fontSize: 13,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  for (final option in options)
                    _QuizOptionButton(
                      deity: option,
                      isAnswered: _selectedAnswerId != null,
                      isSelected: _selectedAnswerId == option.id,
                      isCorrect: option.id == currentItem.deityId,
                      onTap: () => _answerQuestion(option.id),
                    ),
                ],
              ),
              if (_selectedAnswerId != null) ...[
                const SizedBox(height: 14),
                Align(
                  alignment: Alignment.centerRight,
                  child: FilledButton.icon(
                    onPressed: _nextQuestion,
                    style: FilledButton.styleFrom(
                      backgroundColor: accent,
                      foregroundColor: Colors.black,
                    ),
                    icon: const Icon(Icons.arrow_forward_rounded),
                    label: Text(
                      _questionIndex + 1 < _quizItems.length
                          ? 'Next Relic'
                          : 'Restart Trial',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

class _DeityDropdown extends StatelessWidget {
  const _DeityDropdown({
    required this.label,
    required this.value,
    required this.onChanged,
  });

  final String label;
  final Deity value;
  final ValueChanged<Deity?> onChanged;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            color: Color(0xFF94A3B8),
            fontSize: 11.5,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 6),
        DropdownButtonFormField<Deity>(
          initialValue: value,
          isExpanded: true,
          dropdownColor: const Color(0xFF1E293B),
          style: const TextStyle(color: Colors.white, fontSize: 13.5),
          decoration: InputDecoration(
            filled: true,
            fillColor: const Color(0xFF0F172A),
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 12,
              vertical: 10,
            ),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFF334155)),
            ),
          ),
          items: [
            for (final deity in DeitiesCatalog.deities)
              DropdownMenuItem(
                value: deity,
                child: Text(
                  '${deity.name} (${DeitiesCatalog.formatYear(deity.sortYear)})',
                  overflow: TextOverflow.ellipsis,
                ),
              ),
          ],
          onChanged: onChanged,
        ),
      ],
    );
  }
}

class _CompareColumn extends StatelessWidget {
  const _CompareColumn({required this.deity});

  final Deity deity;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFF0F172A),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: deity.accentColor.withValues(alpha: 0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            deity.pantheon,
            style: TextStyle(
              color: deity.accentColor,
              fontSize: 11,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            deity.name,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 15,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            deity.dateRange,
            style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 11.5),
          ),
          const Divider(height: 18, color: Color(0xFF1E293B)),
          _miniStat('Region', deity.region),
          const SizedBox(height: 6),
          _miniStat('Domains', deity.domains.join(', ')),
          const SizedBox(height: 6),
          _miniStat('Source', deity.primarySource),
        ],
      ),
    );
  }

  Widget _miniStat(String label, String value) {
    return RichText(
      text: TextSpan(
        style: const TextStyle(fontSize: 12, height: 1.35),
        children: [
          TextSpan(
            text: '$label: ',
            style: const TextStyle(
              color: Color(0xFF94A3B8),
              fontWeight: FontWeight.w600,
            ),
          ),
          TextSpan(
            text: value,
            style: const TextStyle(color: Color(0xFFE2E8F0)),
          ),
        ],
      ),
    );
  }
}

class _QuizOptionButton extends StatelessWidget {
  const _QuizOptionButton({
    required this.deity,
    required this.isAnswered,
    required this.isSelected,
    required this.isCorrect,
    required this.onTap,
  });

  final Deity deity;
  final bool isAnswered;
  final bool isSelected;
  final bool isCorrect;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    Color border = const Color(0xFF334155);
    Color bg = const Color(0xFF0F172A);
    if (isAnswered) {
      if (isCorrect) {
        border = const Color(0xFF34D399);
        bg = const Color(0xFF064E3B);
      } else if (isSelected) {
        border = const Color(0xFFF87171);
        bg = const Color(0xFF7F1D1D);
      }
    }

    return OutlinedButton(
      onPressed: isAnswered ? null : onTap,
      style: OutlinedButton.styleFrom(
        backgroundColor: bg,
        side: BorderSide(color: border),
        foregroundColor: Colors.white,
        disabledForegroundColor: Colors.white,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
      child: Text('${deity.name} (${deity.pantheon})'),
    );
  }
}
