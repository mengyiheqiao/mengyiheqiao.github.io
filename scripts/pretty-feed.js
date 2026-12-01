'use strict';

hexo.extend.filter.register('after_generate', async function injectAtomStylesheet() {
  const route = this.route;
  const feedPath = (this.config.feed && this.config.feed.path) || 'atom.xml';
  const stream = route.get(feedPath);
  if (!stream) return;

  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const xml = Buffer.concat(chunks).toString('utf8');
  if (xml.includes('xml-stylesheet')) return;

  const root = (this.config.root || '/').replace(/\/?$/, '/');
  const pi = `<?xml-stylesheet type="text/xsl" href="${root}atom.xsl"?>`;
  const updated = xml.startsWith('<?xml')
    ? xml.replace(/^(<\?xml[^?]*\?>)/, `$1\n${pi}`)
    : `${pi}\n${xml}`;
  route.set(feedPath, updated);
});
