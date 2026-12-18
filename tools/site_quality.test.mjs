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

test('home pages retain their original presentation', () => {
  for (const page of ['index.html', 'en/index.html']) {
    const html = read(page);
    assert.doesNotMatch(html, /class="company-profile"|data-cloud-motion-toggle/);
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

test('video overviews appear in the requested order and use local media', () => {
  for (const page of ['index.html', 'en/index.html']) {
    const html = read(page);
    const planning = html.indexOf('id="planning-feature-video"');
    const quarry = html.indexOf('id="quarry-overview-video"');
    const layers = html.indexOf('id="layer-video"');
    assert.ok(planning >= 0 && planning < quarry && quarry < layers, page);
    assert.doesNotMatch(html, /sslip\.io\/site-media\/mine-planning/);
  }
  for (const [name, count] of [['planning-ru-1080',13],['planning-ru-720',7],['quarry-ru-1080',7],['quarry-ru-720',4]]) {
    for (let i=0; i<count; i++) {
      const file = 'assets/streams/'+name+'/part-'+String(i).padStart(3,'0')+'.bin';
      assert.ok(existsSync(path.join(root,file)), file);
    }
  }
  assert.ok(existsSync(path.join(root,'assets/quarry-overview/quarry-ru.jpg')));
});

test('approved widescreen planning videos match the page language', () => {
  for (const [page, lang] of [
    ['index.html', 'ru'], ['projects.html', 'ru'],
    ['en/index.html', 'en'], ['en/projects.html', 'en']
  ]) {
    const html = read(page);
    const video = html.match(/<video id="planning-feature-video"[\s\S]*?<\/video>/)?.[0];
    assert.ok(video, page);
    for (const quality of [720, 1080]) {
      assert.ok(video.includes(`mine-planning-${lang}-adapted-${quality}.mp4`), page);
    }
    assert.doesNotMatch(html, /Video without audio|Видео без звука/, page);
  }
  const en = read('en/index.html').match(/<video id="quarry-overview-video"[\s\S]*?<\/video>/)?.[0];
  assert.ok(en?.includes('quarry-en-music-1080.mp4'));
  assert.ok(en?.includes('quarry-en-music-720.mp4'));
});

test('new video files include audio and progressive playback metadata', () => {
  const files = [
    ...['ru', 'en'].flatMap(lang => [720, 1080].map(q => `assets/planning/mine-planning-${lang}-adapted-${q}.mp4`)),
    ...[720, 1080].map(q => `assets/quarry-overview/quarry-en-music-${q}.mp4`)
  ];
  for (const file of files) {
    const bytes = readFileSync(path.join(root, file));
    assert.ok(bytes.includes(Buffer.from('vide')), file);
    assert.ok(bytes.includes(Buffer.from('soun')), file);
    assert.ok(bytes.indexOf('moov') > 0 && bytes.indexOf('moov') < bytes.indexOf('mdat'), file);
  }
});
