import * as THREE from 'three';

const DEMO_PLAYERS = [
  { id: 'demo-1', name: 'Kasia', teamId: 'szachta', teamName: 'TEAM SZACHTA', teamImage: '/assets/teams/szachta.jpg', color: '#00d4ff', hairColor: '#4a2e1b', skinTone: '#f1c29b', avatar: { top: 'hoodie', topColor: 'team', pants: 'jeans', hat: 'headphones', accessory: 'chain' }, isBot: true, botEmoji: '🦊', isChampion: true, seatIndex: 0, score: 2, word: 'SHREK', wordCategory: 'Filmy i bajki', wordHidden: false, isHost: true },
  { id: 'demo-2', name: 'Marek', teamId: 'zalecki', teamName: 'TEAM ZAŁĘCKI', teamImage: '/assets/teams/zalecki.jpg', color: '#ef4444', hairColor: '#1e1410', skinTone: '#e0ac84', avatar: { top: 'jacket', topColor: '#111827', pants: 'track', hat: 'cap', accessory: 'sunglasses' }, isBot: true, botEmoji: '😎', seatIndex: 1, score: 1, word: 'GOKU', wordCategory: 'Gry i anime', wordHidden: false },
  { id: 'demo-3', name: 'Zosia', teamId: 'labryga', teamName: 'TEAM LABRYGA', teamImage: '/assets/teams/labryga.jpg', color: '#3b82f6', hairColor: '#d4a76a', skinTone: '#f6d2b5', avatar: { top: 'jersey', topColor: 'team', pants: 'shorts', hat: 'beanie', accessory: 'wings' }, isBot: true, botEmoji: '🐱', seatIndex: 2, score: 1, word: null, wordCategory: null, wordHidden: true },
  { id: 'demo-4', name: 'Tomek', teamId: 'ufol', teamName: 'TEAM UFOL', teamImage: '/assets/teams/ufol.jpg', color: '#10b981', hairColor: '#8b5a2b', skinTone: '#d49a6a', avatar: { top: 'tuxedo', topColor: '#111827', pants: 'classic', hat: 'tophat', accessory: 'bowtie' }, isBot: true, botEmoji: '🤓', seatIndex: 3, score: 0, word: 'EINSTEIN', wordCategory: 'Historia', wordHidden: false }
];

function disposeObject3D(root, keepTextures = null) {
  if (!root) return;
  const disposedGeos = new Set();
  const disposedMats = new Set();
  root.traverse((obj) => {
    if (obj.geometry && !disposedGeos.has(obj.geometry)) {
      obj.geometry.dispose();
      disposedGeos.add(obj.geometry);
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m || disposedMats.has(m)) continue;
        for (const key of ['map', 'alphaMap', 'emissiveMap']) {
          if (m[key] && (!keepTextures || !keepTextures.has(m[key]))) {
            // Only dispose non-shared textures
          }
        }
        m.dispose();
        disposedMats.add(m);
      }
    }
  });
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function getInitials(name) {
  const parts = String(name || 'G').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function createOvalAlphaMap() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.36, size / 2, size / 2, size * 0.49);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.82, '#ffffff');
  grad.addColorStop(1, '#000000');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function createStageFloorTexture() {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(w / 2, h * 0.6, 40, w / 2, h * 0.6, w * 0.6);
  grad.addColorStop(0, '#1e2948');
  grad.addColorStop(0.5, '#12182d');
  grad.addColorStop(1, '#0b0e1c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle dark theater wood planks
  for (let y = 0; y < h; y += 22) {
    ctx.fillStyle = y % 44 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, w, 2);
  }

  // Subtle golden concentric arcs
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.2)';
  ctx.lineWidth = 3;
  [180, 310, 440].forEach((r) => {
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.12, r, 0, Math.PI);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function drawCinemaScreen(canvas, title, subtitle, accent = '#f59e0b') {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  const grad = ctx.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.65);
  grad.addColorStop(0, '#1e1b4b');
  grad.addColorStop(0.55, '#0f172a');
  grad.addColorStop(1, '#050814');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle spotlight rays behind text
  ctx.save();
  ctx.translate(w / 2, h / 2);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, w * 0.65, a, a + 0.08);
    ctx.closePath();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.035)';
    ctx.fill();
  }
  ctx.restore();

  // Inner golden frame
  roundRect(ctx, 36, 36, w - 72, h - 72, 24);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.stroke();

  roundRect(ctx, 52, 52, w - 104, h - 104, 18);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top label
  ctx.fillStyle = accent;
  ctx.font = '800 30px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('★  CZOŁKO 3D  •  TELEWIZYJNE KINO  ★', w / 2, 128);

  // Main title
  ctx.shadowColor = accent;
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 108px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(title, w / 2, h / 2 + 6, w - 160);
  ctx.shadowBlur = 0;

  if (subtitle) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 40px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(subtitle, w / 2, h - 135, w - 180);
  }
}

function drawNameplate(canvas, player, winScore = 3, teamImg = null) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#141a33');
  grad.addColorStop(1, '#080b18');
  roundRect(ctx, 10, 10, w - 20, h - 20, 26);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 9;
  ctx.strokeStyle = player.score >= winScore ? '#10b981' : player.color;
  ctx.stroke();

  // Left side: framed cover-cropped team photo
  const px = 28;
  const py = 28;
  const pw = 240;
  const ph = h - 56;
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 18);
  ctx.clip();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(px, py, pw, ph);
  if (teamImg && teamImg.complete && teamImg.naturalWidth > 0) {
    const ia = teamImg.naturalWidth / teamImg.naturalHeight;
    const ba = pw / ph;
    let sw = teamImg.naturalWidth;
    let sh = teamImg.naturalHeight;
    let sx = 0;
    let sy = 0;
    if (ia > ba) {
      sw = sh * ba;
      sx = (teamImg.naturalWidth - sw) / 2;
    } else {
      sh = sw / ba;
      sy = (teamImg.naturalHeight - sh) * 0.25; // bias slightly toward face/top
    }
    ctx.drawImage(teamImg, sx, sy, sw, sh, px, py, pw, ph);
  }
  ctx.restore();

  roundRect(ctx, px, py, pw, ph, 18);
  ctx.lineWidth = 6;
  ctx.strokeStyle = player.color;
  ctx.stroke();

  // Right side: Team name pill + Player name + Score stars
  const rx = px + pw + (w - (px + pw) - 20) / 2;
  const maxTextW = w - (px + pw) - 52;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Team label
  const teamLabel = (player.teamName || 'DRUŻYNA').toUpperCase();
  ctx.fillStyle = player.color;
  ctx.font = '900 32px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(teamLabel, rx, 72, maxTextW);

  // Player nickname
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 62px system-ui, -apple-system, Segoe UI, sans-serif';
  const displayName = String(player.name || 'Gracz').replace(' (Bot)', '');
  ctx.fillText(displayName, rx, 160, maxTextW);

  // Score stars (out of 3)
  const score = player.score || 0;
  let stars = '';
  for (let i = 0; i < winScore; i++) stars += i < score ? '★ ' : '☆ ';
  ctx.font = '800 50px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = score >= winScore ? '#34d399' : '#fbbf24';
  ctx.fillText(stars.trim(), rx, 246);
}

function drawAvatarFace(canvas, player) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h / 2, w * 0.56);
  grad.addColorStop(0, player.skinTone || '#ebb891');
  grad.addColorStop(0.75, '#1e293b');
  grad.addColorStop(1, '#0b1020');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (player.isBot && player.botEmoji) {
    ctx.font = '210px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    ctx.fillText(player.botEmoji, w / 2, h * 0.52);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 142, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = player.color;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 128px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(getInitials(player.name), w / 2, h * 0.5);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 26px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('KAMERA WYŁ.', w / 2, h * 0.74);
  }
}

function drawHostFace(canvas, { mouthOpen = 0, blink = false, mood = 'normal' } = {}) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Warm skin tone base
  const grad = ctx.createRadialGradient(w / 2, h * 0.42, 30, w / 2, h / 2, w * 0.55);
  grad.addColorStop(0, '#f3c6a0');
  grad.addColorStop(0.85, '#dfad84');
  grad.addColorStop(1, '#c58e64');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle rosy cheeks
  ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
  ctx.beginPath();
  ctx.ellipse(w * 0.3, h * 0.57, 36, 22, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.7, h * 0.57, 36, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows (distinguished silver-dark)
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  const browLift = mood === 'happy' ? -12 : mood === 'oops' ? -6 : 0;
  ctx.beginPath();
  ctx.moveTo(w * 0.25, h * 0.35 + browLift);
  ctx.quadraticCurveTo(w * 0.34, h * 0.31 + browLift, w * 0.43, h * 0.35 + browLift);
  ctx.moveTo(w * 0.57, h * 0.35 + browLift);
  ctx.quadraticCurveTo(w * 0.66, h * 0.31 + browLift, w * 0.75, h * 0.35 + browLift);
  ctx.stroke();

  // Eyes
  if (blink) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(w * 0.28, h * 0.44);
    ctx.lineTo(w * 0.41, h * 0.44);
    ctx.moveTo(w * 0.59, h * 0.44);
    ctx.lineTo(w * 0.72, h * 0.44);
    ctx.stroke();
  } else {
    for (const ex of [w * 0.345, w * 0.655]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, h * 0.44, 30, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(ex, h * 0.44, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 5, h * 0.425, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle nose bridge
  ctx.strokeStyle = 'rgba(120, 65, 35, 0.45)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w / 2, h * 0.45);
  ctx.quadraticCurveTo(w * 0.525, h * 0.56, w * 0.485, h * 0.58);
  ctx.stroke();

  // Stylish thin TV-host beard/stubble hint
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.25)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.62, 130, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();

  // Mouth (animated when speaking)
  const my = h * 0.7;
  if (mood === 'oops' && mouthOpen < 0.15) {
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(w / 2, my + 4, 24, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mouthOpen > 0.12) {
    const openH = 14 + mouthOpen * 36;
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(w / 2, my + 4, 48, openH, 0, 0, Math.PI * 2);
    ctx.fill();
    // Teeth highlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(w / 2, my - openH * 0.42, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Charismatic smile
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(w / 2, my - 22, 58, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }
}

function wrapText(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (words.length <= 1) return [String(text || '')];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        current = words.slice(i).join(' ');
        break;
      }
    }
  }
  lines.push(current);
  return lines;
}

function drawWordCard(canvas, player, isTurn) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const isHidden = Boolean(player.wordHidden);

  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  if (isHidden) {
    bgGrad.addColorStop(0, '#312e81');
    bgGrad.addColorStop(1, '#1e1b4b');
  } else {
    bgGrad.addColorStop(0, '#fffbeb');
    bgGrad.addColorStop(1, '#fef3c7');
  }

  roundRect(ctx, 14, 14, w - 28, h - 28, 34);
  ctx.fillStyle = bgGrad;
  ctx.fill();

  ctx.lineWidth = isTurn ? 14 : 9;
  ctx.strokeStyle = isHidden ? '#f59e0b' : isTurn ? '#f59e0b' : player.color;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (isHidden) {
    if (player.hintMask) {
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 26px system-ui, -apple-system, Segoe UI, sans-serif';
      const hintTitle = (player.hintLevel || 0) >= 2 ? '💡 1. I OSTATNIA LITERA' : '💡 PODPOWIEDŹ (1. LITERA)';
      ctx.fillText(hintTitle, w / 2, 62);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 52px monospace';
      ctx.fillText(player.hintMask, w / 2, 152, w - 90);
    } else {
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 28px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText('HASŁO TWOJEJ DRUŻYNY', w / 2, 64);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 106px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText('? ? ?', w / 2, 158);
    }
    return;
  }

  const label = player.wordCategory ? player.wordCategory.toUpperCase() : 'HASŁO';
  ctx.fillStyle = '#475569';
  ctx.font = '800 26px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(label, w / 2, 58);

  const wordText = String(player.word || '').toUpperCase();
  ctx.fillStyle = '#0f172a';
  let fontSize = 80;
  ctx.font = `900 ${fontSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
  let lines = wrapText(ctx, wordText, w - 104, 2);

  if (lines.length === 1) {
    while (ctx.measureText(lines[0]).width > w - 104 && fontSize > 40) {
      fontSize -= 4;
      ctx.font = `900 ${fontSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
    }
    ctx.fillText(lines[0], w / 2, 150, w - 96);
  } else {
    fontSize = 56;
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
    lines = wrapText(ctx, wordText, w - 104, 2);
    if (lines.length === 1) {
      ctx.fillText(lines[0], w / 2, 150, w - 96);
    } else {
      ctx.fillText(lines[0], w / 2, 126, w - 96);
      ctx.fillText(lines[1], w / 2, 184, w - 96);
    }
  }
}

function buildHumanFigure({ suitColor, accentColor, hairColor, skinTone, isHost = false, ovalAlpha, avatar = null }) {
  const charGroup = new THREE.Group();
  const av = !isHost && avatar && typeof avatar === 'object' ? avatar : {};
  const topType = isHost ? 'suit' : (av.top || 'suit');
  const pantsType = isHost ? 'classic' : (av.pants || 'classic');
  const hatType = isHost ? 'none' : (av.hat || 'none');
  const accType = isHost ? 'none' : (av.accessory || 'none');

  // Determine main top color
  let resolvedTopCol;
  if (isHost) {
    resolvedTopCol = new THREE.Color(suitColor);
  } else if (av.topColor && av.topColor !== 'team') {
    resolvedTopCol = new THREE.Color(av.topColor);
  } else if (topType === 'tuxedo') {
    resolvedTopCol = new THREE.Color('#111827');
  } else if (topType === 'jacket') {
    resolvedTopCol = new THREE.Color('#1a1d26');
  } else if (topType === 'hoodie' || topType === 'tshirt' || topType === 'jersey') {
    resolvedTopCol = new THREE.Color(accentColor);
  } else {
    resolvedTopCol = new THREE.Color(suitColor);
  }

  const suitMat = new THREE.MeshStandardMaterial({
    color: resolvedTopCol,
    roughness: topType === 'jacket' ? 0.32 : 0.52,
    metalness: topType === 'jacket' ? 0.28 : 0.08
  });
  const lapelMat = new THREE.MeshStandardMaterial({
    color: isHost
      ? '#d97706'
      : topType === 'tuxedo'
        ? '#090d16'
        : resolvedTopCol.clone().multiplyScalar(0.55),
    roughness: topType === 'tuxedo' ? 0.18 : 0.3,
    metalness: isHost ? 0.55 : topType === 'tuxedo' ? 0.45 : 0.2
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.58, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.68, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.3,
    roughness: 0.28
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#92400e',
    emissiveIntensity: 0.35,
    metalness: 0.9,
    roughness: 0.18
  });

  // Pants & Shoes materials by pantsType
  const pantsPalette = {
    classic: { leg: '#111827', shoe: '#09090b', rough: 0.65 },
    jeans:   { leg: '#1d4ed8', shoe: '#f8fafc', rough: 0.78 },
    track:   { leg: '#18181b', shoe: '#e2e8f0', rough: 0.58 },
    cargo:   { leg: '#4d5d3b', shoe: '#451a03', rough: 0.82 },
    chinos:  { leg: '#c2a278', shoe: '#5c3a21', rough: 0.72 },
    shorts:  { leg: '#1e293b', shoe: '#f1f5f9', rough: 0.65 }
  };
  const pStyle = pantsPalette[pantsType] || pantsPalette.classic;
  const pantsMat = new THREE.MeshStandardMaterial({ color: pStyle.leg, roughness: pStyle.rough });
  const shoeMat = new THREE.MeshStandardMaterial({ color: pStyle.shoe, roughness: 0.35 });

  // Legs & shoes
  for (const lx of [-0.15, 0.15]) {
    if (pantsType === 'shorts') {
      const upperLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.28, 8, 12), pantsMat);
      upperLeg.position.set(lx, 0.68, 0);
      upperLeg.castShadow = true;
      charGroup.add(upperLeg);

      const lowerLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.34, 8, 12), skinMat);
      lowerLeg.position.set(lx, 0.34, 0);
      lowerLeg.castShadow = true;
      charGroup.add(lowerLeg);

      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.09, 0.13, 12), shirtMat);
      sock.position.set(lx, 0.14, 0);
      charGroup.add(sock);
    } else {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.68, 8, 12), pantsMat);
      leg.position.set(lx, 0.48, 0);
      leg.castShadow = true;
      charGroup.add(leg);

      if (pantsType === 'track') {
        const side = lx < 0 ? -1 : 1;
        for (const zOff of [-0.028, 0.028]) {
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.74, 0.018), shirtMat);
          stripe.position.set(lx + side * 0.105, 0.48, zOff);
          charGroup.add(stripe);
        }
      } else if (pantsType === 'cargo') {
        const side = lx < 0 ? -1 : 1;
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.14), pantsMat);
        pocket.position.set(lx + side * 0.11, 0.58, 0.01);
        charGroup.add(pocket);
      }
    }

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.09, 0.29), shoeMat);
    shoe.position.set(lx, 0.05, 0.06);
    charGroup.add(shoe);

    if (pantsType === 'jeans' || pantsType === 'shorts' || pantsType === 'track') {
      const sole = new THREE.Mesh(
        new THREE.BoxGeometry(0.176, 0.028, 0.296),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 })
      );
      sole.position.set(lx, 0.014, 0.06);
      charGroup.add(sole);
    }
  }

  // Hips / pelvis (matches pants for jeans/chinos/cargo/shorts/track, or suit for suit/tuxedo)
  const hipsMat = (topType === 'suit' || topType === 'tuxedo') && pantsType === 'classic' ? suitMat : pantsMat;
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.24, 20), hipsMat);
  hips.scale.set(1, 1, 0.72);
  hips.position.set(0, 0.94, 0);
  charGroup.add(hips);

  // Belt for jeans / chinos / cargo
  if (pantsType === 'jeans' || pantsType === 'chinos' || pantsType === 'cargo') {
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.308, 0.308, 0.055, 20),
      new THREE.MeshStandardMaterial({ color: pantsType === 'chinos' ? '#5c3a21' : '#18181b', roughness: 0.45 })
    );
    belt.scale.set(1, 1, 0.73);
    belt.position.set(0, 1.01, 0);
    charGroup.add(belt);

    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.06, 0.03),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.2 })
    );
    buckle.position.set(0, 1.01, 0.228);
    charGroup.add(buckle);
  }

  // Upper body pivot (for subtle breathing & shrug)
  const upperPivot = new THREE.Group();
  upperPivot.position.set(0, 1.02, 0);
  charGroup.add(upperPivot);

  // Tailored torso
  const torsoTopR = topType === 'hoodie' ? 0.415 : 0.39;
  const torsoBotR = topType === 'hoodie' ? 0.33 : 0.29;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(torsoTopR, torsoBotR, 0.82, 24), suitMat);
  torso.scale.set(1, 1, 0.72);
  torso.position.set(0, 0.4, 0);
  torso.castShadow = true;
  upperPivot.add(torso);

  // Natural rounded shoulders
  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.52, 10, 16), suitMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.scale.set(1, 1, 0.82);
  shoulders.position.set(0, 0.74, 0);
  shoulders.castShadow = true;
  upperPivot.add(shoulders);

  // Outfit-specific torso details
  if (topType === 'suit' || topType === 'tuxedo') {
    const shirt = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.44, 4), shirtMat);
    shirt.rotation.z = Math.PI;
    shirt.rotation.y = Math.PI / 4;
    shirt.scale.set(1, 1, 0.32);
    shirt.position.set(0, 0.58, 0.245);
    upperPivot.add(shirt);

    for (const sx of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.04), lapelMat);
      lapel.position.set(sx * 0.12, 0.57, 0.25);
      lapel.rotation.z = sx * -0.22;
      upperPivot.add(lapel);
    }

    if (isHost || topType === 'tuxedo') {
      const bowCol = isHost ? accentMat : new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.3 });
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), bowCol);
      knot.position.set(0, 0.75, 0.285);
      upperPivot.add(knot);
      for (const sx of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 6), bowCol);
        wing.rotation.z = sx * (Math.PI / 2);
        wing.position.set(sx * 0.07, 0.75, 0.285);
        upperPivot.add(wing);
      }
    } else {
      const tie = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 4), accentMat);
      tie.rotation.z = Math.PI;
      tie.rotation.y = Math.PI / 4;
      tie.scale.set(1, 1, 0.25);
      tie.position.set(0, 0.55, 0.28);
      upperPivot.add(tie);
    }
  } else if (topType === 'hoodie') {
    // Kangaroo pocket
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.07), lapelMat);
    pocket.position.set(0, 0.22, 0.245);
    upperPivot.add(pocket);
    // White drawstrings
    for (const sx of [-0.08, 0.08]) {
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 8), shirtMat);
      str.position.set(sx, 0.65, 0.285);
      upperPivot.add(str);
    }
    // Hood resting behind neck
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.09, 10, 18, Math.PI * 1.15), suitMat);
    hood.rotation.x = Math.PI / 2 + 0.35;
    hood.rotation.z = Math.PI * 0.92;
    hood.position.set(0, 0.86, -0.06);
    upperPivot.add(hood);
  } else if (topType === 'jacket') {
    // Inner white T-shirt strip
    const innerTee = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.04), shirtMat);
    innerTee.position.set(0, 0.42, 0.25);
    upperPivot.add(innerTee);
    // Metallic zipper edges
    const zipMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.25 });
    for (const sx of [-0.11, 0.11]) {
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.72, 0.05), zipMat);
      zip.position.set(sx, 0.42, 0.255);
      upperPivot.add(zip);
    }
    // Popped collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16, Math.PI * 1.25), suitMat);
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = Math.PI * 0.87;
    collar.position.set(0, 0.84, -0.02);
    upperPivot.add(collar);
  } else if (topType === 'tshirt') {
    // Crew collar + chest horizontal stripe
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.028, 8, 18), lapelMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.82, 0.01);
    upperPivot.add(collar);
    const chestBand = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.345, 0.14, 24), shirtMat);
    chestBand.scale.set(1.01, 1, 0.73);
    chestBand.position.set(0, 0.52, 0);
    upperPivot.add(chestBand);
  } else if (topType === 'jersey') {
    // Sporty collar + vertical accent stripe + shoulder trims
    const vCollar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.03, 8, 18), shirtMat);
    vCollar.rotation.x = Math.PI / 2;
    vCollar.position.set(0, 0.82, 0.01);
    upperPivot.add(vCollar);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.04), shirtMat);
    stripe.position.set(0, 0.42, 0.258);
    upperPivot.add(stripe);
    for (const sx of [-0.3, 0.3]) {
      const shStripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.26), shirtMat);
      shStripe.position.set(sx, 0.86, 0);
      upperPivot.add(shStripe);
    }
  }

  // Articulated arms (short sleeves for tshirt & jersey!)
  const isShortSleeve = topType === 'tshirt' || topType === 'jersey';
  const makeArm = (side) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.44, 0.72, 0.0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.32, 8, 12), suitMat);
    upper.position.set(side * 0.02, -0.18, 0.06);
    upper.rotation.x = -0.35;
    upper.rotation.z = side * 0.14;
    upper.castShadow = true;
    shoulderPivot.add(upper);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(side * 0.06, -0.34, 0.13);
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.078, 0.28, 8, 12),
      isShortSleeve ? skinMat : suitMat
    );
    forearm.position.set(-side * 0.03, -0.1, 0.16);
    forearm.rotation.x = -1.05;
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 12), skinMat);
    hand.scale.set(0.95, 0.85, 1.15);
    hand.position.set(-side * 0.05, -0.18, 0.34);
    elbowPivot.add(hand);

    return { shoulderPivot, elbowPivot, hand };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  upperPivot.add(leftArm.shoulderPivot, rightArm.shoulderPivot);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.14, 0.22, 16), skinMat);
  neck.position.set(0, 0.9, 0.01);
  upperPivot.add(neck);

  // Torso Accessories
  if (accType === 'chain') {
    const chainRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.024, 10, 24), goldMat);
    chainRing.rotation.x = Math.PI / 2 + 0.45;
    chainRing.position.set(0, 0.77, 0.09);
    upperPivot.add(chainRing);
    const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 18), goldMat);
    medal.rotation.x = Math.PI / 2;
    medal.position.set(0, 0.58, 0.295);
    upperPivot.add(medal);
  } else if (accType === 'scarf') {
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.85 });
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.068, 10, 20), scarfMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, 0.84, 0.02);
    upperPivot.add(wrap);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.36, 0.055), scarfMat);
    tail.position.set(0.13, 0.64, 0.265);
    tail.rotation.z = -0.08;
    upperPivot.add(tail);
  } else if (accType === 'bowtie') {
    const bigBowMat = new THREE.MeshStandardMaterial({ color: '#ec4899', emissive: '#9d174d', emissiveIntensity: 0.25, roughness: 0.35 });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), bigBowMat);
    knot.position.set(0, 0.8, 0.29);
    upperPivot.add(knot);
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.19, 6), bigBowMat);
      wing.rotation.z = sx * (Math.PI / 2);
      wing.position.set(sx * 0.115, 0.8, 0.29);
      upperPivot.add(wing);
    }
  } else if (accType === 'wings') {
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      roughness: 0.3
    });
    for (const sx of [-1, 1]) {
      const wingGrp = new THREE.Group();
      wingGrp.position.set(sx * 0.16, 0.62, -0.27);
      wingGrp.rotation.y = sx * -0.45;
      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(new THREE.BoxGeometry(0.62 - f * 0.12, 0.17, 0.04), wingMat);
        feather.position.set(sx * (0.34 - f * 0.05), 0.16 - f * 0.17, -f * 0.02);
        feather.rotation.z = sx * (0.35 - f * 0.16);
        wingGrp.add(feather);
      }
      upperPivot.add(wingGrp);
    }
  } else if (accType === 'backpack') {
    const packMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.22), packMat);
    pack.position.set(0, 0.48, -0.35);
    upperPivot.add(pack);
    const frontP = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.08), accentMat);
    frontP.position.set(0, 0.34, -0.48);
    upperPivot.add(frontP);
    for (const sx of [-0.22, 0.22]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 16, Math.PI), packMat);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 0.62, 0.02);
      upperPivot.add(strap);
    }
  }

  // Head group (natural stylized human ovoid head!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0.03);
  upperPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.49, 32, 26), skinMat);
  cranium.scale.set(0.9, 1.08, 0.92);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), skinMat);
    ear.scale.set(0.48, 0.95, 0.65);
    ear.position.set(sx * 0.44, -0.02, -0.02);
    headGroup.add(ear);
  }

  // Stylized hair cap (hide top quiff when wearing tall/covering hats)
  const hideQuiff = hatType !== 'none' && hatType !== 'headphones' && hatType !== 'crown';
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.515, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCrown.scale.set(0.93, 1.05, 0.96);
  hairCrown.position.set(0, 0.05, -0.03);
  hairCrown.rotation.x = -0.22;
  headGroup.add(hairCrown);

  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.505, 24, 18, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.22, Math.PI * 0.62),
    hairMat
  );
  hairBack.scale.set(0.93, 1.05, 0.96);
  hairBack.rotation.y = Math.PI;
  hairBack.position.set(0, -0.02, -0.01);
  headGroup.add(hairBack);

  if (!hideQuiff) {
    const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), hairMat);
    quiff.scale.set(1.55, 0.48, 0.65);
    quiff.position.set(0, 0.51, 0.08);
    quiff.rotation.x = 0.2;
    headGroup.add(quiff);
  }

  // Hats & Headgear
  if (hatType === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.55 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.49, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
    dome.scale.set(0.94, 0.92, 0.96);
    dome.position.set(0, 0.16, 0);
    headGroup.add(dome);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.045, 20, 1, false, -Math.PI * 0.38, Math.PI * 0.76), capMat);
    visor.position.set(0, 0.34, 0.29);
    visor.rotation.x = 0.14;
    headGroup.add(visor);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), shirtMat);
    btn.position.set(0, 0.62, 0);
    headGroup.add(btn);
  } else if (hatType === 'beanie') {
    const beanieMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.9 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.495, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54), beanieMat);
    dome.scale.set(0.95, 1.05, 0.96);
    dome.position.set(0, 0.15, -0.02);
    headGroup.add(dome);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.445, 0.075, 10, 24), beanieMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.scale.set(0.95, 1.0, 1);
    cuff.position.set(0, 0.32, -0.01);
    headGroup.add(cuff);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), shirtMat);
    pom.position.set(0, 0.71, -0.04);
    headGroup.add(pom);
  } else if (hatType === 'tophat') {
    const hatBlack = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.38 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.045, 28), hatBlack);
    brim.position.set(0, 0.47, 0);
    headGroup.add(brim);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.37, 0.56, 24), hatBlack);
    cyl.position.set(0, 0.76, 0);
    headGroup.add(cyl);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.38, 0.1, 24), goldMat);
    band.position.set(0, 0.54, 0);
    headGroup.add(band);
  } else if (hatType === 'cowboy') {
    const leather = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.78 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.66, 0.04, 28), leather);
    brim.scale.set(0.95, 1, 1.12);
    brim.position.set(0, 0.44, 0);
    headGroup.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.41, 0.34, 20), leather);
    crown.position.set(0, 0.62, 0);
    headGroup.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.405, 0.41, 0.065, 20), goldMat);
    band.position.set(0, 0.49, 0);
    headGroup.add(band);
  } else if (hatType === 'headphones') {
    const hpMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.5 });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.048, 10, 26, Math.PI), hpMat);
    arc.position.set(0, 0.06, 0);
    headGroup.add(arc);
    for (const sx of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 18), hpMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx * 0.49, 0.02, 0);
      headGroup.add(cup);
      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 18), accentMat);
      glowRing.rotation.y = Math.PI / 2;
      glowRing.position.set(sx * 0.555, 0.02, 0);
      headGroup.add(glowRing);
    }
  } else if (hatType === 'wizard') {
    const wizMat = new THREE.MeshStandardMaterial({ color: '#4c1d95', roughness: 0.65 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.04, 28), wizMat);
    brim.position.set(0, 0.44, 0);
    headGroup.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.86, 22), wizMat);
    cone.position.set(0, 0.86, -0.04);
    cone.rotation.x = -0.14;
    headGroup.add(cone);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.08, 22), goldMat);
    band.position.set(0, 0.5, -0.01);
    headGroup.add(band);
  }

  // Gleaming 3D golden crown (shown when isChampion OR when player chose hat === 'crown')
  let crownGroup = null;
  if (!isHost) {
    crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.6, 0.02);
    crownGroup.visible = hatType === 'crown';
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.16, 18), goldMat);
    crownGroup.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 6), goldMat);
      spike.position.set(Math.sin(a) * 0.26, 0.17, Math.cos(a) * 0.26);
      crownGroup.add(spike);
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 8, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ef4444' : '#00d4ff' })
      );
      gem.position.set(Math.sin(a) * 0.31, 0.0, Math.cos(a) * 0.31);
      crownGroup.add(gem);
    }
    headGroup.add(crownGroup);
  }

  // Face Accessories (sunglasses / golden glasses)
  if (accType === 'sunglasses' || accType === 'glasses') {
    const isSun = accType === 'sunglasses';
    const frameMat = isSun
      ? new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.2, metalness: 0.4 })
      : goldMat;
    const lensMat = isSun
      ? new THREE.MeshStandardMaterial({ color: '#020617', roughness: 0.1, metalness: 0.75 })
      : new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.28, roughness: 0.1 });

    const gGroup = new THREE.Group();
    gGroup.position.set(0, 0.09, 0.475);
    for (const sx of [-0.145, 0.145]) {
      if (isSun) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.115, 0.024), lensMat);
        lens.position.set(sx, 0, 0);
        gGroup.add(lens);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.132, 0.018), frameMat);
        rim.position.set(sx, 0, -0.004);
        gGroup.add(rim);
      } else {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.014, 8, 20), frameMat);
        ring.position.set(sx, 0, 0);
        gGroup.add(ring);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.088, 20), lensMat);
        lens.position.set(sx, 0, -0.002);
        gGroup.add(lens);
      }
      // Side temple arm
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.44), frameMat);
      arm.position.set(sx > 0 ? 0.26 : -0.26, 0.01, -0.22);
      gGroup.add(arm);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.022), frameMat);
    bridge.position.set(0, 0.02, 0);
    gGroup.add(bridge);
    headGroup.add(gGroup);
  }

  // Oval face plane (where live webcam OR animated host face sits!)
  const faceMat = new THREE.MeshBasicMaterial({
    transparent: true,
    alphaMap: ovalAlpha,
    toneMapped: false
  });
  const faceMesh = new THREE.Mesh(new THREE.CircleGeometry(0.44, 44), faceMat);
  faceMesh.scale.set(0.86, 1.03, 1);
  faceMesh.position.set(0, -0.01, 0.455);
  headGroup.add(faceMesh);

  // Thin subtle glowing oval rim around face (lights up on active turn)
  const faceRimMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: isHost ? 0.18 : 0.45
  });
  const faceRim = new THREE.Mesh(new THREE.RingGeometry(0.415, 0.445, 44), faceRimMat);
  faceRim.scale.set(0.86, 1.03, 1);
  faceRim.position.set(0, -0.01, 0.458);
  headGroup.add(faceRim);

  // Host props: handheld mic in right hand & gold cue card in left
  if (isHost) {
    const micHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.018, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.8, roughness: 0.2 })
    );
    micHandle.position.set(0, 0.08, 0.04);
    micHandle.rotation.x = -0.35;
    rightArm.hand.add(micHandle);

    const micHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.25 })
    );
    micHead.position.set(0, 0.19, 0.0);
    rightArm.hand.add(micHead);

    const card = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.16, 0.015),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35, metalness: 0.3 })
    );
    card.position.set(0, 0.06, 0.05);
    card.rotation.x = -0.6;
    leftArm.hand.add(card);
  }

  return {
    charGroup,
    upperPivot,
    headGroup,
    leftArm,
    rightArm,
    faceMesh,
    faceMat,
    faceRimMat,
    suitMat,
    lapelMat,
    accentMat,
    crownGroup
  };
}

export class Studio3D {
  constructor(container) {
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#09050c');
    this.scene.fog = new THREE.FogExp2('#09050c', 0.0105);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 160);
    this.camera.position.set(0, 5.2, 16.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    container.appendChild(this.renderer.domElement);

    this.camPosGoal = new THREE.Vector3(0.6, 5.2, 18.2);
    this.camTargetGoal = new THREE.Vector3(0.8, 2.7, -7.8);
    this.camTargetCurr = this.camTargetGoal.clone();
    this.baseCamPos = this.camPosGoal.clone();
    this.camera.position.copy(this.camPosGoal);
    this.camera.lookAt(this.camTargetCurr);

    this.ovalAlpha = createOvalAlphaMap();
    this.teamImages = new Map();
    this.rigs = new Map();
    this.videoElements = new Map();
    this.videoTextures = new Map();
    this.confetti = [];
    this.confettiGeo = new THREE.PlaneGeometry(0.18, 0.1);
    this.confettiMats = ['#fbbf24', '#00d4ff', '#ff4d6d', '#34d399', '#a855f7', '#ffffff'].map(
      (col) => new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    this._tmpFinalPos = new THREE.Vector3();
    this._tmpSpotVec = new THREE.Vector3();
    this._tmpCardWorld = new THREE.Vector3();
    this._lastHostBlink = false;
    this._lastHostSpeaking = false;
    this._lastHostMood = 'normal';
    this.marqueeBulbs = [];
    this.cameraReels = [];
    this.sweepBeams = [];
    this.audienceGroup = null;
    this.audienceCheerTimer = 0;
    this.selfId = null;
    this.roomState = null;
    this.isDemo = true;
    this.currentShot = { shot: 'wide_stage', targetId: null };
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.clock = new THREE.Clock();

    // Host animation state
    this.hostSpeakTimer = 0;
    this.hostMood = 'normal';
    this.hostBlinkTimer = 2.5;
    this.hostIsBlinking = false;
    this.hostFaceAccum = 0;

    this._onResize = () => {
      const cw = this.container.clientWidth || window.innerWidth;
      const ch = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = cw / ch;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(cw, ch);
    };
    window.addEventListener('resize', this._onResize);

    this._buildCinemaHall();
    this._buildCinemaProps();
    this._buildHostNPC();
    this.setDemoMode(true);
    this._animate();
  }

  _buildCinemaHall() {
    // --- LIGHTING (Warm cozy cinema + dramatic stage spots) ---
    const hemi = new THREE.HemisphereLight('#93c5fd', '#2d0e1a', 0.9);
    this.scene.add(hemi);

    const stageKey = new THREE.DirectionalLight('#fff7ed', 1.35);
    stageKey.position.set(4, 15, 10);
    stageKey.castShadow = true;
    stageKey.shadow.mapSize.set(2048, 2048);
    stageKey.shadow.camera.near = 2;
    stageKey.shadow.camera.far = 42;
    const d = 16;
    stageKey.shadow.camera.left = -d;
    stageKey.shadow.camera.right = d;
    stageKey.shadow.camera.top = d;
    stageKey.shadow.camera.bottom = -d;
    stageKey.shadow.bias = -0.0005;
    this.scene.add(stageKey);

    // Subtle warm auditorium wash
    const hallWarmL = new THREE.PointLight('#f59e0b', 55, 38, 1.4);
    hallWarmL.position.set(-16, 7.5, 10);
    this.scene.add(hallWarmL);

    const hallWarmR = new THREE.PointLight('#f59e0b', 55, 38, 1.4);
    hallWarmR.position.set(16, 7.5, 10);
    this.scene.add(hallWarmR);

    // Stage cool back rim
    const stageRim = new THREE.PointLight('#38bdf8', 50, 32, 1.4);
    stageRim.position.set(0, 8, -11);
    this.scene.add(stageRim);

    // Dynamic active-turn spotlight
    this.turnSpot = new THREE.SpotLight('#fff6d6', 140, 32, Math.PI * 0.16, 0.6, 1.2);
    this.turnSpot.position.set(0, 12.5, 2);
    this.turnSpotTarget = new THREE.Object3D();
    this.turnSpotTarget.position.set(0, 2, -6);
    this.scene.add(this.turnSpotTarget);
    this.turnSpot.target = this.turnSpotTarget;
    this.scene.add(this.turnSpot);

    // --- GRAND AUDITORIUM SHELL (60 wide x 66 deep x 22 high) ---
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#1b0d17',
      roughness: 0.85,
      metalness: 0.05
    });
    const carpetMat = new THREE.MeshStandardMaterial({
      color: '#2b0912',
      roughness: 0.92,
      metalness: 0.02
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#d97706',
      emissive: '#92400e',
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.75
    });

    // Lower auditorium floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(62, 68), carpetMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.1, 11);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Side red carpet runner glow
    const runnerMat = new THREE.MeshStandardMaterial({ color: '#4c0d1c', roughness: 0.9 });
    for (const ax of [-10.8, 10.8]) {
      const runner = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 36), runnerMat);
      runner.rotation.x = -Math.PI / 2;
      runner.position.set(ax, -1.08, 16);
      this.scene.add(runner);
    }

    // Side walls
    for (const sx of [-1, 1]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.9, 23, 68), wallMat);
      sideWall.position.set(sx * 30, 10, 11);
      this.scene.add(sideWall);

      // Decorative vertical acoustic ribs & glowing amber cinema sconces
      for (let i = 0; i < 10; i++) {
        const z = -16 + i * 6.0;
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 20.5, 0.8),
          new THREE.MeshStandardMaterial({ color: '#11070f', roughness: 0.6 })
        );
        rib.position.set(sx * 29.3, 9.2, z);
        this.scene.add(rib);

        if (i > 0 && i < 9) {
          const sconce = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 2.7, 0.38),
            new THREE.MeshBasicMaterial({ color: '#fbbf24' })
          );
          sconce.position.set(sx * 29.0, 7.6 + i * 0.32, z);
          this.scene.add(sconce);

          const sconceCap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.48), goldMat);
          sconceCap.position.set(sx * 29.0, 9.0 + i * 0.32, z);
          this.scene.add(sconceCap);
        }
      }
    }

    // Front & back walls
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(62, 23, 1.2), wallMat);
    frontWall.position.set(0, 10, -21.5);
    this.scene.add(frontWall);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(62, 23, 1.2), wallMat);
    backWall.position.set(0, 10, 42.5);
    this.scene.add(backWall);

    // Ceiling
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(62, 68),
      new THREE.MeshStandardMaterial({ color: '#07040b', roughness: 0.95 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 21, 11);
    this.scene.add(ceiling);

    // Starry cinema ceiling lights
    const starCount = 300;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 54;
      starPos[i * 3 + 1] = 20.8;
      starPos[i * 3 + 2] = -18 + Math.random() * 58;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#fde68a', size: 0.19, transparent: true, opacity: 0.72 })
    );
    this.scene.add(stars);

    // --- GRAND ELEVATED STAGE (top at y = 0) ---
    const stageTex = createStageFloorTexture();
    const stageTopMat = new THREE.MeshStandardMaterial({
      map: stageTex,
      roughness: 0.28,
      metalness: 0.3
    });
    const stageFrontMat = new THREE.MeshStandardMaterial({
      color: '#1a0c15',
      roughness: 0.55,
      metalness: 0.2
    });
    const stageMain = new THREE.Mesh(
      new THREE.BoxGeometry(44, 1.1, 17),
      [stageFrontMat, stageFrontMat, stageTopMat, stageFrontMat, stageFrontMat, stageFrontMat]
    );
    stageMain.position.set(0, -0.55, -10.5);
    stageMain.receiveShadow = true;
    this.scene.add(stageMain);

    // Golden LED lip along the front of the stage
    const stageLip = new THREE.Mesh(
      new THREE.BoxGeometry(44.2, 0.1, 0.14),
      new THREE.MeshBasicMaterial({ color: '#fbbf24' })
    );
    stageLip.position.set(0, -0.02, -1.98);
    this.scene.add(stageLip);

    // Wide grand stage steps leading down to the auditorium
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(12.5 - s * 0.4, 0.32, 0.7),
        runnerMat
      );
      step.position.set(0, -0.22 - s * 0.32, -1.65 + s * 0.65);
      step.receiveShadow = true;
      this.scene.add(step);

      const stepGlow = new THREE.Mesh(
        new THREE.BoxGeometry(12.5 - s * 0.4, 0.035, 0.045),
        new THREE.MeshBasicMaterial({ color: '#f59e0b' })
      );
      stepGlow.position.set(0, -0.06 - s * 0.32, -1.28 + s * 0.65);
      this.scene.add(stepGlow);
    }

    // --- GIANT CINEMA SCREEN & RED VELVET CURTAINS ---
    this.screenCanvas = document.createElement('canvas');
    this.screenCanvas.width = 1280;
    this.screenCanvas.height = 580;
    drawCinemaScreen(this.screenCanvas, 'CZOŁKO STUDIO', 'WIELKA GALA NA ŻYWO');
    this.screenTex = new THREE.CanvasTexture(this.screenCanvas);
    this.screenTex.colorSpace = THREE.SRGBColorSpace;

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(30.5, 13.8),
      new THREE.MeshBasicMaterial({ map: this.screenTex, toneMapped: false })
    );
    screenMesh.position.set(0, 7.8, -19.2);
    this.scene.add(screenMesh);

    // Heavy pleated red velvet theatrical curtains flanking the screen
    const curtainMat = new THREE.MeshStandardMaterial({
      color: '#7f1d1d',
      roughness: 0.82,
      metalness: 0.05
    });
    const pleatGeo = new THREE.CylinderGeometry(0.68, 0.76, 18.5, 12);
    for (const side of [-1, 1]) {
      for (let p = 0; p < 8; p++) {
        const pleat = new THREE.Mesh(pleatGeo, curtainMat);
        pleat.position.set(side * (15.6 + p * 0.98), 8.8, -18.5 + (p % 2) * 0.3);
        this.scene.add(pleat);
      }
      // Golden curtain tassel band
      const band = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.26, 1.0), goldMat);
      band.position.set(side * 18.6, 5.2, -18.4);
      this.scene.add(band);
    }

    // Upper draped valance curtain
    const valance = new THREE.Mesh(new THREE.BoxGeometry(46, 2.3, 1.4), curtainMat);
    valance.position.set(0, 15.8, -18.2);
    this.scene.add(valance);
    const valanceTrim = new THREE.Mesh(new THREE.BoxGeometry(46, 0.16, 1.45), goldMat);
    valanceTrim.position.set(0, 14.68, -18.18);
    this.scene.add(valanceTrim);

    // Overhead dark lighting truss bar
    const truss = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.32, 0.32),
      new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.8, roughness: 0.3 })
    );
    truss.position.set(0, 15.2, -1.5);
    this.scene.add(truss);

    // --- TIERED RED VELVET CINEMA SEATING (10 rows, InstancedMesh for 60 FPS!) ---
    const rows = 10;
    const seatCoords = [];
    const riserMat = new THREE.MeshStandardMaterial({ color: '#210710', roughness: 0.9 });
    const stripGlowMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });

    for (let r = 0; r < rows; r++) {
      const z = 5.6 + r * 3.0;
      const y = -0.65 + r * 0.82;

      // Riser platform
      const riser = new THREE.Mesh(new THREE.BoxGeometry(58, y + 1.1, 3.0), riserMat);
      riser.position.set(0, (y - 1.1) / 2, z);
      riser.receiveShadow = true;
      this.scene.add(riser);

      // Subtle glowing amber riser step lights
      const strip = new THREE.Mesh(new THREE.BoxGeometry(56, 0.045, 0.045), stripGlowMat);
      strip.position.set(0, y - 0.02, z - 1.5);
      this.scene.add(strip);

      // Left block, wide center block, right block
      for (let x = -23.5; x <= 23.5; x += 1.55) {
        if (Math.abs(Math.abs(x) - 10.8) < 1.45) continue; // aisle gap
        seatCoords.push({ x, y, z });
      }
    }

    const velvetMat = new THREE.MeshStandardMaterial({ color: '#881337', roughness: 0.85, metalness: 0.04 });
    const armMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.5 });

    const cushionGeo = new THREE.BoxGeometry(1.08, 0.24, 0.92);
    const backGeo = new THREE.BoxGeometry(1.12, 1.12, 0.24);
    const armGeo = new THREE.BoxGeometry(0.14, 0.45, 0.88);

    const cushionInst = new THREE.InstancedMesh(cushionGeo, velvetMat, seatCoords.length);
    const backInst = new THREE.InstancedMesh(backGeo, velvetMat, seatCoords.length);
    const armInst = new THREE.InstancedMesh(armGeo, armMat, seatCoords.length * 2);

    const dummy = new THREE.Object3D();
    seatCoords.forEach((s, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(s.x, s.y + 0.46, s.z - 0.05);
      dummy.updateMatrix();
      cushionInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x, s.y + 0.98, s.z + 0.36);
      dummy.rotation.set(0.14, 0, 0);
      dummy.updateMatrix();
      backInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(s.x - 0.58, s.y + 0.65, s.z);
      dummy.updateMatrix();
      armInst.setMatrixAt(i * 2, dummy.matrix);

      dummy.position.set(s.x + 0.58, s.y + 0.65, s.z);
      dummy.updateMatrix();
      armInst.setMatrixAt(i * 2 + 1, dummy.matrix);
    });

    this.scene.add(cushionInst, backInst, armInst);

    // --- LIVE AUDIENCE SPECTATORS (~72% filled, InstancedMesh for 60 FPS!) ---
    const spectators = [];
    for (let i = 0; i < seatCoords.length; i++) {
      // Deterministic pseudo-random occupancy so it looks nicely filled and consistent
      const hash = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      const frac = hash - Math.floor(hash);
      if (frac < 0.72) spectators.push({ ...seatCoords[i], seed: frac });
    }

    const audienceGroup = new THREE.Group();
    const specTorsoGeo = new THREE.CapsuleGeometry(0.28, 0.36, 6, 10);
    const specHeadGeo = new THREE.SphereGeometry(0.22, 12, 10);
    const specHairGeo = new THREE.SphereGeometry(0.235, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const specMat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05 });

    const torsoInst = new THREE.InstancedMesh(specTorsoGeo, specMat, spectators.length);
    const headInst = new THREE.InstancedMesh(specHeadGeo, specMat, spectators.length);
    const hairInst = new THREE.InstancedMesh(specHairGeo, specMat, spectators.length);

    const jacketColors = ['#1e3a8a', '#312e81', '#0f766e', '#7c2d12', '#581c87', '#334155', '#4c1d95', '#14532d', '#701a75'];
    const skinColors = ['#f1c29b', '#e0ac84', '#c68b59', '#f6d2b5', '#d49a6a'];
    const hairColors = ['#111827', '#451a03', '#78350f', '#d4a76a', '#334155', '#1e1b4b'];
    const tmpCol = new THREE.Color();

    spectators.forEach((s, i) => {
      const hOff = (s.seed - 0.36) * 0.14;
      dummy.rotation.set(0, (s.seed - 0.36) * 0.25, 0);
      dummy.scale.set(1.05, 1, 0.72);
      dummy.position.set(s.x, s.y + 0.92 + hOff, s.z - 0.02);
      dummy.updateMatrix();
      torsoInst.setMatrixAt(i, dummy.matrix);
      tmpCol.set(jacketColors[i % jacketColors.length]);
      torsoInst.setColorAt(i, tmpCol);

      dummy.scale.set(0.92, 1.05, 0.95);
      dummy.position.set(s.x, s.y + 1.44 + hOff, s.z - 0.02);
      dummy.updateMatrix();
      headInst.setMatrixAt(i, dummy.matrix);
      tmpCol.set(skinColors[i % skinColors.length]);
      headInst.setColorAt(i, tmpCol);

      dummy.scale.set(0.95, 1.02, 0.98);
      dummy.position.set(s.x, s.y + 1.47 + hOff, s.z - 0.0);
      dummy.updateMatrix();
      hairInst.setMatrixAt(i, dummy.matrix);
      tmpCol.set(hairColors[i % hairColors.length]);
      hairInst.setColorAt(i, tmpCol);

      // Occasional tiny glowing phone screen held up in the dark auditorium
      if (i % 29 === 0) {
        const phone = new THREE.Mesh(
          new THREE.PlaneGeometry(0.14, 0.24),
          new THREE.MeshBasicMaterial({ color: '#bae6fd', side: THREE.DoubleSide })
        );
        phone.position.set(s.x + 0.22, s.y + 1.68 + hOff, s.z - 0.22);
        phone.rotation.y = 0.2;
        audienceGroup.add(phone);
      }
    });

    torsoInst.instanceColor.needsUpdate = true;
    headInst.instanceColor.needsUpdate = true;
    hairInst.instanceColor.needsUpdate = true;
    audienceGroup.add(torsoInst, headInst, hairInst);
    this.audienceGroup = audienceGroup;
    this.scene.add(audienceGroup);

    // Floating dust motes in the cinema light beams
    const dCount = 150;
    const dPos = new Float32Array(dCount * 3);
    for (let i = 0; i < dCount; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 32;
      dPos[i * 3 + 1] = 1 + Math.random() * 12;
      dPos[i * 3 + 2] = -12 + Math.random() * 24;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    this.dust = new THREE.Points(
      dGeo,
      new THREE.PointsMaterial({
        color: '#fde68a',
        size: 0.09,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.scene.add(this.dust);
  }

  _buildCinemaProps() {
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#92400e',
      emissiveIntensity: 0.4,
      metalness: 0.85,
      roughness: 0.2
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.7, roughness: 0.3 });
    const velvetMat = new THREE.MeshStandardMaterial({ color: '#881337', roughness: 0.85 });

    // 1. GOLDEN TROPHY (Puchar Czołko) on pedestal — front-right stage
    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(15.2, 0, -4.6);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 1.35, 24), darkMat);
    ped.position.y = 0.675;
    trophyGroup.add(ped);
    const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.12, 24), velvetMat);
    pedTop.position.y = 1.4;
    trophyGroup.add(pedTop);
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.04, 10, 32), new THREE.MeshBasicMaterial({ color: '#fbbf24' }));
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 1.46;
    trophyGroup.add(pedRing);

    const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.2, 18), darkMat);
    tBase.position.y = 1.56;
    trophyGroup.add(tBase);
    const tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.52, 14), goldMat);
    tStem.position.y = 1.9;
    trophyGroup.add(tStem);
    const tCup = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.62, 22), goldMat);
    tCup.position.y = 2.42;
    trophyGroup.add(tCup);
    for (const sx of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.038, 8, 18, Math.PI), goldMat);
      handle.rotation.z = sx * -Math.PI / 2;
      handle.position.set(sx * 0.36, 2.44, 0);
      trophyGroup.add(handle);
    }
    const tStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
    tStar.position.y = 2.95;
    trophyGroup.add(tStar);
    this.trophyStar = tStar;
    this.scene.add(trophyGroup);

    // 2. CINEMA CLAPPERBOARD (Klaps filmowy) on easel stand — right stage
    const clapGroup = new THREE.Group();
    clapGroup.position.set(17.9, 0, -6.5);
    clapGroup.rotation.y = -0.45;
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.4, 10), darkMat);
    stand.position.y = 0.7;
    clapGroup.add(stand);
    const standFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 16), darkMat);
    standFoot.position.y = 0.04;
    clapGroup.add(standFoot);

    const cCanvas = document.createElement('canvas');
    cCanvas.width = 512;
    cCanvas.height = 380;
    const cc = cCanvas.getContext('2d');
    cc.fillStyle = '#0f172a';
    cc.fillRect(0, 0, 512, 380);
    // Striped top bar
    for (let x = 0; x < 512; x += 64) {
      cc.fillStyle = (x / 64) % 2 === 0 ? '#ffffff' : '#09090b';
      cc.beginPath();
      cc.moveTo(x, 0);
      cc.lineTo(x + 48, 0);
      cc.lineTo(x + 28, 72);
      cc.lineTo(x - 20, 72);
      cc.closePath();
      cc.fill();
    }
    cc.strokeStyle = '#ffffff';
    cc.lineWidth = 4;
    cc.strokeRect(18, 92, 476, 266);
    cc.fillStyle = '#fbbf24';
    cc.font = '900 44px system-ui, sans-serif';
    cc.textAlign = 'center';
    cc.fillText('CZOŁKO 3D', 256, 165);
    cc.fillStyle = '#ffffff';
    cc.font = '700 28px monospace';
    cc.fillText('SCENA: 01   UJĘCIE: LIVE', 256, 235);
    cc.fillStyle = '#94a3b8';
    cc.font = '700 24px monospace';
    cc.fillText('REŻ: HUBERT', 256, 300);
    const cTex = new THREE.CanvasTexture(cCanvas);
    cTex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.12, 0.08),
      [darkMat, darkMat, darkMat, darkMat, new THREE.MeshBasicMaterial({ map: cTex }), darkMat]
    );
    board.position.y = 1.92;
    clapGroup.add(board);
    this.scene.add(clapGroup);

    // 3. VINTAGE 35MM CINEMA CAMERA ON TRIPOD — front-left stage
    const camProp = new THREE.Group();
    camProp.position.set(-16.8, 0, -4.0);
    camProp.rotation.y = 0.65;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 1.85, 8), darkMat);
      leg.position.set(Math.sin(a) * 0.36, 0.88, Math.cos(a) * 0.36);
      leg.rotation.z = Math.sin(a) * 0.38;
      leg.rotation.x = -Math.cos(a) * 0.38;
      camProp.add(leg);
    }
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 1.05), darkMat);
    camBody.position.set(0, 1.95, 0);
    camProp.add(camBody);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.42, 16), goldMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 1.95, 0.7);
    camProp.add(lens);
    for (const rz of [-0.28, 0.28]) {
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 18), darkMat);
      reel.rotation.z = Math.PI / 2;
      reel.position.set(0, 2.55, rz);
      const reelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.17, 10), goldMat);
      reel.add(reelHub);
      camProp.add(reel);
      this.cameraReels.push(reel);
    }
    const recDot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
    recDot.position.set(0.36, 2.15, 0.35);
    camProp.add(recDot);
    this.scene.add(camProp);

    // 4. GIANT STRIPED POPCORN BUCKET PROP — front-left aisle
    const popGroup = new THREE.Group();
    popGroup.position.set(-14.6, -1.1, 1.8);
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 512;
    pCanvas.height = 256;
    const pc = pCanvas.getContext('2d');
    for (let x = 0; x < 512; x += 64) {
      pc.fillStyle = (x / 64) % 2 === 0 ? '#dc2626' : '#fef2f2';
      pc.fillRect(x, 0, 64, 256);
    }
    pc.fillStyle = '#0f172a';
    roundRect(pc, 136, 78, 240, 100, 18);
    pc.fill();
    pc.fillStyle = '#fbbf24';
    pc.font = '900 42px system-ui, sans-serif';
    pc.textAlign = 'center';
    pc.fillText('POPCORN', 256, 142);
    const pTex = new THREE.CanvasTexture(pCanvas);
    pTex.colorSpace = THREE.SRGBColorSpace;
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.66, 1.9, 24),
      new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.45 })
    );
    bucket.position.y = 0.95;
    popGroup.add(bucket);
    const kernelMat = new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.75 });
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2;
      const r = (k % 3) * 0.28 + 0.1;
      const kernel = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (k % 2) * 0.08, 0), kernelMat);
      kernel.position.set(Math.cos(a) * r, 1.95 + (k % 3) * 0.14, Math.sin(a) * r);
      popGroup.add(kernel);
    }
    this.scene.add(popGroup);

    // 5. VELVET-ROPE STANCHIONS flanking the grand stairs
    for (const side of [-1, 1]) {
      for (const z of [-1.2, 0.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.05, 10), goldMat);
        post.position.set(side * 6.9, -0.58, z);
        this.scene.add(post);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), goldMat);
        knob.position.set(side * 6.9, -0.02, z);
        this.scene.add(knob);
      }
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8), velvetMat);
      rope.rotation.x = Math.PI / 2;
      rope.position.set(side * 6.9, -0.22, -0.4);
      this.scene.add(rope);
    }

    // 6. TWO ORNAMENTAL STAGE PALMS at far stage corners
    const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.65, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const palm = new THREE.Group();
      palm.position.set(side * 20.0, 0, -10.0);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.48, 1.05, 16), darkMat);
      pot.position.y = 0.525;
      palm.add(pot);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 3.2, 10), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 }));
      trunk.position.y = 2.4;
      palm.add(trunk);
      for (let f = 0; f < 7; f++) {
        const a = (f / 7) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 5), leafMat);
        frond.scale.set(1, 1, 0.18);
        frond.position.set(Math.sin(a) * 0.9, 4.1, Math.cos(a) * 0.9);
        frond.rotation.z = -Math.sin(a) * 0.95;
        frond.rotation.x = Math.cos(a) * 0.95;
        palm.add(frond);
      }
      this.scene.add(palm);
    }

    // 7. TWO SWEEPING FLOOR MOVING-HEAD SPOTLIGHTS
    for (const side of [-1, 1]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.8), darkMat);
      base.position.set(side * 19.2, 0.2, -3.0);
      this.scene.add(base);
      const beamMat = new THREE.MeshBasicMaterial({
        color: side === -1 ? '#38bdf8' : '#fbbf24',
        transparent: true,
        opacity: 0.045,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const pivot = new THREE.Group();
      pivot.position.set(side * 19.2, 0.45, -3.0);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 0.22, 19, 16, 1, true), beamMat);
      cone.position.y = 9.5;
      pivot.add(cone);
      this.scene.add(pivot);
      this.sweepBeams.push({ pivot, side });
    }

    // 8. GLOWING "ON AIR" NEON SIGN
    const oaCanvas = document.createElement('canvas');
    oaCanvas.width = 512;
    oaCanvas.height = 180;
    const oc = oaCanvas.getContext('2d');
    roundRect(oc, 12, 12, 488, 156, 28);
    oc.fillStyle = '#1f0509';
    oc.fill();
    oc.lineWidth = 10;
    oc.strokeStyle = '#ef4444';
    oc.stroke();
    oc.shadowColor = '#ef4444';
    oc.shadowBlur = 24;
    oc.fillStyle = '#fecaca';
    oc.font = '900 92px system-ui, sans-serif';
    oc.textAlign = 'center';
    oc.textBaseline = 'middle';
    oc.fillText('● ON AIR', 256, 94);
    const oaTex = new THREE.CanvasTexture(oaCanvas);
    oaTex.colorSpace = THREE.SRGBColorSpace;
    const onAir = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.6), new THREE.MeshBasicMaterial({ map: oaTex }));
    onAir.position.set(17.8, 12.2, -17.3);
    onAir.rotation.y = -0.22;
    this.scene.add(onAir);

    // 9. TWINKLING GOLDEN MARQUEE BULBS along the proscenium top
    const bulbGeo = new THREE.SphereGeometry(0.14, 8, 8);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set(-14.5 + (i / 23) * 29, 14.55, -17.4);
      this.scene.add(bulb);
      this.marqueeBulbs.push(mat);
    }
  }

  _buildHostNPC() {
    const group = new THREE.Group();
    group.position.set(-12.4, 0, -6.8);
    group.rotation.y = 0.42;

    // Warm spotlight beam for the Host
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.045,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.6, 12.5, 20, 1, true), beamMat);
    beam.position.set(0, 6.2, 0);
    group.add(beam);
    this.hostBeamMat = beamMat;

    // Sleek gold presenter podium
    const podiumMat = new THREE.MeshStandardMaterial({ color: '#171122', roughness: 0.3, metalness: 0.6 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#b45309',
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.7
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.88, 0.14, 24), goldMat);
    base.position.set(0, 0.07, 0.15);
    group.add(base);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.08, 20), podiumMat);
    col.position.set(0, 0.62, 0.15);
    col.castShadow = true;
    group.add(col);

    const top = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.1, 0.82), podiumMat);
    top.position.set(0, 1.2, 0.15);
    top.rotation.x = 0.08;
    group.add(top);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.04), goldMat);
    trim.position.set(0, 1.18, 0.56);
    group.add(trim);

    // Host nameplate
    const npCanvas = document.createElement('canvas');
    npCanvas.width = 512;
    npCanvas.height = 140;
    const ctx = npCanvas.getContext('2d');
    roundRect(ctx, 8, 8, 496, 124, 20);
    ctx.fillStyle = '#0f0a1a';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#f59e0b';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('★ PROWADZĄCY ★', 256, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px system-ui, sans-serif';
    ctx.fillText('HUBERT', 256, 92);
    const npTex = new THREE.CanvasTexture(npCanvas);
    npTex.colorSpace = THREE.SRGBColorSpace;
    const np = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.34), new THREE.MeshBasicMaterial({ map: npTex }));
    np.position.set(0, 0.88, 0.53);
    group.add(np);

    // Human Host figure (distinguished tuxedo + silver hair)
    const human = buildHumanFigure({
      suitColor: '#1e1b2e',
      accentColor: '#f59e0b',
      hairColor: '#94a3b8',
      skinTone: '#e8ba93',
      isHost: true,
      ovalAlpha: this.ovalAlpha
    });
    human.charGroup.position.set(0, 0, -0.48);
    human.charGroup.scale.setScalar(1.06);
    group.add(human.charGroup);

    this.hostFaceCanvas = document.createElement('canvas');
    this.hostFaceCanvas.width = 512;
    this.hostFaceCanvas.height = 512;
    drawHostFace(this.hostFaceCanvas, { mouthOpen: 0, blink: false, mood: 'normal' });
    this.hostFaceTex = new THREE.CanvasTexture(this.hostFaceCanvas);
    this.hostFaceTex.colorSpace = THREE.SRGBColorSpace;
    human.faceMat.map = this.hostFaceTex;
    human.faceMat.needsUpdate = true;

    this.hostHitBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 3.3, 1.5),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.hostHitBox.position.set(0, 1.65, -0.1);
    this.hostHitBox.userData.playerId = '__host__';
    group.add(this.hostHitBox);

    this.hostGroup = group;
    this.hostHuman = human;
    this.scene.add(group);
  }

  _updateCinemaScreen(title, subtitle, accent = '#f59e0b') {
    drawCinemaScreen(this.screenCanvas, title, subtitle, accent);
    this.screenTex.needsUpdate = true;
  }

  _createContestantRig(player) {
    const group = new THREE.Group();
    const color = new THREE.Color(player.color);

    // Floor halo
    const haloMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.28, 36), haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.015;
    group.add(halo);

    // Volumetric spotlight cone
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#fff3c4',
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 1.5, 12.5, 20, 1, true), beamMat);
    beam.position.set(0, 6.25, 0);
    group.add(beam);

    // Sleek TV-show podium
    const darkMetal = new THREE.MeshStandardMaterial({ color: '#14182b', roughness: 0.35, metalness: 0.65 });
    const counterMat = new THREE.MeshStandardMaterial({ color: '#202642', roughness: 0.25, metalness: 0.5 });
    const accentMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.75,
      roughness: 0.2
    });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.14, 1.02), darkMetal);
    plinth.position.set(0, 0.07, 0.12);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.02, 0.84), darkMetal);
    body.position.set(0, 0.62, 0.12);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    for (const sx of [-0.96, 0.96]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.94, 0.1), accentMat);
      strip.position.set(sx, 0.62, 0.5);
      group.add(strip);
    }

    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.11, 1.08), counterMat);
    counter.position.set(0, 1.17, 0.12);
    counter.castShadow = true;
    group.add(counter);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.045, 0.05), accentMat);
    trim.position.set(0, 1.17, 0.66);
    group.add(trim);

    // Wide podium front nameplate with team photo + team name + nickname + score stars
    const nameCanvas = document.createElement('canvas');
    nameCanvas.width = 768;
    nameCanvas.height = 310;
    const teamImg = this._getTeamImage(player.teamImage);
    drawNameplate(nameCanvas, player, 3, teamImg);
    const nameTex = new THREE.CanvasTexture(nameCanvas);
    nameTex.colorSpace = THREE.SRGBColorSpace;
    nameTex.anisotropy = 4;
    const nameplate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.78, 0.72),
      new THREE.MeshBasicMaterial({ map: nameTex })
    );
    nameplate.position.set(0, 0.66, 0.555);
    group.add(nameplate);

    // Subtle decorative desk accent bar (no buzzer button)
    const buzzerMat = new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#000000', emissiveIntensity: 0 });
    const buzzer = { position: { y: 1.28 } };

    // Human character standing behind podium
    const suitCol = color.clone().multiplyScalar(0.5);
    const human = buildHumanFigure({
      suitColor: suitCol,
      accentColor: player.color,
      hairColor: player.hairColor || '#2c1e16',
      skinTone: player.skinTone || '#ebb891',
      isHost: false,
      ovalAlpha: this.ovalAlpha,
      avatar: player.avatar || null
    });
    human.charGroup.position.set(0, 0, -0.46);
    group.add(human.charGroup);

    // Fallback avatar canvas
    const avatarCanvas = document.createElement('canvas');
    avatarCanvas.width = 512;
    avatarCanvas.height = 512;
    drawAvatarFace(avatarCanvas, player);
    const avatarTex = new THREE.CanvasTexture(avatarCanvas);
    avatarTex.colorSpace = THREE.SRGBColorSpace;
    human.faceMat.map = avatarTex;
    human.faceMat.needsUpdate = true;

    // Floating word card above head
    const wordCanvas = document.createElement('canvas');
    wordCanvas.width = 768;
    wordCanvas.height = 240;
    const wordTex = new THREE.CanvasTexture(wordCanvas);
    wordTex.colorSpace = THREE.SRGBColorSpace;
    wordTex.anisotropy = 4;
    const wordCard = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 0.67),
      new THREE.MeshBasicMaterial({
        map: wordTex,
        transparent: true,
        side: THREE.DoubleSide,
        toneMapped: false
      })
    );
    wordCard.position.set(0, 3.65, -0.42);
    wordCard.visible = false;
    group.add(wordCard);

    // Hitbox for clicking to zoom in
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 4.1, 1.8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(0, 2.0, -0.1);
    hitBox.userData.playerId = player.id;
    group.add(hitBox);

    this.scene.add(group);

    return {
      id: player.id,
      group,
      human,
      avatarCanvas,
      avatarTex,
      accentMat,
      haloMat,
      beamMat,
      buzzer,
      buzzerMat,
      nameCanvas,
      nameTex,
      wordCard,
      wordCanvas,
      wordTex,
      hitBox,
      player,
      phaseOffset: Math.random() * Math.PI * 2,
      buzzTimer: 0,
      celebrateTimer: 0,
      wrongTimer: 0,
      waveTimer: 0,
      lastNameKey: '',
      lastWordKey: '',
      lastAvatarKey: '',
      lastOutfitKey: JSON.stringify(player.avatar || {}) + '|' + player.color,
      lastColor: player.color,
      usingVideo: false
    };
  }

  _getTeamImage(url) {
    if (!url) return null;
    if (this.teamImages.has(url)) return this.teamImages.get(url);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Redraw any nameplate using this team image
      for (const rig of this.rigs.values()) {
        if (rig.player.teamImage === url) {
          drawNameplate(rig.nameCanvas, rig.player, this.roomState?.winScore || 3, img);
          rig.nameTex.needsUpdate = true;
        }
      }
    };
    img.src = url;
    this.teamImages.set(url, img);
    return img;
  }

  _disposeRig(rig) {
    this.scene.remove(rig.group);
    disposeObject3D(rig.group);
    rig.nameTex.dispose();
    rig.avatarTex.dispose();
    rig.wordTex.dispose();
  }

  setDemoMode(enabled) {
    this.isDemo = enabled;
    if (enabled) {
      this.selfId = null;
      this.roomState = {
        phase: 'playing',
        winScore: 3,
        currentTurnPlayerId: 'demo-1',
        players: DEMO_PLAYERS
      };
      this._syncRigs(DEMO_PLAYERS, true);
      this._updateCinemaScreen('CZOŁKO STUDIO', 'WIELKA GALA NA ŻYWO');
    } else {
      for (const [id, rig] of this.rigs.entries()) {
        if (id.startsWith('demo-')) {
          this._disposeRig(rig);
          this.rigs.delete(id);
        }
      }
    }
  }

  updateRoom(state, selfId) {
    this.isDemo = false;
    const isFirstJoin = !this.roomState || this.roomState.code !== state.code;
    this.selfId = selfId;
    this.roomState = state;

    const showWords = state.phase === 'playing' || state.phase === 'ended';
    this._syncRigs(state.players, showWords);

    if (state.phase === 'lobby') {
      this._updateCinemaScreen(`POKÓJ ${state.code}`, `${state.players.length} / 8 UCZESTNIKÓW`);
    } else if (state.phase === 'writing') {
      this._updateCinemaScreen('WPISYWANIE HASEŁ', `${state.submittedCount} / ${state.totalWriters ?? state.players.length} GOTOWYCH`);
    }

    if (state.currentShot && isFirstJoin) {
      this.applySharedShot(state.currentShot.shot, state.currentShot.targetId, true);
    } else if (isFirstJoin) {
      this.applySharedShot('wide_stage', null, true);
    }
  }

  _syncRigs(players, showWords) {
    const incomingIds = new Set(players.map((p) => p.id));
    for (const [id, rig] of this.rigs.entries()) {
      if (!incomingIds.has(id)) {
        this._disposeRig(rig);
        this.rigs.delete(id);
      }
    }

    const count = Math.max(players.length, 1);
    const totalSpan = Math.min(Math.max((count - 1) * 3.4, 0), 21.0);
    const centerX = 1.9; // Slight right shift so Host stands prominently on the left
    const winScore = this.roomState?.winScore || 3;

    players.forEach((player, idx) => {
      let rig = this.rigs.get(player.id);
      if (!rig) {
        rig = this._createContestantRig(player);
        this.rigs.set(player.id, rig);
      }
      rig.player = player;

      const tNorm = count === 1 ? 0 : idx / (count - 1) - 0.5; // -0.5 .. +0.5
      const x = centerX + tNorm * totalSpan;
      const z = -7.2 + Math.pow(tNorm * 2, 2) * 1.45; // Gentle cinema arc
      rig.group.position.set(x, 0, z);
      rig.group.lookAt(0.5, 0, 14); // Face out toward the cinema audience & camera

      // Dynamically rebuild character if outfit or team color changed in lobby
      const outfitKey = JSON.stringify(player.avatar || {}) + '|' + player.color;
      if (rig.lastOutfitKey !== outfitKey) {
        rig.lastOutfitKey = outfitKey;
        rig.lastColor = player.color;
        const c = new THREE.Color(player.color);
        rig.accentMat.color.copy(c);
        rig.accentMat.emissive.copy(c);
        rig.haloMat.color.copy(c);

        rig.group.remove(rig.human.charGroup);
        disposeObject3D(rig.human.charGroup);
        const newHuman = buildHumanFigure({
          suitColor: c.clone().multiplyScalar(0.5),
          accentColor: player.color,
          hairColor: player.hairColor || '#2c1e16',
          skinTone: player.skinTone || '#ebb891',
          isHost: false,
          ovalAlpha: this.ovalAlpha,
          avatar: player.avatar || null
        });
        newHuman.charGroup.position.set(0, 0, -0.46);
        newHuman.faceMat.map = rig.avatarTex;
        newHuman.faceMat.needsUpdate = true;
        rig.group.add(newHuman.charGroup);
        rig.human = newHuman;
      }

      // Champion golden crown visibility (also visible if player picked hat === 'crown')
      if (rig.human.crownGroup) {
        rig.human.crownGroup.visible = Boolean(player.isChampion) || player.avatar?.hat === 'crown';
      }

      const nameKey = `${player.name}|${player.teamName}|${player.teamImage}|${player.score}|${player.color}|${winScore}`;
      if (nameKey !== rig.lastNameKey) {
        rig.lastNameKey = nameKey;
        const teamImg = this._getTeamImage(player.teamImage);
        drawNameplate(rig.nameCanvas, player, winScore, teamImg);
        rig.nameTex.needsUpdate = true;
      }

      const avatarKey = `${player.name}|${player.color}|${player.isBot}|${player.botEmoji}|${player.skinTone}`;
      if (avatarKey !== rig.lastAvatarKey) {
        rig.lastAvatarKey = avatarKey;
        drawAvatarFace(rig.avatarCanvas, player);
        rig.avatarTex.needsUpdate = true;
      }

      this._refreshRigFace(rig);

      const shouldShow = showWords && (player.wordHidden || Boolean(player.word));
      rig.wordCard.visible = shouldShow;
      const isTurn = this.roomState?.currentTurnPlayerId === player.id;
      const wordKey = `${shouldShow}|${player.word}|${player.wordCategory}|${player.wordHidden}|${player.hintLevel || 0}|${player.hintMask || ''}|${isTurn}`;
      if (shouldShow && wordKey !== rig.lastWordKey) {
        rig.lastWordKey = wordKey;
        drawWordCard(rig.wordCanvas, player, isTurn);
        rig.wordTex.needsUpdate = true;
      }
    });
  }

  _refreshRigFace(rig) {
    const video = this.videoElements.get(rig.id);
    const hasLiveVideo = Boolean(video && rig.player.camEnabled && !rig.player.isBot);

    if (hasLiveVideo) {
      let vTex = this.videoTextures.get(rig.id);
      if (!vTex || vTex.image !== video) {
        if (vTex) vTex.dispose();
        vTex = new THREE.VideoTexture(video);
        vTex.colorSpace = THREE.SRGBColorSpace;
        vTex.minFilter = THREE.LinearFilter;
        vTex.magFilter = THREE.LinearFilter;
        vTex.generateMipmaps = false;
        this.videoTextures.set(rig.id, vTex);
      }
      if (rig.human.faceMat.map !== vTex) {
        rig.human.faceMat.map = vTex;
        rig.human.faceMat.needsUpdate = true;
      }
      rig.usingVideo = true;
    } else {
      if (rig.human.faceMat.map !== rig.avatarTex) {
        rig.human.faceMat.map = rig.avatarTex;
        rig.human.faceMat.needsUpdate = true;
      }
      rig.usingVideo = false;
    }
  }

  setPlayerVideo(playerId, videoElement) {
    if (videoElement) {
      this.videoElements.set(playerId, videoElement);
    } else {
      this.videoElements.delete(playerId);
      const old = this.videoTextures.get(playerId);
      if (old) {
        old.dispose();
        this.videoTextures.delete(playerId);
      }
    }
    const rig = this.rigs.get(playerId);
    if (rig) this._refreshRigFace(rig);
  }

  triggerHostSpeak(durationMs = 3800, mood = 'normal', screenTitle = null, screenSub = null) {
    this.hostSpeakTimer = Math.max(this.hostSpeakTimer, durationMs / 1000);
    this.hostMood = mood || 'normal';
    if (screenTitle) {
      const accent = mood === 'happy' ? '#10b981' : mood === 'oops' ? '#ef4444' : '#f59e0b';
      this._updateCinemaScreen(screenTitle, screenSub || '', accent);
    }
  }

  triggerWave(playerId) {
    const rig = this.rigs.get(playerId);
    if (rig) rig.waveTimer = 4.2;
    this.audienceCheerTimer = Math.max(this.audienceCheerTimer, 2.2);
  }

  triggerBuzz(playerId) {
    const rig = this.rigs.get(playerId);
    if (!rig) return;
    rig.buzzTimer = 1.1;
    this.shakeTimer = 0.25;
    this.shakeIntensity = 0.07;
  }

  triggerCelebrate(playerId) {
    const rig = this.rigs.get(playerId);
    if (!rig) return;
    rig.celebrateTimer = 3.2;
    this.audienceCheerTimer = 3.4;
    this._spawnConfetti(rig.group.position.clone().add(new THREE.Vector3(0, 3.0, 0)));
  }

  triggerCelebrateMany(playerIds = []) {
    for (const id of playerIds) this.triggerCelebrate(id);
  }

  triggerWrong(playerId) {
    const rig = this.rigs.get(playerId);
    if (!rig) return;
    rig.wrongTimer = 1.8;
    this.shakeTimer = 0.36;
    this.shakeIntensity = 0.12;
  }

  _spawnConfetti(origin) {
    for (let i = 0; i < 85; i++) {
      const mat = this.confettiMats[i % this.confettiMats.length];
      const mesh = new THREE.Mesh(this.confettiGeo, mat);
      mesh.position.copy(origin);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 4.6;
      const vy = 3.4 + Math.random() * 5.0;
      this.scene.add(mesh);
      this.confetti.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * spd, vy, Math.sin(a) * spd),
        rot: new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12),
        life: 2.2 + Math.random() * 1.2
      });
    }
  }

  // Hard safety volume clamp so camera can NEVER clip into walls, ceiling, stage, floor, or audience seats!
  _clampCameraSafe(v) {
    v.x = THREE.MathUtils.clamp(v.x, -25.5, 25.5);
    v.z = THREE.MathUtils.clamp(v.z, -14.5, 37.5);
    let minY = 0.9; // flat auditorium aisle (floor = -1.1)
    if (v.z < -1.0) {
      minY = 1.75; // raised stage (top = 0)
    } else if (v.z >= 3.8) {
      // Tiered cinema rows start at z=5.6 (front edge ~4.1), y=-0.65, rising 0.82 per 3.0m + ~1.7m seated spectator head
      const rowFloat = Math.max(0, (v.z - 3.8) / 3.0);
      minY = -0.65 + rowFloat * 0.82 + 2.8;
    }
    v.y = THREE.MathUtils.clamp(v.y, minY, 18.8);
    return v;
  }

  // Single shared narrator-controlled camera shots (identical for every player!)
  applySharedShot(shot, targetId = null, instant = false) {
    this.currentShot = { shot, targetId };
    let pos = new THREE.Vector3(0.6, 5.1, 18.0);
    let target = new THREE.Vector3(0.8, 2.7, -7.8);

    const rig = targetId ? this.rigs.get(targetId) : null;

    switch (shot) {
      case 'wide_stage':
        pos.set(0.6, 5.1, 18.0);
        target.set(0.8, 2.7, -7.8);
        break;
      case 'all_contestants':
        pos.set(2.0, 4.1, 10.5);
        target.set(2.0, 2.45, -7.2);
        break;
      case 'player_medium':
        if (rig) {
          const p = rig.group.position;
          pos.set(p.x + 0.5, 3.0, Math.max(p.z + 6.6, -0.2));
          target.set(p.x, 2.35, p.z);
        }
        break;
      case 'player_closeup':
        if (rig) {
          const p = rig.group.position;
          pos.set(p.x, 2.75, Math.max(p.z + 4.9, -1.2));
          target.set(p.x, 2.35, p.z);
        }
        break;
      case 'host_closeup':
        pos.set(-9.4, 2.85, -1.2);
        target.set(-12.3, 2.05, -6.8);
        break;
      case 'cinema_audience':
        pos.set(0.5, 13.8, 32.0);
        target.set(0.5, 3.2, -9.0);
        break;
      case 'low_hero':
        pos.set(1.2, 1.8, 3.2);
        target.set(1.2, 3.8, -10.5);
        break;
      case 'side_sweep':
        pos.set(15.5, 4.4, 4.5);
        target.set(-1.5, 2.5, -7.2);
        break;
      case 'prop_trophy':
        pos.set(12.2, 3.1, -0.5);
        target.set(15.2, 2.1, -4.6);
        break;
      case 'prop_popcorn':
        pos.set(-11.2, 1.9, 5.2);
        target.set(-14.6, 0.2, 1.8);
        break;
      case 'prop_clapper':
        pos.set(14.5, 2.9, -2.5);
        target.set(17.9, 1.95, -6.5);
        break;
      default:
        pos.set(0.6, 5.1, 18.0);
        target.set(0.8, 2.7, -7.8);
        break;
    }

    this._clampCameraSafe(pos);
    this.camPosGoal.copy(pos);
    this.camTargetGoal.copy(target);

    if (instant) {
      this.baseCamPos.copy(pos);
      this.camTargetCurr.copy(target);
      this.camera.position.copy(pos);
      this.camera.lookAt(target);
    }
  }

  _updateVideoCover(tex, video) {
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const va = video.videoWidth / video.videoHeight;
    const pa = 0.86 / 1.03;
    let rx = 1;
    let ry = 1;
    let ox = 0;
    let oy = 0;
    if (va > pa) {
      rx = pa / va;
      ox = (1 - rx) / 2;
    } else {
      ry = va / pa;
      oy = (1 - ry) / 2;
    }
    tex.repeat.set(-rx, ry);
    tex.offset.set(1 - ox, oy);
  }

  _animate() {
    this._raf = requestAnimationFrame(() => this._animate());
    if (document.hidden) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    // Shared narrator broadcast camera (fast crisp cuts between contestants!)
    if (this.isDemo) {
      const a = Math.sin(t * 0.16) * 0.36;
      this.baseCamPos.set(Math.sin(a) * 16, 5.2 + Math.sin(t * 0.32) * 0.35, 16.5);
      this.camTargetCurr.set(-0.2, 2.6, -7.2);
    } else {
      const alpha = 1 - Math.exp(-7.5 * dt);
      this.baseCamPos.lerp(this.camPosGoal, alpha);
      this.camTargetCurr.lerp(this.camTargetGoal, alpha);
    }

    const finalPos = this._tmpFinalPos.copy(this.baseCamPos);
    // Gentle living TV-broadcast dolly drift
    finalPos.x += Math.sin(t * 0.38) * 0.2;
    finalPos.y += Math.sin(t * 0.55) * 0.06;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const s = this.shakeIntensity * (this.shakeTimer / 0.36);
      finalPos.x += (Math.random() - 0.5) * s;
      finalPos.y += (Math.random() - 0.5) * s;
    }

    this._clampCameraSafe(finalPos);
    this.camera.position.copy(finalPos);
    this.camera.lookAt(this.camTargetCurr);

    // Animate cinema props & audience
    if (this.trophyStar) this.trophyStar.rotation.y = t * 1.4;
    for (const reel of this.cameraReels) reel.rotation.x = t * 1.6;
    for (const sb of this.sweepBeams) {
      sb.pivot.rotation.z = sb.side * (0.28 + Math.sin(t * 0.55 + sb.side) * 0.18);
      sb.pivot.rotation.x = -0.22 + Math.cos(t * 0.42) * 0.1;
    }
    this.marqueeBulbs.forEach((mat, i) => {
      const lit = Math.floor(t * 5 + i) % 3 !== 0;
      mat.color.set(lit ? '#fef08a' : '#78350f');
    });
    if (this.audienceGroup) {
      if (this.audienceCheerTimer > 0) {
        this.audienceCheerTimer = Math.max(0, this.audienceCheerTimer - dt);
        this.audienceGroup.position.y = Math.abs(Math.sin(t * 11)) * 0.16;
      } else {
        this.audienceGroup.position.y = Math.sin(t * 2.2) * 0.02;
      }
    }

    // Dust drift
    if (this.dust) {
      this.dust.position.y = Math.sin(t * 0.3) * 0.18;
      this.dust.rotation.y = t * 0.015;
    }

    // Host NPC animation (blinking, speaking mouth, gesturing!)
    if (this.hostHuman) {
      const speaking = this.hostSpeakTimer > 0;
      if (speaking) this.hostSpeakTimer = Math.max(0, this.hostSpeakTimer - dt);

      this.hostBlinkTimer -= dt;
      if (this.hostBlinkTimer <= 0) {
        this.hostIsBlinking = !this.hostIsBlinking;
        this.hostBlinkTimer = this.hostIsBlinking ? 0.13 : 2.6 + Math.random() * 2.5;
      }

      this.hostFaceAccum += dt;
      const hostFaceDirty =
        speaking !== this._lastHostSpeaking ||
        this.hostIsBlinking !== this._lastHostBlink ||
        this.hostMood !== this._lastHostMood;
      if ((speaking && this.hostFaceAccum > 0.075) || hostFaceDirty) {
        this.hostFaceAccum = 0;
        this._lastHostSpeaking = speaking;
        this._lastHostBlink = this.hostIsBlinking;
        this._lastHostMood = this.hostMood;
        const mouthOpen = speaking ? 0.25 + Math.abs(Math.sin(t * 15)) * 0.72 : 0;
        drawHostFace(this.hostFaceCanvas, { mouthOpen, blink: this.hostIsBlinking, mood: this.hostMood });
        this.hostFaceTex.needsUpdate = true;
      }

      this.hostHuman.upperPivot.position.y = 1.02 + Math.sin(t * 2.0) * 0.025;
      this.hostHuman.headGroup.rotation.y = Math.sin(t * 0.8) * 0.12;
      this.hostHuman.headGroup.rotation.x = speaking ? Math.sin(t * 7) * 0.05 : 0;
      // Raise mic hand slightly when speaking
      this.hostHuman.rightArm.shoulderPivot.rotation.x = THREE.MathUtils.lerp(
        this.hostHuman.rightArm.shoulderPivot.rotation.x,
        speaking ? -0.58 + Math.sin(t * 5) * 0.08 : -0.1,
        1 - Math.exp(-6 * dt)
      );
      this.hostHuman.leftArm.shoulderPivot.rotation.x = THREE.MathUtils.lerp(
        this.hostHuman.leftArm.shoulderPivot.rotation.x,
        speaking ? -0.3 + Math.cos(t * 4) * 0.12 : 0,
        1 - Math.exp(-6 * dt)
      );
      this.hostBeamMat.opacity = speaking ? 0.11 : 0.035;
    }

    // Active spotlight tracking
    const spotId =
      this.roomState?.phase === 'intro'
        ? this.roomState.introTargetId
        : this.roomState?.currentTurnPlayerId;
    const spotRig = spotId ? this.rigs.get(spotId) : null;
    if (spotRig) {
      this._tmpSpotVec.set(spotRig.group.position.x, 1.8, spotRig.group.position.z);
      this.turnSpotTarget.position.lerp(this._tmpSpotVec, 1 - Math.exp(-10 * dt));
      this.turnSpot.intensity = 155;
    } else if (this.hostSpeakTimer > 0) {
      this._tmpSpotVec.set(-12.4, 1.8, -6.8);
      this.turnSpotTarget.position.lerp(this._tmpSpotVec, 1 - Math.exp(-8 * dt));
      this.turnSpot.intensity = 140;
    } else {
      this._tmpSpotVec.set(0, 1.5, -6);
      this.turnSpotTarget.position.lerp(this._tmpSpotVec, 1 - Math.exp(-5 * dt));
      this.turnSpot.intensity = 70;
    }

    // Animate each contestant
    for (const rig of this.rigs.values()) {
      const isTurn = spotId === rig.id;
      const h = rig.human;

      let jumpY = 0;
      if (rig.celebrateTimer > 0) {
        rig.celebrateTimer = Math.max(0, rig.celebrateTimer - dt);
        jumpY = Math.abs(Math.sin(t * 9.5)) * 0.38;
        h.leftArm.shoulderPivot.rotation.x = -2.35 + Math.sin(t * 12) * 0.25;
        h.rightArm.shoulderPivot.rotation.x = -2.35 - Math.sin(t * 12) * 0.25;
        h.headGroup.rotation.z = Math.sin(t * 10) * 0.1;
        h.headGroup.rotation.y = 0;
      } else if (rig.waveTimer > 0) {
        rig.waveTimer = Math.max(0, rig.waveTimer - dt);
        h.rightArm.shoulderPivot.rotation.x = THREE.MathUtils.lerp(h.rightArm.shoulderPivot.rotation.x, -2.4, 0.15);
        h.rightArm.elbowPivot.rotation.z = Math.sin(t * 10) * 0.45;
        h.leftArm.shoulderPivot.rotation.x = THREE.MathUtils.lerp(h.leftArm.shoulderPivot.rotation.x, 0, 0.12);
        h.headGroup.rotation.z = Math.sin(t * 4) * 0.06;
      } else if (rig.wrongTimer > 0) {
        rig.wrongTimer = Math.max(0, rig.wrongTimer - dt);
        h.headGroup.rotation.y = Math.sin(t * 18) * 0.28;
        h.headGroup.rotation.x = 0.12;
        h.leftArm.shoulderPivot.rotation.x = -0.35;
        h.rightArm.shoulderPivot.rotation.x = -0.35;
      } else {
        h.rightArm.elbowPivot.rotation.z = THREE.MathUtils.lerp(h.rightArm.elbowPivot.rotation.z, 0, 0.15);
        h.leftArm.shoulderPivot.rotation.x = THREE.MathUtils.lerp(
          h.leftArm.shoulderPivot.rotation.x,
          Math.sin(t * 1.6 + rig.phaseOffset) * 0.03,
          0.12
        );
        if (rig.buzzTimer > 0) {
          rig.buzzTimer = Math.max(0, rig.buzzTimer - dt);
          const slam = rig.buzzTimer > 0.72 ? 0.52 : 0;
          h.rightArm.shoulderPivot.rotation.x = THREE.MathUtils.lerp(h.rightArm.shoulderPivot.rotation.x, slam, 0.35);
          rig.buzzer.position.y = rig.buzzTimer > 0.62 ? 1.245 : 1.28;
          rig.buzzerMat.emissiveIntensity = 3.0 * (rig.buzzTimer / 1.1);
        } else {
          h.rightArm.shoulderPivot.rotation.x = THREE.MathUtils.lerp(
            h.rightArm.shoulderPivot.rotation.x,
            Math.cos(t * 1.7 + rig.phaseOffset) * 0.03,
            0.12
          );
          rig.buzzer.position.y = 1.28;
          rig.buzzerMat.emissiveIntensity = isTurn ? 0.9 + Math.sin(t * 5) * 0.4 : 0.3;
        }
        h.headGroup.rotation.y = Math.sin(t * 0.7 + rig.phaseOffset) * 0.08;
        h.headGroup.rotation.z = Math.sin(t * 1.0 + rig.phaseOffset) * 0.025;
        h.headGroup.rotation.x = 0;
      }

      h.upperPivot.position.y = 1.02 + Math.sin(t * 2.1 + rig.phaseOffset) * 0.028;
      h.charGroup.position.y = jumpY;

      if (rig.usingVideo) {
        const video = this.videoElements.get(rig.id);
        const vTex = this.videoTextures.get(rig.id);
        if (vTex && video) this._updateVideoCover(vTex, video);
      }

      const glow = (isTurn ? 0.7 : 0) + (rig.buzzTimer > 0 ? 1.2 : 0);
      h.faceRimMat.opacity = Math.min(0.28 + glow * 0.45, 0.95);
      rig.accentMat.emissiveIntensity = 0.65 + glow * 0.85;
      rig.haloMat.opacity = isTurn ? 0.6 + Math.sin(t * 4.5) * 0.18 : 0.18;
      rig.beamMat.opacity = isTurn ? 0.095 : rig.buzzTimer > 0 ? 0.18 : 0.0;

      if (rig.wordCard.visible) {
        rig.wordCard.position.y = 3.62 + Math.sin(t * 2.4 + rig.phaseOffset) * 0.05 + jumpY * 0.65;
        rig.wordCard.getWorldPosition(this._tmpCardWorld);
        rig.wordCard.lookAt(this.camera.position.x, this._tmpCardWorld.y, this.camera.position.z);
      }
    }

    // Confetti physics (shared geometry & materials — zero leaks!)
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        this.confetti.splice(i, 1);
        continue;
      }
      c.vel.y -= 9.0 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.rot.x * dt;
      c.mesh.rotation.y += c.rot.y * dt;
      c.mesh.rotation.z += c.rot.z * dt;
      if (c.mesh.position.y < 0.04) {
        c.mesh.position.y = 0.04;
        c.vel.y *= -0.32;
        c.vel.x *= 0.72;
        c.vel.z *= 0.72;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}

export class AvatarPreview3D {
  constructor(container) {
    this.container = container;
    this.active = true;
    this.yaw = 0.25;
    this.dragging = false;
    this.lastX = 0;

    this.scene = new THREE.Scene();
    const w = Math.max(container.clientWidth, 180);
    const h = Math.max(container.clientHeight, 240);

    this.camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 40);
    this.camera.position.set(0, 1.55, 5.1);
    this.camera.lookAt(0, 1.42, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    const hemi = new THREE.HemisphereLight('#e0f2fe', '#0f172a', 1.25);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight('#ffffff', 1.7);
    key.position.set(2.5, 4.5, 4);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#00e5ff', 0.9);
    rim.position.set(-3, 2.5, -2.5);
    this.scene.add(rim);

    // Sleek turntable pedestal
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.88, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.3, metalness: 0.7 })
    );
    ped.position.y = -0.07;
    this.scene.add(ped);

    this.pedRingMat = new THREE.MeshBasicMaterial({ color: '#00d4ff' });
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.025, 10, 36), this.pedRingMat);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.005;
    this.scene.add(pedRing);

    this.ovalAlpha = createOvalAlphaMap();
    this.avatarCanvas = document.createElement('canvas');
    this.avatarCanvas.width = 512;
    this.avatarCanvas.height = 512;
    this.avatarTex = new THREE.CanvasTexture(this.avatarCanvas);
    this.avatarTex.colorSpace = THREE.SRGBColorSpace;
    this.videoTex = null;
    this.videoEl = null;
    this.camEnabled = false;

    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
    this.human = null;

    this.clock = new THREE.Clock();

    // Pointer drag to spin 360°
    const dom = this.renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      dom.style.cursor = 'grabbing';
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      this.lastX = e.clientX;
      this.yaw += dx * 0.012;
    });
    window.addEventListener('pointerup', () => {
      if (this.dragging) {
        this.dragging = false;
        dom.style.cursor = 'grab';
      }
    });

    this._onResize = () => {
      const cw = this.container.clientWidth;
      const ch = this.container.clientHeight;
      if (cw > 20 && ch > 20) {
        this.camera.aspect = cw / ch;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(cw, ch);
      }
    };
    window.addEventListener('resize', this._onResize);

    this._raf = null;
    this._animate();
  }

  setActive(active) {
    const next = Boolean(active);
    if (next === this.active && (next ? this._raf !== null : this._raf === null)) return;
    this.active = next;
    if (this.active) {
      this._onResize();
      this.clock.getDelta();
      if (this._raf === null) this._animate();
    } else if (this._raf !== null) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }

  update({ name = 'Gracz', teamColor = '#00d4ff', avatar = null, videoElement = null, camEnabled = false } = {}) {
    this.videoEl = videoElement;
    this.camEnabled = Boolean(camEnabled && videoElement);

    const c = new THREE.Color(teamColor);
    this.pedRingMat.color.copy(c);

    drawAvatarFace(this.avatarCanvas, { name, color: teamColor, skinTone: '#ebb891', isBot: false });
    this.avatarTex.needsUpdate = true;

    if (this.human) {
      this.pivot.remove(this.human.charGroup);
      disposeObject3D(this.human.charGroup);
    }

    this.human = buildHumanFigure({
      suitColor: c.clone().multiplyScalar(0.5),
      accentColor: teamColor,
      hairColor: '#1e1410',
      skinTone: '#ebb891',
      isHost: false,
      ovalAlpha: this.ovalAlpha,
      avatar
    });
    this.pivot.add(this.human.charGroup);
    this._syncFaceTexture();
  }

  _syncFaceTexture() {
    if (!this.human) return;
    if (this.camEnabled && this.videoEl) {
      if (!this.videoTex || this.videoTex.image !== this.videoEl) {
        if (this.videoTex) this.videoTex.dispose();
        this.videoTex = new THREE.VideoTexture(this.videoEl);
        this.videoTex.colorSpace = THREE.SRGBColorSpace;
        this.videoTex.minFilter = THREE.LinearFilter;
        this.videoTex.magFilter = THREE.LinearFilter;
        this.videoTex.generateMipmaps = false;
      }
      this.human.faceMat.map = this.videoTex;
    } else {
      this.human.faceMat.map = this.avatarTex;
    }
    this.human.faceMat.needsUpdate = true;
  }

  _animate() {
    if (!this.active) {
      this._raf = null;
      return;
    }
    this._raf = requestAnimationFrame(() => this._animate());
    if (document.hidden) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    if (!this.dragging) {
      this.yaw += dt * 0.35;
    }
    this.pivot.rotation.y = this.yaw;

    if (this.human) {
      this.human.upperPivot.position.y = 1.02 + Math.sin(t * 2.2) * 0.025;
      this.human.headGroup.rotation.y = Math.sin(t * 0.9) * 0.1;
    }

    if (this.camEnabled && this.videoTex && this.videoEl && this.videoEl.videoWidth > 0) {
      const vw = this.videoEl.videoWidth;
      const vh = this.videoEl.videoHeight;
      const vAspect = vw / vh;
      const tAspect = 0.86 / 1.03;
      let rx = 1, ry = 1;
      if (vAspect > tAspect) rx = tAspect / vAspect;
      else ry = vAspect / tAspect;
      this.videoTex.repeat.set(-rx, ry);
      this.videoTex.offset.set(0.5 + rx / 2, (1 - ry) / 2);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
