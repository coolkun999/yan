import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app.dart';
import 'core/theme/app_theme.dart';
import 'core/theme/app_colors.dart';
import 'features/settings/presentation/settings_page.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ProviderScope(child: YanApp()));
}

class YanApp extends ConsumerStatefulWidget {
  const YanApp({super.key});

  @override
  ConsumerState<YanApp> createState() => _YanAppState();
}

class _YanAppState extends ConsumerState<YanApp> {
  @override
  void initState() {
    super.initState();
    // 初始化时根据设置应用主题
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final settings = ref.read(settingsProvider);
      AppColors.setTheme(settings.themeType);
      setState(() {});
    });
  }

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(settingsProvider);
    // 每次设置变化时更新 AppColors
    AppColors.setTheme(settings.themeType);

    return MaterialApp.router(
      title: '言',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.current,
      darkTheme: AppTheme.current,
      themeMode: settings.themeMode,
      routerConfig: routerProvider,
    );
  }
}
