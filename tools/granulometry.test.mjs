import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const script = read('js/granulometry.js');
const translations = JSON.parse(script.match(/const texts = (.+);\n/)[1]);
const data = JSON.parse(script.match(/const data=(.+);\n/)[1]);

test('granulometry script parses and has both translations', () => {
  assert.doesNotThrow(() => new vm.Script(script));
  assert.deepEqual(Object.keys(translations.ru).sort(), Object.keys(translations.en).sort());
  assert.equal(translations.ru.chartTitle, 'Кривые гранулометрии');
  assert.equal(translations.en.chartTitle, 'Fragment size curves');
});

test('illustration data is ordered and has consistent quantiles', () => {
  for (const points of Object.values(data)) {
    assert.ok(points.length > 3);
    points.forEach(([x, y], i) => {
      assert.ok(x >= 0 && y >= 0 && y <= 100);
      if (i) assert.ok(x > points[i - 1][0] && y > points[i - 1][1]);
    });
  }
  function quantile(points, q) {
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1], [x1, y1] = points[i];
      if (q <= y1) return x0 + (x1 - x0) * (q - y0) / (y1 - y0);
    }
    return points.at(-1)[0];
  }
  assert.deepEqual([50, 80].map(q => [
    Math.round(quantile(data.before, q)), Math.round(quantile(data.after, q))
  ]), [[54, 38], [132, 88]]);
});

test('both language pages include one localized, accessible chart', () => {
  for (const [file, lang, prefix] of [
    ['index.html', 'ru', ''], ['packages.html', 'ru', ''],
    ['en/index.html', 'en', '../'], ['en/packages.html', 'en', '../']
  ]) {
    const html = read(file);
    const section = html.match(/<div class="bwg" data-bwg>[\s\S]*?<details class="bwg-method">[\s\S]*?<\/details>/)?.[0];
    assert.ok(section, file);
    assert.equal((html.match(/data-bwg(?:\s|>)/g) || []).length, 1, file);
    assert.ok(html.includes('href="' + prefix + 'css/granulometry.css?v69"'), file);
    assert.ok(html.includes('src="' + prefix + 'js/granulometry.js?v69"'), file);
    for (const asset of ['css/granulometry.css', 'js/granulometry.js']) {
      assert.ok(existsSync(path.join(root, asset)), asset);
    }
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    for (const m of section.matchAll(/\bid="(bwg-[^"]+)"/g)) {
      assert.equal(ids.filter(id => id === m[1]).length, 1, file + ' ' + m[1]);
    }
    for (const m of section.matchAll(/data-bwg-text="([^"]+)"/g)) {
      assert.ok(translations[lang][m[1]], file + ' ' + m[1]);
    }
    assert.ok(section.includes(translations[lang].chartTitle), file);
    assert.equal((section.match(/data-bwg-stage=/g) || []).length, 3, file);
    assert.equal((section.match(/data-bwg-layer=/g) || []).length, 4, file);
    assert.match(section, /<noscript>/);
    assert.match(section, /aria-labelledby="bwg-chart-title bwg-chart-desc"/);
  }
});
