<?xml version="1.0" encoding="utf-8"?>
<xsl:stylesheet version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:atom="http://www.w3.org/2005/Atom"
  exclude-result-prefixes="atom">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>

  <xsl:template match="/">
    <html lang="zh-CN">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title><xsl:value-of select="/atom:feed/atom:title"/> · RSS 订阅源</title>
        <style>
          :root {
            color-scheme: light dark;
            --bg: #eef4ff;
            --card: rgba(255, 255, 255, 0.92);
            --border: rgba(73, 177, 245, 0.22);
            --text: #1f2937;
            --muted: #64748b;
            --accent: #3b82f6;
            --pill-bg: rgba(73, 177, 245, 0.12);
          }
          @media (prefers-color-scheme: dark) {
            :root {
              --bg: #0f1724;
              --card: rgba(24, 32, 48, 0.92);
              --border: rgba(148, 163, 184, 0.18);
              --text: #e2e8f0;
              --muted: #94a3b8;
              --accent: #60a5fa;
              --pill-bg: rgba(96, 165, 250, 0.14);
            }
          }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 32px 16px 56px;
            background: var(--bg);
            color: var(--text);
            font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
            line-height: 1.75;
          }
          .wrap {
            max-width: 780px;
            margin: 0 auto;
            display: grid;
            gap: 18px;
          }
          .card {
            background: var(--card);
            border: 1px solid var(--border);
            border-radius: 18px;
            padding: 22px 24px;
            box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
          }
          .back {
            display: inline-block;
            color: var(--accent);
            text-decoration: none;
            font-size: 14px;
            margin-bottom: 10px;
          }
          .back:hover { text-decoration: underline; }
          h1 {
            margin: 0 0 8px;
            font-size: 24px;
          }
          .lead {
            margin: 0 0 14px;
            color: var(--muted);
            font-size: 14px;
          }
          .url-box {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 10px;
            padding: 12px 14px;
            border-radius: 12px;
            background: var(--pill-bg);
          }
          .url-code {
            flex: 1;
            min-width: 200px;
            font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
            font-size: 13px;
            word-break: break-all;
          }
          .copy-btn {
            border: 0;
            border-radius: 999px;
            padding: 8px 16px;
            background: var(--accent);
            color: #ffffff;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
          }
          .readers {
            margin: 12px 0 0;
            font-size: 13px;
            color: var(--muted);
          }
          .entry-list {
            display: grid;
            gap: 12px;
          }
          .entry {
            padding: 14px 16px;
            border-radius: 14px;
            border: 1px solid var(--border);
          }
          .entry-head {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            gap: 8px;
            align-items: baseline;
          }
          .entry-title {
            color: var(--text);
            font-weight: 600;
            font-size: 16px;
            text-decoration: none;
          }
          .entry-title:hover { color: var(--accent); }
          .entry-date {
            font-size: 12px;
            color: var(--muted);
          }
          .entry-summary {
            margin: 8px 0 0;
            font-size: 14px;
            color: var(--muted);
          }
        </style>
      </head>
      <body>
        <div class="wrap">
          <section class="card">
            <a class="back" href="/">← 返回博客主页</a>
            <h1><xsl:value-of select="/atom:feed/atom:title"/> · RSS / Atom 订阅源</h1>
            <p class="lead">
              这是 <strong>jiayu</strong> 的 RSS/Atom 订阅源。它不是普通网页，而是给 RSS 阅读器软件订阅更新用的标准数据流。把下方地址复制到你的阅读器里，就能第一时间收到新文章更新。
            </p>
            <div class="url-box">
              <span class="url-code" id="feed-url">https://jiayulee.com/atom.xml</span>
              <button class="copy-btn" type="button" id="copy-btn">复制订阅地址</button>
            </div>
            <p class="readers">
              常见阅读器推荐：Folo / Follow、NetNewsWire（Mac/iOS）、Inoreader、Feedly、Reeder。
            </p>
          </section>

          <section class="card">
            <h2 style="margin: 0 0 14px; font-size: 17px;">最近更新的文章</h2>
            <div class="entry-list">
              <xsl:for-each select="/atom:feed/atom:entry">
                <article class="entry">
                  <div class="entry-head">
                    <a class="entry-title">
                      <xsl:attribute name="href">
                        <xsl:value-of select="atom:link/@href"/>
                      </xsl:attribute>
                      <xsl:value-of select="atom:title"/>
                    </a>
                    <span class="entry-date">
                      <xsl:choose>
                        <xsl:when test="atom:published">
                          <xsl:value-of select="substring(atom:published, 1, 10)"/>
                        </xsl:when>
                        <xsl:otherwise>
                          <xsl:value-of select="substring(atom:updated, 1, 10)"/>
                        </xsl:otherwise>
                      </xsl:choose>
                    </span>
                  </div>
                  <xsl:if test="atom:summary and string-length(normalize-space(atom:summary)) &gt; 0">
                    <p class="entry-summary">
                      <xsl:value-of select="atom:summary"/>
                    </p>
                  </xsl:if>
                </article>
              </xsl:for-each>
            </div>
          </section>
        </div>
        <script>
          (function () {
            var btn = document.getElementById('copy-btn');
            var urlEl = document.getElementById('feed-url');
            if (!btn || !urlEl) return;
            btn.addEventListener('click', function () {
              var text = urlEl.textContent;
              if (navigator.clipboard &amp;&amp; navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(function () {
                  btn.textContent = '已复制 ✓';
                  setTimeout(function () { btn.textContent = '复制订阅地址'; }, 1800);
                });
              }
            });
          })();
        </script>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
