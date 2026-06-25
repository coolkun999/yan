import 'dart:io';
import 'package:dio/dio.dart';
import 'package:dio/io.dart';
import 'package:shared_preferences/shared_preferences.dart';

class ApiClient {
  static const _baseUrl = 'https://www.kunshagj.com/yan/api';
  static const _tokenKey = 'yan_token';

  late final Dio _dio;
  static ApiClient? _instance;

  ApiClient._() {
    _dio = Dio(BaseOptions(
      baseUrl: _baseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 15),
      headers: {'Content-Type': 'application/json'},
    ));

    (_dio.httpClientAdapter as IOHttpClientAdapter).createHttpClient = () {
      final client = HttpClient();
      client.badCertificateCallback = (cert, host, port) => true;
      return client;
    };

    _dio.interceptors.add(LogInterceptor(
      requestBody: true,
      responseBody: true,
      error: true,
    ));

    _dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final prefs = await SharedPreferences.getInstance();
        final token = prefs.getString(_tokenKey);
        if (token != null) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
      onError: (error, handler) {
        handler.next(error);
      },
    ));
  }

  static ApiClient get instance {
    _instance ??= ApiClient._();
    return _instance!;
  }

  Dio get dio => _dio;

  Future<void> setToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
  }

  Future<void> clearToken() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
  }

  Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_tokenKey);
  }

  // ===== Auth =====
  Future<Map<String, dynamic>> login(String email, String password) async {
    final res = await _dio.post('/auth/login', data: {
      'email': email,
      'password': password,
    });
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> register(String name, String email, String password) async {
    final res = await _dio.post('/auth/register', data: {
      'name': name,
      'email': email,
      'password': password,
    });
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getMe() async {
    final res = await _dio.get('/auth/me');
    return res.data as Map<String, dynamic>;
  }

  // ===== Posts =====
  Future<Map<String, dynamic>> getPosts({int page = 0, int limit = 10}) async {
    final res = await _dio.get('/posts/', queryParameters: {
      'page': page,
      'limit': limit,
    });
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getPost(String id) async {
    final res = await _dio.get('/posts/$id');
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> createPost(String content, {String? location}) async {
    final data = <String, dynamic>{'content': content};
    if (location != null) data['location'] = location;
    final res = await _dio.post('/posts/', data: data);
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> createPostWithMedia(String content, List<String> filePaths, {String? location}) async {
    final formData = FormData.fromMap({
      if (content.isNotEmpty) 'content': content,
      if (location != null) 'location': location,
      'media': filePaths.map((p) => MultipartFile.fromFileSync(p)).toList(),
    });
    final res = await _dio.post('/posts/', data: formData);
    return res.data as Map<String, dynamic>;
  }

  Future<void> deletePost(String id) async {
    await _dio.delete('/posts/$id');
  }

  Future<Map<String, dynamic>> likePost(String id) async {
    final res = await _dio.post('/posts/$id/like');
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> replyToPost(String postId, String content) async {
    final res = await _dio.post('/posts/$postId/reply', data: {'content': content});
    return res.data as Map<String, dynamic>;
  }

  // ===== Users =====
  Future<Map<String, dynamic>> getUser(String handle) async {
    final res = await _dio.get('/users/${handle.replaceAll('@', '')}');
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getUserPosts(String handle, {int page = 1}) async {
    final res = await _dio.get('/users/${handle.replaceAll('@', '')}/posts',
        queryParameters: {'page': page});
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> followUser(String handle) async {
    final res = await _dio.post('/users/${handle.replaceAll('@', '')}/follow');
    return res.data as Map<String, dynamic>;
  }

  Future<List<dynamic>> searchUsers(String keyword) async {
    final res = await _dio.get('/users/search/${Uri.encodeComponent(keyword)}');
    return res.data as List<dynamic>? ?? [];
  }

  Future<Map<String, dynamic>> updateProfile({String? name, String? bio, String? location}) async {
    final data = <String, dynamic>{};
    if (name != null) data['name'] = name;
    if (bio != null) data['bio'] = bio;
    if (location != null) data['location'] = location;
    final res = await _dio.post('/users/profile/update', data: data);
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> uploadAvatar(String filePath) async {
    final formData = FormData.fromMap({
      'avatar': MultipartFile.fromFileSync(filePath),
    });
    final res = await _dio.post('/users/profile/avatar', data: formData);
    return res.data as Map<String, dynamic>;
  }

  // ===== Messages =====
  Future<List<dynamic>> getConversations() async {
    final res = await _dio.get('/messages/');
    return (res.data as Map<String, dynamic>)['conversations'] as List<dynamic>? ?? [];
  }

  Future<Map<String, dynamic>> createConversation(String username, String content) async {
    final res = await _dio.post('/messages/create', data: {'username': username, 'content': content});
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> sendMessage(String conversationId, String content) async {
    final res = await _dio.post('/messages/$conversationId', data: {'content': content});
    return res.data as Map<String, dynamic>;
  }

  Future<List<dynamic>> getMessages(String conversationId, {String? beforeId, int limit = 30}) async {
    final params = <String, dynamic>{'limit': limit};
    if (beforeId != null) params['before_id'] = beforeId;
    final res = await _dio.get('/messages/$conversationId', queryParameters: params);
    return (res.data as Map<String, dynamic>)['messages'] as List<dynamic>? ?? [];
  }

  // ===== Bookmarks =====
  Future<Map<String, dynamic>> toggleBookmark(String postId) async {
    final res = await _dio.post('/bookmarks/$postId');
    return res.data as Map<String, dynamic>;
  }

  // ===== Notifications =====
  Future<List<dynamic>> getNotifications() async {
    final res = await _dio.get('/notifications/');
    return (res.data as Map<String, dynamic>)['notifications'] as List<dynamic>? ?? [];
  }

  Future<void> markNotificationsRead() async {
    await _dio.post('/notifications/read');
  }
}
