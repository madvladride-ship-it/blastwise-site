import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(path.join(root, p), 'utf8');
const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
function localFile(url) {
  const pathname = decodeURIComponent(new URL(url).pathname);
  return path.join(root, pathname, pathname.endsWith('/') ? 'index.html' : '');
}

test('all sitemap pages have a canonical URL, language links and a description', () => {
  assert.ok(urls.length > 10);
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls) {
    assert.ok(existsSync(localFile(url)), url);
    const html = readFileSync(localFile(url), 'utf8');
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`), url);
    assert.match(html, /<meta name="description" content="[^"]+"/, url);
    for (const lang of ['ru', 'en', 'x-default']) {
      assert.ok(html.includes(`hreflang="${lang}"`), `${url} ${lang}`);
    }
    assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, url);
    for (const block of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
      assert.doesNotThrow(() => JSON.parse(block[1]), url);
    }
  }
});

test('home pages identify the company, its logo and services', () => {
  for (const page of ['index.html', 'en/index.html']) {
    const html = read(page);
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const org = schema['@graph'].find(item => item['@type'] === 'Organization');
    assert.equal(org.name, 'BlastWise');
    assert.ok(existsSync(localFile(org.logo)));
    assert.ok(schema['@graph'].some(item => item['@type'] === 'Service'));
    assert.match(html, /data-cloud-motion-toggle/);
    assert.match(html, /hero-cloud-poster/);
  }
});

test('background videos and deferred posters resolve locally', () => {
  for (const url of urls) {
    const html = readFileSync(localFile(url), 'utf8');
    for (const m of html.matchAll(/data-poster="([^"]+)"/g)) {
      assert.ok(existsSync(localFile(new URL(m[1], url))), `${url}: ${m[1]}`);
    }
    for (const m of html.matchAll(/<source src="([^"]*(?:cloud-mobile-fast|hero-blast-1080-fast)\.mp4)"/g)) {
      assert.ok(existsSync(localFile(new URL(m[1], url))), `${url}: ${m[1]}`);
    }
  }
});
