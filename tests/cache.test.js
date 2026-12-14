const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

test("缓存覆盖首屏资源，离线导航保留参数，不接管其他路径", async () => {
  const scope = "https://example.org/schedule/";
  const events = {};
  const files = new Set();
  let version;
  vm.runInNewContext(fs.readFileSync(require.resolve("../sw.js"), "utf8"), {
    URL, Request,
    self: { registration: { scope }, addEventListener: (name, fn) => events[name] = fn },
    caches: {
      async open(key) {
        version = key;
        return { addAll: requests => requests.forEach(r => files.add(r.url)) };
      },
      async match(url, options) {
        assert.equal(options.cacheName, version);
        return files.has(url) ? url : undefined;
      }
    }
  });
  await new Promise(resolve => events.install({ waitUntil: resolve }));
  function get(path, mode) {
    let response;
    events.fetch({ request: { method: "GET", mode, url: scope + path }, respondWith: r => response = r });
    return response;
  }
  assert.equal(await get("?w=6&d=1", "navigate"), scope + "index.html");
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  for (const [, path] of html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)) {
    assert.equal(await get(path), scope + path);
  }
  assert.equal(get("other/", "navigate"), undefined);
});
