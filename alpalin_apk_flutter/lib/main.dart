import 'package:flutter/material.dart';

import 'screens/home_shell.dart';
import 'state/transfer_controller.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const AlpalinApkApp());
}

class AlpalinApkApp extends StatefulWidget {
  final TransferController? controller;

  const AlpalinApkApp({super.key, this.controller});

  @override
  State<AlpalinApkApp> createState() => _AlpalinApkAppState();
}

class _AlpalinApkAppState extends State<AlpalinApkApp> {
  late final TransferController _controller;

  @override
  void initState() {
    super.initState();
    _controller = widget.controller ?? TransferController();
    if (widget.controller == null) {
      _controller.init();
    }
  }

  @override
  Widget build(BuildContext context) {
    final lightScheme = ColorScheme.fromSeed(
      seedColor: const Color(0xFF0F766E),
      brightness: Brightness.light,
    );
    final darkScheme = ColorScheme.fromSeed(
      seedColor: const Color(0xFF14B8A6),
      brightness: Brightness.dark,
    );

    return MaterialApp(
      title: 'Alpalin APK Transfer',
      debugShowCheckedModeBanner: false,
      themeMode: ThemeMode.system,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: lightScheme,
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        colorScheme: darkScheme,
      ),
      home: HomeShell(controller: _controller),
    );
  }
}
