// sw.js - 自毁式 Service Worker
// 旧版 SW 会加载这个文件，执行后自动清除缓存并注销
self.addEventListener('install', function(e) {
  self.skipWaiting();
});

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(names) {
      return Promise.all(
        names.map(function(name) { return caches.delete(name); })
      );
    }).then(function() {
      return self.registration.unregister();
    })
  );
});

self.addEventListener('fetch', function(e) {
  if (e.request.url.startsWith('chrome-extension://')) return;
  return;
});
