---
title: 造物
date: 2026-12-01 16:00:00
updated: 2026-12-01 16:00:00
comments: false
aside: false
top_img: false
---

<style>
.projects-page {
  max-width: 980px;
  margin: 0 auto;
  padding: 28px 20px 60px;
}

.projects-page h1::before,
.projects-page h2::before {
  display: none !important;
}

.projects-page h1,
.projects-page h2 {
  padding-left: 0 !important;
  border-bottom: none !important;
}

.projects-hero {
  margin-bottom: 28px;
  text-align: center;
}

.projects-kicker {
  margin: 0 0 10px;
  color: var(--font-color-secondary);
  font-size: 0.82rem;
  letter-spacing: 0.28em;
  text-transform: uppercase;
}

.projects-title {
  margin: 0 0 12px;
  font-size: clamp(2.2rem, 4vw, 3.2rem);
  letter-spacing: 0.04em;
}

.projects-subtitle {
  max-width: 680px;
  margin: 0 auto;
  color: var(--font-color-secondary);
  font-size: 1rem;
  line-height: 1.9;
}

.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  gap: 18px;
}

.project-card {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 24px 22px 20px;
  border-radius: 22px;
  border: 1px solid rgba(20, 24, 31, 0.08);
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 16px 34px rgba(16, 24, 40, 0.08);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.project-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 20px 40px rgba(16, 24, 40, 0.12);
}

[data-theme="dark"] .project-card {
  border-color: rgba(255, 255, 255, 0.08);
  background: rgba(24, 31, 42, 0.9);
  box-shadow: 0 16px 34px rgba(0, 0, 0, 0.24);
}

.project-card::before {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 4px;
  border-radius: 22px 22px 0 0;
  background: var(--proj-accent, #49b1f5);
}

.project-card[data-tone="game"] {
  --proj-accent: #d9534f;
}

.project-card[data-tone="tool"] {
  --proj-accent: #ec8f5e;
}

.project-card[data-tone="shader"] {
  --proj-accent: #5b8def;
}

.project-card[data-tone="site"] {
  --proj-accent: #4db89c;
}

.project-card[data-tone="ai"] {
  --proj-accent: #5b6cf9;
}

.project-card[data-tone="warm"] {
  --proj-accent: #e8a58e;
}

.project-card[data-tone="sea"] {
  --proj-accent: #3eb8be;
}

.project-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.project-badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  background: rgba(73, 177, 245, 0.12);
  color: var(--font-color);
}

.projects-page .project-card h2 {
  margin: 0 0 10px !important;
  padding-bottom: 0 !important;
  font-size: 1.24rem;
  letter-spacing: 0.02em;
}

.project-desc {
  margin: 0 0 18px;
  color: var(--font-color-secondary);
  line-height: 1.85;
  font-size: 0.96rem;
}

.project-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.project-actions a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 9px 16px;
  border-radius: 999px;
  background: rgba(73, 177, 245, 0.12);
  color: var(--font-color);
  font-size: 0.9rem;
  font-weight: 500;
  text-decoration: none;
  transition: transform 0.2s ease, background 0.2s ease;
}

.project-actions a:hover {
  transform: translateY(-1px);
  background: rgba(73, 177, 245, 0.22);
}

.projects-footer {
  margin: 28px 0 0;
  text-align: center;
  color: var(--font-color-secondary);
  line-height: 1.9;
}
</style>

<div class="projects-page">
<header class="projects-hero">
<p class="projects-kicker">Playground &amp; Works</p>
<h1 class="projects-title">造物</h1>
<p class="projects-subtitle">文章之外，顺手做过的小游戏、工具和网页实验，收在这里留个档。</p>
</header>
<section class="projects-grid">
<article class="project-card" data-tone="warm">
<div>
<div class="project-meta"><span class="project-badge">邻站 · 沈知岚</span></div>
<h2>十一的窗台</h2>
<p class="project-desc">奶白窗台与一只占着位置不让的黑猫十一。记做饭、拉巴赫前八小节，和路过看到的小事。</p>
</div>
<div class="project-actions">
<a href="/zhilan/" target="_blank" rel="noopener">去窗台看看</a>
</div>
</article>
<article class="project-card" data-tone="sea">
<div>
<div class="project-meta"><span class="project-badge">生活手账 · 汐</span></div>
<h2>汐的海风手账</h2>
<p class="project-desc">打烊以后、天亮之前，汐在海边挑柠檬、给旧钢琴调音、画新牌草图的日常切片。</p>
</div>
<div class="project-actions">
<a href="/midnight-bar/diary/" target="_blank" rel="noopener">翻看海风手账</a>
<a href="/midnight-bar/" target="_blank" rel="noopener">推门进零时海吧</a>
</div>
</article>
<article class="project-card" data-tone="ai">
<div>
<div class="project-meta"><span class="project-badge">永久免费 · 无需登录 · 200T参数</span></div>
<h2>Claude Fable 4.9</h2>
<p class="project-desc">独家免费推理通道，不限次数、零幻觉、100% 人类级智能。直接点开就能白嫖，无需任何 API Key。</p>
</div>
<div class="project-actions">
<a href="/fable/" target="_blank" rel="noopener">立即免费白嫖</a>
</div>
</article>
<article class="project-card" data-tone="game">
<div>
<div class="project-meta"><span class="project-badge">可在线试玩 · Unity WebGL</span></div>
<h2>红色极光</h2>
<p class="project-desc">用 Unity 做的一个第一人称叙事短篇，也是游戏程序设计的期末作业。一段虚构的故事，献给将军，点开就能玩。</p>
</div>
<div class="project-actions">
<a href="/2026/11/20/%E7%BA%A2%E8%89%B2%E6%9E%81%E5%85%89/">进入文章试玩</a>
<a href="/red-aurora/" target="_blank" rel="noopener">全屏独立游玩</a>
</div>
</article>
<article class="project-card" data-tone="tool">
<div>
<div class="project-meta"><span class="project-badge">开源软件 · MIT</span></div>
<h2>百宝匣</h2>
<p class="project-desc">把常用工具、踩坑笔记和加密「末影箱」装进一个 Windows 小箱子，换台电脑也能安全带走自己的工具和资料。</p>
</div>
<div class="project-actions">
<a href="/2026/10/29/%E7%99%BE%E5%AE%9D%E5%8C%A3/">看详细介绍</a>
<a href="https://github.com/mengyiheqiao/baibaoxia" target="_blank" rel="noopener">GitHub 仓库</a>
</div>
</article>
<article class="project-card" data-tone="shader">
<div>
<div class="project-meta"><span class="project-badge">WebGL2 着色器 · 彩蛋</span></div>
<h2>道生万物</h2>
<p class="project-desc">全部由代码实时计算的旋涡星系启动动画：26 万颗微粒聚散成字，无任何外部图片素材，点击下方随时可以再看一遍。</p>
</div>
<div class="project-actions">
<a href="/?splash" target="_blank" rel="noopener">重播星系彩蛋</a>
</div>
</article>
<article class="project-card" data-tone="site">
<div>
<div class="project-meta"><span class="project-badge">博客原生实验</span></div>
<h2>夜潮 · 光阴长河</h2>
<p class="project-desc">以「海平线就是琴键」打造的 WebGL2 自动演奏钢琴与本地 MIDI 演奏室，以及自动沉淀 Now 状态的时间长河。</p>
</div>
<div class="project-actions">
<a href="/music/" target="_blank" rel="noopener">进入夜潮</a>
<a href="/now/">看此刻与长河</a>
<a href="/shuoshuo/">去说说逛逛</a>
</div>
</article>
</section>
</div>
