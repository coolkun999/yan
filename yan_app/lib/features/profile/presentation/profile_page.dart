import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/yan_widgets.dart';
import '../../../core/network/api_client.dart';
import '../../auth/domain/user.dart';
import '../../auth/presentation/auth_provider.dart';
import '../../feed/domain/tweet.dart';
import '../../feed/presentation/feed_provider.dart';

class ProfileState {
  final User? user;
  final List<Tweet> posts;
  final bool isLoading;
  final bool isFollowing;

  const ProfileState({this.user, this.posts = const [], this.isLoading = false, this.isFollowing = false});

  ProfileState copyWith({User? user, List<Tweet>? posts, bool? isLoading, bool? isFollowing}) {
    return ProfileState(
      user: user ?? this.user,
      posts: posts ?? this.posts,
      isLoading: isLoading ?? this.isLoading,
      isFollowing: isFollowing ?? this.isFollowing,
    );
  }
}

class ProfileNotifier extends StateNotifier<ProfileState> {
  final _api = ApiClient.instance;
  ProfileNotifier() : super(const ProfileState());

  Future<void> loadProfile(String handle) async {
    state = state.copyWith(isLoading: true);
    try {
      final data = await _api.getUser(handle);
      final user = User.fromServerJson(data);
      state = state.copyWith(user: user, isLoading: false, isFollowing: data['isFollowing'] == true);
    } catch (_) {
      state = state.copyWith(isLoading: false);
    }
  }

  Future<void> loadPosts(String handle) async {
    try {
      final data = await _api.getUserPosts(handle);
      final postsList = (data['posts'] as List?) ?? [];
      final posts = postsList.map((p) {
        final map = p as Map<String, dynamic>;
        final createdAtStr = map['created_at'] as String? ?? '';
        DateTime createdAt;
        try { createdAt = DateTime.parse(createdAtStr + 'Z').toLocal(); } catch (_) { createdAt = DateTime.now(); }
        final name = map['name'] as String? ?? '';
        final h = map['handle'] as String? ?? '';
        return Tweet(
          id: '${map['id']}',
          userId: '${map['user_id'] ?? ''}',
          name: name,
          handle: h.startsWith('@') ? h : '@$h',
          verified: (map['verified'] ?? 0) == 1,
          text: map['content'] as String? ?? '',
          createdAt: createdAt,
          avatar: name.isNotEmpty ? name.substring(0, 1) : '?',
          avatarBg: map['avatar_bg'] as String? ?? 'linear-gradient(135deg,#667eea,#764ba2)',
          likes: map['likes_count'] as int? ?? 0,
          retweets: map['retweets_count'] as int? ?? 0,
          replies: map['replies_count'] as int? ?? 0,
          views: '${map['views_count'] ?? 0}',
          liked: map['liked'] == true,
        );
      }).toList();
      state = state.copyWith(posts: posts);
    } catch (_) {}
  }

  Future<void> toggleFollow(String handle) async {
    try {
      final data = await _api.followUser(handle);
      final following = data['following'] == true;
      final user = state.user;
      if (user != null) {
        state = state.copyWith(
          isFollowing: following,
          user: user.copyWith(followers: following ? user.followers + 1 : user.followers - 1),
        );
      }
    } catch (_) {}
  }
}

final profileProvider = StateNotifierProvider.autoDispose<ProfileNotifier, ProfileState>((ref) {
  return ProfileNotifier();
});

class ProfilePage extends ConsumerStatefulWidget {
  final String? handle;
  const ProfilePage({super.key, this.handle});

  @override
  ConsumerState<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends ConsumerState<ProfilePage> {
  @override
  void initState() {
    super.initState();
    Future.microtask(_loadData);
  }

  void _loadData() {
    final currentUser = ref.read(currentUserProvider);
    final isOwnProfile = widget.handle == null || widget.handle == currentUser?.handle;
    if (!isOwnProfile && widget.handle != null) {
      ref.read(profileProvider.notifier).loadProfile(widget.handle!);
      ref.read(profileProvider.notifier).loadPosts(widget.handle!);
    } else if (isOwnProfile && currentUser != null) {
      ref.read(profileProvider.notifier).loadPosts(currentUser.handle);
    }
  }

  @override
  Widget build(BuildContext context) {
    final currentUser = ref.watch(currentUserProvider);
    final isOwnProfile = widget.handle == null || widget.handle == currentUser?.handle;
    final profileState = ref.watch(profileProvider);

    final User? user;
    if (isOwnProfile) {
      user = currentUser;
    } else {
      user = profileState.user;
    }

    if (user == null && !isOwnProfile && profileState.isLoading) {
      return Scaffold(
        backgroundColor: AppColors.bg,
        appBar: AppBar(backgroundColor: AppColors.bg),
        body: const Center(child: CircularProgressIndicator(color: AppColors.accent)),
      );
    }

    if (user == null) {
      return Scaffold(
        backgroundColor: AppColors.bg,
        appBar: AppBar(backgroundColor: AppColors.bg),
        body: const Center(child: Text('请先登录', style: TextStyle(color: AppColors.text2, fontSize: 16))),
      );
    }

    final tweets = isOwnProfile ? ref.watch(feedProvider).tweets : profileState.posts;

    return Scaffold(
      backgroundColor: AppColors.bg,
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            backgroundColor: AppColors.bg,
            expandedHeight: 230,
            pinned: true,
            leading: IconButton(
              icon: const Icon(Icons.arrow_back, color: AppColors.text),
              onPressed: () => Navigator.pop(context),
            ),
            actions: [
              if (isOwnProfile)
                IconButton(
                  icon: const Icon(Icons.settings_outlined, color: AppColors.text),
                  onPressed: () => context.push('/settings'),
                ),
            ],
            flexibleSpace: FlexibleSpaceBar(
              background: Column(
                children: [
                  Container(
                    height: 120,
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        colors: [Color(0xFF1D9BF0), Color(0xFFF5576C), Color(0xFFA855F7)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        GestureDetector(
                          onTap: isOwnProfile ? () => context.push('/edit-profile') : null,
                          child: Container(
                            decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: AppColors.bg, width: 4)),
                            child: YanAvatar(
                              avatar: user.avatarUrl ?? (user.name.isNotEmpty ? user.name.substring(0, 1) : '?'),
                              avatarBg: user.avatarBg,
                              size: 72,
                              fontSize: 28,
                            ),
                          ),
                        ),
                        const Spacer(),
                        if (isOwnProfile)
                          OutlinedButton(
                            onPressed: () => context.push('/edit-profile'),
                            style: OutlinedButton.styleFrom(
                              foregroundColor: AppColors.text,
                              side: const BorderSide(color: AppColors.border),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(9999)),
                              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                            ),
                            child: const Text('编辑资料', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
                          )
                        else
                          ElevatedButton(
                            onPressed: () => ref.read(profileProvider.notifier).toggleFollow(user!.handle),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: profileState.isFollowing ? AppColors.bg : AppColors.text,
                              foregroundColor: profileState.isFollowing ? AppColors.text : AppColors.bg,
                              side: profileState.isFollowing ? const BorderSide(color: AppColors.border) : null,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(9999)),
                              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                            ),
                            child: Text(profileState.isFollowing ? '正在关注' : '关注', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text(user.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600, color: AppColors.text)),
                      if (user.verified) const Padding(padding: EdgeInsets.only(left: 4), child: Icon(Icons.verified, size: 20, color: AppColors.accent)),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(user.handle, style: const TextStyle(fontSize: 15, color: AppColors.text2)),
                  if (user.bio.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    Text(user.bio, style: const TextStyle(fontSize: 15, color: AppColors.text, height: 1.4)),
                  ],
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      if (user.location.isNotEmpty) ...[
                        const Icon(Icons.location_on_outlined, size: 16, color: AppColors.text2),
                        const SizedBox(width: 4),
                        Text(user.location, style: const TextStyle(fontSize: 14, color: AppColors.text2)),
                        const SizedBox(width: 16),
                      ],
                      const Icon(Icons.calendar_today_outlined, size: 16, color: AppColors.text2),
                      const SizedBox(width: 4),
                      Text('${user.createdAt.year}年${user.createdAt.month}月加入', style: const TextStyle(fontSize: 14, color: AppColors.text2)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Text('${user.following}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.text)),
                      const SizedBox(width: 4),
                      const Text('关注', style: TextStyle(fontSize: 14, color: AppColors.text2)),
                      const SizedBox(width: 20),
                      Text('${user.followers}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.text)),
                      const SizedBox(width: 4),
                      const Text('粉丝', style: TextStyle(fontSize: 14, color: AppColors.text2)),
                    ],
                  ),
                ],
              ),
            ),
          ),
          if (tweets.isEmpty)
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.all(40),
                child: Center(child: Text('还没有发布帖子', style: TextStyle(color: AppColors.text2, fontSize: 15))),
              ),
            )
          else
            SliverList(
              delegate: SliverChildBuilderDelegate(
                (context, index) {
                  final tweet = tweets[index];
                  return Container(
                    padding: const EdgeInsets.all(12),
                    decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.border, width: 0.5))),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        YanAvatar(avatar: tweet.avatar, avatarBg: tweet.avatarBg, size: 40, fontSize: 16),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Text(tweet.name, style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 15, color: AppColors.text)),
                                  if (tweet.verified) const Padding(padding: EdgeInsets.only(left: 2), child: Icon(Icons.verified, size: 16, color: AppColors.accent)),
                                  Text(' ${tweet.handle} · ${formatTime(tweet.createdAt)}', style: const TextStyle(fontSize: 15, color: AppColors.text2)),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Text(tweet.text, style: const TextStyle(fontSize: 15, height: 1.5, color: AppColors.text)),
                              const SizedBox(height: 10),
                              Row(
                                children: [
                                  _count(Icons.chat_bubble_outline, tweet.replies),
                                  _count(Icons.repeat, tweet.retweets, color: tweet.retweeted ? AppColors.green : null),
                                  _count(tweet.liked ? Icons.favorite : Icons.favorite_border, tweet.likes, color: tweet.liked ? AppColors.pink : null),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                },
                childCount: tweets.length,
              ),
            ),
        ],
      ),
    );
  }

  Widget _count(IconData icon, int count, {Color? color}) {
    return Padding(
      padding: const EdgeInsets.only(right: 24),
      child: Row(
        children: [
          Icon(icon, size: 16, color: color ?? AppColors.text2),
          if (count > 0) ...[
            const SizedBox(width: 4),
            Text('$count', style: TextStyle(fontSize: 13, color: color ?? AppColors.text2)),
          ],
        ],
      ),
    );
  }
}
