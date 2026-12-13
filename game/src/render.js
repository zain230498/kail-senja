// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is drawn with canvas shapes — no images, no fonts to load — so the
// game works offline from its own files.

import { BUTTONS, SCREEN_DAYEND, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SPOT_CARDS } from './world.js';
import { CATCHES_PER_DAY, FIELD, FONT, PALETTE, SPOTS, TENSION, TIMES } from './config.js';
import { gearSummary, SHOP_SECTIONS } from './shop.js';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align = 'left', weight = '') {
    const key = `${weight}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? weight + ' ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }
  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }
  function panel(x, y, w, h, fill) {
    context.fillStyle = fill ?? PALETTE.panel;
    roundRect(x, y, w, h, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.stroke();
  }

  function drawSky(time, elapsed) {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.horizonY);
    sky.addColorStop(0, time.sky[0]);
    sky.addColorStop(0.6, time.sky[1]);
    sky.addColorStop(1, time.sky[2]);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.horizonY);
    const night = time.id === 'malam';
    if (night) {
      context.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 40; i += 1) {
        const sx = (i * 173) % 1280;
        const sy = (i * 97) % 150;
        context.globalAlpha = 0.3 + ((i * 7) % 10) / 16;
        context.fillRect(sx, sy, 2, 2);
      }
      context.globalAlpha = 1;
    }
    // Sun or moon.
    const sx = 1060;
    const sy = time.id === 'senja' ? 150 : 70;
    context.fillStyle = time.sun;
    context.beginPath();
    context.arc(sx, sy, time.id === 'malam' ? 26 : 34, 0, Math.PI * 2);
    context.fill();
    if (time.id === 'malam') {
      context.fillStyle = time.sky[0];
      context.beginPath();
      context.arc(sx - 12, sy - 6, 22, 0, Math.PI * 2);
      context.fill();
    }
    // Drifting clouds.
    context.fillStyle = night ? 'rgba(200,210,230,0.14)' : 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + elapsed * 8) % 1400) - 120;
      const cy = 40 + i * 34;
      context.beginPath();
      context.ellipse(cx, cy, 70, 16, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44, cy + 6, 50, 13, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Far hills and tree line.
    context.fillStyle = night ? '#0a1226' : '#3f6b4f';
    context.beginPath();
    context.moveTo(0, FIELD.horizonY);
    context.quadraticCurveTo(320, 120, 640, FIELD.horizonY);
    context.quadraticCurveTo(960, 150, 1280, FIELD.horizonY);
    context.lineTo(1280, FIELD.horizonY);
    context.closePath();
    context.fill();
    context.fillStyle = night ? '#0d1a30' : '#2c5238';
    for (let i = 0; i < 26; i += 1) {
      const tx = 40 + i * 48;
      context.beginPath();
      context.moveTo(tx, FIELD.horizonY);
      context.lineTo(tx + 12, FIELD.horizonY - 26 - ((i * 13) % 18));
      context.lineTo(tx + 24, FIELD.horizonY);
      context.closePath();
      context.fill();
    }
  }

  function drawWater(time, elapsed, state) {
    const water = context.createLinearGradient(0, FIELD.waterTop, 0, FIELD.height);
    water.addColorStop(0, time.water[0]);
    water.addColorStop(1, time.water[1]);
    context.fillStyle = water;
    context.fillRect(0, FIELD.waterTop, FIELD.width, FIELD.height - FIELD.waterTop);
    context.strokeStyle = 'rgba(255,255,255,0.28)';
    context.lineWidth = 1.5;
    for (let row = 0; row < 7; row += 1) {
      const y = FIELD.waterTop + 26 + row * 62;
      for (let i = 0; i < 5; i += 1) {
        const x = ((i * 290 + row * 130 + elapsed * (10 + row * 3)) % 1350) - 60;
        context.beginPath();
        context.moveTo(x, y);
        context.quadraticCurveTo(x + 22, y - 4, x + 48, y);
        context.stroke();
      }
    }
    // Fish shadows under the water.
    for (const shadow of state.shadows) {
      const wob = Math.sin(shadow.wobble) * 4;
      context.fillStyle = 'rgba(10, 25, 40, 0.35)';
      context.beginPath();
      context.ellipse(shadow.x, shadow.y + wob, shadow.size / 2, shadow.size / 5, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(shadow.x - shadow.size / 2, shadow.y + wob);
      context.lineTo(shadow.x - shadow.size / 2 - 10, shadow.y + wob - 5);
      context.lineTo(shadow.x - shadow.size / 2 - 10, shadow.y + wob + 5);
      context.closePath();
      context.fill();
    }
    // Lily pads on the teratai spot.
    if (state.spotId === 'teratai') {
      context.fillStyle = '#2f7a4a';
      for (const [lx, ly, lr] of [[1050, 420, 26], [1120, 520, 20], [980, 600, 24], [1180, 330, 18]]) {
        context.beginPath();
        context.arc(lx, ly, lr, 0.3, Math.PI * 2 - 0.3);
        context.lineTo(lx, ly);
        context.closePath();
        context.fill();
      }
      context.fillStyle = '#e88bb0';
      context.beginPath();
      context.arc(1050, 408, 8, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawDock(state) {
    // Wooden dock from the left edge out over the water.
    context.fillStyle = PALETTE.dockDark;
    context.fillRect(0, FIELD.waterTop + 8, 330, 14);
    context.fillStyle = PALETTE.dock;
    for (let i = 0; i < 6; i += 1) {
      context.fillRect(8 + i * 54, FIELD.waterTop - 6, 48, 16);
    }
    context.fillStyle = PALETTE.dockDark;
    context.fillRect(300, FIELD.waterTop + 8, 12, 90);
    context.fillRect(60, FIELD.waterTop + 8, 12, 70);
    // Lantern at night.
    if (state.timeIndex === 3) {
      const glow = context.createRadialGradient(330, FIELD.waterTop - 26, 4, 330, FIELD.waterTop - 26, 90);
      glow.addColorStop(0, 'rgba(255, 210, 110, 0.5)');
      glow.addColorStop(1, 'rgba(255, 210, 110, 0)');
      context.fillStyle = glow;
      context.fillRect(230, FIELD.waterTop - 120, 200, 200);
      context.fillStyle = '#ffd26e';
      context.beginPath();
      context.arc(330, FIELD.waterTop - 26, 9, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawAngler(state) {
    const ax = 250;
    const ay = FIELD.waterTop - 6;
    // Legs, body, hat, arms holding the rod.
    context.fillStyle = '#33414f';
    context.fillRect(ax - 14, ay - 46, 12, 46);
    context.fillRect(ax + 2, ay - 46, 12, 46);
    context.fillStyle = '#c96f3b';
    roundRect(ax - 20, ay - 96, 40, 52, 8);
    context.fill();
    context.fillStyle = '#f2c89b';
    context.beginPath();
    context.arc(ax, ay - 108, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#8a6d3b';
    context.beginPath();
    context.ellipse(ax, ay - 116, 22, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(ax - 9, ay - 130, 18, 12);
    // Rod: from hands toward the cast point.
    const tipX = state.phase === 'idle' ? ax + 120 : ax + 150;
    const tipY = ay - 150;
    context.strokeStyle = '#5a4632';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(ax + 8, ay - 84);
    context.lineTo(tipX, tipY);
    context.stroke();
    return { tipX, tipY };
  }

  function drawLine(state, tip) {
    if (state.phase === 'idle' || state.phase === 'charging') return;
    const bx = state.bobber.x;
    const by = state.bobber.y + state.bobber.dip;
    const midX = (tip.tipX + bx) / 2;
    const midY = Math.min(tip.tipY, by) - 26 - (state.phase === 'fight' ? 0 : 30);
    context.strokeStyle = state.phase === 'fight' && state.tension > TENSION.yellowMax ? '#ff8a7a' : 'rgba(240,240,240,0.9)';
    context.lineWidth = state.phase === 'fight' ? 2.5 : 1.5;
    context.beginPath();
    context.moveTo(tip.tipX, tip.tipY);
    context.quadraticCurveTo(midX, midY, bx, by);
    context.stroke();
    // Bobber.
    context.fillStyle = '#e5534b';
    context.beginPath();
    context.arc(bx, by - 4, 7, Math.PI, 0);
    context.fill();
    context.fillStyle = '#f2ede0';
    context.beginPath();
    context.arc(bx, by + 3, 7, 0, Math.PI);
    context.fill();
    context.strokeStyle = 'rgba(255,255,255,0.5)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.ellipse(bx, by + 4, 16 + state.bobber.dip, 5, 0, 0, Math.PI * 2);
    context.stroke();
    // The hooked fish, visible near the surface.
    if (state.phase === 'fight' && state.fish) {
      const fish = state.fish;
      const fx = bx + 34;
      const fy = by + 26 + Math.sin(state.elapsed * 8) * 5;
      const fl = 34 + fish.weightKg * 10;
      context.fillStyle = fish.color;
      context.beginPath();
      context.ellipse(fx, fy, fl / 2, fl / 5, -0.2, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(fx - fl / 2, fy);
      context.lineTo(fx - fl / 2 - 14, fy - 9);
      context.lineTo(fx - fl / 2 - 14, fy + 9);
      context.closePath();
      context.fill();
      context.fillStyle = fish.belly;
      context.beginPath();
      context.ellipse(fx + 4, fy + fl / 10, fl / 3, fl / 9, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#101820';
      context.beginPath();
      context.arc(fx + fl / 4, fy - 3, 2.5, 0, Math.PI * 2);
      context.fill();
      // Splash ring where it fights.
      context.strokeStyle = 'rgba(255,255,255,0.7)';
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(fx, fy + 12, 26 + Math.sin(state.elapsed * 10) * 6, 7, 0, 0, Math.PI * 2);
      context.stroke();
    }
    // Particles.
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, p.life * 1.6);
      context.fillStyle = p.color;
      context.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    context.globalAlpha = 1;
  }

  function drawHud(world) {
    const state = world.state;
    const time = world.timeOfDay();
    context.fillStyle = 'rgba(10, 16, 24, 0.72)';
    context.fillRect(0, 0, FIELD.width, 52);
    text(`Hari ${state.day} · ${time.label}`, 20, 34, 22, PALETTE.text, 'left', '700');
    text(`Spot: ${world.spot().name}`, 250, 34, 20, PALETTE.muted);
    text(`Tangkapan: ${state.catchesToday}/${CATCHES_PER_DAY}`, 560, 34, 20, PALETTE.text, 'left', '700');
    text(`Total hari ini: ${world.formatRp(state.dayWorth)}`, 760, 34, 20, PALETTE.gold, 'left', '700');
    text(`Koin: ${world.formatRp(state.coins)}`, 1060, 34, 20, PALETTE.text, 'left', '700');
    // Gear line under the bar.
    text(gearSummary(world.shop), 20, 76, 15, PALETTE.muted);
    text('B = Toko   P = Jeda', 1060, 76, 15, PALETTE.muted);
  }

  function drawLog(world) {
    const state = world.state;
    const x = 980;
    const y = 92;
    const w = 280;
    const rows = Math.max(state.log.length, 1);
    const h = 96 + rows * 26;
    panel(x, y, w, h);
    text('Log Hari Ini', x + 16, y + 30, 19, PALETTE.text, 'left', '700');
    if (state.log.length === 0) {
      text('Belum ada tangkapan.', x + 16, y + 62, 15, PALETTE.muted);
    } else {
      state.log.slice(-5).forEach((entry, i) => {
        text(`${entry.name} ${entry.weightKg.toFixed(1)} kg`, x + 16, y + 62 + i * 26, 15, PALETTE.text);
        text(world.formatRp(entry.value), x + w - 16, y + 62 + i * 26, 15, PALETTE.gold, 'right');
      });
    }
    context.strokeStyle = PALETTE.panelEdge;
    context.beginPath();
    context.moveTo(x + 16, y + h - 36);
    context.lineTo(x + w - 16, y + h - 36);
    context.stroke();
    text('Hasil hari ini', x + 16, y + h - 12, 15, PALETTE.muted);
    text(world.formatRp(state.dayWorth), x + w - 16, y + h - 12, 17, PALETTE.gold, 'right', '700');
  }

  function drawCastMeter(state) {
    const x = 440;
    const y = 640;
    const w = 400;
    panel(x, y, w, 44, 'rgba(12, 20, 30, 0.8)');
    text('Kekuatan lemparan — lepas untuk melempar', x + 16, y - 10, 16, PALETTE.text, 'left', '700');
    context.fillStyle = '#22303e';
    context.fillRect(x + 16, y + 14, w - 32, 16);
    const grad = context.createLinearGradient(x + 16, 0, x + w - 16, 0);
    grad.addColorStop(0, '#5ec97a');
    grad.addColorStop(0.6, '#f2c94c');
    grad.addColorStop(1, '#e5534b');
    context.fillStyle = grad;
    context.fillRect(x + 16, y + 14, (w - 32) * (state.charge / 100), 16);
  }

  function drawTension(state) {
    const x = 440;
    const y = 600;
    const w = 400;
    panel(x, y - 8, w, 84, 'rgba(12, 20, 30, 0.85)');
    text('Tegangan senar — tahan untuk menggulung, lepas saat merah', x + 16, y + 14, 15, PALETTE.text, 'left', '700');
    context.fillStyle = '#22303e';
    context.fillRect(x + 16, y + 30, w - 32, 18);
    const t = Math.min(100, state.tension);
    const color = t <= TENSION.greenMax ? PALETTE.green : t <= TENSION.yellowMax ? PALETTE.yellow : PALETTE.red;
    context.fillStyle = color;
    context.fillRect(x + 16, y + 30, (w - 32) * (t / 100), 18);
    // Green-zone marker.
    context.strokeStyle = 'rgba(255,255,255,0.8)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x + 16 + (w - 32) * (TENSION.greenMax / 100), y + 28);
    context.lineTo(x + 16 + (w - 32) * (TENSION.greenMax / 100), y + 50);
    context.stroke();
    if (state.fish) {
      text(`${state.fish.name} · ${state.fish.weightKg.toFixed(1)} kg · jarak ${Math.max(0, state.fish.distance).toFixed(0)} m`, x + 16, y + 68, 15, PALETTE.text);
      if (state.fish.running) text('IKAN MELAWAN! Lepas gulungan!', x + w - 16, y + 68, 15, PALETTE.red, 'right', '700');
      else if (state.fish.stamina <= 0) text('Ikan lelah — gulung terus!', x + w - 16, y + 68, 15, PALETTE.green, 'right', '700');
    }
  }

  function drawMessage(state) {
    if (!state.message) return;
    context.font = `700 24px ${FONT}`;
    const width = context.measureText(state.message).width + 36;
    panel((FIELD.width - width) / 2, 96, width, 44, 'rgba(12, 20, 30, 0.85)');
    text(state.message, FIELD.width / 2, 126, 24, state.message.startsWith('STRIKE') ? PALETTE.gold : PALETTE.text, 'center', '700');
  }

  function drawBite(state) {
    if (state.phase !== 'bite') return;
    const pulse = 1 + Math.sin(state.elapsed * 14) * 0.12;
    context.save();
    context.translate(FIELD.width / 2, 300);
    context.scale(pulse, pulse);
    text('STRIKE!', 0, 0, 64, PALETTE.gold, 'center', '800');
    context.restore();
    text('Tekan Spasi / klik sekarang!', FIELD.width / 2, 340, 22, PALETTE.text, 'center', '700');
    // Strike window bar.
    context.fillStyle = '#22303e';
    context.fillRect(FIELD.width / 2 - 110, 356, 220, 10);
    context.fillStyle = PALETTE.gold;
    context.fillRect(FIELD.width / 2 - 110, 356, 220 * Math.max(0, state.biteTimer / 0.95), 10);
  }

  function drawCaughtCard(world) {
    const fish = world.state.caughtFish;
    if (!fish) return;
    const x = (FIELD.width - 460) / 2;
    const y = 190;
    panel(x, y, 460, 260);
    text('Tangkapan!', FIELD.width / 2, y + 46, 30, PALETTE.gold, 'center', '800');
    // Fish drawing.
    context.fillStyle = fish.color;
    context.beginPath();
    context.ellipse(FIELD.width / 2, y + 110, 90, 30, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(FIELD.width / 2 - 88, y + 110);
    context.lineTo(FIELD.width / 2 - 122, y + 90);
    context.lineTo(FIELD.width / 2 - 122, y + 130);
    context.closePath();
    context.fill();
    context.fillStyle = fish.belly;
    context.beginPath();
    context.ellipse(FIELD.width / 2 + 10, y + 120, 55, 14, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#101820';
    context.beginPath();
    context.arc(FIELD.width / 2 + 62, y + 102, 5, 0, Math.PI * 2);
    context.fill();
    text(`${fish.name}${fish.rare ? ' — LANGKA!' : ''}`, FIELD.width / 2, y + 186, 26, PALETTE.text, 'center', '700');
    text(`${fish.weightKg.toFixed(2)} kg  ·  ${world.formatRp(fish.value)}`, FIELD.width / 2, y + 220, 20, PALETTE.gold, 'center');
    text('Klik untuk lanjut memancing', FIELD.width / 2, y + 246, 15, PALETTE.muted, 'center');
  }

  function drawTitle(world) {
    const state = world.state;
    const time = world.timeOfDay();
    drawSky(time, state.elapsed);
    drawWater(time, state.elapsed, state);
    drawDock(state);
    const tip = drawAngler({ ...state, phase: 'idle' });
    drawLine({ ...state, phase: 'idle' }, tip);
    context.fillStyle = 'rgba(8, 14, 22, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('KAIL SENJA', FIELD.width / 2, 130, 72, PALETTE.text, 'center', '800');
    text('Memancing di Telaga Senja — pilih spot, lempar, dan baca sambaran ikannya', FIELD.width / 2, 168, 22, PALETTE.muted, 'center');
    text('Pilih spot memancing (klik, atau tekan 1 / 2 / 3):', FIELD.width / 2, 268, 20, PALETTE.text, 'center', '700');
    SPOTS.forEach((spot, i) => {
      const card = SPOT_CARDS[i];
      const selected = state.spotId === spot.id;
      context.fillStyle = selected ? 'rgba(242, 201, 76, 0.22)' : PALETTE.panel;
      roundRect(card.x, card.y, card.w, card.h, 12);
      context.fill();
      context.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
      context.lineWidth = selected ? 3 : 1.5;
      context.stroke();
      text(spot.name, card.x + card.w / 2, card.y + 44, 24, PALETTE.text, 'center', '700');
      text(spot.blurb, card.x + card.w / 2, card.y + 84, 15, PALETTE.muted, 'center');
      const species = spot.species.map((id) => {
        const s = { mas: 'Mas', nila: 'Nila', gurame: 'Gurame', lele: 'Lele', patin: 'Patin', gabus: 'Gabus', belut: 'Belut', arwana: 'Arwana', koi: 'Koi' }[id];
        return s;
      }).join(' · ');
      text(species, card.x + card.w / 2, card.y + 116, 14, PALETTE.gold, 'center');
      text(`Kedalaman ${'★'.repeat(spot.depth)}${'☆'.repeat(3 - spot.depth)}`, card.x + card.w / 2, card.y + 150, 15, PALETTE.text, 'center');
    });
    const b = BUTTONS.start;
    context.fillStyle = PALETTE.gold;
    roundRect(b.x, b.y, b.w, b.h, 12);
    context.fill();
    text('Mulai Memancing', FIELD.width / 2, b.y + 42, 26, '#1a1405', 'center', '800');
    text('Tahan klik / Spasi untuk mengisi lemparan · lepas untuk melempar', FIELD.width / 2, 676, 16, PALETTE.muted, 'center');
    text('Saat umpan disambar, tekan tepat saat STRIKE! · Saat melawan, jaga tegangan di zona hijau', FIELD.width / 2, 700, 16, PALETTE.muted, 'center');
  }

  function drawShop(world) {
    const state = world.state;
    const p = BUTTONS.shop;
    context.fillStyle = 'rgba(6, 10, 16, 0.6)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(p.x, p.y, p.w, p.h);
    text('Toko Tepi Telaga', p.x + 24, p.y + 38, 26, PALETTE.text, 'left', '800');
    text(`Koin: ${world.formatRp(state.coins)}`, p.x + p.w - 24, p.y + 38, 20, PALETTE.gold, 'right', '700');
    const close = BUTTONS.closeShop;
    context.fillStyle = '#3a4a5a';
    roundRect(close.x, close.y, close.w, close.h, 8);
    context.fill();
    text('Tutup [B]', close.x + close.w / 2, close.y + 27, 16, PALETTE.text, 'center', '700');
    let rowY = p.y + 64;
    for (const section of SHOP_SECTIONS) {
      text(section.title, p.x + 24, rowY + 18, 18, PALETTE.gold, 'left', '700');
      rowY += 24;
      for (const item of section.items) {
        const owned = world.shop.owned[section.key].includes(item.id);
        const equipped = world.shop.gear[section.key] === item.id;
        context.fillStyle = equipped ? 'rgba(242, 201, 76, 0.16)' : 'rgba(255,255,255,0.05)';
        context.fillRect(p.x + 24, rowY, p.w - 48, 30);
        text(item.name, p.x + 36, rowY + 21, 16, PALETTE.text, 'left', equipped ? '700' : '');
        text(item.blurb, p.x + 230, rowY + 21, 13, PALETTE.muted);
        const label = equipped ? 'Dipakai ✓' : owned ? 'Beli: sudah punya' : world.formatRp(item.price);
        text(label, p.x + p.w - 36, rowY + 21, 15, equipped ? PALETTE.green : owned ? PALETTE.muted : PALETTE.gold, 'right', equipped ? '700' : '');
        rowY += 30;
      }
      rowY += 8;
    }
    text('Klik barang untuk membeli dan memakainya. Joran dan senar mengubah lemparan dan tegangan; umpan mengubah ikan yang datang.', p.x + 24, p.y + p.h - 14, 13, PALETTE.muted);
  }

  function drawDayEnd(world) {
    const state = world.state;
    const time = world.timeOfDay();
    drawSky(time, state.elapsed);
    drawWater(time, state.elapsed, state);
    drawDock(state);
    const tip = drawAngler({ ...state, phase: 'idle' });
    drawLine({ ...state, phase: 'idle' }, tip);
    context.fillStyle = 'rgba(8, 14, 22, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const x = 340;
    const y = 120;
    panel(x, y, 600, 420);
    text(`Hari ${state.day} selesai!`, FIELD.width / 2, y + 52, 32, PALETTE.gold, 'center', '800');
    text(`Spot: ${world.spot().name}`, FIELD.width / 2, y + 86, 18, PALETTE.muted, 'center');
    let rowY = y + 120;
    for (const entry of state.log) {
      text(`${entry.name} ${entry.weightKg.toFixed(1)} kg — ${entry.time}`, x + 40, rowY, 17, PALETTE.text);
      text(world.formatRp(entry.value), x + 560, rowY, 17, PALETTE.gold, 'right');
      rowY += 28;
    }
    context.strokeStyle = PALETTE.panelEdge;
    context.beginPath();
    context.moveTo(x + 40, rowY + 6);
    context.lineTo(x + 560, rowY + 6);
    context.stroke();
    text('Hasil hari ini', x + 40, rowY + 38, 19, PALETTE.text, 'left', '700');
    text(world.formatRp(state.dayWorth), x + 560, rowY + 38, 22, PALETTE.gold, 'right', '700');
    text(`Total tangkapan: ${state.totalCaught} ekor · Ikan terbesar: ${state.biggest ? `${state.biggest.name} ${state.biggest.weightKg.toFixed(1)} kg` : '-'}`, FIELD.width / 2, rowY + 68, 16, PALETTE.muted, 'center');
    const shopBtn = BUTTONS.openShop;
    context.fillStyle = '#3a4a5a';
    roundRect(shopBtn.x, shopBtn.y, shopBtn.w, shopBtn.h, 10);
    context.fill();
    text('Buka Toko [B]', shopBtn.x + shopBtn.w / 2, shopBtn.y + 34, 19, PALETTE.text, 'center', '700');
    const next = BUTTONS.nextDay;
    context.fillStyle = PALETTE.gold;
    roundRect(next.x, next.y, next.w, next.h, 10);
    context.fill();
    text('Hari Berikutnya →', FIELD.width / 2, next.y + 40, 22, '#1a1405', 'center', '800');
  }

  function drawPaused() {
    context.fillStyle = 'rgba(8, 14, 22, 0.6)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('Jeda', FIELD.width / 2, 330, 56, PALETTE.text, 'center', '800');
    text('Tekan P untuk lanjut', FIELD.width / 2, 380, 20, PALETTE.muted, 'center');
  }

  /** Paint one frame: the lake, then the HUD or a panel for the screen the game is on. */
  function draw(world, screen, best) {
    const state = world.state;
    const time = world.timeOfDay();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(world);
      return;
    }
    if (screen === SCREEN_DAYEND) {
      drawDayEnd(world);
      if (state.shopOpen) drawShop(world);
      return;
    }
    drawSky(time, state.elapsed);
    drawWater(time, state.elapsed, state);
    drawDock(state);
    const tip = drawAngler(state);
    drawLine(state, tip);
    drawHud(world);
    drawLog(world);
    drawMessage(state);
    if (state.phase === 'charging') drawCastMeter(state);
    if (state.phase === 'fight') drawTension(state);
    if (state.phase === 'bite') drawBite(state);
    if (state.phase === 'caught') drawCaughtCard(world);
    if (state.phase === 'idle' && screen === SCREEN_PLAY) {
      text('Tahan klik / Spasi untuk mengisi lemparan, lepas untuk melempar', FIELD.width / 2, 690, 18, PALETTE.text, 'center', '700');
    }
    if (state.phase === 'waiting') {
      text('Umpan di air… tunggu sambaran. Jangan tekan dulu!', FIELD.width / 2, 690, 18, PALETTE.text, 'center', '700');
    }
    if (state.phase === 'fight') {
      text('Tahan untuk menggulung · lepas saat tegangan merah · jangan biarkan senar kendur saat ikan melawan', FIELD.width / 2, 690, 16, PALETTE.text, 'center');
    }
    if (screen === SCREEN_PAUSED) drawPaused();
    if (state.shopOpen) drawShop(world);
    void best;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
