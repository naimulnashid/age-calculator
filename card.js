/**
 * Client-side Onyx-styled shareable photo card renderer (HTML5 Canvas -> PNG).
 * Supports Square (1:1), Wide (16:9), and Story (9:16) in Dark and Light themes.
 */

import { formatWordedDate, WORLD_LIFE_EXPECTANCY_YEARS } from './age.js';

export const CARD_FORMATS = {
  square: { width: 1080, height: 1080, label: 'Square (1:1)' },
  landscape: { width: 1200, height: 630, label: 'Wide (16:9)' },
  story: { width: 1080, height: 1920, label: 'Story (9:16)' },
};

const PALETTES = {
  dark: {
    canvas: '#000000',
    surface: '#0a0a0b',
    surfaceInset: '#08080a',
    border: '#1e1e22',
    borderStrong: '#2c2c33',
    text: '#f5f5f7',
    textDim: '#a1a1aa',
    textFaint: '#7d7d89',
    accent: '#2dd4bf',
    accentBright: '#7fe3d6',
    accentDim: 'rgba(45, 212, 191, 0.16)',
  },
  light: {
    canvas: '#e6e6ea',
    surface: '#ffffff',
    surfaceInset: '#eef0f3',
    border: '#e3e5ea',
    borderStrong: '#cfd2d9',
    text: '#16171a',
    textDim: '#52525b',
    textFaint: '#64646e',
    accent: '#00756a',
    accentBright: '#005f56',
    accentDim: 'rgba(0, 117, 106, 0.10)',
  },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawPill(ctx, text, x, y, { bg, fg, border, font, padX = 16, height = 34 }) {
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  const w = tw + padX * 2;
  roundRect(ctx, x, y, w, height, height / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, x + padX, y + height / 2 + 1);
  return w;
}

function drawFittedText(ctx, text, x, y, maxW, startSize, weight, fontFamily, align = 'left') {
  let size = startSize;
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  while (size > 16 && ctx.measureText(text).width > maxW) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
  }
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  return size;
}

function formatCompactBig(n) {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  return n.toLocaleString();
}

function drawHourglassIcon(ctx, x, y, size, bg, stroke) {
  roundRect(ctx, x, y, size, size, size * 0.25);
  ctx.fillStyle = bg;
  ctx.fill();

  const s = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.9 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(7 * s, 5 * s);
  ctx.lineTo(17 * s, 5 * s);
  ctx.moveTo(7 * s, 19 * s);
  ctx.lineTo(17 * s, 19 * s);
  ctx.moveTo(8.5 * s, 5 * s);
  ctx.lineTo(8.5 * s, 8.2 * s);
  ctx.lineTo(12 * s, 12 * s);
  ctx.lineTo(15.5 * s, 8.2 * s);
  ctx.lineTo(15.5 * s, 5 * s);
  ctx.moveTo(8.5 * s, 19 * s);
  ctx.lineTo(8.5 * s, 15.8 * s);
  ctx.lineTo(12 * s, 12 * s);
  ctx.lineTo(15.5 * s, 15.8 * s);
  ctx.lineTo(15.5 * s, 19 * s);
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders the shareable Onyx Age Calculator photo card onto the given canvas.
 */
export function renderShareCard(canvas, { result, name = '', format = 'square', theme = 'dark' }) {
  const spec = CARD_FORMATS[format] || CARD_FORMATS.square;
  const pal = PALETTES[theme] || PALETTES.dark;
  const { width: W, height: H } = spec;
  const isWide = format === 'landscape';
  const isStory = format === 'story';

  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const fontSans = 'Geist, "Segoe UI Variable", "Segoe UI", system-ui, sans-serif';
  const fontMono = '"Geist Mono", "Cascadia Mono", ui-monospace, monospace';

  // Background canvas
  ctx.fillStyle = pal.canvas;
  ctx.fillRect(0, 0, W, H);

  // Subtle top radial accent glow
  const grad = ctx.createRadialGradient(W * 0.85, H * 0.1, 20, W * 0.85, H * 0.1, W * 0.72);
  grad.addColorStop(0, pal.accentDim);
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Outer card frame
  const outerPad = isWide ? 36 : isStory ? 52 : 48;
  const cardX = outerPad;
  const cardY = outerPad;
  const cardW = W - outerPad * 2;
  const cardH = H - outerPad * 2;

  roundRect(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = pal.surface;
  ctx.fill();
  ctx.strokeStyle = pal.borderStrong;
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerPad = isWide ? 42 : isStory ? 56 : 52;
  const x0 = cardX + innerPad;
  const y0 = cardY + innerPad;
  const innerW = cardW - innerPad * 2;

  // Brand header
  const iconSize = isWide ? 36 : 44;
  drawHourglassIcon(ctx, x0, y0, iconSize, pal.accentDim, pal.accentBright);
  ctx.font = `600 ${isWide ? 22 : 26}px ${fontSans}`;
  ctx.fillStyle = pal.text;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('Age Calculator', x0 + iconSize + 14, y0 + iconSize / 2 + 1);

  ctx.font = `500 ${isWide ? 18 : 22}px ${fontMono}`;
  ctx.fillStyle = pal.textFaint;
  ctx.textAlign = 'right';
  ctx.fillText(result.asOfISO, x0 + innerW, y0 + iconSize / 2 + 1);

  // Identity & Monumental Age Section
  const cleanName = name.trim().slice(0, 36);
  const heroY = y0 + (isWide ? 68 : isStory ? 104 : 88);

  const heroNumText = result.years.toLocaleString();
  const yWord = result.years === 1 ? 'year' : 'years';
  const mWord = result.months === 1 ? 'month' : 'months';
  const dWord = result.days === 1 ? 'day' : 'days';
  const heroSubText = `${yWord} · ${result.months} ${mWord}, ${result.days} ${dWord}`;

  const ageFontSize = isWide ? 92 : isStory ? 136 : 118;
  ctx.font = `700 ${ageFontSize}px ${fontSans}`;
  const ageNumW = ctx.measureText(heroNumText).width;
  ctx.font = `500 ${isWide ? 19 : 23}px ${fontSans}`;
  const ageSubW = ctx.measureText(heroSubText).width;
  const rightBlockW = Math.max(ageNumW, ageSubW) + 32;
  const leftMaxW = innerW - rightBlockW;

  let rowY = heroY;
  if (cleanName) {
    const possessive = cleanName.endsWith('s') || cleanName.endsWith('S') ? `${cleanName}’` : `${cleanName}’s`;
    const nameLine = `${possessive} age`;
    ctx.fillStyle = pal.textDim;
    ctx.textBaseline = 'top';
    if (isStory) {
      drawFittedText(ctx, nameLine, x0, heroY, innerW, 40, 600, fontSans);
      rowY = heroY + 62;
    } else {
      drawFittedText(ctx, nameLine, x0, heroY, leftMaxW, isWide ? 28 : 34, 600, fontSans);
    }
  }

  const dobLabel = formatWordedDate(result.dob, { includeWeekday: false });
  const dateY = cleanName && !isStory ? heroY + (isWide ? 40 : 48) : rowY;
  ctx.fillStyle = pal.text;
  ctx.textBaseline = 'top';
  const dateFontUsed = drawFittedText(
    ctx,
    dobLabel,
    x0,
    dateY,
    leftMaxW,
    isWide ? 46 : isStory ? 64 : 56,
    700,
    fontSans
  );

  const badgeText = `BORN ${result.bornWeekday.toUpperCase()} · ${result.generationInfo.name.toUpperCase()}`;
  const badgeY = dateY + Math.round(dateFontUsed * 1.24);
  drawPill(ctx, badgeText, x0, badgeY, {
    bg: pal.accentDim,
    fg: pal.accentBright,
    border: pal.borderStrong,
    font: `600 ${isWide ? 14 : 16}px ${fontSans}`,
    padX: 16,
    height: isWide ? 32 : 38,
  });

  // Big Hero Age on Right
  ctx.font = `700 ${ageFontSize}px ${fontSans}`;
  ctx.fillStyle = pal.accentBright;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText(heroNumText, x0 + innerW, rowY - (isWide ? 8 : 10));

  ctx.font = `500 ${isWide ? 19 : 23}px ${fontSans}`;
  ctx.fillStyle = pal.textDim;
  ctx.fillText(heroSubText, x0 + innerW, rowY + ageFontSize - (isWide ? 10 : 8));

  // 3 Stat Boxes
  const statsY = isWide
    ? y0 + 258
    : isStory
      ? rowY + 230
      : heroY + (cleanName ? 228 : 204);
  const statsH = isWide ? 148 : isStory ? 186 : 168;
  const statGap = isWide ? 18 : 22;
  const statW = (innerW - statGap * 2) / 3;

  const statItems = [
    {
      label: 'TOTAL DAYS LIVED',
      value: result.totalDays.toLocaleString(),
      sub: `${result.totalWeeks.toLocaleString()} weeks, ${result.remWeekDays}d`,
    },
    {
      label: 'APPROX. HEARTBEATS',
      value: formatCompactBig(result.heartbeats),
      sub: `avg ${result.heartbeatAvgBpm.toFixed(1)} bpm`,
    },
    {
      label: 'NEXT BIRTHDAY',
      value: result.isBirthdayToday ? 'Today' : `${result.daysUntilNext}d`,
      sub: `Turns ${result.turningAge} · ${result.nextBirthdayISO}`,
    },
  ];

  statItems.forEach((item, idx) => {
    const bx = x0 + idx * (statW + statGap);
    roundRect(ctx, bx, statsY, statW, statsH, 16);
    ctx.fillStyle = pal.surfaceInset;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const padX = isWide ? 20 : 22;
    const padY = isWide ? 20 : 24;
    const maxW = statW - padX * 2;

    ctx.fillStyle = pal.textFaint;
    ctx.textBaseline = 'top';
    drawFittedText(ctx, item.label, bx + padX, statsY + padY, maxW, isWide ? 13 : 15, 600, fontSans);

    ctx.fillStyle = pal.text;
    drawFittedText(
      ctx,
      item.value,
      bx + padX,
      statsY + padY + (isWide ? 34 : 42),
      maxW,
      isWide ? 42 : isStory ? 50 : 48,
      700,
      fontSans
    );

    ctx.fillStyle = pal.textDim;
    drawFittedText(
      ctx,
      item.sub,
      bx + padX,
      statsY + statsH - (isWide ? 34 : 40),
      maxW,
      isWide ? 16 : 18,
      400,
      fontSans
    );
  });

  // Extra panels on Square & Story: World Life Expectancy + Planetary Ages
  if (!isWide) {
    const lifeY = statsY + statsH + (isStory ? 44 : 32);
    const lifeH = isStory ? 196 : 156;
    roundRect(ctx, x0, lifeY, innerW, lifeH, 18);
    ctx.fillStyle = pal.surfaceInset;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const lp = 28;
    ctx.fillStyle = pal.textFaint;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `600 ${isStory ? 18 : 16}px ${fontSans}`;
    ctx.fillText(`WORLD LIFE EXPECTANCY (${WORLD_LIFE_EXPECTANCY_YEARS}Y)`, x0 + lp, lifeY + lp);

    ctx.fillStyle = pal.accentBright;
    ctx.textAlign = 'right';
    ctx.font = `700 ${isStory ? 34 : 28}px ${fontSans}`;
    ctx.fillText(`${result.lifespanPct.toFixed(1)}%`, x0 + innerW - lp, lifeY + lp - 6);

    // Progress track
    const barY = lifeY + (isStory ? 86 : 74);
    const barH = isStory ? 22 : 16;
    const barW = innerW - lp * 2;
    roundRect(ctx, x0 + lp, barY, barW, barH, barH / 2);
    ctx.fillStyle = pal.surface;
    ctx.fill();
    ctx.strokeStyle = pal.borderStrong;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const fillPct = Math.min(1, Math.max(0.02, result.lifespanPct / 100));
    roundRect(ctx, x0 + lp, barY, barW * fillPct, barH, barH / 2);
    ctx.fillStyle = pal.accent;
    ctx.fill();

    ctx.fillStyle = pal.textDim;
    ctx.textAlign = 'left';
    ctx.font = `400 ${isStory ? 21 : 18}px ${fontSans}`;
    const breathsLine = `Approx. ${formatCompactBig(result.breaths)} breaths (avg ${result.breathAvgPerMin.toFixed(1)}/min) · ${result.leapDaysLived} leap days lived`;
    drawFittedText(ctx, breathsLine, x0 + lp, barY + barH + (isStory ? 28 : 20), barW, isStory ? 21 : 18, 400, fontSans);

    // Planetary ages panel
    const planY = lifeY + lifeH + (isStory ? 44 : 28);
    const footerReserve = isStory ? 110 : 76;
    const planH = cardY + cardH - innerPad - footerReserve - planY;

    if (planH >= 150) {
      roundRect(ctx, x0, planY, innerW, planH, 18);
      ctx.fillStyle = pal.surfaceInset;
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = pal.textFaint;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 ${isStory ? 18 : 16}px ${fontSans}`;
      ctx.fillText('AGE ON OTHER PLANETS', x0 + lp, planY + 24);

      if (isStory) {
        // Full 7-planet table on Story (9:16)
        const listTop = planY + 76;
        const rowH = Math.min(82, Math.floor((planH - 104) / result.planets.length));
        result.planets.forEach((p, idx) => {
          const ry = listTop + idx * rowH;
          if (idx > 0) {
            ctx.strokeStyle = pal.border;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x0 + lp, ry - 8);
            ctx.lineTo(x0 + innerW - lp, ry - 8);
            ctx.stroke();
          }
          ctx.fillStyle = pal.text;
          ctx.textAlign = 'left';
          ctx.font = `600 26px ${fontSans}`;
          ctx.fillText(p.name, x0 + lp, ry + 10);

          ctx.fillStyle = pal.textFaint;
          ctx.font = `400 20px ${fontSans}`;
          ctx.fillText(p.orbitLabel, x0 + lp + 148, ry + 14);

          ctx.fillStyle = pal.textDim;
          ctx.textAlign = 'right';
          ctx.font = `400 21px ${fontMono}`;
          ctx.fillText(p.nextBirthdayISO, x0 + innerW - lp - 165, ry + 14);

          const ageStr = p.age >= 10 ? `${p.age.toFixed(1)} yr` : `${p.age.toFixed(2)} yr`;
          ctx.fillStyle = pal.accentBright;
          ctx.font = `700 26px ${fontSans}`;
          ctx.fillText(ageStr, x0 + innerW - lp, ry + 10);
        });
      } else {
        // Compact 4-planet highlight strip on Square (1:1): Mercury, Venus, Mars, Jupiter
        const featured = result.planets.slice(0, 4);
        const colGap = 16;
        const colW = (innerW - lp * 2 - colGap * 3) / 4;
        const tileY = planY + 60;
        const tileH = planH - 84;
        featured.forEach((p, idx) => {
          const tx = x0 + lp + idx * (colW + colGap);
          roundRect(ctx, tx, tileY, colW, tileH, 12);
          ctx.fillStyle = pal.surface;
          ctx.fill();
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = pal.textDim;
          ctx.textAlign = 'left';
          ctx.font = `600 18px ${fontSans}`;
          ctx.fillText(p.name, tx + 16, tileY + 18);

          const ageStr = p.age >= 10 ? `${p.age.toFixed(1)} yr` : `${p.age.toFixed(2)} yr`;
          ctx.fillStyle = pal.accentBright;
          drawFittedText(ctx, ageStr, tx + 16, tileY + 50, colW - 32, 30, 700, fontSans);
        });
      }
    }
  }

  // Footer
  const footerY = cardY + cardH - innerPad - (isWide ? 8 : 12);
  ctx.font = `500 ${isWide ? 16 : 20}px ${fontSans}`;
  ctx.fillStyle = pal.textFaint;
  ctx.textBaseline = 'bottom';
  ctx.textAlign = 'left';
  ctx.fillText(`Born ${result.dobISO} · ${result.generationInfo.name}`, x0, footerY);

  ctx.textAlign = 'right';
  ctx.fillText('age-calculator', x0 + innerW, footerY);
}

export function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export canvas PNG'));
    }, 'image/png');
  });
}
