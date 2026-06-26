import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/yan_widgets.dart';
import '../../../core/network/api_client.dart';

class ExploreState {
  final String query;
  final List<TrendingTopic> trending;
  final List<Map<String, dynamic>> searchResults;
  final bool isLoading;

  const ExploreState({
    this.query = '',
    this.trending = const [],
    this.searchResults = const [],
    this.isLoading = false,
  });

  ExploreState copyWith({
    String? query,
    List<TrendingTopic>? trending,
    List<Map<String, dynamic>>? searchResults,
    bool? isLoading,
  }) {
    return ExploreState(
      query: query ?? this.query,
      trending: trending ?? this.trending,
      searchResults: searchResults ?? this.searchResults,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

class TrendingTopic {
  final String category;
  final String title;
  final String? subtitle;
  final int posts;

  const TrendingTopic({
    required this.category,
    required this.title,
    this.subtitle,
    required this.posts,
  });
}

class ExploreNotifier extends StateNotifier<ExploreState> {
  final _api = ApiClient.instance;
  Timer? _debounce;

  ExploreNotifier() : super(const ExploreState()) {
    _loadTrending();
  }

  @override
  void dispose() {
    _debounce?.cancel();
    super.dispose();
  }

  void _loadTrending() {
    state = state.copyWith(
      trending: [
        const TrendingTopic(category: '科技', title: '#Flutter', subtitle: '58.3万帖', posts: 583000),
        const TrendingTopic(category: '娱乐', title: '周杰伦新专辑', subtitle: '热搜第一', posts: 234000),
        const TrendingTopic(category: '体育', title: 'NBA 总决赛', subtitle: '湖人 vs 勇士', posts: 189000),
        const TrendingTopic(category: '科技', title: '#ChatGPT5', subtitle: '180万帖', posts: 1800000),
        const TrendingTopic(category: '社会', title: '高考成绩公布', subtitle: '2026年高考', posts: 456000),
        const TrendingTopic(category: '游戏', title: '#原神4.0', subtitle: '78万帖', posts: 780000),
        const TrendingTopic(category: '音乐', title: 'Taylor Swift 新歌', subtitle: '120万帖', posts: 1200000),
        const TrendingTopic(category: '电影', title: '阿凡达3预告', subtitle: '95万帖', posts: 950000),
      ],
    );
  }

  Future<void> search(String query) async {
    state = state.copyWith(query: query);
    if (query.trim().isEmpty) {
      _debounce?.cancel();
      state = state.copyWith(searchResults: [], isLoading: false);
      return;
    }
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 500), () async {
      state = state.copyWith(isLoading: true);
      try {
        final results = await _api.searchUsers(query.trim());
        state = state.copyWith(searchResults: results.cast<Map<String, dynamic>>(), isLoading: false);
      } catch (_) {
        state = state.copyWith(isLoading: false);
      }
    });
  }
}

final exploreProvider = StateNotifierProvider<ExploreNotifier, ExploreState>((ref) {
  return ExploreNotifier();
});

/// 探索页
class ExplorePage extends ConsumerStatefulWidget {
  const ExplorePage({super.key});

  @override
  ConsumerState<ExplorePage> createState() => _ExplorePageState();
}

class _ExplorePageState extends ConsumerState<ExplorePage> {
  final _searchController = TextEditingController();
  final _focusNode = FocusNode();

  @override
  void dispose() {
    _searchController.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final exploreState = ref.watch(exploreProvider);

    return Scaffold(
      backgroundColor: AppColors.bg,
      body: CustomScrollView(
        slivers: [
          // 搜索框
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: _SearchBar(
                controller: _searchController,
                focusNode: _focusNode,
                onChanged: (q) => ref.read(exploreProvider.notifier).search(q),
              ),
            ),
          ),
          // 趋势话题
          if (exploreState.query.isEmpty) ...[
            SliverToBoxAdapter(
              child: _SectionTitle(title: '热门话题'),
            ),
            SliverList(
              delegate: SliverChildBuilderDelegate(
                (context, index) {
                  final topic = exploreState.trending[index];
                  return _TrendingItem(
                    topic: topic,
                    onTap: () {
                      _searchController.text = topic.title;
                      ref.read(exploreProvider.notifier).search(topic.title);
                    },
                  );
                },
                childCount: exploreState.trending.length,
              ),
            ),
          ] else if (exploreState.isLoading) ...[
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: CircularProgressIndicator(color: AppColors.accent)),
              ),
            ),
          ] else if (exploreState.searchResults.isEmpty) ...[
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Center(
                  child: Text('未找到 "${exploreState.query}" 相关用户', style: const TextStyle(color: AppColors.text2, fontSize: 15)),
                ),
              ),
            ),
          ] else ...[
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
                child: Text('搜索结果', style: const TextStyle(fontSize: 15, color: AppColors.text2)),
              ),
            ),
            SliverList(
              delegate: SliverChildBuilderDelegate(
                (context, index) {
                  final user = exploreState.searchResults[index];
                  return _SearchResultItem(user: user);
                },
                childCount: exploreState.searchResults.length,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _SearchBar extends StatelessWidget {
  final TextEditingController controller;
  final FocusNode focusNode;
  final ValueChanged<String> onChanged;

  const _SearchBar({required this.controller, required this.focusNode, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.bg2,
        borderRadius: BorderRadius.circular(9999),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          const SizedBox(width: 16),
          const Icon(Icons.search, color: AppColors.text2, size: 20),
          const SizedBox(width: 12),
          Expanded(
            child: TextField(
              controller: controller,
              focusNode: focusNode,
              onChanged: onChanged,
              style: const TextStyle(fontSize: 16, color: AppColors.text),
              decoration: const InputDecoration(
                hintText: '搜索',
                hintStyle: TextStyle(color: AppColors.text2, fontSize: 16),
                border: InputBorder.none,
              ),
            ),
          ),
          IconButton(
            icon: const Icon(Icons.close, color: AppColors.text2, size: 18),
            onPressed: () {
              controller.clear();
              onChanged('');
            },
          ),
        ],
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  final String title;

  const _SectionTitle({required this.title});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
      child: Text(
        title,
        style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600, color: AppColors.text),
      ),
    );
  }
}

class _TrendingItem extends StatelessWidget {
  final TrendingTopic topic;
  final VoidCallback? onTap;

  const _TrendingItem({required this.topic, this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        decoration: const BoxDecoration(
          border: Border(bottom: BorderSide(color: AppColors.border, width: 0.5)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              topic.category,
              style: const TextStyle(fontSize: 13, color: AppColors.text2),
            ),
            const SizedBox(height: 2),
            Text(
              topic.title,
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w500, color: AppColors.text),
            ),
            if (topic.subtitle != null) ...[
              const SizedBox(height: 2),
              Text(
                topic.subtitle!,
                style: const TextStyle(fontSize: 14, color: AppColors.text2),
              ),
            ],
            const SizedBox(height: 4),
            Text(
              formatCount(topic.posts) + ' 帖',
              style: const TextStyle(fontSize: 13, color: AppColors.text2),
            ),
          ],
        ),
      ),
    );
  }
}

class _SearchResultItem extends StatelessWidget {
  final Map<String, dynamic> user;
  const _SearchResultItem({required this.user});

  @override
  Widget build(BuildContext context) {
    final name = user['name'] as String? ?? '';
    final handle = user['handle'] as String? ?? '';
    final bio = user['bio'] as String? ?? '';
    final avatarBg = user['avatar_bg'] as String? ?? 'linear-gradient(135deg,#667eea,#764ba2)';
    final verified = (user['verified'] ?? 0) == 1;

    return InkWell(
      onTap: () => context.push('/profile/$handle'),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: const BoxDecoration(
          border: Border(bottom: BorderSide(color: AppColors.border, width: 0.5)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            YanAvatar(avatar: name.isNotEmpty ? name.substring(0, 1) : '?', avatarBg: avatarBg, size: 48, fontSize: 18),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Flexible(child: Text(name, style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 15, color: AppColors.text), overflow: TextOverflow.ellipsis)),
                      if (verified) const Padding(padding: EdgeInsets.only(left: 4), child: Icon(Icons.verified, size: 16, color: AppColors.accent)),
                    ],
                  ),
                  const SizedBox(height: 2),
                  Text(handle.startsWith('@') ? handle : '@$handle', style: const TextStyle(fontSize: 14, color: AppColors.text2)),
                  if (bio.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(bio, style: const TextStyle(fontSize: 14, color: AppColors.text, height: 1.3), maxLines: 2, overflow: TextOverflow.ellipsis),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
