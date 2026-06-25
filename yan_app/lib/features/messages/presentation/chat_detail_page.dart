import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/yan_widgets.dart';
import '../../../core/network/api_client.dart';
import '../../auth/presentation/auth_provider.dart';

class ChatMessage {
  final int id;
  final String content;
  final int senderId;
  final String senderName;
  final String senderHandle;
  final String senderAvatarBg;
  final DateTime createdAt;

  ChatMessage({
    required this.id,
    required this.content,
    required this.senderId,
    required this.senderName,
    required this.senderHandle,
    required this.senderAvatarBg,
    required this.createdAt,
  });
}

class ChatState {
  final List<ChatMessage> messages;
  final bool isLoading;

  const ChatState({this.messages = const [], this.isLoading = false});

  ChatState copyWith({List<ChatMessage>? messages, bool? isLoading}) {
    return ChatState(messages: messages ?? this.messages, isLoading: isLoading ?? this.isLoading);
  }
}

class ChatNotifier extends StateNotifier<ChatState> {
  final _api = ApiClient.instance;
  final int conversationId;

  ChatNotifier(this.conversationId) : super(const ChatState()) {
    loadMessages();
  }

  Future<void> loadMessages() async {
    state = state.copyWith(isLoading: true);
    try {
      final data = await _api.getMessages('$conversationId');
      final msgs = (data as List).map((m) {
        final map = m as Map<String, dynamic>;
        final createdAtStr = map['created_at'] as String? ?? '';
        DateTime createdAt;
        try { createdAt = DateTime.parse(createdAtStr + 'Z').toLocal(); } catch (_) { createdAt = DateTime.now(); }
        return ChatMessage(
          id: map['id'] as int? ?? 0,
          content: map['content'] as String? ?? '',
          senderId: map['sender_id'] as int? ?? 0,
          senderName: map['sender_name'] as String? ?? '',
          senderHandle: map['sender_handle'] as String? ?? '',
          senderAvatarBg: map['sender_avatar_bg'] as String? ?? 'linear-gradient(135deg,#667eea,#764ba2)',
          createdAt: createdAt,
        );
      }).toList();
      state = state.copyWith(messages: msgs, isLoading: false);
    } catch (_) {
      state = state.copyWith(isLoading: false);
    }
  }

  Future<void> sendMessage(String content) async {
    try {
      await _api.sendMessage('$conversationId', content);
      await loadMessages();
    } catch (_) {}
  }
}

final chatProvider = StateNotifierProvider.autoDispose.family<ChatNotifier, ChatState, int>((ref, conversationId) {
  return ChatNotifier(conversationId);
});

class ChatDetailPage extends ConsumerStatefulWidget {
  final String conversationId;
  const ChatDetailPage({super.key, required this.conversationId});

  @override
  ConsumerState<ChatDetailPage> createState() => _ChatDetailPageState();
}

class _ChatDetailPageState extends ConsumerState<ChatDetailPage> {
  final _messageController = TextEditingController();
  final _scrollController = ScrollController();

  int get _convId => int.tryParse(widget.conversationId) ?? 0;

  @override
  void dispose() {
    _messageController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _scrollToBottom() {
    if (_scrollController.hasClients) {
      _scrollController.animateTo(
        _scrollController.position.maxScrollExtent,
        duration: const Duration(milliseconds: 200),
        curve: Curves.easeOut,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final chatState = ref.watch(chatProvider(_convId));
    final currentUser = ref.watch(currentUserProvider);

    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppBar(
        backgroundColor: AppColors.bg,
        leading: IconButton(icon: const Icon(Icons.arrow_back, color: AppColors.text), onPressed: () => context.pop()),
        title: const Text('聊天', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w500)),
      ),
      body: Column(
        children: [
          Expanded(
            child: chatState.isLoading && chatState.messages.isEmpty
                ? const Center(child: CircularProgressIndicator(color: AppColors.accent))
                : chatState.messages.isEmpty
                    ? const Center(child: Text('暂无消息', style: TextStyle(color: AppColors.text2)))
                    : ListView.builder(
                        controller: _scrollController,
                        padding: const EdgeInsets.all(16),
                        itemCount: chatState.messages.length,
                        itemBuilder: (context, index) {
                          final msg = chatState.messages[index];
                          final isMe = currentUser != null && msg.senderId == currentUser.hashCode;
                          return _MessageBubble(message: msg, isMe: isMe);
                        },
                      ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: const BoxDecoration(
              color: AppColors.bg,
              border: Border(top: BorderSide(color: AppColors.border, width: 0.5)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _messageController,
                    style: const TextStyle(fontSize: 15, color: AppColors.text),
                    decoration: InputDecoration(
                      hintText: '输入消息...',
                      hintStyle: const TextStyle(color: AppColors.text2),
                      filled: true,
                      fillColor: AppColors.bg2,
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(9999), borderSide: BorderSide.none),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton(
                  icon: const Icon(Icons.send, color: AppColors.accent),
                  onPressed: () async {
                    final text = _messageController.text.trim();
                    if (text.isEmpty) return;
                    _messageController.clear();
                    await ref.read(chatProvider(_convId).notifier).sendMessage(text);
                    _scrollToBottom();
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _MessageBubble extends StatelessWidget {
  final ChatMessage message;
  final bool isMe;

  const _MessageBubble({required this.message, required this.isMe});

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
        decoration: BoxDecoration(
          color: isMe ? AppColors.accent : AppColors.bg2,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Text(message.content, style: TextStyle(fontSize: 15, color: isMe ? Colors.white : AppColors.text)),
      ),
    );
  }
}
