import { clamp } from '../../util/easing.js';

/**
 * Compute polar star positions for ending constellation and export 1080x1350 PNG.
 */
export function computeStarmapNodes(song, vw, vh) {
  if (!song || !song.analysis.melody.length) return [];
  const dur = Math.max(1, song.duration);
  const minSide = Math.min(vw, vh);
  const cx = 0.5;
  const cy = 0.30; // centered in upper sky
  const nodes = [];

  for (const idx of song.analysis.melody) {
    const n = song.notes[idx];
    const theta = (n.t / dur) * Math.PI * 2 - Math.PI / 2;
    const r = (0.12 + 0.28 * clamp((n.midi - 60) / 48, 0, 1)) * minSide;
    const x = cx + (Math.cos(theta) * r) / vw;
    const y = cy + (Math.sin(theta) * r) / vh;
    nodes.push({
      x,
      y,
      tNorm: n.t / dur,
      rad: 1 + 2 * n.vel
    });
  }
  return nodes;
}

export function exportStarmapPNG(song) {
  if (!song) return;
  const w = 1080;
  const h = 1350;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return;

  // Deep night background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#060911');
  grad.addColorStop(0.65, '#0E1726');
  grad.addColorStop(1, '#04070C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizon line
  ctx.strokeStyle = 'rgba(237, 230, 214, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.lineTo(w, h * 0.72);
  ctx.stroke();

  const dur = Math.max(1, song.duration);
  const cx = w * 0.5;
  const cy = h * 0.42;
  const pts = song.analysis.melody.map(idx => {
    const n = song.notes[idx];
    const theta = (n.t / dur) * Math.PI * 2 - Math.PI / 2;
    const r = (0.12 + 0.28 * clamp((n.midi - 60) / 48, 0, 1)) * w;
    return {
      x: cx + Math.cos(theta) * r,
      y: cy + Math.sin(theta) * r,
      rad: (1 + 2 * n.vel) * 1.4
    };
  });

  // Lines
  ctx.strokeStyle = 'rgba(237, 230, 214, 0.18)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i < pts.length; i += 1) {
    ctx.beginPath();
    ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
    ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }

  // Stars
  for (const p of pts) {
    const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.rad * 3.2);
    rg.addColorStop(0, 'rgba(237, 230, 214, 0.95)');
    rg.addColorStop(0.4, 'rgba(237, 230, 214, 0.35)');
    rg.addColorStop(1, 'rgba(237, 230, 214, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.rad * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Caption footer
  const dateStr = new Date().toISOString().slice(0, 10);
  ctx.fillStyle = 'rgba(237, 230, 214, 0.85)';
  ctx.textAlign = 'center';
  ctx.font = '300 40px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(song.title || '夜潮', cx, h * 0.81);

  if (song.titleLatin) {
    ctx.fillStyle = 'rgba(237, 230, 214, 0.56)';
    ctx.font = 'italic 26px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(song.titleLatin, cx, h * 0.855);
  }

  ctx.fillStyle = 'rgba(237, 230, 214, 0.35)';
  ctx.font = '20px "IBM Plex Mono", monospace';
  ctx.fillText(`${dateStr} · jiayulee.com/music`, cx, h * 0.92);

  off.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yechao-${song.id || 'starmap'}-${dateStr}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, 'image/png');
}
