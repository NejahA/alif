import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/deities_catalog.dart';
import '../models/sacred_item.dart';
import 'web_icon_switcher_stub.dart'
    if (dart.library.js_interop) 'web_icon_switcher_web.dart';

/// Result metadata returned whenever the user switches the outer app logo.
class OuterLogoApplyResult {
  const OuterLogoApplyResult({
    required this.item,
    required this.nativeApplied,
    required this.platformLabel,
  });

  final SacredItem item;
  final bool nativeApplied;
  final String platformLabel;
}

/// Manages the active sacred item chosen as the outer logo of h-ref,
/// persisting selection and dispatching updates to native platform shells.
class OuterLogoService extends ChangeNotifier {
  OuterLogoService({MethodChannel? channel})
      : _channel = channel ?? const MethodChannel('com.href.app/icon');

  static const String _prefKey = 'href_selected_outer_logo_id';

  final MethodChannel _channel;

  SacredItem _activeItem = DeitiesCatalog.sacredItems.first;
  bool _isApplying = false;
  String _lastStatusMessage =
      'Default Solar Ankh active on app shell.';

  SacredItem get activeItem => _activeItem;
  bool get isApplying => _isApplying;
  String get lastStatusMessage => _lastStatusMessage;

  String get platformTargetDescription {
    if (kIsWeb) {
      return 'Browser tab favicon & title';
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.windows:
        return 'Windows titlebar & taskbar icon';
      case TargetPlatform.android:
        return 'Android launcher icon';
      case TargetPlatform.iOS:
        return 'iOS Home Screen app icon';
      case TargetPlatform.macOS:
      case TargetPlatform.linux:
      case TargetPlatform.fuchsia:
        return 'App emblem & outer frame';
    }
  }

  /// Loads the persisted outer logo preference and applies it to the OS shell.
  Future<void> initialize() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final savedId = prefs.getString(_prefKey);
      if (savedId != null && savedId.isNotEmpty) {
        _activeItem = DeitiesCatalog.itemById(savedId);
        notifyListeners();
        await _applyToPlatform(_activeItem);
      }
    } catch (_) {
      // Safe fallback to default item when SharedPreferences is unavailable (e.g. unit tests).
    }
  }

  /// Selects a sacred item and updates both persistence and the OS outer logo.
  Future<OuterLogoApplyResult> selectItem(SacredItem item) async {
    _isApplying = true;
    _activeItem = item;
    notifyListeners();

    final nativeApplied = await _applyToPlatform(item);

    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_prefKey, item.id);
    } catch (_) {
      // Ignore storage failures in ephemeral/test environments.
    }

    _isApplying = false;
    _lastStatusMessage = nativeApplied
        ? 'Applied "${item.name}" to $platformTargetDescription.'
        : 'Selected "${item.name}" as active outer emblem.';
    notifyListeners();

    return OuterLogoApplyResult(
      item: item,
      nativeApplied: nativeApplied,
      platformLabel: platformTargetDescription,
    );
  }

  Future<bool> _applyToPlatform(SacredItem item) async {
    final windowTitle = 'h-ref · ${item.name}';
    if (kIsWeb) {
      return setWebOuterLogo(item.webIconPath, windowTitle);
    }

    if (defaultTargetPlatform == TargetPlatform.windows ||
        defaultTargetPlatform == TargetPlatform.android ||
        defaultTargetPlatform == TargetPlatform.iOS) {
      try {
        final applied = await _channel.invokeMethod<bool>('setOuterLogo', {
          'itemId': item.id,
          'title': windowTitle,
        });
        return applied ?? false;
      } on MissingPluginException {
        return false;
      } on PlatformException {
        return false;
      }
    }
    return false;
  }
}
