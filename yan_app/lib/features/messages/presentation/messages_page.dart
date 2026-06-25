import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/yan_widgets.dart';
import '../../../core/network/api_client.dart';

class Conversation {
  final int id;
  final String name;
  final String handle;
  final String avatarBg;
  final String lastMessage;
  final String lastMessageAt;
  final int unread;

  const Conversation({
    required this.id,
    required this.name,
    required this.handle,
    required this.avatarBg,
    required this.lastMessage,
    required this.lastMessageAt,
    this.unread = 0,
  });
}

class MessagesState {
  final List<Conversation> conversations;
  final bool isLoading;

  const MessagesState({this.conversations = const [], this.isLoading = false});

  MessagesState copyWith({List<Conversation>? conversations, bool? isLoading}) {
    return MessagesState(
      conversations: conversations ?? this.conversations,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

class MessagesNotifier extends StateNotifier<MessagesState> {
  final _api = ApiClient.instance;
  MessagesNotifier() : super(const MessagesState()) {
    loadConversations();
  }

  Future<void> loadConversations() async {
    state = state.copyWith(isLoading: true);
    try {
      final data = await _api.getConversations();
      final convs = (data as List).map((c) {
        final map = c as Map<String, dynamic>;
        final other = map['other_user'] as Map<String, dynamic>? ?? {};
        final handle = other['handle'] as String? ?? '';
        return Conversation(
          id: map['id'] as int? ?? 0,
          name: other['name'] as String? ?? '',
          handle: handle.startsWith('@') ? handle : '@$handle',
          avatarBg: other['avatar_bg'] as String? ?? 'linear-gradient(135deg,#667eea,#764ba2)',
          lastMessage: map['last_message'] as String? ?? '',
          lastMessageAt: map['last_message_at'] as String? ?? '',
          unread: map['unread_count'] as int? ?? 0,
        );
      }).toList();
      state = state.copyWith(conversations: convs, isLoading: false);
    } catch (_) {
      state = state.copyWith(isLoading: false);
    }
  }

  Future<int?> createConversation(String username, String content) async {
    try {
      final data = await _api.createConversation(username, content);
      await loadConversations();
      return data['conversation_id'] as int?;
    } catch (_) {
      return null;
    }
  }
}

final messagesProvider = StateNotifierProvider<MessagesNotifier, MessagesState>((ref) {
  return MessagesNotifier();
});

class MessagesPage extends ConsumerWidget {
  const MessagesPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(messagesProvider);

    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppBar(
        backgroundColor: AppColors.bg,
        title: const Text('消息', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w600)),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit_outlined, color: AppColors.text),
            onPressed: () => _showNewMessageDialog(context, ref),
          ),
        ],
      ),
      body: state.isLoading && state.conversations.isEmpty
          ? const Center(child: CircularProgressIndicator(color: AppColors.accent))
          : state.conversations.isEmpty
              ? const Center(child: Text('暂无消息', style: TextStyle(color: AppColors.text2, fontSize: 16)))
              : RefreshIndicator(
                  onRefresh: () => ref.read(messagesProvider.notifier).loadConversations(),
                  child: ListView.builder(
                    itemCount: state.conversations.length,
                    itemBuilder: (context, index) {
                      final conv = state.conversations[index];
                      return _ConversationItem(
                        conversation: conv,
                        onTap: () => context.push('/chat/${conv.id}'),
                      );
                    },
                  ),
                ),
    );
  }

  void _showNewMessageDialog(BuildContext context, WidgetRef ref) {
    final nameCtrl = TextEditingController();
    final msgCtrl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.bg2,
        title: const Text('新消息', style: TextStyle(color: AppColors.text)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: nameCtrl, style: const TextStyle(color: AppColors.text), decoration: const InputDecoration(hintText: '用户名', hintStyle: TextStyle(color: AppColors.text2))),
            const SizedBox(height: 12),
            TextField(controller: msgCtrl, style: const TextStyle(color: AppColors.text), decoration: const InputDecoration(hintText: '消息内容', hintStyle: TextStyle(color: AppColors.text2))),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('取消', style: TextStyle(color: AppColors.text2))),
          TextButton(
            onPressed: () async {
              final name = nameCtrl.text.trim();
              final msg = msgCtrl.text.trim();
              if (name.isEmpty || msg.isEmpty) return;
              final convId = await ref.read(messagesProvider.notifier).createConversation(name, msg);
              Navigator.pop(ctx);
              if (convId != null) context.push('/chat/$convId');
            },
            child: const Text('发送', style: TextStyle(color: AppColors.accent)),
          ),
        ],
      ),
    );
  }
}

class _ConversationItem extends StatelessWidget {
  final Conversation conversation;
  final VoidCallback onTap;

  const _ConversationItem({required this.conversation, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.border, width: 0.5))),
        child: Row(
          children: [
            YanAvatar(avatar: conversation.name.isNotEmpty ? conversation.name.substring(0, 1) : '?', avatarBg: conversation.avatarBg, size: 48, fontSize: 18),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(child: Text(conversation.name, style: TextStyle(fontWeight: conversation.unread > 0 ? FontWeight.w600 : FontWeight.w500, fontSize: 15, color: AppColors.text), overflow: TextOverflow.ellipsis)),
                      Text(conversation.lastMessageAt, style: const TextStyle(fontSize: 12, color: AppColors.text2)),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Expanded(child: Text(conversation.lastMessage, style: TextStyle(fontSize: 14, color: conversation.unread > 0 ? AppColors.text : AppColors.text2), overflow: TextOverflow.ellipsis, maxLines: 1)),
                      if (conversation.unread > 0)
                        Container(
                          margin: const EdgeInsets.only(left: 8),
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(color: AppColors.accent, borderRadius: BorderRadius.circular(9999)),
                          child: Text('${conversation.unread}', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.white)),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
