import 'package:material_ui/material_ui.dart';
import '../models/capsule.dart';
import '../services/api_client.dart';
import '../theme/timejar_theme.dart';

class CapsuleDetailResult {
  const CapsuleDetailResult({this.updated, this.deletedId});
  final Capsule? updated;
  final String? deletedId;
}

class CapsuleDetailSheet extends StatefulWidget {
  const CapsuleDetailSheet({
    super.key,
    required this.capsule,
    required this.api,
  });

  final Capsule capsule;
  final TimeJarApiClient api;

  @override
  State<CapsuleDetailSheet> createState() => _CapsuleDetailSheetState();
}

class _CapsuleDetailSheetState extends State<CapsuleDetailSheet> {
  late Capsule _capsule;
  final _reflectionController = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _capsule = widget.capsule;
    _reflectionController.text = _capsule.reflection ?? '';
  }

  @override
  void dispose() {
    _reflectionController.dispose();
    super.dispose();
  }

  Future<void> _unseal() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final unsealed = await widget.api.unsealCapsule(_capsule.id);
      if (!mounted) return;
      setState(() {
        _capsule = unsealed;
        _busy = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _busy = false;
      });
    }
  }

  Future<void> _saveReflection() async {
    final text = _reflectionController.text.trim();
    if (text.isEmpty) {
      setState(() => _error = 'Write a short reflection before saving.');
      return;
    }

    setState(() {
      _busy = true;
      _error = null;
    });

    try {
      final updated = await widget.api.reflectOnCapsule(_capsule.id, text);
      if (!mounted) return;
      setState(() {
        _capsule = updated;
        _busy = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Reflection saved to capsule')),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _busy = false;
      });
    }
  }

  Future<void> _delete() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: TimeJarTheme.card,
        title: const Text('Delete Capsule?'),
        content: const Text('This time capsule will be permanently removed.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFFF7A90),
              foregroundColor: Colors.black,
            ),
            child: const Text('Delete'),
          ),
        ],
      ),
    );

    if (confirm != true || !mounted) return;

    setState(() {
      _busy = true;
      _error = null;
    });

    try {
      await widget.api.deleteCapsule(_capsule.id);
      if (!mounted) return;
      Navigator.of(context).pop(CapsuleDetailResult(deletedId: _capsule.id));
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _busy = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final status = _capsule.effectiveStatus(now);
    final remaining = _capsule.effectiveRemaining(now);
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) {
          Navigator.of(context).pop(CapsuleDetailResult(updated: _capsule));
        }
      },
      child: Padding(
        padding: EdgeInsets.fromLTRB(20, 16, 20, 24 + bottomInset),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Icon(
                        _capsule.mood.icon,
                        color: _capsule.mood.color,
                        size: 20,
                      ),
                      const SizedBox(width: 8),
                      Text(
                        _capsule.mood.label,
                        style: TextStyle(
                          color: _capsule.mood.color,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      IconButton(
                        tooltip: 'Delete capsule',
                        onPressed: _busy ? null : _delete,
                        icon: const Icon(
                          Icons.delete_outline_rounded,
                          color: TimeJarTheme.textMuted,
                        ),
                      ),
                      IconButton(
                        tooltip: 'Close',
                        onPressed: () => Navigator.of(context)
                            .pop(CapsuleDetailResult(updated: _capsule)),
                        icon: const Icon(Icons.close_rounded),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                _capsule.title,
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
              ),
              const SizedBox(height: 6),
              Text(
                'Sealed ${formatFriendlyDate(_capsule.createdAt)} • Unlocks ${formatFriendlyDate(_capsule.unlockAt)}',
                style: Theme.of(context)
                    .textTheme
                    .bodySmall
                    ?.copyWith(color: TimeJarTheme.textMuted),
              ),
              if (_capsule.prompt != null) ...[
                const SizedBox(height: 16),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: TimeJarTheme.surface,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: TimeJarTheme.cardBorder),
                  ),
                  child: Text(
                    'Prompt: ${_capsule.prompt}',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: TimeJarTheme.textMuted,
                          fontStyle: FontStyle.italic,
                        ),
                  ),
                ),
              ],
              const SizedBox(height: 18),
              if (status == CapsuleStatus.sealed)
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: TimeJarTheme.surface,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: TimeJarTheme.cardBorder),
                  ),
                  child: Column(
                    children: [
                      const Icon(
                        Icons.lock_clock_rounded,
                        size: 40,
                        color: TimeJarTheme.secondaryIndigo,
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Sealed Until Countdown Completes',
                        style:
                            Theme.of(context).textTheme.titleMedium?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Time remaining: ${formatCountdown(remaining)}',
                        style: const TextStyle(
                          color: TimeJarTheme.primaryGold,
                          fontWeight: FontWeight.w700,
                          fontSize: 16,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'The Express server keeps this letter hidden until the unlock timestamp passes.',
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                              color: TimeJarTheme.textMuted,
                            ),
                      ),
                    ],
                  ),
                )
              else if (status == CapsuleStatus.ready)
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(22),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        TimeJarTheme.primaryGold.withValues(alpha: 0.18),
                        TimeJarTheme.surface,
                      ],
                    ),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(
                      color: TimeJarTheme.primaryGold.withValues(alpha: 0.65),
                    ),
                  ),
                  child: Column(
                    children: [
                      const Icon(
                        Icons.auto_awesome_rounded,
                        size: 42,
                        color: TimeJarTheme.primaryGold,
                      ),
                      const SizedBox(height: 10),
                      Text(
                        'Your Capsule Is Ready!',
                        style:
                            Theme.of(context).textTheme.titleMedium?.copyWith(
                                  fontWeight: FontWeight.w800,
                                ),
                      ),
                      const SizedBox(height: 14),
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: FilledButton.icon(
                          onPressed: _busy ? null : _unseal,
                          style: FilledButton.styleFrom(
                            backgroundColor: TimeJarTheme.primaryGold,
                            foregroundColor: const Color(0xFF1A1205),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          icon: _busy
                              ? const SizedBox(
                                  width: 18,
                                  height: 18,
                                  child:
                                      CircularProgressIndicator(strokeWidth: 2),
                                )
                              : const Icon(Icons.lock_open_rounded),
                          label: Text(
                            _busy ? 'Unsealing...' : 'Break Seal & Read Letter',
                            style: const TextStyle(fontWeight: FontWeight.w700),
                          ),
                        ),
                      ),
                    ],
                  ),
                )
              else ...[
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    color: TimeJarTheme.surface,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(
                      color: _capsule.mood.color.withValues(alpha: 0.4),
                    ),
                  ),
                  child: Text(
                    _capsule.message ?? '',
                    style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                          height: 1.5,
                        ),
                  ),
                ),
                const SizedBox(height: 20),
                Text(
                  'Then vs. Now Reflection',
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: _reflectionController,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    hintText:
                        'How does reading this feel now? Add a follow-up note...',
                  ),
                ),
                const SizedBox(height: 10),
                Align(
                  alignment: Alignment.centerRight,
                  child: FilledButton.icon(
                    onPressed: _busy ? null : _saveReflection,
                    icon: const Icon(Icons.save_rounded, size: 18),
                    label: Text(
                      _capsule.reflection != null
                          ? 'Update Reflection'
                          : 'Save Reflection',
                    ),
                  ),
                ),
              ],
              if (_error != null) ...[
                const SizedBox(height: 12),
                Text(
                  _error!,
                  style: const TextStyle(color: Color(0xFFFF7A90)),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
