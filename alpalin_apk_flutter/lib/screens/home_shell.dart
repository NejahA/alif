import 'package:material_ui/material_ui.dart';

import '../state/transfer_controller.dart';
import 'catalog_screen.dart';
import 'settings_screen.dart';
import 'transfers_screen.dart';
import 'upload_screen.dart';

class HomeShell extends StatefulWidget {
  final TransferController controller;

  const HomeShell({super.key, required this.controller});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _tabIndex = 0;

  static const List<String> _titles = [
    'Restate',
    'Upload APK',
    'Downloads & Queue',
    'Settings',
  ];

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;

    return ListenableBuilder(
      listenable: c,
      builder: (context, _) {
        final activeCount = c.activeTasks.length;

        return Scaffold(
          appBar: AppBar(
            title: Text(_titles[_tabIndex]),
            centerTitle: false,
            actions: [
              if (_tabIndex == 0)
                IconButton(
                  tooltip: 'Refresh catalog',
                  icon: const Icon(Icons.refresh_rounded),
                  onPressed: c.refreshAll,
                ),
            ],
          ),
          body: IndexedStack(
            index: _tabIndex,
            children: [
              CatalogScreen(
                controller: c,
                onOpenSettings: () => setState(() => _tabIndex = 3),
                onOpenTransfers: () => setState(() => _tabIndex = 2),
              ),
              UploadScreen(
                controller: c,
                onUploaded: () => setState(() => _tabIndex = 0),
              ),
              TransfersScreen(controller: c),
              SettingsScreen(controller: c),
            ],
          ),
          bottomNavigationBar: NavigationBar(
            selectedIndex: _tabIndex,
            onDestinationSelected: (idx) => setState(() => _tabIndex = idx),
            destinations: [
              const NavigationDestination(
                icon: Icon(Icons.apps_outlined),
                selectedIcon: Icon(Icons.apps_rounded),
                label: 'Catalog',
              ),
              const NavigationDestination(
                icon: Icon(Icons.cloud_upload_outlined),
                selectedIcon: Icon(Icons.cloud_upload_rounded),
                label: 'Upload',
              ),
              NavigationDestination(
                icon: Badge(
                  isLabelVisible: activeCount > 0,
                  label: Text('$activeCount'),
                  child: const Icon(Icons.swap_vert_circle_outlined),
                ),
                selectedIcon: Badge(
                  isLabelVisible: activeCount > 0,
                  label: Text('$activeCount'),
                  child: const Icon(Icons.swap_vert_circle_rounded),
                ),
                label: 'Transfers',
              ),
              const NavigationDestination(
                icon: Icon(Icons.settings_outlined),
                selectedIcon: Icon(Icons.settings_rounded),
                label: 'Settings',
              ),
            ],
          ),
        );
      },
    );
  }
}
