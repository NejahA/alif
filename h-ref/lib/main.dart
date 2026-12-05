import 'package:material_ui/material_ui.dart';

import 'screens/home_shell.dart';
import 'services/outer_logo_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final logoService = OuterLogoService();
  await logoService.initialize();
  runApp(HRefApp(logoService: logoService));
}

/// Root widget for h-ref, a chronological reference of known deities
/// throughout time with selectable sacred item outer logos.
class HRefApp extends StatelessWidget {
  const HRefApp({super.key, required this.logoService});

  final OuterLogoService logoService;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: logoService,
      builder: (context, _) {
        final accent = logoService.activeItem.primaryColor;
        return MaterialApp(
          title: 'h-ref',
          debugShowCheckedModeBanner: false,
          theme: ThemeData(
            useMaterial3: true,
            brightness: Brightness.dark,
            scaffoldBackgroundColor: const Color(0xFF070B14),
            colorScheme: ColorScheme.dark(
              primary: accent,
              secondary: logoService.activeItem.secondaryColor,
              surface: const Color(0xFF111827),
            ),
            navigationBarTheme: const NavigationBarThemeData(
              labelTextStyle: WidgetStatePropertyAll(
                TextStyle(
                  color: Color(0xFFE2E8F0),
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
          home: HomeShell(logoService: logoService),
        );
      },
    );
  }
}
