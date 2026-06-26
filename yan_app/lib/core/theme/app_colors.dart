import 'package:flutter/material.dart';

enum AppThemeType { dark, light, dim }

/// X / Twitter 风格颜色系统 - 支持动态主题切换
class AppColors {
  AppColors._();

  static AppThemeType _themeType = AppThemeType.dark;

  static void setTheme(AppThemeType type) {
    _themeType = type;
  }

  static AppThemeType get themeType => _themeType;

  // === 背景色 ===
  static Color get bg {
    switch (_themeType) {
      case AppThemeType.light: return const Color(0xFFFFFFFF);
      case AppThemeType.dim: return const Color(0xFF15202B);
      default: return const Color(0xFF000000);
    }
  }

  static Color get bg2 {
    switch (_themeType) {
      case AppThemeType.light: return const Color(0xFFF7F9F9);
      case AppThemeType.dim: return const Color(0xFF192734);
      default: return const Color(0xFF16181C);
    }
  }

  static Color get bg3 {
    switch (_themeType) {
      case AppThemeType.light: return const Color(0xFFEFF3F4);
      case AppThemeType.dim: return const Color(0xFF22303C);
      default: return const Color(0xFF1E2732);
    }
  }

  static Color get bg4 {
    switch (_themeType) {
      case AppThemeType.light: return const Color(0xFFCFCDDE);
      case AppThemeType.dim: return const Color(0xFF2F3F50);
      default: return const Color(0xFF2F3336);
    }
  }

  // === 文字色 ===
  static Color get text {
    switch (_themeType) {
      case AppThemeType.light: return const Color(0xFF0F1419);
      default: return const Color(0xFFE7E9EA);
    }
  }

  static Color get text2 {
    switch (_themeType) {
      case AppThemeType.light: return const Color(0xFF536471);
      default: return const Color(0xFF71767B);
    }
  }

  static const text3 = Color(0xFF1D9BF0);

  // === 边框 ===
  static Color get border {
    switch (_themeType) {
      case AppThemeType.light: return const Color(0xFFEFF3F4);
      default: return const Color(0xFF2F3336);
    }
  }

  static Color get hover {
    switch (_themeType) {
      case AppThemeType.light: return const Color(0xFFF7F9F9);
      default: return const Color(0xFF080808);
    }
  }

  // === 强调色（不变）===
  static const accent = Color(0xFF1D9BF0);
  static const accentHover = Color(0xFF1A8CD8);
  static const green = Color(0xFF00BA7C);
  static const pink = Color(0xFFF91880);
}
