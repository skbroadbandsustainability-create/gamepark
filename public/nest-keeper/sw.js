// 오프라인 실행용 서비스 워커
// 인터넷이 되면 항상 최신 파일을 받고(네트워크 우선), 안 되면 저장해 둔 파일로 실행한다.
var CACHE = 'nestkeeper-v3';
var FILES = [
  './', './index.html', './manifest.webmanifest',
  './libs/three.min.js',
  './js/data.js', './js/moves.js', './js/battle.js', './js/save.js', './js/sprites.js', './js/models.js', './js/world.js',
  './js/view.js', './js/input.js', './js/ui.js', './js/main.js',
  './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('nestkeeper-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // 글꼴 등 외부 파일은 그대로
  e.respondWith(
    fetch(e.request).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('./index.html'); });
    })
  );
});
