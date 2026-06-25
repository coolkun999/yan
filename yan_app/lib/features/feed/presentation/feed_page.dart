import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/yan_widgets.dart';
import '../../../core/constants/app_constants.dart';
import '../../auth/presentation/auth_provider.dart';
import '../domain/tweet.dart';
import 'feed_provider.dart';

/// 首页 Feed 页
class FeedPage extends ConsumerStatefulWidget {
  const FeedPage({super.key});

  @override
  ConsumerState<FeedPage> createState() => _FeedPageState();
}

class _FeedPageState extends ConsumerState<FeedPage> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(feedProvider.notifier).loadFeed(refresh: true));
  }

  @override
  Widget build(BuildContext context) {
    final feedState = ref.watch(feedProvider);

    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppBar(
        backgroundColor: AppColors.bg,
        leading: Padding(
          padding: const EdgeInsets.all(8),
          child: Builder(
            builder: (context) {
              final user = ref.watch(currentUserProvider);
              return YanAvatar(
                avatar: user?.avatarUrl ?? ((user?.name.isNotEmpty == true) ? user!.name.substring(0, 1) : '?'),
                avatarBg: user?.avatarBg ?? 'linear-gradient(135deg,#667eea,#764ba2)',
                size: 32,
                fontSize: 14,
                onTap: () {
                  if (user != null) {
                    context.push('/profile');
                  } else {
                    context.push('/login');
                  }
                },
              );
            },
          ),
        ),
        title: const Text('言', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w600)),
        centerTitle: true,
        actions: [
          TextButton(
            onPressed: () => context.push('/upgrade'),
            child: const Text('升级', style: TextStyle(fontSize: 14, color: AppColors.accent)),
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(48),
          child: _TabBar(
            activeTab: feedState.tab,
            onTabChanged: (tab) {
              ref.read(feedProvider.notifier).switchTab(tab);
            },
          ),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: () => ref.read(feedProvider.notifier).loadFeed(refresh: true),
        child: feedState.isLoading && feedState.tweets.isEmpty
            ? const Center(child: CircularProgressIndicator(color: AppColors.accent))
            : feedState.error != null && feedState.tweets.isEmpty
                ? Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.error_outline, size: 48, color: AppColors.text2),
                        const SizedBox(height: 16),
                        Text('加载失败', style: const TextStyle(fontSize: 16, color: AppColors.text)),
                        const SizedBox(height: 8),
                        Text(feedState.error!, style: const TextStyle(fontSize: 13, color: AppColors.text2), textAlign: TextAlign.center),
                        const SizedBox(height: 16),
                        ElevatedButton(
                          onPressed: () => ref.read(feedProvider.notifier).loadFeed(refresh: true),
                          child: const Text('重试'),
                        ),
                      ],
                    ),
                  )
                : feedState.tweets.isEmpty
                    ? const Center(child: Text('暂无帖子', style: TextStyle(fontSize: 16, color: AppColors.text2)))
                    : ListView.builder(
                        itemCount: feedState.tweets.length + (feedState.hasMore ? 1 : 0),
                        itemBuilder: (context, index) {
                          if (index == feedState.tweets.length) {
                            if (!feedState.isLoading) {
                              Future.microtask(() => ref.read(feedProvider.notifier).loadFeed());
                            }
                            return const Padding(
                              padding: EdgeInsets.all(24),
                              child: Center(
                                child: CircularProgressIndicator(color: AppColors.accent),
                              ),
                            );
                          }
                          final tweetData = feedState.tweets[index];
                          return _TweetCard(
                            tweet: tweetData,
                            onLike: () => ref.read(feedProvider.notifier).likeTweet(feedState.tweets[index].id),
                            onRetweet: () => ref.read(feedProvider.notifier).retweetTweet(feedState.tweets[index].id),
                            onBookmark: () => ref.read(feedProvider.notifier).toggleBookmark(feedState.tweets[index].id),
                          );
                        },
                      ),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          final user = ref.read(currentUserProvider);
          if (user != null) {
            context.push('/compose');
          } else {
            context.push('/login');
          }
        },
        backgroundColor: AppColors.accent,
        child: const Icon(Icons.add, color: AppColors.bg),
      ),
    );
  }
}

class _TabBar extends StatelessWidget {
  final String activeTab;
  final ValueChanged<String> onTabChanged;

  const _TabBar({required this.activeTab, required this.onTabChanged});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          _Tab(label: '为你推荐', isActive: activeTab == 'foryou', onTap: () => onTabChanged('foryou')),
          _Tab(label: '正在关注', isActive: activeTab == 'following', onTap: () => onTabChanged('following')),
        ],
      ),
    );
  }
}

class _Tab extends StatelessWidget {
  final String label;
  final bool isActive;
  final VoidCallback onTap;

  const _Tab({required this.label, required this.isActive, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 16),
          child: Center(
            child: Text(
              label,
              style: TextStyle(
                fontSize: 15,
                fontWeight: isActive ? FontWeight.w500 : FontWeight.w500,
                color: isActive ? AppColors.text : AppColors.text2,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Tweet 卡片
class _TweetCard extends StatelessWidget {
  final Tweet tweet;
  final VoidCallback onLike;
  final VoidCallback onRetweet;
  final VoidCallback onBookmark;

  const _TweetCard({
    required this.tweet,
    required this.onLike,
    required this.onRetweet,
    required this.onBookmark,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: AppColors.border, width: 0.5)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 头像
          YanAvatar(
            avatar: tweet.avatar,
            avatarBg: tweet.avatarBg,
            size: 40,
            fontSize: 16,
          ),
          const SizedBox(width: 12),
          // 内容
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // 名字 + 时间
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        tweet.name,
                        style: const TextStyle(
                          fontWeight: FontWeight.w500,
                          fontSize: 15,
                          color: AppColors.text,
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    if (tweet.verified)
                      const Padding(
                        padding: EdgeInsets.only(left: 2),
                        child: Icon(Icons.verified, size: 16, color: AppColors.accent),
                      ),
                    const SizedBox(width: 4),
                    Text(
                      '${tweet.handle} · ${formatTime(tweet.createdAt)}',
                      style: const TextStyle(fontSize: 15, color: AppColors.text2),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                // 正文
                InkWell(
                  onTap: () => context.push('/tweet/${tweet.id}'),
                  child: Text(
                    tweet.text,
                    style: const TextStyle(fontSize: 15, height: 1.5, color: AppColors.text),
                  ),
                ),
                // 图片
                if (tweet.media != null && tweet.media!.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: CachedNetworkImage(
                      imageUrl: tweet.media!.first.url ?? '',
                      width: double.infinity,
                      fit: BoxFit.cover,
                      placeholder: (_, __) => Container(
                        height: 150,
                        color: AppColors.bg2,
                        child: const Center(child: CircularProgressIndicator(color: AppColors.accent, strokeWidth: 2)),
                      ),
                      errorWidget: (_, __, ___) => Container(
                        height: 150,
                        decoration: BoxDecoration(color: AppColors.bg2, borderRadius: BorderRadius.circular(12)),
                        child: const Center(child: Icon(Icons.image, color: AppColors.text2, size: 40)),
                      ),
                    ),
                  ),
                ],
                // 互动栏
                const SizedBox(height: 12),
                Row(
                  children: [
                    _ActionItem(
                      icon: Icons.chat_bubble_outline,
                      count: tweet.replies,
                      onTap: () => context.push('/tweet/${tweet.id}'),
                      activeIcon: Icons.chat_bubble,
                      isActive: false,
                      activeColor: AppColors.text2,
                    ),
                    const SizedBox(width: 4),
                    _ActionItem(
                      icon: Icons.repeat,
                      count: tweet.retweets,
                      onTap: onRetweet,
                      activeIcon: Icons.repeat,
                      isActive: tweet.retweeted,
                      activeColor: AppColors.green,
                    ),
                    const SizedBox(width: 4),
                    _ActionItem(
                      icon: Icons.favorite_border,
                      count: tweet.likes,
                      onTap: onLike,
                      activeIcon: Icons.favorite,
                      isActive: tweet.liked,
                      activeColor: AppColors.pink,
                    ),
                    const SizedBox(width: 4),
                    _ActionItem(
                      icon: Icons.bar_chart,
                      count: 0,
                      onTap: () {},
                      activeIcon: Icons.bar_chart,
                      isActive: false,
                      activeColor: AppColors.text2,
                    ),
                    const SizedBox(width: 4),
                    _ActionItem(
                      icon: Icons.bookmark_border,
                      count: 0,
                      onTap: onBookmark,
                      activeIcon: Icons.bookmark,
                      isActive: tweet.bookmarked,
                      activeColor: AppColors.accent,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ActionItem extends StatelessWidget {
  final IconData icon;
  final IconData activeIcon;
  final int count;
  final bool isActive;
  final Color activeColor;
  final VoidCallback onTap;

  const _ActionItem({
    required this.icon,
    required this.activeIcon,
    required this.count,
    required this.isActive,
    required this.activeColor,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppConstants.borderRadiusPill),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 6),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                isActive ? activeIcon : icon,
                size: 18,
                color: isActive ? activeColor : AppColors.text2,
              ),
              if (count > 0) ...[
                const SizedBox(width: 4),
                Text(
                  formatCount(count),
                  style: TextStyle(
                    fontSize: 13,
                    color: isActive ? activeColor : AppColors.text2,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}