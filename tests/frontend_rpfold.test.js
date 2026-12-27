// v1.3.1 Sekme ayarlarını gizle: oda düğmelerinin sağ ucundaki ok sekme ayarları panelini (rpanel) kapatıp açar,
// seçim bu tarayıcıda (localStorage lhd-rp-fold) hatırlanır (src/admin.js, src/admin.css).
// Çalıştır: node --test tests/frontend_rpfold.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const adm = fs.readFileSync(path.join(__dirname, '../src/admin.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '../src/admin.css'), 'utf8');
const lineWith = (re) => { const L = adm.split('\n').filter((x) => re.test(x)); assert.strictEqual(L.length, 1, String(re)); return L[0]; };
const method1 = (head) => { const a = adm.indexOf('\n  ' + head + '('); assert.ok(a >= 0, head); return 'function ' + adm.slice(a + 3 + head.length, adm.indexOf('\n', a + 1)); };

function store(init) {
  const m = Object.assign({}, init);
  return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } };
}

test('_rpFold yalnız lhd-rp-fold = "1" iken gizli der; localStorage yoksa açık kalır', () => {
  for (const [init, want] of [[{}, false], [{ 'lhd-rp-fold': '0' }, false], [{ 'lhd-rp-fold': '1' }, true]]) {
    const ctx = { localStorage: store(init) }; vm.createContext(ctx);
    vm.runInContext('this.f = ' + method1('_rpFold') + ';', ctx);
    assert.strictEqual(ctx.f(), want, JSON.stringify(init));
  }
  const ctx = { localStorage: { getItem() { throw new Error('engelli'); } } }; vm.createContext(ctx);
  vm.runInContext('this.f = ' + method1('_rpFold') + ';', ctx);
  assert.strictEqual(ctx.f(), false);
});

test('ok tıklanınca durum tersine döner ve panel yeniden çizilir', () => {
  const line = lineWith(/act === 'rpfold'/);
  const body = line.slice(line.indexOf('{') + 1, line.lastIndexOf('}'));
  const ls = store({});
  const ctx = { localStorage: ls, renders: 0 }; vm.createContext(ctx);
  vm.runInContext('this.self = { _rpFold: ' + method1('_rpFold') + ', _render() { renders++; } };' +
    'this.click = function () { ' + body + ' }.bind(this.self);', ctx);
  ctx.click(); assert.strictEqual(ls.m['lhd-rp-fold'], '1'); assert.strictEqual(ctx.renders, 1);
  ctx.click(); assert.strictEqual(ls.m['lhd-rp-fold'], '0'); assert.strictEqual(ctx.renders, 2);
});

test('panel gizliyken çizilmez, oda düğmeleri kalır; ok yalnız sekme varken çıkar ve yönü duruma göre değişir', () => {
  assert.ok(/const rpanel = linked \|\| rpF \? '' : phE \? rpanelPh : tab \?/.test(adm), 'tablet ve telefon paneli birlikte gizlenir');
  assert.ok(/const rpF = !!tab && !linked && this\._rpFold\(\);/.test(adm));
  const rooms = lineWith(/class="rb fold" data-a="rpfold"/);
  assert.ok(rooms.trim().startsWith("(tab && !linked ? '<div class=\"rb fold\""), 'sekme yoksa ok yok');
  assert.ok(/mdi:chevron-' \+ \(rpF \? 'down' : 'up'\)/.test(rooms));
  assert.ok(/t\(rpF \? 'rpOpen' : 'rpFold'\)/.test(rooms));
  assert.ok(!/data-tab/.test(rooms), 'ok sekme seçmez');
  assert.ok(/\(rpF \? ' fold' : ''\)/.test(lineWith(/const rooms = '<div class="rooms'/)));
});

test('metinler iki dilde, ok sağ uçta sabit ve gizliyken seçili sekme düğmesi kapalı köşeli', () => {
  assert.strictEqual((adm.match(/rpFold: '/g) || []).length, 2);
  assert.strictEqual((adm.match(/rpOpen: '/g) || []).length, 2);
  assert.ok(/rpFold: 'Sekme ayarlarını gizle', rpOpen: 'Sekme ayarlarını göster'/.test(adm));
  assert.ok(/rpFold: 'Hide tab settings', rpOpen: 'Show tab settings'/.test(adm));
  assert.ok(/\.rb\.fold \{[^}]*margin-left: auto;[^}]*position: sticky;[^}]*right: 0;/.test(css));
  assert.ok(/\.rooms\.fold \.rb\.on \{[^}]*border-radius: var\(--r2\);/.test(css));
});
