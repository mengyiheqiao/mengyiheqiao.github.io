'use strict';

const path = require('node:path');
const serveStatic = require('serve-static');

hexo.extend.filter.register('server_middleware', function registerMusicRangeMiddleware(app) {
  const musicDir = path.join(this.source_dir, 'music');
  const root = (this.config.root || '/').replace(/\/?$/, '/');

  app.use(`${root}music`, serveStatic(musicDir, {
    acceptRanges: true,
    etag: true,
    lastModified: true
  }));
}, 1);
