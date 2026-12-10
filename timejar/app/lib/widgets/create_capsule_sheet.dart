import 'dart:math';
import 'package:material_ui/material_ui.dart';
import '../models/capsule.dart';
import '../services/api_client.dart';
import '../theme/timejar_theme.dart';

class _DurationPreset {
  const _DurationPreset(this.label, this.seconds);
  final String label;
  final int seconds;
}

const _presets = [
  _DurationPreset('15s (Demo)', 15),
  _DurationPreset('1 min', 60),
  _DurationPreset('1 hour', 3600),
  _DurationPreset('1 day', 86400),
  _DurationPreset('1 week', 604800),
  _DurationPreset('1 year', 31536000),
];

class CreateCapsuleSheet extends StatefulWidget {
  const CreateCapsuleSheet({
    super.key,
    required this.api,
    required this.prompts,
  });

  final TimeJarApiClient api;
  final List<String> prompts;

  @override
  State<CreateCapsuleSheet> createState() => _CreateCapsuleSheetState();
}

class _CreateCapsuleSheetState extends State<CreateCapsuleSheet> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _messageController = TextEditingController();

  CapsuleMood _mood = CapsuleMood.hopeful;
  int _selectedPresetIndex = 0;
  DateTime? _customUnlockAt;
  String? _selectedPrompt;
  bool _submitting = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    if (widget.prompts.isNotEmpty) {
      _selectedPrompt = widget.prompts.first;
    }
  }

  @override
  void dispose() {
    _titleController.dispose();
    _messageController.dispose();
    super.dispose();
  }

  void _shufflePrompt() {
    if (widget.prompts.isEmpty) return;
    setState(() {
      if (widget.prompts.length == 1) {
        _selectedPrompt = widget.prompts.first;
      } else {
        final candidates = widget.prompts
            .where((p) => p != _selectedPrompt)
            .toList(growable: false);
        _selectedPrompt = candidates[Random().nextInt(candidates.length)];
      }
    });
  }

  Future<void> _pickCustomDate() async {
    final now = DateTime.now();
    final date = await showDatePicker(
      context: context,
      initialDate: now.add(const Duration(days: 7)),
      firstDate: now,
      lastDate: now.add(const Duration(days: 3650)),
    );
    if (date == null || !mounted) return;

    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(now.add(const Duration(hours: 1))),
    );
    if (time == null || !mounted) return;

    final combined = DateTime(
      date.year,
      date.month,
      date.day,
      time.hour,
      time.minute,
    );

    if (!combined.isAfter(DateTime.now())) {
      setState(() {
        _error = 'Please choose a future date and time.';
      });
      return;
    }

    setState(() {
      _error = null;
      _customUnlockAt = combined;
      _selectedPresetIndex = -1;
    });
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _submitting = true;
      _error = null;
    });

    try {
      final capsule = await widget.api.createCapsule(
        title: _titleController.text.trim(),
        message: _messageController.text.trim(),
        mood: _mood,
        prompt: _selectedPrompt,
        unlockAt: _customUnlockAt,
        unlockInSeconds: _customUnlockAt == null
            ? _presets[_selectedPresetIndex].seconds
            : null,
      );
      if (!mounted) return;
      Navigator.of(context).pop(capsule);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _submitting = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return Padding(
      padding: EdgeInsets.fromLTRB(20, 16, 20, 20 + bottomInset),
      child: SingleChildScrollView(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: TimeJarTheme.cardBorder,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'Seal a Time Capsule',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
              ),
              const SizedBox(height: 4),
              Text(
                'Your letter stays locked on the server until the countdown ends.',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: TimeJarTheme.textMuted,
                    ),
              ),
              if (_selectedPrompt != null) ...[
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: TimeJarTheme.surface,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: TimeJarTheme.cardBorder),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.auto_awesome_rounded,
                        size: 18,
                        color: TimeJarTheme.primaryGold,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          _selectedPrompt!,
                          style: Theme.of(context)
                              .textTheme
                              .bodySmall
                              ?.copyWith(fontStyle: FontStyle.italic),
                        ),
                      ),
                      IconButton(
                        tooltip: 'Shuffle prompt',
                        onPressed: _shufflePrompt,
                        icon: const Icon(Icons.refresh_rounded, size: 18),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 16),
              TextFormField(
                controller: _titleController,
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(
                  labelText: 'Capsule Title',
                  hintText: 'e.g., Note to Future Me',
                ),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Please enter a title';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _messageController,
                maxLines: 4,
                decoration: const InputDecoration(
                  labelText: 'Your Message',
                  hintText: 'Write what you want your future self to remember...',
                  alignLabelWithHint: true,
                ),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Please write a message';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              Text(
                'Mood',
                style: Theme.of(context)
                    .textTheme
                    .labelLarge
                    ?.copyWith(color: TimeJarTheme.textMuted),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: CapsuleMood.values.map((m) {
                  final selected = _mood == m;
                  return ChoiceChip(
                    selected: selected,
                    label: Text(m.label),
                    avatar: Icon(m.icon, size: 16, color: m.color),
                    selectedColor: m.color.withValues(alpha: 0.22),
                    side: BorderSide(
                      color: selected ? m.color : TimeJarTheme.cardBorder,
                    ),
                    onSelected: (_) => setState(() => _mood = m),
                  );
                }).toList(),
              ),
              const SizedBox(height: 16),
              Text(
                'Unlock In',
                style: Theme.of(context)
                    .textTheme
                    .labelLarge
                    ?.copyWith(color: TimeJarTheme.textMuted),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (var i = 0; i < _presets.length; i++)
                    ChoiceChip(
                      selected: _selectedPresetIndex == i,
                      label: Text(_presets[i].label),
                      selectedColor:
                          TimeJarTheme.primaryGold.withValues(alpha: 0.22),
                      side: BorderSide(
                        color: _selectedPresetIndex == i
                            ? TimeJarTheme.primaryGold
                            : TimeJarTheme.cardBorder,
                      ),
                      onSelected: (_) => setState(() {
                        _selectedPresetIndex = i;
                        _customUnlockAt = null;
                      }),
                    ),
                  ActionChip(
                    avatar: const Icon(Icons.calendar_today_rounded, size: 15),
                    label: Text(
                      _customUnlockAt != null
                          ? formatFriendlyDate(_customUnlockAt!)
                          : 'Custom date',
                    ),
                    side: BorderSide(
                      color: _customUnlockAt != null
                          ? TimeJarTheme.primaryGold
                          : TimeJarTheme.cardBorder,
                    ),
                    onPressed: _pickCustomDate,
                  ),
                ],
              ),
              if (_error != null) ...[
                const SizedBox(height: 12),
                Text(
                  _error!,
                  style: const TextStyle(color: Color(0xFFFF7A90)),
                ),
              ],
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                height: 50,
                child: FilledButton.icon(
                  onPressed: _submitting ? null : _submit,
                  style: FilledButton.styleFrom(
                    backgroundColor: TimeJarTheme.primaryGold,
                    foregroundColor: const Color(0xFF1A1205),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  icon: _submitting
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.lock_clock_rounded),
                  label: Text(
                    _submitting ? 'Sealing...' : 'Seal Capsule',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
