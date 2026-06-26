import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';
import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';
import 'package:package_info_plus/package_info_plus.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/network/api_client.dart';

class UpgradePage extends ConsumerStatefulWidget {
  const UpgradePage({super.key});

  @override
  ConsumerState<UpgradePage> createState() => _UpgradePageState();
}

class _UpgradePageState extends ConsumerState<UpgradePage> {
  bool _isChecking = true;
  bool _hasUpdate = false;
  bool _isDownloading = false;
  double _downloadProgress = 0;
  String _currentVersion = '';
  String _latestVersion = '';
  String _changelog = '';
  String _downloadUrl = '';
  String _error = '';

  @override
  void initState() {
    super.initState();
    _initVersion();
  }

  Future<void> _initVersion() async {
    final info = await PackageInfo.fromPlatform();
    setState(() => _currentVersion = info.version);
    _checkUpdate();
  }

  Future<void> _checkUpdate() async {
    setState(() { _isChecking = true; _error = ''; });
    try {
      final dio = ApiClient.instance.dio;
      final res = await dio.get('/version');
      final data = res.data as Map<String, dynamic>;
      final latestVersion = data['version'] as String? ?? '1.0.0';
      final latestBuild = data['build'] as int? ?? 1;
      final url = data['url'] as String? ?? '';
      final changelog = data['changelog'] as String? ?? '';

      // 比较版本号
      final currentParts = _currentVersion.split('.').map(int.parse).toList();
      final latestParts = latestVersion.split('.').map(int.parse).toList();
      bool needUpdate = false;
      for (int i = 0; i < 3; i++) {
        if (latestParts[i] > currentParts[i]) { needUpdate = true; break; }
        if (latestParts[i] < currentParts[i]) break;
      }

      setState(() {
        _isChecking = false;
        _hasUpdate = needUpdate;
        _latestVersion = latestVersion;
        _changelog = changelog;
        _downloadUrl = url;
      });
    } catch (e) {
      setState(() { _isChecking = false; _error = '检查更新失败: $e'; });
    }
  }

  Future<void> _downloadAndInstall() async {
    if (_downloadUrl.isEmpty) return;
    setState(() { _isDownloading = true; _downloadProgress = 0; _error = ''; });

    try {
      final dir = await getExternalStorageDirectory();
      if (dir == null) throw Exception('无法获取存储目录');
      final filePath = '${dir.path}/yan-latest.apk';
      final dio = Dio();

      await dio.download(
        _downloadUrl.startsWith('http') ? _downloadUrl : 'https://www.kunshagj.com$_downloadUrl',
        filePath,
        onReceiveProgress: (received, total) {
          if (total > 0) setState(() => _downloadProgress = received / total);
        },
      );

      setState(() { _isDownloading = false; });

      // 打开 APK 安装
      final result = await OpenFilex.open(filePath);
      if (result.type != ResultType.done) {
        setState(() { _error = '无法打开文件: ${result.message}'; });
      }
    } catch (e) {
      setState(() { _isDownloading = false; _error = '下载失败: $e'; });
    }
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
            Text('当前版本: v$_currentVersion', style: TextStyle(fontSize: 15, color: AppColors.text2)),
            const SizedBox(height: 40),

            if (_isChecking) ...[
              const CircularProgressIndicator(color: AppColors.accent),
              const SizedBox(height: 16),
              Text('正在检查更新...', style: TextStyle(fontSize: 15, color: AppColors.text2)),
            ] else if (_hasUpdate) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(color: AppColors.bg2, borderRadius: BorderRadius.circular(12)),
                child: Column(
                  children: [
                    const Text('发现新版本', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600, color: AppColors.accent)),
                    const SizedBox(height: 8),
                    Text('v$_latestVersion', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w600, color: AppColors.text)),
                    if (_changelog.isNotEmpty) ...[
                      const SizedBox(height: 12),
                      Text(_changelog, style: TextStyle(fontSize: 14, color: AppColors.text2, height: 1.5)),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 24),
              if (_isDownloading) ...[
                LinearProgressIndicator(value: _downloadProgress, backgroundColor: AppColors.bg3, color: AppColors.accent),
                const SizedBox(height: 8),
                Text('下载中 ${(_downloadProgress * 100).toStringAsFixed(0)}%', style: TextStyle(fontSize: 14, color: AppColors.text2)),
              ] else ...[
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: _downloadAndInstall,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.accent,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    child: const Text('立即更新', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w500)),
                  ),
                ),
              ],
            ] else ...[
              const Icon(Icons.check_circle, size: 64, color: AppColors.green),
              const SizedBox(height: 16),
              Text('已是最新版本', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w500, color: AppColors.text)),
              const SizedBox(height: 8),
              Text('您当前使用的已经是最新版本', style: TextStyle(fontSize: 14, color: AppColors.text2)),
            ],

            if (_error.isNotEmpty) ...[
              const SizedBox(height: 16),
              Text(_error, style: const TextStyle(fontSize: 14, color: Color(0xFFF4212E))),
            ],

            const SizedBox(height: 32),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton(
                onPressed: () => Navigator.pop(context),
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.text,
                  side: BorderSide(color: AppColors.border),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: const Text('返回', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w500)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
