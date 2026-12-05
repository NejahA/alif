import 'package:material_ui/material_ui.dart';

import '../models/sacred_item.dart';

/// Displays the raster outer-logo emblem asset for a [SacredItem] with a
/// fallback vector icon if asset loading fails (e.g. in isolated widget tests).
class SacredEmblemBadge extends StatelessWidget {
  const SacredEmblemBadge({
    super.key,
    required this.item,
    this.size = 48,
    this.showGlow = false,
    this.borderRadius,
  });

  final SacredItem item;
  final double size;
  final bool showGlow;
  final double? borderRadius;

  @override
  Widget build(BuildContext context) {
    final radius = borderRadius ?? size * 0.24;
    return AnimatedContainer(
      duration: const Duration(milliseconds: 280),
      curve: Curves.easeOutCubic,
      width: size,
      height: size,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(radius),
        boxShadow: showGlow
            ? [
                BoxShadow(
                  color: item.primaryColor.withValues(alpha: 0.35),
                  blurRadius: size * 0.32,
                  spreadRadius: 1,
                ),
              ]
            : null,
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(radius),
        child: Image.asset(
          item.assetPath,
          width: size,
          height: size,
          fit: BoxFit.cover,
          errorBuilder: (context, error, stackTrace) {
            return Container(
              width: size,
              height: size,
              decoration: BoxDecoration(
                color: item.surfaceColor,
                borderRadius: BorderRadius.circular(radius),
                border: Border.all(
                  color: item.primaryColor.withValues(alpha: 0.7),
                  width: 1.5,
                ),
              ),
              child: Icon(
                _fallbackIconFor(item.id),
                color: item.primaryColor,
                size: size * 0.56,
              ),
            );
          },
        ),
      ),
    );
  }

  static IconData _fallbackIconFor(String id) {
    switch (id) {
      case 'ankh_ra':
        return Icons.wb_sunny_rounded;
      case 'bolt_zeus':
        return Icons.bolt_rounded;
      case 'mjolnir_thor':
        return Icons.hardware_rounded;
      case 'trishula_shiva':
        return Icons.change_history_rounded;
      case 'feather_maat':
        return Icons.eco_rounded;
      case 'caduceus_hermes':
        return Icons.air_rounded;
      case 'mirror_amaterasu':
        return Icons.flare_rounded;
      case 'crest_quetzal':
        return Icons.auto_awesome_rounded;
      case 'rub_el_hizb_allah':
        return Icons.brightness_7_rounded;
      default:
        return Icons.shield_moon_rounded;
    }
  }
}
