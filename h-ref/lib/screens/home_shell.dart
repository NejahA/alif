import 'package:material_ui/material_ui.dart';

import '../services/outer_logo_service.dart';
import '../widgets/sacred_emblem_badge.dart';
import 'chronicle_screen.dart';
import 'compare_trial_screen.dart';
import 'logo_vault_screen.dart';

/// Top-level adaptive navigation shell for h-ref.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key, required this.logoService});

  final OuterLogoService logoService;

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _selectedIndex = 0;

  void _handleLogoApplied(OuterLogoApplyResult result) {
    if (!mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    messenger.clearSnackBars();
    messenger.showSnackBar(
      SnackBar(
        behavior: SnackBarBehavior.floating,
        backgroundColor: const Color(0xFF1E293B),
        content: Row(
          children: [
            SacredEmblemBadge(item: result.item, size: 28),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                result.nativeApplied
                    ? 'Outer logo switched to ${result.item.name} (${result.platformLabel}).'
                    : 'Outer emblem switched to ${result.item.name}.',
                style: const TextStyle(color: Colors.white),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.logoService,
      builder: (context, _) {
        final activeItem = widget.logoService.activeItem;
        final isWide = MediaQuery.sizeOf(context).width >= 760;

        final screens = [
          ChronicleScreen(
            logoService: widget.logoService,
            onLogoApplied: _handleLogoApplied,
          ),
          LogoVaultScreen(
            logoService: widget.logoService,
            onLogoApplied: _handleLogoApplied,
          ),
          CompareTrialScreen(logoService: widget.logoService),
        ];

        return Scaffold(
          backgroundColor: const Color(0xFF070B14),
          appBar: AppBar(
            backgroundColor: const Color(0xFF0B1120),
            surfaceTintColor: Colors.transparent,
            elevation: 0,
            titleSpacing: 16,
            bottom: PreferredSize(
              preferredSize: const Size.fromHeight(1),
              child: Container(
                height: 1,
                color: activeItem.primaryColor.withValues(alpha: 0.25),
              ),
            ),
            title: Row(
              children: [
                SacredEmblemBadge(
                  item: activeItem,
                  size: 36,
                  showGlow: true,
                  borderRadius: 10,
                ),
                const SizedBox(width: 12),
                const Text(
                  'h-ref',
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.6,
                    fontSize: 20,
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFF1E293B),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Text(
                    'Deities Atlas',
                    style: TextStyle(
                      color: Color(0xFF94A3B8),
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
            actions: [
              Padding(
                padding: const EdgeInsets.only(right: 14),
                child: ActionChip(
                  onPressed: () => setState(() => _selectedIndex = 1),
                  avatar: Icon(
                    Icons.auto_awesome_rounded,
                    size: 16,
                    color: activeItem.primaryColor,
                  ),
                  label: Text(
                    activeItem.name,
                    style: TextStyle(
                      color: activeItem.primaryColor,
                      fontWeight: FontWeight.w700,
                      fontSize: 12,
                    ),
                  ),
                  backgroundColor: activeItem.surfaceColor,
                  side: BorderSide(
                    color: activeItem.primaryColor.withValues(alpha: 0.45),
                  ),
                ),
              ),
            ],
          ),
          body: Row(
            children: [
              if (isWide)
                NavigationRail(
                  selectedIndex: _selectedIndex,
                  onDestinationSelected: (idx) =>
                      setState(() => _selectedIndex = idx),
                  backgroundColor: const Color(0xFF0B1120),
                  indicatorColor:
                      activeItem.primaryColor.withValues(alpha: 0.2),
                  selectedIconTheme: IconThemeData(color: activeItem.primaryColor),
                  unselectedIconTheme:
                      const IconThemeData(color: Color(0xFF94A3B8)),
                  selectedLabelTextStyle: TextStyle(
                    color: activeItem.primaryColor,
                    fontWeight: FontWeight.w700,
                    fontSize: 12,
                  ),
                  unselectedLabelTextStyle: const TextStyle(
                    color: Color(0xFF94A3B8),
                    fontSize: 12,
                  ),
                  labelType: NavigationRailLabelType.all,
                  destinations: const [
                    NavigationRailDestination(
                      icon: Icon(Icons.timeline_rounded),
                      label: Text('Chronicle'),
                    ),
                    NavigationRailDestination(
                      icon: Icon(Icons.app_shortcut_rounded),
                      label: Text('Logo Vault'),
                    ),
                    NavigationRailDestination(
                      icon: Icon(Icons.compare_arrows_rounded),
                      label: Text('Compare'),
                    ),
                  ],
                ),
              if (isWide)
                const VerticalDivider(
                  width: 1,
                  thickness: 1,
                  color: Color(0xFF1E293B),
                ),
              Expanded(
                child: Center(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 1080),
                    child: IndexedStack(
                      index: _selectedIndex,
                      children: screens,
                    ),
                  ),
                ),
              ),
            ],
          ),
          bottomNavigationBar: isWide
              ? null
              : NavigationBar(
                  selectedIndex: _selectedIndex,
                  onDestinationSelected: (idx) =>
                      setState(() => _selectedIndex = idx),
                  backgroundColor: const Color(0xFF0B1120),
                  indicatorColor:
                      activeItem.primaryColor.withValues(alpha: 0.22),
                  destinations: [
                    NavigationDestination(
                      icon: const Icon(Icons.timeline_rounded),
                      selectedIcon: Icon(
                        Icons.timeline_rounded,
                        color: activeItem.primaryColor,
                      ),
                      label: 'Chronicle',
                    ),
                    NavigationDestination(
                      icon: const Icon(Icons.app_shortcut_rounded),
                      selectedIcon: Icon(
                        Icons.app_shortcut_rounded,
                        color: activeItem.primaryColor,
                      ),
                      label: 'Logo Vault',
                    ),
                    NavigationDestination(
                      icon: const Icon(Icons.compare_arrows_rounded),
                      selectedIcon: Icon(
                        Icons.compare_arrows_rounded,
                        color: activeItem.primaryColor,
                      ),
                      label: 'Compare',
                    ),
                  ],
                ),
        );
      },
    );
  }
}
