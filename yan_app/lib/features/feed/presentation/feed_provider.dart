import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../domain/tweet.dart';

class FeedState {
  final List<Tweet> tweets;
  final bool isLoading;
  final bool hasMore;
  final int page;
  final String tab;
  final String? error;
  final Map<String, List<Tweet>> replies;

  const FeedState({
    this.tweets = const [],
    this.isLoading = false,
    this.hasMore = true,
    this.page = 0,
    this.tab = 'foryou',
    this.error,
    this.replies = const {},
  });

  FeedState copyWith({
    List<Tweet>? tweets,
    bool? isLoading,
    bool? hasMore,
    int? page,
    String? tab,
    String? error,
    Map<String, List<Tweet>>? replies,
  }) {
    return FeedState(
      tweets: tweets ?? this.tweets,
      isLoading: isLoading ?? this.isLoading,
      hasMore: hasMore ?? this.hasMore,
      page: page ?? this.page,
      tab: tab ?? this.tab,
      error: error,
      replies: replies ?? this.replies,
    );
  }
}

Tweet _toTweet(Map<String, dynamic> p) {
  final createdAtStr = p['created_at'] as String? ?? '';
  DateTime createdAt;
  try { createdAt = DateTime.parse(createdAtStr + 'Z').toLocal(); } catch (_) { createdAt = DateTime.now(); }
  final handle = p['handle'] as String? ?? '';
  final name = p['name'] as String? ?? '';
  final avatarBg = p['avatar_bg'] as String? ?? 'linear-gradient(135deg,#667eea,#764ba2)';

  var avatarUrl = p['avatar_url'] as String? ?? '';
  if (avatarUrl.startsWith('/yan/uploads/')) {
    avatarUrl = 'https://www.kunshagj.com$avatarUrl';
  }

  List<TweetMedia>? mediaList;
  final mediaRaw = p['media'];
  if (mediaRaw != null && mediaRaw != '[]') {
    try {
      final List<dynamic> mediaData = mediaRaw is String ? jsonDecode(mediaRaw) : mediaRaw;
      mediaList = mediaData.map((m) {
        var url = m['url'] as String? ?? '';
        if (url.startsWith('/uploads/')) {
          url = 'https://www.kunshagj.com/yan$url';
        }
        return TweetMedia(url: url, bg: m['bg'] as String?, icon: m['icon'] as String?);
      }).toList();
    } catch (_) {}
  }

  return Tweet(
    id: '${p['id']}',
    userId: '${p['user_id'] ?? ''}',
    name: name,
    handle: handle.startsWith('@') ? handle : '@$handle',
    verified: (p['verified'] ?? 0) == 1,
    text: p['content'] as String? ?? '',
    createdAt: createdAt,
    avatar: avatarUrl.isNotEmpty ? avatarUrl : (name.isNotEmpty ? name.substring(0, 1) : '?'),
    avatarBg: avatarBg,
    likes: p['likes_count'] as int? ?? 0,
    retweets: p['retweets_count'] as int? ?? 0,
    replies: p['replies_count'] as int? ?? 0,
    views: '${p['views_count'] ?? 0}',
    liked: p['liked'] == true,
    retweeted: p['retweeted'] == true,
    bookmarked: p['bookmarked'] == true,
    media: mediaList,
  );
}

class FeedNotifier extends StateNotifier<FeedState> {
  final _api = ApiClient.instance;

  FeedNotifier() : super(const FeedState());

  Future<void> loadFeed({bool refresh = false}) async {
    if (state.isLoading) return;
    if (!refresh && !state.hasMore) return;

    state = state.copyWith(isLoading: true, error: null);

    try {
      final data = await _api.getPosts(page: refresh ? 0 : state.page, limit: 10);
      final postsList = data['posts'] as List? ?? [];
      final newTweets = postsList.map((p) => _toTweet(p as Map<String, dynamic>)).toList();

      state = state.copyWith(
        tweets: refresh ? newTweets : [...state.tweets, ...newTweets],
        isLoading: false,
        hasMore: data['hasMore'] == true,
        page: refresh ? 1 : state.page + 1,
      );
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<void> switchTab(String tab) async {
    if (state.tab == tab) return;
    state = state.copyWith(tab: tab, page: 0, tweets: [], hasMore: true);
    await loadFeed(refresh: true);
  }

  Future<void> likeTweet(String tweetId) async {
    final idx = state.tweets.indexWhere((t) => t.id == tweetId);
    if (idx == -1) return;

    final tweet = state.tweets[idx];
    final updated = tweet.copyWith(
      liked: !tweet.liked,
      likes: tweet.liked ? tweet.likes - 1 : tweet.likes + 1,
    );
    final newTweets = [...state.tweets];
    newTweets[idx] = updated;
    state = state.copyWith(tweets: newTweets);

    try { await _api.likePost(tweetId); } catch (_) {}
  }

  Future<void> retweetTweet(String tweetId) async {
    final idx = state.tweets.indexWhere((t) => t.id == tweetId);
    if (idx == -1) return;
    final tweet = state.tweets[idx];
    final updated = tweet.copyWith(
      retweeted: !tweet.retweeted,
      retweets: tweet.retweeted ? tweet.retweets - 1 : tweet.retweets + 1,
    );
    final newTweets = [...state.tweets];
    newTweets[idx] = updated;
    state = state.copyWith(tweets: newTweets);
  }

  Future<void> toggleBookmark(String tweetId) async {
    final idx = state.tweets.indexWhere((t) => t.id == tweetId);
    if (idx == -1) return;
    try { await _api.toggleBookmark(tweetId); } catch (_) {}
    final tweet = state.tweets[idx];
    final newTweets = [...state.tweets];
    newTweets[idx] = tweet.copyWith(bookmarked: !tweet.bookmarked);
    state = state.copyWith(tweets: newTweets);
  }

  Future<void> addTweet(String content, {List<String>? imagePaths, String? location}) async {
    try {
      Map<String, dynamic> data;
      if (imagePaths != null && imagePaths.isNotEmpty) {
        data = await _api.createPostWithMedia(content, imagePaths, location: location);
      } else {
        data = await _api.createPost(content, location: location);
      }
      final tweet = _toTweet(data);
      state = state.copyWith(tweets: [tweet, ...state.tweets]);
      await loadFeed(refresh: true);
    } catch (_) {}
  }

  Future<void> addReply(String tweetId, String content) async {
    try {
      final data = await _api.replyToPost(tweetId, content);
      final createdAtStr = data['created_at'] as String? ?? '';
      DateTime createdAt;
      try { createdAt = DateTime.parse(createdAtStr + 'Z').toLocal(); } catch (_) { createdAt = DateTime.now(); }
      final handle = data['handle'] as String? ?? '';
      final name = data['name'] as String? ?? '';
      final reply = Tweet(
        id: '${data['id']}',
        userId: '${data['user_id'] ?? ''}',
        name: name,
        handle: handle.startsWith('@') ? handle : '@$handle',
        verified: (data['verified'] ?? 0) == 1,
        text: data['content'] as String? ?? '',
        createdAt: createdAt,
        avatar: name.isNotEmpty ? name.substring(0, 1) : '?',
        avatarBg: data['avatar_bg'] as String? ?? 'linear-gradient(135deg,#667eea,#764ba2)',
        likes: 0, retweets: 0, replies: 0, views: '0',
      );

      final existingReplies = state.replies[tweetId] ?? [];
      final updatedReplies = {...state.replies};
      updatedReplies[tweetId] = [reply, ...existingReplies];

      final tweetIdx = state.tweets.indexWhere((t) => t.id == tweetId);
      List<Tweet> updatedTweets = [...state.tweets];
      if (tweetIdx != -1) {
        final tweet = state.tweets[tweetIdx];
        updatedTweets[tweetIdx] = tweet.copyWith(replies: tweet.replies + 1);
      }
      state = state.copyWith(tweets: updatedTweets, replies: updatedReplies);
    } catch (_) {}
  }

  Future<void> loadReplies(String tweetId) async {
    try {
      final data = await _api.getPost(tweetId);
      final repliesList = (data['replies'] as List?) ?? [];
      final replies = repliesList.map((r) {
        final map = r as Map<String, dynamic>;
        final createdAtStr = map['created_at'] as String? ?? '';
        DateTime createdAt;
        try { createdAt = DateTime.parse(createdAtStr + 'Z').toLocal(); } catch (_) { createdAt = DateTime.now(); }
        final handle = map['handle'] as String? ?? '';
        final name = map['name'] as String? ?? '';
        return Tweet(
          id: '${map['id']}',
          userId: '${map['user_id'] ?? ''}',
          name: name,
          handle: handle.startsWith('@') ? handle : '@$handle',
          verified: (map['verified'] ?? 0) == 1,
          text: map['content'] as String? ?? '',
          createdAt: createdAt,
          avatar: name.isNotEmpty ? name.substring(0, 1) : '?',
          avatarBg: map['avatar_bg'] as String? ?? 'linear-gradient(135deg,#667eea,#764ba2)',
          likes: map['likes_count'] as int? ?? 0,
          retweets: 0, replies: 0, views: '0',
        );
      }).toList();
      final updatedReplies = {...state.replies};
      updatedReplies[tweetId] = replies;
      state = state.copyWith(replies: updatedReplies);
    } catch (_) {}
  }
}

final feedProvider = StateNotifierProvider<FeedNotifier, FeedState>((ref) {
  return FeedNotifier();
});
