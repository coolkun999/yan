/**
 * ===== 言 (Yan) 本地存储持久化层 =====
 * 只定义 LS 对象，初始化 IIFE 在 app.js 中执行
 * 依赖：DB（data/db.js）、COMMUNITIES_DATA、state（app.js）
 */

var LS = {
  KEY: 'yan_data_v2',
  save: function(){
    var safeTweets = this._buildSafeTweets();
    var tweetStates = this._buildTweetStates();
    var data = {
      _v: 2,
      tweetStates: tweetStates,
      bookmarks: DB.bookmarks,
      replies: DB.replies,
      following: DB.following,
      followers: DB.followers,
      notifications: (DB.notifications || []).slice(0, 30),
      messages: this._buildSafeMessages(),
      mutedUsers: DB.mutedUsers,
      blockedUsers: DB.blockedUsers,
      communities: (COMMUNITIES_DATA || []).map(function(c){return {id:c.id, joined:c.joined}}),
      adsData: ADS_DATA,
      spacesData: SPACES_DATA,
      userTweets: safeTweets,
      searchHistory: (state.searchHistory || []).slice(0, 10)
    };
    try {
      localStorage.setItem('yan_utweets_bak', JSON.stringify(safeTweets));
    } catch(e) {}
    this._saveWithFallbacks(data, safeTweets, tweetStates);
  },
  _buildSafeTweets: function(){
    return DB.tweets.filter(function(t){return t.id > 1e10}).map(function(t){
      var copy = Object.assign({}, t);
      if(copy.media && copy.media.length > 0){
        copy.media = copy.media.map(function(m){
          if(m.url && m.url.indexOf('data:') === 0) return { _isLocalImg: true };
          return m;
        });
        copy._hadMedia = true;
      }
      return copy;
    });
  },
  _buildTweetStates: function(){
    return DB.tweets
      .filter(function(t){return t.liked || t.retweeted || t.bookmarked || t.pinned || t.retweets > 0 || t.likes > 0 || t.replies > 0 || (t.poll && t.poll.voted !== undefined && t.poll.voted !== null)})
      .map(function(t){
        return {
          id: t.id, liked: t.liked, retweeted: t.retweeted, bookmarked: t.bookmarked,
          retweets: t.retweets, likes: t.likes, replies: t.replies, pinned: t.pinned,
          poll: t.poll ? { voted: t.poll.voted, options: t.poll.options } : undefined
        };
      });
  },
  _buildSafeMessages: function(){
    return (DB.messages || []).map(function(m){
      var copy = Object.assign({}, m);
      if(copy.messages && copy.messages.length > 50) copy.messages = copy.messages.slice(-50);
      return copy;
    });
  },
  _saveWithFallbacks: function(data, safeTweets, tweetStates){
    try {
      var json = JSON.stringify(data);
      localStorage.setItem(LS.KEY, json);
    } catch(e) {
      LS._handleSaveError(e, safeTweets, tweetStates);
    }
  },
  _handleSaveError: function(e, safeTweets, tweetStates){
    console.error('[言] LS.save() 失败:', e.message);
    LS._tryMinimalSave(safeTweets, tweetStates);
  },
  _tryMinimalSave: function(safeTweets, tweetStates){
    try {
      var minimal = { _v:2, tweetStates: tweetStates, bookmarks: DB.bookmarks, userTweets: safeTweets };
      localStorage.setItem(LS.KEY, JSON.stringify(minimal));
    } catch(e2) {
      LS._tryUltraMinimalSave(safeTweets);
    }
  },
  _tryUltraMinimalSave: function(safeTweets){
    try {
      var ultraMin = {
        _v: 2,
        userTweets: safeTweets.map(function(t){
          return {
            id: t.id, name: t.name, handle: t.handle, verified: t.verified,
            text: t.text, time: t.time, createdAt: t.createdAt,
            avatar: t.avatar, avatarBg: t.avatarBg,
            likes: t.likes, retweets: t.retweets, replies: t.replies,
            views: t.views, liked: t.liked, bookmarked: t.bookmarked,
            location: t.location
          };
        })
      };
      localStorage.setItem(LS.KEY, JSON.stringify(ultraMin));
    } catch(e3) {
      console.error('[言] LS.save() 全部失败');
    }
  },
  load: function(){
    try{
      var raw = localStorage.getItem(LS.KEY);
      if(!raw) return null;
      var d = JSON.parse(raw);
      if(!d._v || d._v < 2) return null;
      return d;
    }catch(e){
      return null;
    }
  },
  clear: function(){ try{ localStorage.removeItem(LS.KEY); localStorage.removeItem('yan_data_v1'); localStorage.removeItem('yan_utweets_bak'); }catch(e){} }
};
