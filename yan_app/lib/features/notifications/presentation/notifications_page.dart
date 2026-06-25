import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/yan_widgets.dart';
import '../../../core/network/api_client.dart';

class AppNotification {
  final int id;
  final String type;
  final String fromName;
  final String fromHandle;
  final String fromAvatarBg;
  final String content;
  final DateTime createdAt;
  final bool isRead;
  final int? postId;

  AppNotification({
    required this.id,
    required this.type,
    required this.fromName,
    required this.fromHandle,
    required this.fromAvatarBg,
    required this.content,
    required this.createdAt,
    this.isRead = false,
    this.postId,
  });
}

class NotificationsState {
  final List<AppNotification> notifications;
  final bool isLoading;

  const NotificationsState({this.notifications = const [], this.isLoading = false});

  NotificationsState copyWith({List<AppNotification>? notifications, bool? isLoading}) {
    return NotificationsState(
      notifications: notifications ?? this.notifications,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

class NotificationsNotifier extends StateNotifier<NotificationsState> {
  final _api = ApiClient.instance;
  NotificationsNotifier() : super(const NotificationsState()) {
    loadNotifications();
  }

  Future<void> loadNotifications() async {
    state = state.copyWith(isLoading: true);
    try {
      final data = await _api.getNotifications();
      final notifs = (data as List).map((n) {
        final map = n as Map<String, dynamic>;
        final createdAtStr = map['created_at'] as String? ?? '';
        DateTime createdAt;
        try { createdAt = DateTime.parse(createdAtStr + 'Z').toLocal(); } catch (_) { createdAt = DateTime.now(); }
        final handle = map['from_handle'] as String? ?? '';
        return AppNotification(
          id: map['id'] as int? ?? 0,
          type: map['type'] as String? ?? 'mention',
          fromName: map['from_name'] as String? ?? '',
          fromHandle: handle.startsWith('@') ? handle : '@$handle',
          fromAvatarBg: map['from_avatar_bg'] as String? ?? 'linear-gradient(135deg,#667eea,#764ba2)',
          content: map['content'] as String? ?? '',
          createdAt: createdAt,
          isRead: (map['is_read'] ?? 0) == 1,
          postId: map['post_id'] as int?,
        );
      }).toList();
      state = state.copyWith(notifications: notifs, isLoading: false);
    } catch (_) {
      state = state.copyWith(isLoading: false);
    }
  }

  Future<void> markAllRead() async {
    try {
      await _api.markNotificationsRead();
      final updated = state.notifications.map((n) => AppNotification(
        id: n.id, type: n.type, fromName: n.fromName, fromHandle: n.fromHandle,
        fromAvatarBg: n.fromAvatarBg, content: n.content, createdAt: n.createdAt,
        isRead: true, postId: n.postId,
      )).toList();
      state = state.copyWith(notifications: updated);
    } catch (_) {}
  }
}

final notificationsProvider = StateNotifierProvider<NotificationsNotifier, NotificationsState>((ref) {
  return NotificationsNotifier();
});

class NotificationsPage extends ConsumerWidget {
  const NotificationsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(notificationsProvider);

    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppBar(
        backgroundColor: AppColors.bg,
        title: const Text('通知', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w600)),
        actions: [
          TextButton(
            onPressed: () => ref.read(notificationsProvider.notifier).markAllRead(),
            child: const Text('全部已读', style: TextStyle(fontSize: 14, color: AppColors.accent)),
          ),
        ],
      ),
      body: state.isLoading && state.notifications.isEmpty
          ? const Center(child: CircularProgressIndicator(color: AppColors.accent))
          : state.notifications.isEmpty
              ? const Center(child: Text('暂无通知', style: TextStyle(color: AppColors.text2, fontSize: 16)))
              : RefreshIndicator(
                  onRefresh: () => ref.read(notificationsProvider.notifier).loadNotifications(),
                  child: ListView.builder(
                    itemCount: state.notifications.length,
                    itemBuilder: (context, index) {
                      final notif = state.notifications[index];
                      return _NotificationItem(notification: notif);
                    },
                  ),
                ),
    );
  }
}

class _NotificationItem extends StatelessWidget {
  final AppNotification notification;
  const _NotificationItem({required this.notification});

  @override
  Widget build(BuildContext context) {
    final icon = _getIcon();
    final text = _getText();

    return InkWell(
      onTap: notification.postId != null ? () => context.push('/tweet/${notification.postId}') : null,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        decoration: BoxDecoration(
          color: notification.isRead ? null : AppColors.bg2,
          border: const Border(bottom: BorderSide(color: AppColors.border, width: 0.5)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, size: 20, color: _getIconColor()),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      YanAvatar(avatar: notification.fromName.isNotEmpty ? notification.fromName.substring(0, 1) : '?', avatarBg: notification.fromAvatarBg, size: 32, fontSize: 12),
                      const SizedBox(width: 8),
                      Expanded(
                        child: RichText(
                          text: TextSpan(
                            children: [
                              TextSpan(text: notification.fromName, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14, color: AppColors.text)),
                              TextSpan(text: ' $text', style: const TextStyle(fontSize: 14, color: AppColors.text2)),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (notification.content.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(notification.content, style: const TextStyle(fontSize: 13, color: AppColors.text2), maxLines: 2, overflow: TextOverflow.ellipsis),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  IconData _getIcon() {
    switch (notification.type) {
      case 'like': return Icons.favorite;
      case 'reply': return Icons.chat_bubble;
      case 'follow': return Icons.person_add;
      case 'repost': return Icons.repeat;
      default: return Icons.notifications;
    }
  }

  Color _getIconColor() {
    switch (notification.type) {
      case 'like': return AppColors.pink;
      case 'reply': return AppColors.accent;
      case 'follow': return AppColors.accent;
      case 'repost': return AppColors.green;
      default: return AppColors.text2;
    }
  }

  String _getText() {
    switch (notification.type) {
      case 'like': return '赞了你的帖子';
      case 'reply': return '回复了你的帖子';
      case 'follow': return '关注了你';
      case 'repost': return '转发了你的帖子';
      default: return '提到了你';
    }
  }
}
