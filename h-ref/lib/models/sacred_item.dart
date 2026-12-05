import 'package:material_ui/material_ui.dart';

/// Represents a mythological or historical artifact that can be selected
/// as the outer application logo of h-ref across supported platforms.
class SacredItem {
  const SacredItem({
    required this.id,
    required this.name,
    required this.subtitle,
    required this.deityName,
    required this.deityId,
    required this.tradition,
    required this.eraLabel,
    required this.material,
    required this.lore,
    required this.primaryColor,
    required this.secondaryColor,
    required this.surfaceColor,
    this.isDefault = false,
  });

  final String id;
  final String name;
  final String subtitle;
  final String deityName;
  final String deityId;
  final String tradition;
  final String eraLabel;
  final String material;
  final String lore;
  final Color primaryColor;
  final Color secondaryColor;
  final Color surfaceColor;
  final bool isDefault;

  String get assetPath => 'assets/emblems/$id.png';

  String get webIconPath => 'icons/emblems/$id.png';

  /// Android `<activity-alias>` suffix configured in AndroidManifest.xml.
  String get androidAlias => 'com.href.h_ref.MainActivity.$id';

  /// iOS alternate icon key configured under CFBundleAlternateIcons,
  /// or `null` for the primary AppIcon.
  String? get iosAlternateIconName => isDefault ? null : id;
}
