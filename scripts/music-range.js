'use strict';

const path = require('node:path');
const serveStatic = require('serve-static');

hexo.extend.filter.register('server_middleware', function registerMusicRangeMiddleware(app) {
  const root = (this.config.root || '/').replace(/\/?$/, '/');
  const opts = {
    acceptRanges: true,
    etag: true,
    lastModified: true
  };

  app.use(`${root}music`, serveStatic(path.join(this.source_dir, 'music'), opts));
  app.use(`${root}bgm`, serveStatic(path.join(this.source_dir, 'bgm'), opts));
}, 1);
