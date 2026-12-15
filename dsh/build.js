import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const images = {};
for (const mood of ['normal', 'happy', 'sleepy', 'surprised', 'thinking']) {
  const data = readFileSync('../media/whale/' + mood + '.webp', 'base64');
  images[mood] = 'data:image/webp;base64,' + data;
}
mkdirSync('lib', { recursive: true });
copyFileSync('../media/logo-256.png', 'icon.png');
writeFileSync('lib/client.js', readFileSync('client.js', 'utf8').replace('__WHALES__', JSON.stringify(images)));
