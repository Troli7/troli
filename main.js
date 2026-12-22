import { Studio3D, AvatarPreview3D } from './studio3d.js';
import { WebRTCManager } from './webrtc.js';
import { sounds } from './sounds.js';

const socket = io();
const $ = (id) => document.getElementById(id);

const els = {
  studioContainer: $('studio-container'),
  localTexVideo: $('local-tex-video'),
  toastContainer: $('toast-container'),

  // Landing
  landingOverlay: $('landing-overlay'),
  avatarPreview3d: $('avatar-preview-3d'),
  previewDragHint: $('preview-drag-hint'),
  previewVideo: $('preview-video'),
  previewPlaceholder: $('preview-placeholder'),
  previewStatusText: $('preview-status-text'),
  mediaHint: $('media-hint'),
  btnPreviewCam: $('btn-preview-cam'),
  btnPreviewMode: $('btn-preview-mode'),
  btnRandomAvatar: $('btn-random-avatar'),
  customizerTabs: $('customizer-tabs'),
  customizerColorsWrap: $('customizer-colors-wrap'),
  customizerOptions: $('customizer-options'),
  inputName: $('input-name'),
  landingTeamGrid: $('landing-team-grid'),
  inputRoomCode: $('input-room-code'),
  btnCreateRoom: $('btn-create-room'),
  btnJoinRoom: $('btn-join-room'),
  landingError: $('landing-error'),

  // HUD
  hud: $('hud'),
  hudRoomCode: $('hud-room-code'),
  btnCopyCode: $('btn-copy-code'),
  hudStatusPill: $('hud-status-pill'),
  hudTurnBanner: $('hud-turn-banner'),
  btnToggleMusic: $('btn-toggle-music'),
  btnToggleVoice: $('btn-toggle-voice'),
  btnToggleSfx: $('btn-toggle-sfx'),
  btnToggleSidebar: $('btn-toggle-sidebar'),
  chatUnreadDot: $('chat-unread-dot'),
  tabChatDot: $('tab-chat-dot'),
  btnFullscreen: $('btn-fullscreen'),

  // Lobby panel
  lobbyPanel: $('lobby-panel'),
  lobbyCount: $('lobby-count'),
  lobbyCodeBig: $('lobby-code-big'),
  btnCopyLink: $('btn-copy-link'),
  selectMode: $('select-mode'),
  selectCategory: $('select-category'),
  selectHostStyle: $('select-host-style'),
  categoryWrap: $('category-wrap'),
  lobbyTeamGrid: $('lobby-team-grid'),
  hostLobbyActions: $('host-lobby-actions'),
  guestLobbyNote: $('guest-lobby-note'),
  btnAddBot: $('btn-add-bot'),
  btnRemoveBots: $('btn-remove-bots'),
  btnStartGame: $('btn-start-game'),
  lobbyError: $('lobby-error'),

  // Sidebar
  sidebar: $('sidebar'),
  playerList: $('player-list'),
  btnChGlobal: $('btn-ch-global'),
  btnChTeam: $('btn-ch-team'),
  dotChGlobal: $('dot-ch-global'),
  dotChTeam: $('dot-ch-team'),
  chatMessagesGlobal: $('chat-messages-global'),
  chatMessagesTeam: $('chat-messages-team'),
  chatForm: $('chat-form'),
  chatInput: $('chat-input'),
  notesTextarea: $('notes-textarea'),

  // Host subtitle, Hint pill & Guess bar
  hostSubtitle: $('host-subtitle'),
  hostSubtitleText: $('host-subtitle-text'),
  hintPill: $('hint-pill'),
  guessBar: $('guess-bar'),
  guessInput: $('guess-input'),
  btnRevealHint: $('btn-reveal-hint'),
  btnSubmitGuess: $('btn-submit-guess'),
  btnSkipTurn: $('btn-skip-turn'),

  // Bottom dock
  btnCam: $('btn-cam'),
  btnSkipIntro: $('btn-skip-intro'),
  btnHostSkipTurn: $('btn-host-skip-turn'),
  btnEndRound: $('btn-end-round'),
  btnLeave: $('btn-leave'),

  // Modals
  writingModal: $('writing-modal'),
  writingPrompt: $('writing-prompt'),
  writingForm: $('writing-form'),
  writingInput1: $('writing-input-1'),
  writingInput2: $('writing-input-2'),
  writingInput3: $('writing-input-3'),
  writingError: $('writing-error'),
  writingWaiting: $('writing-waiting'),
  writingProgress: $('writing-progress'),

  endModal: $('end-modal'),
  endTitle: $('end-title'),
  endResultsList: $('end-results-list'),
  endHostActions: $('end-host-actions'),
  endGuestNote: $('end-guest-note'),
  btnBackLobby: $('btn-back-lobby'),
  btnPlayAgain: $('btn-play-again')
};

let teamsList = [];
let selectedTeamId = localStorage.getItem('czolko_team') || 'szachta';
let avatarOptions = null;
let activeCustTab = 'tops';
let previewMode = '3d'; // '3d' | 'cam'
const DEFAULT_AVATAR = { top: 'suit', topColor: 'team', pants: 'classic', hat: 'none', accessory: 'none' };
let selectedAvatar = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem('czolko_avatar') || 'null');
    return saved && typeof saved === 'object' ? { ...DEFAULT_AVATAR, ...saved } : { ...DEFAULT_AVATAR };
  } catch (_) {
    return { ...DEFAULT_AVATAR };
  }
})();
let selfId = null;
let roomState = null;
let activeTab = 'players';
let activeChatChannel = 'global';
let sidebarOpen = true;
let lastPhase = null;
let lastTurnId = null;
let voiceEnabled = true;
let subtitleTimer = null;
let wordTimers = [];
let subRaf = null;
let activeAudio = null;
let speechSeq = 0;

// Unlock calm background music on first user gesture
const unlockAudioOnce = () => {
  sounds.unlockAndStartMusic();
  window.removeEventListener('pointerdown', unlockAudioOnce);
  window.removeEventListener('keydown', unlockAudioOnce);
};
window.addEventListener('pointerdown', unlockAudioOnce);
window.addEventListener('keydown', unlockAudioOnce);

function stopAllHostSpeech() {
  speechSeq += 1;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = '';
    } catch (_) {}
    activeAudio = null;
  }
}

function clearWordTimers() {
  for (const id of wordTimers) clearTimeout(id);
  wordTimers = [];
  if (subRaf) {
    cancelAnimationFrame(subRaf);
    subRaf = null;
  }
}

function presentHostLine(text, durationMs = 4200, mood = 'normal') {
  if (subtitleTimer) clearTimeout(subtitleTimer);
  clearWordTimers();
  stopAllHostSpeech();
  const mySeq = speechSeq;

  const tokens = [];
  const regex = /\S+/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    tokens.push({ word: match[0], start: match.index });
  }

  els.hostSubtitleText.innerHTML = '';
  const spans = tokens.map((tok) => {
    const span = document.createElement('span');
    span.className = 'sub-word';
    span.textContent = tok.word;
    els.hostSubtitleText.appendChild(span);
    return span;
  });
  els.hostSubtitle.classList.remove('hidden');

  let activeIdx = -1;
  const revealIndex = (idx) => {
    if (mySeq !== speechSeq || idx < 0 || idx >= spans.length) return;
    for (let i = 0; i <= idx; i++) {
      if (!spans[i].classList.contains('shown')) spans[i].classList.add('shown');
      spans[i].classList.toggle('active-word', i === idx);
    }
    activeIdx = idx;
  };

  const revealAll = () => {
    if (mySeq !== speechSeq) return;
    spans.forEach((s) => {
      s.classList.add('shown');
      s.classList.remove('active-word');
    });
  };

  // Cumulative normalized timeline (0..1) weighted by word length & punctuation
  const weights = tokens.map((t) => {
    let w = Math.max(t.word.length, 2);
    if (/[.!?…]$/.test(t.word)) w += 4.5;
    else if (/[,;—:]$/.test(t.word)) w += 2.2;
    return w;
  });
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  const wordStarts = [];
  let accW = 0;
  for (let i = 0; i < weights.length; i++) {
    wordStarts.push(accW / totalW);
    accW += weights[i];
  }

  const revealByProgress = (ratio) => {
    const r = Math.max(0, Math.min(1, ratio));
    let idx = 0;
    for (let i = 0; i < wordStarts.length; i++) {
      if (wordStarts[i] <= r) idx = i;
      else break;
    }
    revealIndex(idx);
  };

  const scheduleWeightedReveal = (totalMs) => {
    clearWordTimers();
    if (tokens.length === 0) return;
    const startTs = performance.now();
    const budget = Math.max(900, totalMs);
    const step = () => {
      if (mySeq !== speechSeq) return;
      const elapsed = performance.now() - startTs;
      if (elapsed >= budget) {
        revealAll();
        return;
      }
      revealByProgress(elapsed / budget);
      subRaf = requestAnimationFrame(step);
    };
    subRaf = requestAnimationFrame(step);
  };

  if (voiceEnabled) {
    // Exclusively use Polish neural voice (pl-PL-MarekNeural via /api/tts, already cached in RAM on server!)
    const url = `/api/tts?text=${encodeURIComponent(text)}&mood=${encodeURIComponent(mood)}`;
    const audio = new Audio(url);
    audio.volume = 0.94;
    activeAudio = audio;

    let started = false;
    const syncLoop = () => {
      if (mySeq !== speechSeq || activeAudio !== audio) return;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : durationMs / 1000;
      // Reveal slightly ahead (lead 60ms) so the word pops right as it is spoken
      const progress = (audio.currentTime + 0.06) / Math.max(dur * 0.96, 0.25);
      revealByProgress(progress);
      if (!audio.paused && !audio.ended) {
        subRaf = requestAnimationFrame(syncLoop);
      }
    };

    const onPlayStart = () => {
      if (mySeq !== speechSeq || started) return;
      started = true;
      clearWordTimers();
      const realMs = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration * 1000 : durationMs;
      studio.triggerHostSpeak(realMs, mood);
      subRaf = requestAnimationFrame(syncLoop);
    };

    audio.addEventListener('playing', onPlayStart);
    audio.addEventListener('ended', () => {
      if (mySeq !== speechSeq) return;
      activeAudio = null;
      clearWordTimers();
      revealAll();
      if (subtitleTimer) clearTimeout(subtitleTimer);
      subtitleTimer = setTimeout(() => {
        if (mySeq === speechSeq) els.hostSubtitle.classList.add('hidden');
      }, 480);
    });
    audio.addEventListener('error', () => {
      if (mySeq !== speechSeq || started) return;
      activeAudio = null;
      scheduleWeightedReveal(durationMs);
    });

    // Safety fallback only if browser blocked autoplay or audio failed to start within 1.2s
    const safety = setTimeout(() => {
      if (mySeq === speechSeq && !started) {
        scheduleWeightedReveal(durationMs);
      }
    }, 1200);
    wordTimers.push(safety);

    audio.play().catch(() => {
      if (mySeq === speechSeq && !started) {
        scheduleWeightedReveal(durationMs);
      }
    });
  } else {
    scheduleWeightedReveal(durationMs);
  }

  subtitleTimer = setTimeout(() => {
    if (mySeq !== speechSeq) return;
    if (activeAudio && !activeAudio.paused && !activeAudio.ended) return;
    clearWordTimers();
    els.hostSubtitle.classList.add('hidden');
  }, durationMs + 2200);
}

function showToast(text, duration = 2600) {
  const div = document.createElement('div');
  div.className = 'toast';
  div.textContent = text;
  els.toastContainer.appendChild(div);
  setTimeout(() => {
    div.style.opacity = '0';
    div.style.transition = 'opacity 0.25s';
    setTimeout(() => div.remove(), 260);
  }, duration);
}

function renderTeamGrid(container, currentTeamId, countsMap, onPick) {
  container.innerHTML = '';
  for (const t of teamsList) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'team-tile';
    if (t.id === currentTeamId) {
      btn.classList.add('selected');
      btn.style.borderColor = t.color;
    }
    btn.title = t.name;

    const img = document.createElement('img');
    img.src = t.image;
    img.alt = t.name;

    const label = document.createElement('span');
    label.textContent = t.shortName;
    label.style.color = t.id === currentTeamId ? t.color : '#cbd5e1';

    btn.append(img, label);

    if (countsMap) {
      const c = countsMap.get(t.id) || 0;
      if (c > 0) {
        const badge = document.createElement('span');
        badge.className = 'team-count-badge';
        badge.textContent = String(c);
        btn.append(badge);
      }
    }

    btn.addEventListener('click', () => onPick(t.id));
    container.appendChild(btn);
  }
}

// 1. Initialize 3D Cinema Hall Studio (shared narrator-controlled camera)
const studio = new Studio3D(els.studioContainer);
const avatarPreview = new AvatarPreview3D(els.avatarPreview3d);

// 2. Initialize WebRTC (video-only webcam, no voice chat)
const rtc = new WebRTCManager(socket, {
  onRemoteStream: (peerId, videoEl) => studio.setPlayerVideo(peerId, videoEl),
  onRemoteRemoved: (peerId) => studio.setPlayerVideo(peerId, null)
});

function getSelectedTeamColor() {
  const t = teamsList.find((item) => item.id === selectedTeamId);
  return t?.color || '#00d4ff';
}

function saveSelectedAvatar() {
  try {
    localStorage.setItem('czolko_avatar', JSON.stringify(selectedAvatar));
  } catch (_) {}
}

function refreshAvatarPreview() {
  const hasStream = Boolean(rtc.localStream && rtc.camEnabled);
  avatarPreview.update({
    name: els.inputName.value.trim() || 'Gracz',
    teamColor: getSelectedTeamColor(),
    avatar: selectedAvatar,
    videoElement: hasStream ? els.localTexVideo : null,
    camEnabled: hasStream
  });
}

function syncPreviewModeUI() {
  const is3D = previewMode === '3d';
  const hasStream = Boolean(rtc.localStream && rtc.camEnabled);
  els.avatarPreview3d.classList.toggle('hidden', !is3D);
  els.previewDragHint.classList.toggle('hidden', !is3D);
  els.previewVideo.classList.toggle('hidden', is3D || !hasStream);
  els.previewPlaceholder.classList.toggle('hidden', is3D || hasStream);
  els.btnPreviewMode.textContent = is3D ? '📷 Podgląd' : '🧍 Postać 3D';
  els.btnPreviewMode.classList.toggle('active', !is3D);
  avatarPreview.setActive(is3D && !selfId);
}

function renderCustomizer() {
  if (!avatarOptions) return;

  // Color swatches visible only on "tops" tab
  const showColors = activeCustTab === 'tops';
  els.customizerColorsWrap.classList.toggle('hidden', !showColors);
  if (showColors) {
    els.customizerColorsWrap.innerHTML = '';
    const teamColor = getSelectedTeamColor();
    for (const col of avatarOptions.topColors || []) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch';
      if (selectedAvatar.topColor === col.id) btn.classList.add('selected');
      btn.title = col.label;
      if (col.id === 'team') {
        btn.style.background = `conic-gradient(${teamColor}, #ffffff, ${teamColor})`;
        btn.textContent = '★';
        btn.style.color = '#09090b';
      } else {
        btn.style.background = col.hex;
      }
      btn.addEventListener('click', () => {
        selectedAvatar.topColor = col.id;
        saveSelectedAvatar();
        renderCustomizer();
        refreshAvatarPreview();
      });
      els.customizerColorsWrap.appendChild(btn);
    }
  }

  // Option buttons for current tab
  const keyMap = { tops: 'top', pants: 'pants', hats: 'hat', accessories: 'accessory' };
  const field = keyMap[activeCustTab] || 'top';
  const list = avatarOptions[activeCustTab] || [];

  els.customizerOptions.innerHTML = '';
  for (const opt of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cust-opt-btn';
    if (selectedAvatar[field] === opt.id) btn.classList.add('selected');

    const icon = document.createElement('span');
    icon.className = 'cust-opt-icon';
    icon.textContent = opt.icon || '✨';

    const label = document.createElement('span');
    label.textContent = opt.label;

    btn.append(icon, label);
    btn.addEventListener('click', () => {
      selectedAvatar[field] = opt.id;
      saveSelectedAvatar();
      renderCustomizer();
      refreshAvatarPreview();
    });
    els.customizerOptions.appendChild(btn);
  }
}

function syncLocalVideoElements() {
  const hasStream = Boolean(rtc.localStream && rtc.camEnabled);
  if (rtc.localStream) {
    if (els.previewVideo.srcObject !== rtc.localStream) {
      els.previewVideo.srcObject = rtc.localStream;
      els.previewVideo.play().catch(() => {});
    }
    if (els.localTexVideo.srcObject !== rtc.localStream) {
      els.localTexVideo.srcObject = rtc.localStream;
      els.localTexVideo.play().catch(() => {});
    }
  }
  syncPreviewModeUI();
  refreshAvatarPreview();

  els.btnPreviewCam.classList.toggle('active', rtc.camEnabled);
  els.btnPreviewCam.textContent = rtc.camEnabled ? '🎥 Kamera WŁ.' : '🎥 Kamera WYŁ.';

  els.btnCam.classList.toggle('on', rtc.camEnabled);
  els.btnCam.classList.toggle('off', !rtc.camEnabled);
  els.btnCam.querySelector('.dock-icon').textContent = rtc.camEnabled ? '🎥' : '📷';

  if (selfId) {
    studio.setPlayerVideo(selfId, hasStream ? els.localTexVideo : null);
    socket.emit('media-state', { camEnabled: rtc.camEnabled });
  }
}

async function initMediaOnStart() {
  const res = await rtc.initLocalMedia({ video: true });
  if (!res.ok) {
    els.previewStatusText.textContent = 'Kamera niedostępna';
    els.mediaHint.textContent = res.reason;
  } else if (res.warning) {
    els.mediaHint.textContent = res.warning;
  }
  syncLocalVideoElements();
}

async function loadMetadata() {
  try {
    const [catRes, teamRes, avRes] = await Promise.all([
      fetch('/api/categories'),
      fetch('/api/teams'),
      fetch('/api/avatar-options')
    ]);
    const cats = await catRes.json();
    els.selectCategory.innerHTML = '';
    for (const cat of cats) {
      const opt = document.createElement('option');
      opt.value = cat.id;
      opt.textContent = cat.label;
      els.selectCategory.appendChild(opt);
    }

    teamsList = await teamRes.json();
    if (!teamsList.some((t) => t.id === selectedTeamId) && teamsList.length > 0) {
      selectedTeamId = teamsList[0].id;
    }

    avatarOptions = await avRes.json();
    refreshLandingTeamPicker();
    renderCustomizer();
    refreshAvatarPreview();
    syncPreviewModeUI();
  } catch (_) {}
}

function refreshLandingTeamPicker() {
  renderTeamGrid(els.landingTeamGrid, selectedTeamId, null, (tid) => {
    selectedTeamId = tid;
    localStorage.setItem('czolko_team', tid);
    refreshLandingTeamPicker();
    renderCustomizer();
    refreshAvatarPreview();
  });
}

const urlParams = new URLSearchParams(window.location.search);
const presetRoom = (urlParams.get('room') || '').trim().toUpperCase().slice(0, 4);
if (presetRoom) els.inputRoomCode.value = presetRoom;
const savedName = localStorage.getItem('czolko_nick');
if (savedName) els.inputName.value = savedName;

function setLandingError(msg) {
  els.landingError.textContent = msg || '';
  els.landingError.classList.toggle('hidden', !msg);
}

function setChatChannel(ch) {
  activeChatChannel = ch;
  els.btnChGlobal.classList.toggle('active', ch === 'global');
  els.btnChTeam.classList.toggle('active', ch === 'team');
  els.chatMessagesGlobal.classList.toggle('hidden', ch !== 'global');
  els.chatMessagesTeam.classList.toggle('hidden', ch !== 'team');
  if (ch === 'global') {
    els.dotChGlobal.classList.add('hidden');
    els.chatInput.placeholder = 'Napisz do wszystkich...';
    els.chatMessagesGlobal.scrollTop = els.chatMessagesGlobal.scrollHeight;
  } else {
    els.dotChTeam.classList.add('hidden');
    els.chatInput.placeholder = 'Napisz tylko do swojej drużyny...';
    els.chatMessagesTeam.scrollTop = els.chatMessagesTeam.scrollHeight;
  }
  updateMainChatDots();
}

function updateMainChatDots() {
  const anyUnread =
    !els.dotChGlobal.classList.contains('hidden') ||
    !els.dotChTeam.classList.contains('hidden');
  els.tabChatDot.classList.toggle('hidden', !anyUnread || activeTab === 'chat');
  els.chatUnreadDot.classList.toggle('hidden', !anyUnread || sidebarOpen);
}

function enterRoom({ code, selfId: id, existingPeers }) {
  selfId = id;
  rtc.setSelfId(id);
  studio.setDemoMode(false);
  avatarPreview.setActive(false);
  els.landingOverlay.classList.add('hidden');
  els.hud.classList.remove('hidden');
  els.chatMessagesGlobal.innerHTML = '';
  els.chatMessagesTeam.innerHTML = '';
  els.dotChGlobal.classList.add('hidden');
  els.dotChTeam.classList.add('hidden');
  setChatChannel('global');
  els.notesTextarea.value = '';
  setLandingError('');
  sounds.unlockAndStartMusic();

  const newUrl = new URL(window.location.href);
  newUrl.searchParams.set('room', code);
  window.history.replaceState({}, '', newUrl);

  syncLocalVideoElements();
  if (existingPeers && existingPeers.length > 0) {
    rtc.connectToPeers(existingPeers);
  }
}

function leaveRoomToLanding() {
  socket.emit('leave-room');
  rtc.closeAllPeers();
  stopAllHostSpeech();
  if (selfId) studio.setPlayerVideo(selfId, null);
  selfId = null;
  roomState = null;
  lastPhase = null;
  lastTurnId = null;
  rtc.setSelfId(null);

  els.hud.classList.add('hidden');
  els.writingModal.classList.add('hidden');
  els.endModal.classList.add('hidden');
  els.hostSubtitle.classList.add('hidden');
  els.hintPill.classList.add('hidden');
  els.guessBar.classList.add('hidden');
  els.landingOverlay.classList.remove('hidden');
  syncPreviewModeUI();
  refreshAvatarPreview();

  const newUrl = new URL(window.location.href);
  newUrl.searchParams.delete('room');
  window.history.replaceState({}, '', newUrl);

  studio.setDemoMode(true);
}

async function copyInviteLink() {
  if (!roomState) return;
  const url = `${window.location.origin}/?room=${roomState.code}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast(`📋 Skopiowano link do pokoju ${roomState.code}!`);
  } catch (_) {
    showToast(`Kod pokoju: ${roomState.code}`);
  }
}

function renderRoomState(state) {
  roomState = state;
  const isHost = state.hostId === selfId;
  const me = state.players.find((p) => p.id === selfId);
  const phaseChanged = lastPhase !== state.phase;
  const turnChanged = lastTurnId !== state.currentTurnPlayerId;
  lastPhase = state.phase;
  lastTurnId = state.currentTurnPlayerId;

  studio.updateRoom(state, selfId);

  // Top bar
  els.hudRoomCode.textContent = state.code;
  const phaseLabels = {
    lobby: 'Poczekalnia',
    writing: 'Wpisywanie postaci',
    intro: 'Przedstawienie drużyn',
    playing: `Do ${state.winScore} pkt • ${state.settings.mode === 'custom' ? 'Własne' : state.settings.categoryLabel}`,
    ended: 'Koniec gali'
  };
  els.hudStatusPill.textContent = phaseLabels[state.phase] || '';

  // Update team chat button label with short team name
  if (state.myTeam) {
    const dot = els.dotChTeam;
    els.btnChTeam.textContent = `🛡️ ${state.myTeam.shortName} `;
    els.btnChTeam.appendChild(dot);
  }

  // Turn banner
  if (state.phase === 'playing' && state.currentTurnPlayerId) {
    const tp = state.players.find((p) => p.id === state.currentTurnPlayerId);
    const isMyTurn = tp && tp.id === selfId;
    els.hudTurnBanner.classList.remove('hidden');
    els.hudTurnBanner.classList.toggle('is-my-turn', Boolean(isMyTurn));
    els.hudTurnBanner.textContent = isMyTurn
      ? '🎤 TWOJA TURA — zapytaj lub wpisz postać!'
      : `🔦 Tura: ${tp ? `${tp.name} (${tp.teamShort})` : '...'}`;
  } else if (state.phase === 'intro') {
    els.hudTurnBanner.classList.remove('hidden');
    els.hudTurnBanner.classList.remove('is-my-turn');
    els.hudTurnBanner.textContent = '🎬 Prowadzący przedstawia drużyny...';
  } else {
    els.hudTurnBanner.classList.add('hidden');
  }

  // Active Hint pill (if team revealed 1st or 1st+last letter)
  if (state.phase === 'playing' && state.myTeam?.hintRevealed && state.myTeam.hintMask) {
    const label = state.myTeam.hintLevel >= 2 ? '💡 1. I OSTATNIA' : '💡 1. LITERA';
    els.hintPill.textContent = `${label}: ${state.myTeam.hintMask}`;
    els.hintPill.classList.remove('hidden');
  } else {
    els.hintPill.classList.add('hidden');
  }

  // Guess bar on your turn
  const isMyActiveTurn = state.phase === 'playing' && state.currentTurnPlayerId === selfId && !state.turnLocked;
  els.guessBar.classList.toggle('hidden', !isMyActiveTurn);
  const canRevealHint = Boolean(isMyActiveTurn && state.myTeam?.hintUnlocked);
  els.btnRevealHint.classList.toggle('hidden', !canRevealHint);
  if (canRevealHint) {
    const isLast = state.myTeam.nextHintType === 'last';
    els.btnRevealHint.textContent = isLast ? '💡 Ostatnia litera' : '💡 1. litera';
    els.btnRevealHint.title = isLast
      ? 'Odkryj ostatnią literę dla całej drużyny'
      : 'Odkryj pierwszą literę dla całej drużyny';
  }
  if (isMyActiveTurn && (turnChanged || phaseChanged)) {
    els.guessInput.value = '';
    setTimeout(() => els.guessInput.focus(), 100);
  }

  // Lobby panel
  const showLobby = state.phase === 'lobby';
  els.lobbyPanel.classList.toggle('hidden', !showLobby);
  if (showLobby) {
    els.lobbyCount.textContent = `${state.players.length} / 8 (${state.activeTeamCount} dr.)`;
    els.lobbyCodeBig.textContent = state.code;
    els.selectMode.value = state.settings.mode;
    els.selectCategory.value = state.settings.category;
    els.selectHostStyle.value = state.settings.hostStyle || 'roast';
    els.categoryWrap.classList.toggle('hidden', state.settings.mode === 'custom');
    els.selectMode.disabled = !isHost;
    els.selectCategory.disabled = !isHost;
    els.selectHostStyle.disabled = !isHost;
    els.hostLobbyActions.classList.toggle('hidden', !isHost);
    els.guestLobbyNote.classList.toggle('hidden', isHost);

    const counts = new Map();
    for (const p of state.players) counts.set(p.teamId, (counts.get(p.teamId) || 0) + 1);
    renderTeamGrid(els.lobbyTeamGrid, me?.teamId || selectedTeamId, counts, (tid) => {
      selectedTeamId = tid;
      localStorage.setItem('czolko_team', tid);
      socket.emit('select-team', { teamId: tid });
    });

    const hasBots = state.players.some((p) => p.isBot);
    els.btnRemoveBots.classList.toggle('hidden', !hasBots);
    els.btnAddBot.disabled = state.players.length >= 8;
    els.btnStartGame.disabled = state.activeTeamCount < 2;
  }

  // Sidebar player list
  els.playerList.innerHTML = '';
  for (const p of state.players) {
    const li = document.createElement('li');
    li.className = 'player-item';
    if (state.currentTurnPlayerId === p.id || state.introTargetId === p.id) li.classList.add('is-turn');

    const top = document.createElement('div');
    top.className = 'player-item-top';

    const ident = document.createElement('div');
    ident.className = 'player-ident';
    const thumb = document.createElement('img');
    thumb.className = 'team-thumb-xs';
    thumb.src = p.teamImage;
    thumb.alt = p.teamName;
    thumb.style.borderColor = p.color;
    const name = document.createElement('span');
    name.className = 'player-name';
    name.textContent = `${p.isChampion ? '👑 ' : ''}${p.name}${p.id === selfId ? ' (Ty)' : ''}${p.isHost ? ' ★' : ''}`;
    ident.append(thumb, name);

    const meta = document.createElement('div');
    meta.className = 'player-meta';
    const scorePill = document.createElement('span');
    scorePill.className = 'player-score-pill';
    scorePill.textContent = `${p.score || 0}/${state.winScore}`;
    meta.append(scorePill);

    if (isHost && state.phase === 'playing') {
      const okBtn = document.createElement('button');
      okBtn.className = 'mini-action ok';
      okBtn.type = 'button';
      okBtn.textContent = '+1';
      okBtn.title = `Zalicz punkt drużynie ${p.teamName}`;
      okBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        socket.emit('host-approve-guess', { targetId: p.id });
      });
      meta.append(okBtn);
    }

    if (isHost && state.phase === 'lobby' && p.id !== selfId) {
      const kickBtn = document.createElement('button');
      kickBtn.className = 'mini-action danger';
      kickBtn.type = 'button';
      kickBtn.textContent = '✕';
      kickBtn.title = 'Usuń z pokoju';
      kickBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        socket.emit('kick-player', { targetId: p.id });
      });
      meta.append(kickBtn);
    }

    top.append(ident, meta);
    li.append(top);

    const teamSub = document.createElement('div');
    teamSub.style.fontSize = '10px';
    teamSub.style.fontWeight = '800';
    teamSub.style.color = p.color;
    teamSub.textContent = p.teamName + (p.isSameTeam && p.id !== selfId ? ' • SOJUSZNIK' : '');
    li.append(teamSub);

    if (state.phase === 'playing' || state.phase === 'ended') {
      const tag = document.createElement('span');
      if (p.wordHidden && state.phase === 'playing') {
        tag.className = 'player-word-tag hidden-word';
        if (p.hintMask) {
          if ((p.hintLevel || 0) === 1) {
            const left2 = Math.max(0, (state.secondHintAfter || 3) - (p.turnsSinceFirstHint || 0));
            tag.textContent = left2 > 0
              ? `💡 ${p.hintMask} (ostatnia za ${left2})`
              : `💡 ${p.hintMask} (ostatnia gotowa!)`;
          } else {
            tag.textContent = `💡 ${p.hintMask}`;
          }
        } else {
          const left = Math.max(0, (state.hintAfter || 6) - (p.turnsSinceHit || 0));
          tag.textContent = left > 0 ? `??? (podpowiedź za ${left})` : '??? (💡 1. litera gotowa!)';
        }
      } else if (p.word) {
        tag.className = 'player-word-tag';
        tag.textContent = p.word;
      }
      if (tag.textContent) li.append(tag);
    }

    els.playerList.appendChild(li);
  }

  // Bottom dock buttons
  const isPlaying = state.phase === 'playing';
  els.btnSkipIntro.classList.toggle('hidden', !(isHost && state.phase === 'intro'));
  els.btnHostSkipTurn.classList.toggle('hidden', !(isHost && isPlaying && state.currentTurnPlayerId !== selfId && !state.turnLocked));
  els.btnEndRound.classList.toggle('hidden', !(isHost && state.phase !== 'lobby' && state.phase !== 'ended'));

  // Writing modal (every participant enters 3 words into shared pool)
  const isWriting = state.phase === 'writing';
  els.writingModal.classList.toggle('hidden', !isWriting);
  if (isWriting && state.myCustomTarget) {
    els.writingProgress.textContent = `${state.submittedCount}/${state.totalWriters}`;
    const submitted = Boolean(state.myCustomTarget.submitted);
    els.writingPrompt.textContent = 'Twoje 3 postacie trafią do wspólnej puli — każda drużyna wylosuje z niej 3 hasła na całą grę.';
    els.writingForm.classList.toggle('hidden', submitted);
    els.writingWaiting.classList.toggle('hidden', !submitted);
    if (phaseChanged && !submitted) {
      els.writingInput1.value = '';
      els.writingInput2.value = '';
      els.writingInput3.value = '';
      els.writingError.classList.add('hidden');
      setTimeout(() => els.writingInput1.focus(), 50);
    }
  }

  // End modal (Team ranking!)
  const isEnded = state.phase === 'ended';
  els.endModal.classList.toggle('hidden', !isEnded);
  if (isEnded) {
    const winnerTeam = state.teamsSummary.find((t) => t.id === state.winnerTeamId);
    els.endTitle.textContent = winnerTeam ? `👑 Wygrywa ${winnerTeam.name}!` : 'Koniec rozgrywki';
    els.endResultsList.innerHTML = '';
    const sorted = [...state.teamsSummary].sort((a, b) => (b.score || 0) - (a.score || 0));
    sorted.forEach((t, idx) => {
      const li = document.createElement('li');
      li.className = 'result-item';
      li.innerHTML = `
        <div class="result-left">
          <span class="result-rank">${idx === 0 && t.score > 0 ? '👑' : `#${idx + 1}`}</span>
          <img class="team-thumb-md" src="${t.image}" alt="${escapeHtml(t.name)}" style="border:2px solid ${t.color}" />
          <div>
            <strong style="color:${t.color}">${escapeHtml(t.name)}</strong>
            <div class="result-members">${escapeHtml(t.members.join(', '))}</div>
          </div>
          <span class="player-score-pill">${t.score || 0}/${state.winScore}</span>
        </div>
        <span class="result-word">${escapeHtml(t.word || '—')}</span>
      `;
      els.endResultsList.appendChild(li);
    });
    els.endHostActions.classList.toggle('hidden', !isHost);
    els.endGuestNote.classList.toggle('hidden', isHost);
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function appendChatMessage(msg) {
  const isTeam = msg.channel === 'team';
  const box = isTeam ? els.chatMessagesTeam : els.chatMessagesGlobal;
  const div = document.createElement('div');
  div.className = `chat-msg ${msg.system ? 'system' : ''} ${isTeam ? 'team-msg' : ''}`;
  if (isTeam && msg.color) div.style.borderLeftColor = msg.color;

  if (msg.system) {
    div.textContent = msg.text;
  } else {
    const strong = document.createElement('strong');
    strong.textContent = `${msg.name}:`;
    strong.style.color = msg.color || '#00e5ff';
    div.append(strong, document.createTextNode(msg.text));
  }
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;

  if (!msg.system) {
    if (isTeam && (activeChatChannel !== 'team' || activeTab !== 'chat' || !sidebarOpen)) {
      els.dotChTeam.classList.remove('hidden');
    }
    if (!isTeam && (activeChatChannel !== 'global' || activeTab !== 'chat' || !sidebarOpen)) {
      els.dotChGlobal.classList.remove('hidden');
    }
    updateMainChatDots();
  }
}

// --- Socket events ---
socket.on('room-state', (state) => {
  if (!selfId) return;
  renderRoomState(state);
});

socket.on('chat-message', (msg) => appendChatMessage(msg));

socket.on('camera-cut', ({ shot, targetId } = {}) => {
  if (!selfId || !shot) return;
  studio.applySharedShot(shot, targetId);
});

socket.on('host-say', ({ text, duration, mood, screenTitle, screenSub }) => {
  if (!selfId) return;
  presentHostLine(text, duration, mood);
  studio.triggerHostSpeak(duration, mood, screenTitle, screenSub);
});

socket.on('game-event', (ev) => {
  if (ev.type === 'intro-start') {
    sounds.playIntroChord();
  } else if (ev.type === 'intro-player') {
    sounds.playTurn();
    studio.triggerWave(ev.playerId);
  } else if (ev.type === 'round-start') {
    sounds.playRoundStart();
  } else if (ev.type === 'turn-change') {
    sounds.playTurn();
    const p = roomState?.players?.find((pl) => pl.id === ev.playerId);
    if (p) {
      studio._updateCinemaScreen(
        `TURA: ${p.name.replace(' (Bot)', '').toUpperCase()}`,
        `${p.teamName} • ${p.score || 0}/${roomState.winScore || 3}`,
        p.color
      );
    }
  } else if (ev.type === 'guess-correct') {
    sounds.playGuessed();
    studio.triggerCelebrateMany(ev.playerIds || []);
    studio._updateCinemaScreen(
      `✓ ${String(ev.word || '').toUpperCase()}`,
      `${ev.teamName} • ${ev.score}/${roomState?.winScore || 3} PKT`,
      '#10b981'
    );
    showToast(`🎉 ${ev.teamName} zdobywa punkt za „${ev.word}”! (${ev.score}/3)`, 2800);
  } else if (ev.type === 'guess-wrong') {
    sounds.playWrong();
    studio.triggerWrong(ev.playerId);
    studio._updateCinemaScreen('✗ PUDŁO!', `„${String(ev.guess || '').toUpperCase()}”`, '#ef4444');
    showToast(`❌ ${ev.name}: „${ev.guess}” — pudło!`, 2200);
  } else if (ev.type === 'turn-skipped') {
    sounds.playSkip();
    showToast(`⏭ ${ev.name} pomija turę.`, 1500);
  } else if (ev.type === 'game-won') {
    sounds.playWin();
    studio.triggerCelebrateMany(ev.playerIds || []);
    studio._updateCinemaScreen(`🏆 ${ev.teamName}`, 'MISTRZOWIE GALI!', '#f59e0b');
  } else if (ev.type === 'round-end') {
    sounds.playWin();
  } else if (ev.type === 'player-join') {
    sounds.playJoin();
  }
});

socket.on('kicked', ({ reason }) => {
  leaveRoomToLanding();
  setLandingError(reason || 'Zostałeś usunięty z pokoju.');
});

// --- UI bindings ---
els.btnPreviewCam.addEventListener('click', async () => {
  await rtc.toggleCam();
  syncLocalVideoElements();
});

els.btnPreviewMode.addEventListener('click', () => {
  previewMode = previewMode === '3d' ? 'cam' : '3d';
  syncPreviewModeUI();
});

els.inputName.addEventListener('input', () => {
  refreshAvatarPreview();
});

els.customizerTabs.querySelectorAll('.cust-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeCustTab = btn.dataset.custTab;
    els.customizerTabs.querySelectorAll('.cust-tab').forEach((b) => b.classList.toggle('active', b === btn));
    renderCustomizer();
  });
});

els.btnRandomAvatar.addEventListener('click', () => {
  if (!avatarOptions) return;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)].id;
  selectedAvatar = {
    top: pick(avatarOptions.tops),
    topColor: pick(avatarOptions.topColors),
    pants: pick(avatarOptions.pants),
    hat: pick(avatarOptions.hats),
    accessory: pick(avatarOptions.accessories)
  };
  saveSelectedAvatar();
  renderCustomizer();
  refreshAvatarPreview();
});

els.btnCreateRoom.addEventListener('click', () => {
  const name = els.inputName.value.trim();
  if (name) localStorage.setItem('czolko_nick', name);
  socket.emit('create-room', {
    name,
    teamId: selectedTeamId,
    camEnabled: rtc.camEnabled,
    avatar: selectedAvatar
  }, (res) => {
    if (res?.ok) enterRoom(res);
    else setLandingError(res?.error || 'Nie udało się utworzyć pokoju.');
  });
});

function handleJoin() {
  const name = els.inputName.value.trim();
  const code = els.inputRoomCode.value.trim().toUpperCase();
  if (!code) {
    setLandingError('Wpisz 4-znakowy kod pokoju.');
    return;
  }
  if (name) localStorage.setItem('czolko_nick', name);
  socket.emit('join-room', {
    code,
    name,
    teamId: selectedTeamId,
    camEnabled: rtc.camEnabled,
    avatar: selectedAvatar
  }, (res) => {
    if (res?.ok) enterRoom(res);
    else setLandingError(res?.error || 'Nie udało się dołączyć.');
  });
}

els.btnJoinRoom.addEventListener('click', handleJoin);
els.inputRoomCode.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleJoin();
});

els.btnCopyCode.addEventListener('click', copyInviteLink);
els.btnCopyLink.addEventListener('click', copyInviteLink);

els.selectMode.addEventListener('change', () => {
  socket.emit('update-settings', { mode: els.selectMode.value });
});
els.selectCategory.addEventListener('change', () => {
  socket.emit('update-settings', { category: els.selectCategory.value });
});
els.selectHostStyle.addEventListener('change', () => {
  socket.emit('update-settings', { hostStyle: els.selectHostStyle.value });
});

els.btnAddBot.addEventListener('click', () => socket.emit('add-bot'));
els.btnRemoveBots.addEventListener('click', () => socket.emit('remove-bots'));
els.btnStartGame.addEventListener('click', () => {
  els.lobbyError.classList.add('hidden');
  socket.emit('start-game', {}, (res) => {
    if (res && !res.ok) {
      els.lobbyError.textContent = res.error;
      els.lobbyError.classList.remove('hidden');
    }
  });
});

els.btnToggleMusic.addEventListener('click', () => {
  const on = sounds.toggleMusic();
  els.btnToggleMusic.classList.toggle('muted', !on);
});
els.btnToggleVoice.addEventListener('click', () => {
  voiceEnabled = !voiceEnabled;
  if (!voiceEnabled) stopAllHostSpeech();
  els.btnToggleVoice.classList.toggle('muted', !voiceEnabled);
});
els.btnToggleSfx.addEventListener('click', () => {
  const on = sounds.toggleSfx();
  els.btnToggleSfx.classList.toggle('muted', !on);
  els.btnToggleSfx.textContent = on ? '🔊' : '🔇';
});

els.btnToggleSidebar.addEventListener('click', () => {
  sidebarOpen = !sidebarOpen;
  els.sidebar.classList.toggle('collapsed', !sidebarOpen);
  if (sidebarOpen && activeTab === 'chat') {
    setChatChannel(activeChatChannel);
  }
  updateMainChatDots();
});

els.btnFullscreen.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeTab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab-pane').forEach((p) => {
      p.classList.toggle('active', p.id === `tab-${activeTab}`);
    });
    if (activeTab === 'chat') setChatChannel(activeChatChannel);
    updateMainChatDots();
  });
});

els.btnChGlobal.addEventListener('click', () => setChatChannel('global'));
els.btnChTeam.addEventListener('click', () => setChatChannel('team'));

els.chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = els.chatInput.value.trim();
  if (!text) return;
  socket.emit('chat-message', { text, channel: activeChatChannel });
  els.chatInput.value = '';
});

els.guessBar.addEventListener('submit', (e) => {
  e.preventDefault();
  const guess = els.guessInput.value.trim();
  if (!guess) return;
  socket.emit('submit-guess', { guess }, (res) => {
    if (res && !res.ok) showToast(res.error);
  });
});
els.btnRevealHint.addEventListener('click', () => socket.emit('reveal-hint'));
els.btnSkipTurn.addEventListener('click', () => socket.emit('skip-turn'));
els.btnHostSkipTurn.addEventListener('click', () => socket.emit('skip-turn'));
els.btnSkipIntro.addEventListener('click', () => socket.emit('skip-intro'));

els.btnCam.addEventListener('click', async () => {
  const ok = await rtc.toggleCam();
  if (!ok && !rtc.camEnabled) showToast('Nie udało się włączyć kamerki (sprawdź uprawnienia).');
  syncLocalVideoElements();
});

els.btnEndRound.addEventListener('click', () => socket.emit('end-round'));
els.btnLeave.addEventListener('click', leaveRoomToLanding);

els.writingForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const words = [
    els.writingInput1.value.trim(),
    els.writingInput2.value.trim(),
    els.writingInput3.value.trim()
  ];
  els.writingError.classList.add('hidden');
  socket.emit('submit-custom-word', { words }, (res) => {
    if (res && !res.ok) {
      els.writingError.textContent = res.error;
      els.writingError.classList.remove('hidden');
    }
  });
});

els.btnBackLobby.addEventListener('click', () => socket.emit('back-to-lobby'));
els.btnPlayAgain.addEventListener('click', () => socket.emit('start-game'));

// Boot
loadMetadata();
initMediaOnStart();
