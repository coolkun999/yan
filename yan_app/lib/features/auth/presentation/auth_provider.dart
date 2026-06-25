import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../../core/network/api_client.dart';
import '../domain/user.dart';

enum AuthStatus { unknown, loggedIn, guest }

class AuthState {
  final AuthStatus status;
  final User? user;
  final String? error;
  final bool isLoading;

  const AuthState({
    this.status = AuthStatus.unknown,
    this.user,
    this.error,
    this.isLoading = false,
  });

  AuthState copyWith({
    AuthStatus? status,
    User? user,
    String? error,
    bool? isLoading,
  }) {
    return AuthState(
      status: status ?? this.status,
      user: user ?? this.user,
      error: error,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

class AuthNotifier extends StateNotifier<AuthState> {
  static const _sessionKey = 'yan_current_user';
  final _api = ApiClient.instance;

  AuthNotifier() : super(const AuthState()) {
    _init();
  }

  Future<void> _init() async {
    final token = await _api.getToken();
    if (token != null) {
      try {
        final data = await _api.getMe();
        final user = User.fromServerJson(data);
        state = state.copyWith(status: AuthStatus.loggedIn, user: user);
        await _saveLocal(user);
      } catch (_) {
        await _loadLocal();
      }
    } else {
      await _loadLocal();
    }
  }

  Future<void> _loadLocal() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final json = prefs.getString(_sessionKey);
      if (json != null) {
        final user = User.fromJson(jsonDecode(json) as Map<String, dynamic>);
        state = state.copyWith(status: AuthStatus.loggedIn, user: user);
      } else {
        state = state.copyWith(status: AuthStatus.guest);
      }
    } catch (_) {
      state = state.copyWith(status: AuthStatus.guest);
    }
  }

  Future<void> _saveLocal(User user) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_sessionKey, jsonEncode(user.toJson()));
  }

  Future<void> loginWithEmail(String email, String password) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final data = await _api.login(email, password);
      await _api.setToken(data['token']);
      final user = User.fromServerJson(data['user']);
      state = state.copyWith(status: AuthStatus.loggedIn, user: user, isLoading: false);
      await _saveLocal(user);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString().replaceAll('Exception: ', ''));
    }
  }

  Future<void> registerWithEmail(String email, String password, String name) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final data = await _api.register(name, email, password);
      await _api.setToken(data['token']);
      final user = User.fromServerJson(data['user']);
      state = state.copyWith(status: AuthStatus.loggedIn, user: user, isLoading: false);
      await _saveLocal(user);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString().replaceAll('Exception: ', ''));
    }
  }

  Future<void> logout() async {
    await _api.clearToken();
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_sessionKey);
    state = const AuthState(status: AuthStatus.guest);
  }

  void updateUser(User user) {
    state = state.copyWith(user: user);
    _saveLocal(user);
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier();
});

final isLoggedInProvider = Provider<bool>((ref) {
  return ref.watch(authProvider).status == AuthStatus.loggedIn;
});

final currentUserProvider = Provider<User?>((ref) {
  return ref.watch(authProvider).user;
});
