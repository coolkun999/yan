import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/theme/app_colors.dart';

class UpgradePage extends ConsumerStatefulWidget {
  const UpgradePage({super.key});

  @override
  ConsumerState<UpgradePage> createState() => _UpgradePageState();
}

class _UpgradePageState extends ConsumerState<UpgradePage> {
  bool _isChecking = false;
  bool _hasUpdate = false;
  String _currentVersion = '1.2.0';
  String _latestVersion = '1.2.0';

  @override
  void initState() {
    super.initState();
    _checkUpdate();
  }

  Future<void> _checkUpdate() async {
    setState(() => _isChecking = true);
    await Future.delayed(const Duration(seconds: 1));
    setState(() {
      _isChecking = false;
      _hasUpdate = false;
      _latestVersion = '1.2.0';
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppBar(
        backgroundColor: AppColors.bg,
        title: const Text('检查更新', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w500)),
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          children: [
            const SizedBox(height: 40),
            Container(
              width: 100, height: 100,
              decoration: BoxDecoration(color: AppColors.bg2, borderRadius: BorderRadius.circular(20)),
              child: const Center(child: Text('言', style: TextStyle(fontSize: 48, fontWeight: FontWeight.w600, color: AppColors.accent))),
            ),
            const SizedBox(height: 24),
            Text('当前版本: v$_currentVersion', style: const TextStyle(fontSize: 16, color: AppColors.text2)),
            const SizedBox(height: 40),
            if (_isChecking) ...[
              const CircularProgressIndicator(color: AppColors.accent),
              const SizedBox(height: 16),
              const Text('正在检查更新...', style: TextStyle(fontSize: 16, color: AppColors.text2)),
            ] else if (_hasUpdate) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(color: AppColors.bg2, borderRadius: BorderRadius.circular(12)),
                child: Column(
                  children: [
                    const Text('发现新版本', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600, color: AppColors.accent)),
                    const SizedBox(height: 8),
                    Text('v$_latestVersion', style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w600, color: AppColors.text)),
                  ],
                ),
              ),
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('请访问 https://www.kunshagj.com/yan/app/downloads/ 下载')),
                    );
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.accent,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  child: const Text('立即下载', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w500)),
                ),
              ),
            ] else ...[
              const Icon(Icons.check_circle, size: 64, color: AppColors.green),
              const SizedBox(height: 16),
              const Text('已是最新版本', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w500, color: AppColors.text)),
              const SizedBox(height: 8),
              const Text('您当前使用的已经是最新版本', style: TextStyle(fontSize: 14, color: AppColors.text2)),
            ],
            const SizedBox(height: 32),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton(
                onPressed: () => Navigator.pop(context),
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.text,
                  side: const BorderSide(color: AppColors.border),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: const Text('返回', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w500)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
