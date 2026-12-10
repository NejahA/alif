import 'package:material_ui/material_ui.dart';
import 'screens/home_screen.dart';
import 'services/api_client.dart';
import 'theme/timejar_theme.dart';

void main() {
  runApp(TimeJarApp());
}

class TimeJarApp extends StatelessWidget {
  TimeJarApp({super.key, TimeJarApiClient? apiClient})
      : _api = apiClient ?? TimeJarApiClient();

  final TimeJarApiClient _api;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'TimeJar',
      debugShowCheckedModeBanner: false,
      theme: TimeJarTheme.darkTheme(),
      home: HomeScreen(api: _api),
    );
  }
}
