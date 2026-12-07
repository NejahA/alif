import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

enum InstallLaunchResult {
  launched,
  permissionRequired,
  unsupported,
}

class NativeInstaller {
  static const MethodChannel _channel =
      MethodChannel('com.alpalin.alpalin_apk_flutter/installer');

  static Future<InstallLaunchResult> installApk(String filePath) async {
    if (kIsWeb || !Platform.isAndroid) {
      return InstallLaunchResult.unsupported;
    }
    final res = await _channel.invokeMethod<String>('installApk', {
      'path': filePath,
    });
    if (res == 'permission_required') {
      return InstallLaunchResult.permissionRequired;
    }
    if (res == 'launched') {
      return InstallLaunchResult.launched;
    }
    return InstallLaunchResult.unsupported;
  }

  static Future<void> openFile(String filePath, {String mimeType = '*/*'}) async {
    if (kIsWeb || !Platform.isAndroid) {
      return;
    }
    await _channel.invokeMethod<String>('openFile', {
      'path': filePath,
      'mimeType': mimeType,
    });
  }

  static Future<String> computeFileSha256(String filePath) async {
    final file = File(filePath);
    final digest = await sha256.bind(file.openRead()).first;
    return digest.toString();
  }
}
