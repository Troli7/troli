const express = require('express');
const http = require('http');
const os = require('os');
const path = require('path');
const { Server } = require('socket.io');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
const { getCategoryList, pickUniqueWords, getCategoryLabel } = require('./words');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 8;
const WIN_SCORE = 3;
const HINT_AFTER_TURNS = 6;
const SECOND_HINT_AFTER_TURNS = 3;
const CUSTOM_WORDS_PER_PLAYER = 3;

const TEAMS = [
  { id: 'szachta',   name: 'TEAM SZACHTA',   shortName: 'SZACHTA',   spokenShort: 'Szachta',       image: '/assets/teams/szachta.jpg',   color: '#00d4ff' },
  { id: 'zalecki',   name: 'TEAM ZAŁĘCKI',   shortName: 'ZAŁĘCKI',   spokenShort: 'Załęcki',       image: '/assets/teams/zalecki.jpg',   color: '#ef4444' },
  { id: 'labryga',   name: 'TEAM LABRYGA',   shortName: 'LABRYGA',   spokenShort: 'Labryga',       image: '/assets/teams/labryga.jpg',   color: '#3b82f6' },
  { id: 'ufol',      name: 'TEAM UFOL',      shortName: 'UFOL',      spokenShort: 'Ufol',          image: '/assets/teams/ufol.jpg',      color: '#10b981' },
  { id: 'binek',     name: 'TEAM BINEK',     shortName: 'BINEK',     spokenShort: 'Binek',         image: '/assets/teams/binek.png',     color: '#f59e0b' },
  { id: 'makulacha', name: 'TEAM MAKULACHA', shortName: 'MAKULACHA', spokenShort: 'Makulacha',     image: '/assets/teams/makulacha.jpg', color: '#a855f7' },
  { id: 'batman',    name: 'TEAM BATMAN',    shortName: 'BATMAN',    spokenShort: 'Batman',        image: '/assets/teams/batman.jpg',    color: '#eab308' },
  { id: 'badboyjr',  name: 'TEAM BADBOYJR',  shortName: 'BADBOYJR',  spokenShort: 'Badboy Junior', image: '/assets/teams/badboyjr.jpg',  color: '#f43f5e' }
];
const TEAM_MAP = new Map(TEAMS.map((t) => [t.id, t]));

function teamNom(team) {
  return `Team ${team?.spokenShort || team?.shortName || ''}`.trim();
}

function teamGen(team) {
  return `Teamu ${team?.spokenShort || team?.shortName || ''}`.trim();
}

const HAIR_COLORS = ['#1e1410', '#4a2e1b', '#8b5a2b', '#d4a76a', '#2c222b', '#7c2d12', '#3b2f2f', '#b45309'];
const SKIN_TONES = ['#f1c29b', '#e0ac84', '#f6d2b5', '#c68b59', '#ebb891', '#d49a6a'];

const AVATAR_OPTIONS = {
  tops: [
    { id: 'suit', label: 'Garnitur', icon: '🤵' },
    { id: 'hoodie', label: 'Bluza z kapturem', icon: '🧥' },
    { id: 'tshirt', label: 'T-shirt', icon: '👕' },
    { id: 'jacket', label: 'Kurtka skórzana', icon: '🏍️' },
    { id: 'jersey', label: 'Koszulka sportowa', icon: '⚽' },
    { id: 'tuxedo', label: 'Smoking', icon: '🎩' }
  ],
  topColors: [
    { id: 'team', label: 'Drużynowy', hex: null },
    { id: '#111827', label: 'Czarny', hex: '#111827' },
    { id: '#f8fafc', label: 'Biały', hex: '#f8fafc' },
    { id: '#dc2626', label: 'Czerwony', hex: '#dc2626' },
    { id: '#2563eb', label: 'Niebieski', hex: '#2563eb' },
    { id: '#16a34a', label: 'Zielony', hex: '#16a34a' },
    { id: '#9333ea', label: 'Fioletowy', hex: '#9333ea' },
    { id: '#f59e0b', label: 'Złoty', hex: '#f59e0b' },
    { id: '#ec4899', label: 'Różowy', hex: '#ec4899' }
  ],
  pants: [
    { id: 'classic', label: 'Eleganckie', icon: '👖' },
    { id: 'jeans', label: 'Jeansy', icon: '🔵' },
    { id: 'track', label: 'Dresy z paskami', icon: '🏃' },
    { id: 'cargo', label: 'Bojówki cargo', icon: '🪖' },
    { id: 'chinos', label: 'Beżowe chinosy', icon: '🟤' },
    { id: 'shorts', label: 'Szorty', icon: '🩳' }
  ],
  hats: [
    { id: 'none', label: 'Brak', icon: '✖️' },
    { id: 'cap', label: 'Czapka z daszkiem', icon: '🧢' },
    { id: 'beanie', label: 'Czapka zimowa', icon: '🧶' },
    { id: 'tophat', label: 'Cylinder', icon: '🎩' },
    { id: 'cowboy', label: 'Kowbojski', icon: '🤠' },
    { id: 'crown', label: 'Korona', icon: '👑' },
    { id: 'headphones', label: 'Słuchawki', icon: '🎧' },
    { id: 'wizard', label: 'Czarodziej', icon: '🧙' }
  ],
  accessories: [
    { id: 'none', label: 'Brak', icon: '✖️' },
    { id: 'sunglasses', label: 'Okulary czarne', icon: '🕶️' },
    { id: 'glasses', label: 'Okulary złote', icon: '👓' },
    { id: 'chain', label: 'Złoty łańcuch', icon: '⛓️' },
    { id: 'scarf', label: 'Szalik', icon: '🧣' },
    { id: 'bowtie', label: 'Wielka muszka', icon: '🎀' },
    { id: 'wings', label: 'Skrzydła', icon: '🪽' },
    { id: 'backpack', label: 'Plecak', icon: '🎒' }
  ]
};

const VALID_TOPS = new Set(AVATAR_OPTIONS.tops.map((o) => o.id));
const VALID_TOP_COLORS = new Set(AVATAR_OPTIONS.topColors.map((o) => o.id));
const VALID_PANTS = new Set(AVATAR_OPTIONS.pants.map((o) => o.id));
const VALID_HATS = new Set(AVATAR_OPTIONS.hats.map((o) => o.id));
const VALID_ACCESSORIES = new Set(AVATAR_OPTIONS.accessories.map((o) => o.id));

function sanitizeAvatar(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    top: VALID_TOPS.has(src.top) ? src.top : 'suit',
    topColor: VALID_TOP_COLORS.has(src.topColor) ? src.topColor : 'team',
    pants: VALID_PANTS.has(src.pants) ? src.pants : 'classic',
    hat: VALID_HATS.has(src.hat) ? src.hat : 'none',
    accessory: VALID_ACCESSORIES.has(src.accessory) ? src.accessory : 'none'
  };
}

function randomAvatar() {
  return {
    top: pickRandom(AVATAR_OPTIONS.tops).id,
    topColor: pickRandom(AVATAR_OPTIONS.topColors).id,
    pants: pickRandom(AVATAR_OPTIONS.pants).id,
    hat: pickRandom(AVATAR_OPTIONS.hats).id,
    accessory: pickRandom(AVATAR_OPTIONS.accessories).id
  };
}

const BOT_PROFILES = [
  { name: 'Kasia', emoji: '🦊' },
  { name: 'Marek', emoji: '😎' },
  { name: 'Zosia', emoji: '🐱' },
  { name: 'Tomek', emoji: '🤓' },
  { name: 'Ola', emoji: '🐼' },
  { name: 'Kuba', emoji: '🦁' },
  { name: 'Piotr', emoji: '🐸' }
];

const WELCOME_CLASSIC = [
  'Dobry wieczór! Witamy w Czołko Studio! Gramy drużynowo do {win} punktów!',
  'Witamy w naszym wielkim kinie! Kto pierwszy zdobędzie {win} punkty, zgarnia koronę!',
  'Światła gasną, zaczyna się Czołko Studio! Poznajmy nasze drużyny!'
];

const WELCOME_ROAST = [
  'Dobry wieczór! Czas sprawdzić, kto tu naprawdę myśli! Gramy do {win} punktów!',
  'Witamy w Czołko Studio! Zamiast filmu oglądamy dziś festiwal pudeł!',
  'Siadajcie wygodnie! Gramy do {win} punktów, a ja już widzę same kłopoty!',
  'Dobry wieczór! Kto zgarnie koronę, a kto wróci do domu ze wstydem? Zaczynamy!'
];

const INTRO_JOKES = [
  'Oto {name}! Podobno czyta w myślach. Zobaczymy!',
  'Witamy {name}! Zero stresu, pełen luz!',
  'Brawa dla {name}! Mistrz szybkich pytań!',
  'Przed wami {name}! Intuicja na sto procent!',
  'Oto {name}! Przyszedł po puchar i popcorn!',
  'Powitajmy {name}! Dziś nie bierze jeńców!',
  'Na stanowisku {name}! Spokój i czysta klasa!',
  'Uwaga, {name}! Podobno nigdy się nie myli!',
  'Cześć {name}! Trzy trafienia i złoto jest Twoje!',
  'Brawa! {name} gotowy na wielki finał!',
  'Przed Państwem {name}! Uśmiech, styl i świetna głowa!',
  'Powitajmy {name}! Widownia już trzyma kciuki!'
];

const WRONG_GUESS_LINES = [
  'Niestety, nie „{guess}”! Tracisz turę, {name}.',
  'Pudło, {name}! „{guess}” odpada!',
  'Oj, blisko… a jednak nie „{guess}”!',
  'Nie „{guess}”! Kolejka idzie dalej!',
  'Szkoda, {name}! To nie jest „{guess}”!',
  'Dobra próba, ale „{guess}” nie pasuje!'
];

const SKIP_TURN_LINES = [
  '{name} pomija turę. Bezpiecznie!',
  'Spokojnie, {name} oddaje kolejkę.',
  'Taktyczna przerwa u {name}!',
  'Lecimy dalej! {name} czeka.',
  'Bez ryzyka — {name} pasuje!'
];

const CORRECT_GUESS_LINES = [
  'Brawo {team}! „{word}”! Macie {score} na 3!',
  'Trafione! „{word}”! Punkt dla {teamGen}! {score} na 3!',
  'Idealnie, {team}! „{word}”! Wynik {score} do 3!',
  'Świetnie! „{word}” w dziesiątkę! Punkt dla {teamGen}!',
  'Piękny strzał {teamGen}! „{word}”! {score} na 3!'
];

const MATCH_POINT_LINES = [
  'Uwaga! {team} ma już 2 punkty! Brakuje jednego!',
  'Gorąco! {team} jest o krok od pucharu!',
  'Piłka meczowa dla {teamGen}! Została jedna postać!'
];

const IDLE_COMMENTARY_LINES = [
  'Napięcie rośnie! {name}, słuchamy!',
  'Nie ma zegara, {name}. Śmiało!',
  'Cała sala patrzy na {name}!',
  'Pomyśl spokojnie, {name}. Masz czas!'
];

const HINT_LINES = [
  'Podpowiedź! Pierwsza litera dla {teamGen}!',
  'Koło ratunkowe w grze! {team} odkrywa pierwszą literę!',
  'Może teraz pójdzie łatwiej — pierwsza litera dla {teamGen}!',
  'Czas na ratunek dla {teamGen}! Oto pierwsza litera!'
];

const BOT_FUNNY_GUESSES = [
  'Shrek', 'Napoleon', 'Goku', 'Magda Gessler', 'Smok Wawelski', 'Pikachu', 'Makłowicz', 'Batman'
];

const ROAST_INTRO_JOKES = [
  'Oto {name}! Dużo pewności, zobaczymy ile talentu!',
  'Witamy {name}! Przegrywa nawet z własnym cieniem!',
  'Przed wami {name}! Stał po popcorn, gdy dawali intuicję!',
  'Brawa dla {name}! Mózg na trybie oszczędzania energii!',
  'Oto {name}! Mistrz zgadywania… zupełnie obok!',
  'Uwaga, {name}! Nasza dzisiejsza maskotka!',
  'Na stanowisku {name}! Marzy o łatwej wygranej!',
  'Cześć {name}! Przy nim reszta czuje się jak geniusze!',
  'Oto {name}! Pomylił teleturnieje, ale został!',
  'Brawa! {name} nie zna odpowiedzi na żadne pytanie!',
  'Przed wami {name}! Nawet GPS nie znajdzie mu poprawnej odpowiedzi!',
  'Witamy {name}! Strategia: strzelać na ślepo i udawać, że to plan!',
  'Oto {name}! Kiedyś zgadł, jaki jest dzień tygodnia. Za trzecim razem!',
  'Powitajmy {name}! Gwarancja świetnej zabawy dla rywali!',
  'Na scenie {name}! Samoocena na maksa, szanse minimalne!',
  'Uwaga! {name} przyszedł po sławę, a wyjdzie z memem!'
];

const ROAST_WRONG_GUESS_LINES = [
  '„{guess}”?! {name}, poważnie? Fotele się zażenowały!',
  'Pudło, {name}! Najgorszy strzał wieczoru!',
  'Nie „{guess}”! Gdzie to wyczytałeś, w horoskopie?',
  'Auć, {name}! To bolało nawet mnie! Następny!',
  '„{guess}”… Aha. Oddajesz kolejkę, {name}!',
  '„{guess}”?! {name}, ty w ogóle słuchasz innych?',
  'Cisza na sali… „{guess}” to kompletna katastrofa!',
  'Zimno! Tak zimno, że pingwiny uciekają, {name}!',
  'Brawo, {name}! Właśnie pobiłeś rekord pudłowania!',
  '„{guess}”? Chyba oglądasz zupełnie inny program!',
  'Oj, {name}… nawet boty właśnie się śmieją!',
  'Niestety, {name}! To nie był nawet strzał w stronę tarczy!'
];

const ROAST_SKIP_TURN_LINES = [
  'Oho, {name} tchórzy i pomija turę!',
  'Biała flaga u {name}! Idziemy dalej!',
  '{name} wciska przycisk paniki!',
  'Pustka w głowie i ucieczka! Klasyczny {name}!',
  'Odważna decyzja… żeby nie robić nic, {name}!',
  '{name} oddaje turę. Przynajmniej bez kompromitacji!',
  'Widownia chciała emocji, a {name} poszedł na przerwę!',
  'Pas? {name}, to nie poker!'
];

const ROAST_CORRECT_GUESS_LINES = [
  'Cud! {team} trafia „{word}”! Nawet zegar czasem trafi! {score} na 3!',
  'Szok! „{word}” siadło dla {teamGen}! To pewnie fuks! {score} na 3!',
  'Ktoś sprawdził słuchawkę {teamGen}? „{word}” trafione! {score} na 3!',
  'Niemożliwe! {team} zgadł „{word}”! Zapiszcie tę datę! {score} na 3!',
  'Dobra, {team}, przyznaję — „{word}” siadło! {score} na 3!',
  'O proszę! „{word}”! Ktoś z {teamGen} włączył myślenie! {score} na 3!',
  'Trafione „{word}”! Punkt dla {teamGen}, ale nie przyzwyczajajcie się!'
];

const ROAST_MATCH_POINT_LINES = [
  'Obudźcie się! {team} ma już 2 punkty!',
  'Alarm! {team} jest o krok od wygranej!',
  'Naprawdę pozwolicie, żeby {team} zgarnął koronę?!',
  'Uwaga! Jeszcze jeden fuks {teamGen} i po grze!'
];

const ROAST_IDLE_COMMENTARY_LINES = [
  'Halo, {name}? Zawiesił Ci się system?',
  '{name}, nie siedzimy tu do wtorku!',
  'Słychać świerszcze… Pomiń turę, {name}!',
  '{name}, widzę dymiące zębatki na biegu jałowym!',
  'Widownia zaraz zaśnie, {name}! Rób coś!',
  '{name}, zresetuj głowę i wpisz cokolwiek!',
  'Mamy czas, ale {name} chyba trochę przesadza!'
];

const WIN_ROAST = [
  'Koniec! Wygrywa {team}! Reszta dostaje oklaski za chęci!',
  'Szok i niedowierzanie! Korona leci do {teamGen}!',
  'Pozamiatane! {team} wygrywa, reszta do domu!',
  'Gratulacje dla {teamGen}! Reszcie przyda się rewanż!'
];

const WIN_CLASSIC = [
  'Mamy zwycięzców! {team} zdobywa koronę!',
  'Wielkie brawa dla {teamGen}! Wygrywacie galę!',
  'Koniec gry! Puchar i korona lecą do {teamGen}!'
];

// --- Neural Polish TTS endpoint (Microsoft Edge TTS: pl-PL-MarekNeural) ---
const ttsCache = new Map();
const ttsInFlight = new Map();
const TTS_CACHE_MAX = 140;

async function synthesizePolishTTS(text, mood = 'normal') {
  const key = `${mood}|${text}`;
  if (ttsCache.has(key)) return ttsCache.get(key);
  if (ttsInFlight.has(key)) return ttsInFlight.get(key);

  const promise = (async () => {
    const tts = new MsEdgeTTS();
    await tts.setMetadata('pl-PL-MarekNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const prosody =
      mood === 'happy'
        ? { rate: '+28%', pitch: '+6Hz' }
        : mood === 'oops'
        ? { rate: '+22%', pitch: '-3Hz' }
        : { rate: '+26%', pitch: '+3Hz' };

    const { audioStream } = tts.toStream(text, prosody);
    const chunks = [];
    const buf = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('TTS timeout')), 7000);
      audioStream.on('data', (c) => chunks.push(c));
      audioStream.on('end', () => {
        clearTimeout(timeout);
        resolve(Buffer.concat(chunks));
      });
      audioStream.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    if (ttsCache.size >= TTS_CACHE_MAX) {
      const oldest = ttsCache.keys().next().value;
      ttsCache.delete(oldest);
    }
    // 48 kbps CBR MP3 = 6000 bytes/second -> exact duration in ms!
    const durationMs = Math.max(1100, Math.round((buf.length / 6000) * 1000));
    const entry = { buf, durationMs };
    ttsCache.set(key, entry);
    return entry;
  })();

  ttsInFlight.set(key, promise);
  try {
    return await promise;
  } finally {
    ttsInFlight.delete(key);
  }
}

app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/three/build', express.static(path.join(__dirname, 'node_modules/three/build')));
app.use('/vendor/three/jsm', express.static(path.join(__dirname, 'node_modules/three/examples/jsm')));

app.get('/api/categories', (_req, res) => res.json(getCategoryList()));
app.get('/api/teams', (_req, res) => res.json(TEAMS));
app.get('/api/avatar-options', (_req, res) => res.json(AVATAR_OPTIONS));

app.get('/api/tts', async (req, res) => {
  const text = String(req.query.text || '').trim().slice(0, 260);
  const mood = ['happy', 'oops', 'normal'].includes(req.query.mood) ? req.query.mood : 'normal';
  if (!text) return res.status(400).end();
  try {
    const { buf } = await synthesizePolishTTS(text, mood);
    res.set('Content-Type', 'audio/mpeg');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(buf);
  } catch (err) {
    res.status(503).json({ error: 'TTS unavailable' });
  }
});

const rooms = new Map();
const socketRoomMap = new Map();

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizePolish(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function normalizePolishWords(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

// Damerau-Levenshtein distance (handles typos, missing/extra letters & adjacent swaps)
function damerauLevenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,      // deletion
        dp[i][j - 1] + 1,      // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1); // transposition
      }
    }
  }
  return dp[m][n];
}

function allowedTypoDistance(len) {
  if (len <= 3) return 0;
  if (len <= 5) return 1;
  if (len <= 9) return 2;
  return Math.min(3, Math.floor(len * 0.22));
}

function fuzzyWordMatch(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const maxLen = Math.max(a.length, b.length);
  const maxDist = allowedTypoDistance(maxLen);
  if (Math.abs(a.length - b.length) > maxDist) return false;
  return damerauLevenshtein(a, b) <= maxDist;
}

function isGuessCorrect(guess, secret) {
  const g = normalizePolish(guess);
  const s = normalizePolish(secret);
  if (!g || !s) return false;

  // 1. Direct or fuzzy match on full compact string (e.g. "sherk" -> "Shrek", "lewandoski" -> "Lewandowski")
  if (fuzzyWordMatch(g, s)) return true;

  const gWords = normalizePolishWords(guess);
  const sWords = normalizePolishWords(secret);

  // 2. Word-order independent match when same number of words (e.g. "Lewandowski Robert")
  if (gWords.length > 1 && gWords.length === sWords.length) {
    const used = new Set();
    let allMatched = true;
    for (const gw of gWords) {
      const idx = sWords.findIndex((sw, i) => !used.has(i) && fuzzyWordMatch(gw, sw));
      if (idx === -1) {
        allMatched = false;
        break;
      }
      used.add(idx);
    }
    if (allMatched) return true;
  }

  // 3. Distinctive single-word match for multi-word secrets (e.g. "Lewandowski" for "Robert Lewandowski",
  //    "Geralt" for "Geralt z Rivii", "Steve" for "Steve z Minecrafta")
  if (gWords.length === 1 && sWords.length >= 2) {
    const gw = gWords[0];
    const lastWord = sWords[sWords.length - 1];
    const GENERIC_WORDS = new Set([
      'wielki', 'chrobry', 'junior', 'senior', 'impostor', 'shreka', 'minecrafta',
      'gta', 'butach', 'rivii', 'pantera', 'kapturek', 'sniezka', 'rozgwiazda', 'panda'
    ]);
    // Surname / distinctive last word (>= 6 chars)
    if (lastWord.length >= 6 && !GENERIC_WORDS.has(lastWord) && fuzzyWordMatch(gw, lastWord)) {
      return true;
    }
    // First word before "z"/"ze"/"w" descriptor (e.g. "Geralt z Rivii", "Osioł ze Shreka", "Steve z Minecrafta")
    if ((sWords[1] === 'z' || sWords[1] === 'ze') && sWords[0].length >= 4 && fuzzyWordMatch(gw, sWords[0])) {
      return true;
    }
  }

  return false;
}

function buildHintMask(word, level = 1) {
  const str = String(word || '').trim();
  if (!str) return '';
  const chars = [...str];
  const letterIndices = [];
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] !== ' ' && !/[-'.]/.test(chars[i])) {
      letterIndices.push(i);
    }
  }
  const firstIdx = letterIndices.length > 0 ? letterIndices[0] : -1;
  const lastIdx = letterIndices.length > 1 ? letterIndices[letterIndices.length - 1] : -1;

  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === ' ') {
      out += '   ';
    } else if (/[-'.]/.test(ch)) {
      out += `${ch} `;
    } else if (i === firstIdx || (level >= 2 && i === lastIdx)) {
      out += `${ch.toUpperCase()} `;
    } else {
      out += '_ ';
    }
  }
  return `${out.trim()} (${letterIndices.length})`;
}

function formatLine(template, vars = {}) {
  return template.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

function isRoast(room) {
  return room?.settings?.hostStyle !== 'classic';
}

function estimateSpeechMs(text, min = 2000, max = 5600) {
  const len = String(text || '').length;
  // Tuned for fast +26% Polish neural voice (pl-PL-MarekNeural) + safe margin
  return Math.max(min, Math.min(max, Math.round(len * 58 + 1150)));
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

function getNextAvailableSeat(room) {
  const used = new Set([...room.players.values()].map((p) => p.seatIndex));
  for (let i = 0; i < MAX_PLAYERS; i++) {
    if (!used.has(i)) return i;
  }
  return 0;
}

function pickDefaultTeamId(room, requestedId) {
  if (requestedId && TEAM_MAP.has(requestedId)) return requestedId;
  const counts = new Map(TEAMS.map((t) => [t.id, 0]));
  for (const p of room.players.values()) {
    if (counts.has(p.teamId)) counts.set(p.teamId, counts.get(p.teamId) + 1);
  }
  let best = TEAMS[0].id;
  let bestCount = Infinity;
  for (const t of TEAMS) {
    const c = counts.get(t.id);
    if (c < bestCount) {
      bestCount = c;
      best = t.id;
    }
  }
  return best;
}

function sanitizeName(raw) {
  const cleaned = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 18);
  return cleaned || 'Gracz';
}

function sanitizeWord(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 32);
}

function getOrderedPlayers(room) {
  return [...room.players.values()].sort((a, b) => a.seatIndex - b.seatIndex);
}

function getActiveTeamIds(room) {
  const set = [];
  const seen = new Set();
  for (const p of getOrderedPlayers(room)) {
    if (!seen.has(p.teamId)) {
      seen.add(p.teamId);
      set.push(p.teamId);
    }
  }
  return set;
}

function getTeamMembers(room, teamId) {
  return getOrderedPlayers(room).filter((p) => p.teamId === teamId);
}

function buildInterleavedTurnOrder(room) {
  const buckets = new Map();
  for (const p of getOrderedPlayers(room)) {
    if (!buckets.has(p.teamId)) buckets.set(p.teamId, []);
    buckets.get(p.teamId).push(p.id);
  }
  const order = [];
  let added = true;
  while (added) {
    added = false;
    for (const list of buckets.values()) {
      if (list.length > 0) {
        order.push(list.shift());
        added = true;
      }
    }
  }
  return order;
}

function clearRoomTimers(room) {
  for (const k of ['introTimer', 'botTimer', 'idleTimer', 'transitionTimer', 'cameraTimer']) {
    if (room[k]) {
      clearTimeout(room[k]);
      room[k] = null;
    }
  }
}

function setSharedCamera(room, shot, targetId = null) {
  room.currentShot = { shot, targetId };
  io.to(room.code).emit('camera-cut', room.currentShot);
}

function scheduleSharedCameraCut(room) {
  if (room.cameraTimer) clearTimeout(room.cameraTimer);
  if (!rooms.has(room.code)) return;
  if (room.phase !== 'playing' && room.phase !== 'lobby') return;

  const delay = room.phase === 'lobby' ? 6500 : 6200 + Math.floor(Math.random() * 2800);
  room.cameraTimer = setTimeout(() => {
    if (!rooms.has(room.code)) return;
    if (room.phase === 'lobby') {
      const lobbyShots = ['wide_stage', 'cinema_audience', 'prop_trophy', 'side_sweep', 'host_closeup', 'prop_popcorn'];
      const choices = lobbyShots.filter((s) => s !== room.currentShot?.shot);
      setSharedCamera(room, pickRandom(choices));
      scheduleSharedCameraCut(room);
      return;
    }
    if (room.phase !== 'playing' || room.turnLocked) {
      scheduleSharedCameraCut(room);
      return;
    }

    const ordered = getOrderedPlayers(room);
    const currentId = room.turnOrder[room.turnIndex] || ordered[0]?.id || null;
    const otherPlayers = ordered.filter((p) => p.id !== currentId);
    const randomOther = otherPlayers.length > 0 ? pickRandom(otherPlayers) : ordered[0];

    // During gameplay ONLY switch between contestants or all contestants at once (never away from stage!)
    const pool = [
      { shot: 'all_contestants', targetId: null },
      { shot: 'player_medium', targetId: currentId },
      { shot: 'player_closeup', targetId: currentId },
      { shot: 'player_medium', targetId: randomOther?.id || currentId },
      { shot: 'player_closeup', targetId: randomOther?.id || currentId }
    ];

    const filtered = pool.filter(
      (item) => !(item.shot === room.currentShot?.shot && item.targetId === room.currentShot?.targetId)
    );
    const next = pickRandom(filtered.length ? filtered : pool);
    setSharedCamera(room, next.shot, next.targetId);
    scheduleSharedCameraCut(room);
  }, delay);
}

function drawFromCustomPool(room, forTeamId = null) {
  if (!room.customPool || room.customPool.length === 0) return null;
  // Prefer an unused word NOT written by someone on forTeamId
  let idx = -1;
  if (forTeamId) {
    idx = room.customPool.findIndex(
      (entry) => entry.authorTeamId !== forTeamId && !room.usedWords.has(normalizePolish(entry.word))
    );
  }
  if (idx === -1) {
    idx = room.customPool.findIndex((entry) => !room.usedWords.has(normalizePolish(entry.word)));
  }
  if (idx === -1) return null;
  const [picked] = room.customPool.splice(idx, 1);
  if (picked) {
    room.usedWords.add(normalizePolish(picked.word));
    return { word: picked.word, category: picked.category || 'Własne' };
  }
  return null;
}

function dealCustomWordsToTeams(room) {
  room.customPool = shuffle(room.customPool || []);
  const activeTeams = getActiveTeamIds(room);

  // Deal 3 custom words per team from the shared pool (preferring words not authored by that team)
  for (let roundIdx = 0; roundIdx < WIN_SCORE; roundIdx++) {
    for (const tid of activeTeams) {
      const ts = room.teamStates.get(tid);
      if (!ts) continue;
      if (!Array.isArray(ts.customQueue)) ts.customQueue = [];
      const picked = drawFromCustomPool(room, tid);
      if (picked) ts.customQueue.push(picked);
    }
  }

  // Assign each team's starting word from their 3-word queue (fallback to standard pool only if empty)
  for (const tid of activeTeams) {
    const ts = room.teamStates.get(tid);
    if (!ts) continue;
    const first = ts.customQueue && ts.customQueue.length > 0
      ? ts.customQueue.shift()
      : drawFreshWord(room, tid);
    ts.word = first.word;
    ts.wordCategory = first.category;
  }
}

function drawFreshWord(room, forTeamId = null) {
  if (room.settings.mode === 'custom') {
    const ts = forTeamId ? room.teamStates.get(forTeamId) : null;
    if (ts && Array.isArray(ts.customQueue) && ts.customQueue.length > 0) {
      return ts.customQueue.shift();
    }
    const fromPool = drawFromCustomPool(room, forTeamId);
    if (fromPool) return fromPool;
  }

  const pool = pickUniqueWords(room.settings.category, 300);
  const unused = pool.find((entry) => !room.usedWords.has(normalizePolish(entry.word)));
  if (unused) {
    room.usedWords.add(normalizePolish(unused.word));
    return unused;
  }
  room.usedWords.clear();
  for (const ts of room.teamStates.values()) {
    if (ts.word) room.usedWords.add(normalizePolish(ts.word));
  }
  const fallback = pool.find((entry) => !room.usedWords.has(normalizePolish(entry.word))) || {
    word: 'Shrek',
    category: 'Filmy i bajki'
  };
  room.usedWords.add(normalizePolish(fallback.word));
  return fallback;
}

async function emitHostSay(room, text, { mood = 'normal', screenTitle = null, screenSub = null, expectedPhase = null } = {}) {
  let durationMs = estimateSpeechMs(text, 1800, 5600);
  try {
    const res = await synthesizePolishTTS(text, mood);
    if (res && res.durationMs) durationMs = res.durationMs;
  } catch (_) {}

  // Abort if room closed or phase changed while synthesizing (e.g. host skipped intro)
  if (!rooms.has(room.code)) return durationMs;
  if (expectedPhase && room.phase !== expectedPhase) return durationMs;

  io.to(room.code).emit('host-say', {
    text,
    duration: durationMs,
    mood,
    screenTitle,
    screenSub
  });
  return durationMs;
}

function broadcastSystemChat(room, text) {
  io.to(room.code).emit('chat-message', {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    channel: 'global',
    system: true,
    text,
    timestamp: Date.now()
  });
}

function serializeRoomFor(room, viewerId) {
  const ordered = getOrderedPlayers(room);
  const viewer = room.players.get(viewerId);
  const viewerTeamId = viewer?.teamId || null;

  let myCustomTarget = null;
  if (room.phase === 'writing' && viewer) {
    myCustomTarget = {
      isWriter: !viewer.isBot,
      wordsRequired: CUSTOM_WORDS_PER_PLAYER,
      submitted: Boolean(viewer.submittedCustom)
    };
  }

  const players = ordered.map((p) => {
    const team = TEAM_MAP.get(p.teamId) || TEAMS[0];
    const ts = room.teamStates.get(p.teamId);
    const isSameTeam = Boolean(viewerTeamId && p.teamId === viewerTeamId);
    const canSeeWord =
      room.phase === 'ended' ||
      (room.phase === 'playing' && !isSameTeam);
    const hintLevel = ts ? (ts.hintLevel || 0) : 0;

    return {
      id: p.id,
      name: p.name,
      teamId: team.id,
      teamName: team.name,
      teamShort: team.shortName,
      teamImage: team.image,
      color: team.color,
      hairColor: p.hairColor,
      skinTone: p.skinTone,
      avatar: p.avatar || sanitizeAvatar(null),
      isBot: p.isBot,
      botEmoji: p.botEmoji || null,
      seatIndex: p.seatIndex,
      isHost: p.id === room.hostId,
      isChampion: room.championIds.has(p.id),
      isSameTeam,
      camEnabled: p.camEnabled,
      score: ts ? ts.score : 0,
      turnsSinceHit: ts ? ts.turnsSinceHit : 0,
      turnsSinceFirstHint: ts ? (ts.turnsSinceFirstHint || 0) : 0,
      hintLevel,
      submittedCustom: p.submittedCustom,
      word: canSeeWord && ts ? ts.word : null,
      wordCategory: canSeeWord && ts ? ts.wordCategory : null,
      wordHidden: (room.phase === 'playing' || room.phase === 'intro') && isSameTeam,
      hintMask: isSameTeam && ts && hintLevel > 0 && ts.word && room.phase === 'playing' ? buildHintMask(ts.word, hintLevel) : null
    };
  });

  const activeTeamIds = getActiveTeamIds(room);
  const teamsSummary = activeTeamIds.map((tid) => {
    const t = TEAM_MAP.get(tid) || TEAMS[0];
    const ts = room.teamStates.get(tid);
    const members = getTeamMembers(room, tid).map((m) => m.name);
    return {
      id: t.id,
      name: t.name,
      shortName: t.shortName,
      image: t.image,
      color: t.color,
      score: ts ? ts.score : 0,
      word: room.phase === 'ended' && ts ? ts.word : null,
      members
    };
  });

  let myTeam = null;
  if (viewerTeamId) {
    const t = TEAM_MAP.get(viewerTeamId) || TEAMS[0];
    const ts = room.teamStates.get(viewerTeamId);
    const turns = ts ? ts.turnsSinceHit : 0;
    const hintLevel = ts ? (ts.hintLevel || 0) : 0;
    const turnsSinceFirstHint = ts ? (ts.turnsSinceFirstHint || 0) : 0;
    let nextHintType = null;
    if (room.phase === 'playing') {
      if (hintLevel === 0 && turns >= HINT_AFTER_TURNS) nextHintType = 'first';
      else if (hintLevel === 1 && turnsSinceFirstHint >= SECOND_HINT_AFTER_TURNS) nextHintType = 'last';
    }
    myTeam = {
      id: t.id,
      name: t.name,
      shortName: t.shortName,
      image: t.image,
      color: t.color,
      score: ts ? ts.score : 0,
      turnsSinceHit: turns,
      turnsSinceFirstHint,
      hintLevel,
      hintRevealed: hintLevel > 0,
      hintAfter: HINT_AFTER_TURNS,
      secondHintAfter: SECOND_HINT_AFTER_TURNS,
      nextHintType,
      hintUnlocked: nextHintType !== null,
      hintMask: hintLevel > 0 && ts?.word ? buildHintMask(ts.word, hintLevel) : null,
      memberCount: getTeamMembers(room, viewerTeamId).length
    };
  }

  const writers = ordered.filter((p) => !p.isBot);
  const currentTurnPlayerId =
    room.phase === 'playing' ? room.turnOrder[room.turnIndex] || null : null;

  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    round: room.round,
    winScore: WIN_SCORE,
    hintAfter: HINT_AFTER_TURNS,
    secondHintAfter: SECOND_HINT_AFTER_TURNS,
    winnerTeamId: room.winnerTeamId,
    turnLocked: room.turnLocked,
    settings: {
      ...room.settings,
      categoryLabel: getCategoryLabel(room.settings.category)
    },
    currentTurnPlayerId,
    introTargetId: room.introTargetId,
    currentShot: room.currentShot,
    submittedCount: writers.filter((p) => p.submittedCustom).length,
    totalWriters: writers.length,
    activeTeamCount: activeTeamIds.length,
    myCustomTarget,
    myTeam,
    teamsSummary,
    players
  };
}

function broadcastRoom(room) {
  for (const player of room.players.values()) {
    if (!player.isBot) {
      io.to(player.id).emit('room-state', serializeRoomFor(room, player.id));
    }
  }
}

function scheduleIdleCommentary(room) {
  if (room.idleTimer) clearTimeout(room.idleTimer);
  if (room.phase !== 'playing' || room.turnLocked) return;

  room.idleTimer = setTimeout(async () => {
    if (!rooms.has(room.code) || room.phase !== 'playing' || room.turnLocked) return;
    const current = room.players.get(room.turnOrder[room.turnIndex]);
    if (!current || current.isBot) return;
    const line = formatLine(
      pickRandom(isRoast(room) ? ROAST_IDLE_COMMENTARY_LINES : IDLE_COMMENTARY_LINES),
      { name: current.name.replace(' (Bot)', '') }
    );
    await emitHostSay(room, line, { expectedPhase: 'playing' });
    scheduleIdleCommentary(room);
  }, 30000);
}

function scheduleBotTurnIfNeeded(room) {
  if (room.botTimer) clearTimeout(room.botTimer);
  if (room.phase !== 'playing' || room.turnLocked) return;

  const current = room.players.get(room.turnOrder[room.turnIndex]);
  if (!current || !current.isBot) return;

  room.botTimer = setTimeout(() => {
    if (!rooms.has(room.code) || room.phase !== 'playing' || room.turnLocked) return;
    const stillCurrent = room.players.get(room.turnOrder[room.turnIndex]);
    if (!stillCurrent || stillCurrent.id !== current.id) return;

    if (Math.random() < 0.45) {
      performSkipTurn(room, current);
    } else {
      performGuess(room, current, pickRandom(BOT_FUNNY_GUESSES));
    }
  }, 1200);
}

async function beginPlayingPhase(room) {
  clearRoomTimers(room);
  room.phase = 'playing';
  room.introTargetId = null;
  room.turnLocked = false;
  room.turnOrder = buildInterleavedTurnOrder(room);
  room.turnIndex = 0;

  const first = room.players.get(room.turnOrder[0]);
  io.to(room.code).emit('game-event', { type: 'round-start', firstPlayerId: first?.id || null });
  broadcastSystemChat(room, `🎬 Gra rozpoczęta! Gramy do ${WIN_SCORE} pkt drużynowych. Zaczyna ${first?.name || ''}!`);

  if (first) {
    setSharedCamera(room, 'player_medium', first.id);
    broadcastRoom(room);
    scheduleSharedCameraCut(room);
    scheduleIdleCommentary(room);
    scheduleBotTurnIfNeeded(room);
  } else {
    setSharedCamera(room, 'all_contestants');
    broadcastRoom(room);
  }
}

async function startIntroSequence(room) {
  clearRoomTimers(room);
  const ordered = getOrderedPlayers(room);
  const roast = isRoast(room);
  const jokes = shuffle(roast ? ROAST_INTRO_JOKES : INTRO_JOKES);

  room.phase = 'intro';
  room.round += 1;
  room.winnerTeamId = null;
  room.turnLocked = false;
  room.introTargetId = null;

  io.to(room.code).emit('game-event', { type: 'intro-start' });
  setSharedCamera(room, 'host_closeup');
  broadcastRoom(room);

  const welcomeText = formatLine(pickRandom(roast ? WELCOME_ROAST : WELCOME_CLASSIC), { win: WIN_SCORE });
  const welcomeMs = await emitHostSay(room, welcomeText, {
    expectedPhase: 'intro',
    screenTitle: 'CZOŁKO STUDIO',
    screenSub: 'WIELKA GALA DRUŻYNOWA'
  });
  if (!rooms.has(room.code) || room.phase !== 'intro') return;

  let idx = 0;
  const runNextIntro = async () => {
    if (!rooms.has(room.code) || room.phase !== 'intro') return;
    if (idx >= ordered.length) {
      beginPlayingPhase(room);
      return;
    }

    const p = ordered[idx];
    const team = TEAM_MAP.get(p.teamId) || TEAMS[0];
    const cleanName = p.name.replace(' (Bot)', '');
    const isChamp = room.championIds.has(p.id);
    const line = isChamp
      ? `Oto nasz mistrz, ${cleanName} z ${teamGen(team)}! Obroni koronę?`
      : formatLine(jokes[idx % jokes.length], { name: `${cleanName} z ${teamGen(team)}` });
    room.introTargetId = p.id;
    idx += 1;

    io.to(room.code).emit('game-event', { type: 'intro-player', playerId: p.id });
    setSharedCamera(room, 'player_closeup', p.id);
    broadcastRoom(room);

    const realMs = await emitHostSay(room, line, {
      expectedPhase: 'intro',
      screenTitle: cleanName.toUpperCase(),
      screenSub: team.name
    });
    if (!rooms.has(room.code) || room.phase !== 'intro') return;

    room.introTimer = setTimeout(runNextIntro, realMs + 650);
  };

  room.introTimer = setTimeout(runNextIntro, welcomeMs + 650);
}

function advanceTurn(room, delayMs = 450) {
  room.turnLocked = true;
  if (room.idleTimer) clearTimeout(room.idleTimer);
  if (room.botTimer) clearTimeout(room.botTimer);
  if (room.transitionTimer) clearTimeout(room.transitionTimer);
  broadcastRoom(room);

  room.transitionTimer = setTimeout(() => {
    if (!rooms.has(room.code) || room.phase !== 'playing') return;
    room.turnLocked = false;
    if (room.turnOrder.length === 0) return;
    room.turnIndex = (room.turnIndex + 1) % room.turnOrder.length;
    const next = room.players.get(room.turnOrder[room.turnIndex]);
    const team = next ? TEAM_MAP.get(next.teamId) : null;
    io.to(room.code).emit('game-event', {
      type: 'turn-change',
      playerId: next?.id || null,
      playerName: next?.name || '',
      teamName: team?.name || ''
    });
    setSharedCamera(room, 'player_medium', next?.id || null);
    broadcastRoom(room);
    scheduleSharedCameraCut(room);
    scheduleIdleCommentary(room);
    scheduleBotTurnIfNeeded(room);
  }, delayMs);
}

async function awardPointToTeam(room, teamId, guessingPlayer = null) {
  const ts = room.teamStates.get(teamId);
  const team = TEAM_MAP.get(teamId);
  if (!ts || !team) return;

  const revealedWord = ts.word;
  ts.score += 1;
  ts.turnsSinceHit = 0;
  ts.hintLevel = 0;
  ts.turnsSinceFirstHint = 0;

  const members = getTeamMembers(room, teamId);
  const memberIds = members.map((m) => m.id);
  const focusId = guessingPlayer?.id || memberIds[0] || null;

  io.to(room.code).emit('game-event', {
    type: 'guess-correct',
    playerIds: memberIds,
    teamId: team.id,
    teamName: team.name,
    guesserName: guessingPlayer?.name || team.name,
    word: revealedWord,
    score: ts.score,
    color: team.color
  });
  broadcastSystemChat(
    room,
    `🎉 ${team.name} (${guessingPlayer?.name || 'drużyna'}) odgadł hasło „${revealedWord}”! (${ts.score}/${WIN_SCORE})`
  );

  if (ts.score >= WIN_SCORE) {
    clearRoomTimers(room);
    room.phase = 'ended';
    room.winnerTeamId = team.id;
    room.championIds = new Set(memberIds);
    room.turnLocked = false;

    io.to(room.code).emit('game-event', {
      type: 'game-won',
      teamId: team.id,
      teamName: team.name,
      playerIds: memberIds
    });
    setSharedCamera(room, 'all_contestants');
    broadcastRoom(room);
    return;
  }

  // Fresh shared character for the whole team
  const fresh = drawFreshWord(room, teamId);
  ts.word = fresh.word;
  ts.wordCategory = fresh.category;

  const shouldAdvance = Boolean(guessingPlayer && room.turnOrder[room.turnIndex] === guessingPlayer.id);
  setSharedCamera(room, 'player_closeup', focusId);

  if (shouldAdvance) {
    advanceTurn(room, 800);
  } else {
    broadcastRoom(room);
  }
}

async function performGuess(room, player, rawGuess) {
  const guess = sanitizeWord(rawGuess);
  if (!guess) return;
  const ts = room.teamStates.get(player.teamId);
  if (!ts) return;

  if (isGuessCorrect(guess, ts.word)) {
    await awardPointToTeam(room, player.teamId, player);
  } else {
    ts.turnsSinceHit += 1;
    if (ts.hintLevel === 1) ts.turnsSinceFirstHint = (ts.turnsSinceFirstHint || 0) + 1;

    io.to(room.code).emit('game-event', {
      type: 'guess-wrong',
      playerId: player.id,
      name: player.name,
      guess
    });
    broadcastSystemChat(room, `❌ ${player.name} spróbował(a): „${guess}” — pudło!`);
    advanceTurn(room, 550);
  }
}

async function performSkipTurn(room, player) {
  const ts = room.teamStates.get(player.teamId);
  if (ts) {
    ts.turnsSinceHit += 1;
    if (ts.hintLevel === 1) ts.turnsSinceFirstHint = (ts.turnsSinceFirstHint || 0) + 1;
  }

  io.to(room.code).emit('game-event', {
    type: 'turn-skipped',
    playerId: player.id,
    name: player.name
  });
  broadcastSystemChat(room, `⏭ ${player.name} pominął(ęła) turę.`);
  advanceTurn(room, 300);
}

function removePlayerFromRoom(socketId) {
  const code = socketRoomMap.get(socketId);
  if (!code) return;
  socketRoomMap.delete(socketId);

  const room = rooms.get(code);
  if (!room) return;

  const leaving = room.players.get(socketId);
  if (!leaving) return;

  room.players.delete(socketId);
  room.championIds.delete(socketId);
  const oldIdx = room.turnOrder.indexOf(socketId);
  room.turnOrder = room.turnOrder.filter((id) => id !== socketId);
  if (oldIdx !== -1 && oldIdx < room.turnIndex) {
    room.turnIndex = Math.max(0, room.turnIndex - 1);
  }
  if (room.turnIndex >= room.turnOrder.length) room.turnIndex = 0;

  io.to(code).emit('peer-left', { peerId: socketId });
  broadcastSystemChat(room, `${leaving.name} opuścił(a) salę kinową.`);

  const remainingHumans = [...room.players.values()].filter((p) => !p.isBot);
  if (remainingHumans.length === 0) {
    clearRoomTimers(room);
    rooms.delete(code);
    return;
  }

  if (room.hostId === socketId) {
    room.hostId = remainingHumans[0].id;
    broadcastSystemChat(room, `${remainingHumans[0].name} został(a) nowym hostem.`);
  }

  if (room.phase === 'writing') {
    clearRoomTimers(room);
    room.phase = 'lobby';
    broadcastSystemChat(room, 'Ktoś wyszedł podczas wpisywania haseł — powrót do lobby.');
  } else if (room.phase === 'intro' || room.phase === 'playing') {
    if (getActiveTeamIds(room).length < 2) {
      clearRoomTimers(room);
      room.phase = 'lobby';
      room.turnLocked = false;
      broadcastSystemChat(room, 'Została mniej niż 2 drużyny — powrót do poczekalni.');
    } else if (room.phase === 'playing' && oldIdx === room.turnIndex) {
      if (room.transitionTimer) clearTimeout(room.transitionTimer);
      room.turnLocked = false;
      const next = room.players.get(room.turnOrder[room.turnIndex]);
      if (next) {
        const nextTeam = TEAM_MAP.get(next.teamId);
        io.to(room.code).emit('game-event', {
          type: 'turn-change',
          playerId: next.id,
          playerName: next.name,
          teamName: nextTeam?.name || ''
        });
        setSharedCamera(room, 'player_medium', next.id);
      }
      scheduleIdleCommentary(room);
      scheduleBotTurnIfNeeded(room);
    }
  }

  broadcastRoom(room);
}

io.on('connection', (socket) => {
  socket.on('create-room', ({ name, teamId, camEnabled, avatar } = {}, ack) => {
    removePlayerFromRoom(socket.id);

    const code = generateRoomCode();
    const room = {
      code,
      hostId: socket.id,
      phase: 'lobby',
      settings: {
        mode: 'random',
        category: 'all',
        hostStyle: 'roast'
      },
      round: 0,
      turnOrder: [],
      turnIndex: 0,
      turnLocked: false,
      winnerTeamId: null,
      championIds: new Set(),
      introTargetId: null,
      currentShot: { shot: 'wide_stage', targetId: null },
      usedWords: new Set(),
      customPool: [],
      teamStates: new Map(),
      introTimer: null,
      botTimer: null,
      idleTimer: null,
      transitionTimer: null,
      cameraTimer: null,
      players: new Map()
    };

    const chosenTeam = pickDefaultTeamId(room, teamId);
    const team = TEAM_MAP.get(chosenTeam);

    room.players.set(socket.id, {
      id: socket.id,
      name: sanitizeName(name),
      teamId: team.id,
      color: team.color,
      hairColor: HAIR_COLORS[0],
      skinTone: SKIN_TONES[0],
      avatar: sanitizeAvatar(avatar),
      isBot: false,
      seatIndex: 0,
      camEnabled: Boolean(camEnabled),
      submittedCustom: false,
      customTargetTeamId: null
    });

    rooms.set(code, room);
    socketRoomMap.set(socket.id, code);
    socket.join(code);

    if (typeof ack === 'function') {
      ack({ ok: true, code, selfId: socket.id, existingPeers: [] });
    }
    broadcastRoom(room);
    scheduleSharedCameraCut(room);
  });

  socket.on('join-room', ({ code, name, teamId, camEnabled, avatar } = {}, ack) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    const room = rooms.get(cleanCode);
    if (!room) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Nie znaleziono pokoju o takim kodzie.' });
      return;
    }
    if (room.players.size >= MAX_PLAYERS) {
      if (typeof ack === 'function') ack({ ok: false, error: `Pokój jest pełny (maks. ${MAX_PLAYERS} graczy).` });
      return;
    }
    if (room.phase !== 'lobby' && room.phase !== 'ended') {
      if (typeof ack === 'function') ack({ ok: false, error: 'Gra już trwa — poczekaj na koniec lub powrót do lobby.' });
      return;
    }

    removePlayerFromRoom(socket.id);

    const existingPeers = [...room.players.values()].filter((p) => !p.isBot).map((p) => p.id);
    const seat = getNextAvailableSeat(room);
    const chosenTeam = pickDefaultTeamId(room, teamId);
    const team = TEAM_MAP.get(chosenTeam);

    const player = {
      id: socket.id,
      name: sanitizeName(name),
      teamId: team.id,
      color: team.color,
      hairColor: HAIR_COLORS[seat % HAIR_COLORS.length],
      skinTone: SKIN_TONES[seat % SKIN_TONES.length],
      avatar: sanitizeAvatar(avatar),
      isBot: false,
      seatIndex: seat,
      camEnabled: Boolean(camEnabled),
      submittedCustom: false,
      customTargetTeamId: null
    };

    room.players.set(socket.id, player);
    socketRoomMap.set(socket.id, cleanCode);
    socket.join(cleanCode);

    if (typeof ack === 'function') {
      ack({ ok: true, code: cleanCode, selfId: socket.id, existingPeers });
    }

    socket.to(cleanCode).emit('game-event', { type: 'player-join', name: player.name });
    broadcastSystemChat(room, `${player.name} dołączył(a) do ${team.name}!`);
    broadcastRoom(room);
  });

  socket.on('select-team', ({ teamId } = {}) => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || (room.phase !== 'lobby' && room.phase !== 'ended')) return;
    const team = TEAM_MAP.get(teamId);
    if (!team) return;
    const player = room.players.get(socket.id);
    if (!player) return;
    player.teamId = team.id;
    player.color = team.color;
    broadcastRoom(room);
  });

  socket.on('update-avatar', ({ avatar } = {}) => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || (room.phase !== 'lobby' && room.phase !== 'ended')) return;
    const player = room.players.get(socket.id);
    if (!player) return;
    player.avatar = sanitizeAvatar(avatar);
    broadcastRoom(room);
  });

  socket.on('leave-room', () => {
    const code = socketRoomMap.get(socket.id);
    removePlayerFromRoom(socket.id);
    if (code) socket.leave(code);
  });

  socket.on('update-settings', (partial = {}) => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.hostId !== socket.id) return;
    if (room.phase !== 'lobby' && room.phase !== 'ended') return;

    if (partial.mode === 'random' || partial.mode === 'custom') room.settings.mode = partial.mode;
    if (typeof partial.category === 'string') room.settings.category = partial.category;
    if (partial.hostStyle === 'roast' || partial.hostStyle === 'classic') room.settings.hostStyle = partial.hostStyle;
    broadcastRoom(room);
  });

  socket.on('add-bot', () => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.hostId !== socket.id) return;
    if (room.phase !== 'lobby' && room.phase !== 'ended') return;
    if (room.players.size >= MAX_PLAYERS) return;

    const existingNames = new Set([...room.players.values()].map((p) => p.name));
    const profile =
      BOT_PROFILES.find((b) => !existingNames.has(`${b.name} (Bot)`)) ||
      { name: `Bot ${room.players.size + 1}`, emoji: '🤖' };

    const seat = getNextAvailableSeat(room);
    const chosenTeam = pickDefaultTeamId(room, null);
    const team = TEAM_MAP.get(chosenTeam);
    const botId = `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    room.players.set(botId, {
      id: botId,
      name: `${profile.name} (Bot)`,
      teamId: team.id,
      color: team.color,
      hairColor: HAIR_COLORS[seat % HAIR_COLORS.length],
      skinTone: SKIN_TONES[seat % SKIN_TONES.length],
      avatar: randomAvatar(),
      isBot: true,
      botEmoji: profile.emoji,
      seatIndex: seat,
      camEnabled: false,
      submittedCustom: false,
      customTargetTeamId: null
    });

    broadcastRoom(room);
  });

  socket.on('remove-bots', () => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.hostId !== socket.id) return;
    if (room.phase !== 'lobby' && room.phase !== 'ended') return;
    for (const [id, p] of room.players.entries()) {
      if (p.isBot) room.players.delete(id);
    }
    broadcastRoom(room);
  });

  socket.on('kick-player', ({ targetId } = {}) => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.hostId !== socket.id) return;
    if (!targetId || targetId === socket.id) return;
    const target = room.players.get(targetId);
    if (!target) return;

    if (target.isBot) {
      if (room.phase === 'lobby' || room.phase === 'ended') {
        room.players.delete(targetId);
        broadcastRoom(room);
      }
      return;
    }

    const targetSocket = io.sockets.sockets.get(targetId);
    if (targetSocket) {
      targetSocket.emit('kicked', { reason: 'Host usunął Cię z pokoju.' });
      targetSocket.leave(room.code);
    }
    removePlayerFromRoom(targetId);
  });

  socket.on('start-game', (_data, ack) => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.hostId !== socket.id) return;
    const activeTeams = getActiveTeamIds(room);
    if (activeTeams.length < 2) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: 'Potrzeba co najmniej 2 różnych drużyn (zmień drużynę lub dodaj bota).' });
      }
      return;
    }

    clearRoomTimers(room);
    room.usedWords.clear();
    room.customPool = [];
    room.teamStates.clear();
    room.winnerTeamId = null;

    for (const tid of activeTeams) {
      room.teamStates.set(tid, {
        id: tid,
        score: 0,
        word: null,
        wordCategory: null,
        turnsSinceHit: 0,
        turnsSinceFirstHint: 0,
        hintLevel: 0,
        customQueue: []
      });
    }

    for (const p of room.players.values()) {
      p.submittedCustom = false;
      p.customTargetTeamId = null;
    }

    if (room.settings.mode === 'custom') {
      room.phase = 'writing';
      // Bots automatically contribute 3 unique words each into the shared custom pool
      const botSeen = new Set();
      for (const p of room.players.values()) {
        if (p.isBot) {
          p.submittedCustom = true;
          const botPicks = pickUniqueWords(room.settings.category, CUSTOM_WORDS_PER_PLAYER + 10);
          let added = 0;
          for (const bp of botPicks) {
            if (added >= CUSTOM_WORDS_PER_PLAYER) break;
            const norm = normalizePolish(bp.word);
            if (!botSeen.has(norm)) {
              botSeen.add(norm);
              room.customPool.push({
                word: bp.word,
                category: 'Własne (Bot)',
                authorId: p.id,
                authorTeamId: p.teamId
              });
              added += 1;
            }
          }
        }
      }
      broadcastSystemChat(room, `Każdy uczestnik wpisuje po ${CUSTOM_WORDS_PER_PLAYER} tajne postacie do wspólnej puli!`);
      broadcastRoom(room);
    } else {
      for (const tid of activeTeams) {
        const picked = drawFreshWord(room, tid);
        const ts = room.teamStates.get(tid);
        ts.word = picked.word;
        ts.wordCategory = picked.category;
      }
      startIntroSequence(room);
    }

    if (typeof ack === 'function') ack({ ok: true });
  });

  socket.on('submit-custom-word', ({ words, word } = {}, ack) => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.phase !== 'writing') return;
    const writer = room.players.get(socket.id);
    if (!writer || writer.isBot || writer.submittedCustom) return;

    const rawList = Array.isArray(words) ? words : (word ? [word] : []);
    if (rawList.length < CUSTOM_WORDS_PER_PLAYER) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: `Wpisz wszystkie ${CUSTOM_WORDS_PER_PLAYER} postacie.` });
      }
      return;
    }

    const cleaned = [];
    const localSeen = new Set();
    for (let i = 0; i < CUSTOM_WORDS_PER_PLAYER; i++) {
      const clean = sanitizeWord(rawList[i]);
      if (clean.length < 2) {
        if (typeof ack === 'function') {
          ack({ ok: false, error: `Postać nr ${i + 1} musi mieć co najmniej 2 znaki.` });
        }
        return;
      }
      const norm = normalizePolish(clean);
      if (localSeen.has(norm)) {
        if (typeof ack === 'function') {
          ack({ ok: false, error: 'Wszystkie 3 wpisane postacie muszą być różne.' });
        }
        return;
      }
      localSeen.add(norm);
      cleaned.push(clean);
    }

    writer.submittedCustom = true;
    for (const w of cleaned) {
      room.customPool.push({
        word: w,
        category: 'Własne',
        authorId: writer.id,
        authorTeamId: writer.teamId
      });
    }

    if (typeof ack === 'function') ack({ ok: true });

    const humanWriters = [...room.players.values()].filter((p) => !p.isBot);
    if (humanWriters.every((w) => w.submittedCustom)) {
      dealCustomWordsToTeams(room);
      startIntroSequence(room);
    } else {
      broadcastRoom(room);
    }
  });

  socket.on('skip-intro', () => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.hostId !== socket.id || room.phase !== 'intro') return;
    beginPlayingPhase(room);
  });

  socket.on('reveal-hint', () => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.phase !== 'playing' || room.turnLocked) return;
    const player = room.players.get(socket.id);
    if (!player) return;
    const current = room.players.get(room.turnOrder[room.turnIndex]);
    if (!current || current.teamId !== player.teamId) return;

    const ts = room.teamStates.get(player.teamId);
    const team = TEAM_MAP.get(player.teamId);
    if (!ts || !team) return;

    if (ts.hintLevel === 0 && ts.turnsSinceHit >= HINT_AFTER_TURNS) {
      ts.hintLevel = 1;
      ts.turnsSinceFirstHint = 0;
      broadcastSystemChat(room, `💡 ${team.name} odkrył pierwszą literę!`);
      broadcastRoom(room);
    } else if (ts.hintLevel === 1 && (ts.turnsSinceFirstHint || 0) >= SECOND_HINT_AFTER_TURNS) {
      ts.hintLevel = 2;
      broadcastSystemChat(room, `💡 ${team.name} odkrył ostatnią literę!`);
      broadcastRoom(room);
    }
  });

  socket.on('submit-guess', ({ guess } = {}, ack) => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.phase !== 'playing' || room.turnLocked) return;
    if (room.turnOrder[room.turnIndex] !== socket.id) return;

    const player = room.players.get(socket.id);
    if (!player) return;

    const clean = sanitizeWord(guess);
    if (!clean) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Wpisz odpowiedź lub kliknij Pomiń turę.' });
      return;
    }
    if (typeof ack === 'function') ack({ ok: true });
    performGuess(room, player, clean);
  });

  socket.on('skip-turn', () => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.phase !== 'playing' || room.turnLocked) return;
    const currentId = room.turnOrder[room.turnIndex];
    if (currentId !== socket.id && room.hostId !== socket.id) return;
    const player = room.players.get(currentId);
    if (!player) return;
    performSkipTurn(room, player);
  });

  socket.on('host-approve-guess', ({ targetId } = {}) => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.hostId !== socket.id || room.phase !== 'playing' || room.turnLocked) return;
    const player = room.players.get(targetId);
    if (!player) return;
    awardPointToTeam(room, player.teamId, player);
  });

  socket.on('end-round', () => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.hostId !== socket.id || room.phase === 'lobby') return;

    clearRoomTimers(room);
    room.phase = 'ended';
    room.turnLocked = false;
    const sorted = [...room.teamStates.values()].sort((a, b) => b.score - a.score);
    const top = sorted[0];
    room.winnerTeamId = top && top.score > 0 ? top.id : null;
    if (room.winnerTeamId) {
      room.championIds = new Set(getTeamMembers(room, room.winnerTeamId).map((m) => m.id));
    }
    io.to(room.code).emit('game-event', { type: 'round-end' });
    broadcastSystemChat(room, 'Host zakończył rozgrywkę — wszystkie postacie zostały odkryte!');
    broadcastRoom(room);
  });

  socket.on('back-to-lobby', () => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room || room.hostId !== socket.id) return;
    clearRoomTimers(room);
    room.phase = 'lobby';
    room.winnerTeamId = null;
    room.introTargetId = null;
    room.turnLocked = false;
    room.customPool = [];
    room.teamStates.clear();
    for (const p of room.players.values()) {
      p.submittedCustom = false;
      p.customTargetTeamId = null;
    }
    setSharedCamera(room, 'wide_stage');
    broadcastRoom(room);
    scheduleSharedCameraCut(room);
  });

  socket.on('media-state', ({ camEnabled } = {}) => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;
    if (typeof camEnabled === 'boolean') player.camEnabled = camEnabled;
    broadcastRoom(room);
  });

  socket.on('chat-message', ({ text, channel } = {}) => {
    const room = rooms.get(socketRoomMap.get(socket.id));
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;
    const clean = String(text || '').trim().slice(0, 240);
    if (!clean) return;

    const team = TEAM_MAP.get(player.teamId) || TEAMS[0];
    const isTeam = channel === 'team';
    const payload = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      channel: isTeam ? 'team' : 'global',
      playerId: player.id,
      name: player.name,
      color: team.color,
      teamName: team.shortName,
      text: clean,
      timestamp: Date.now()
    };

    if (isTeam) {
      for (const member of getTeamMembers(room, player.teamId)) {
        if (!member.isBot) io.to(member.id).emit('chat-message', payload);
      }
    } else {
      io.to(room.code).emit('chat-message', payload);
    }
  });

  // WebRTC signaling relay
  socket.on('webrtc-offer', ({ to, offer } = {}) => {
    const code = socketRoomMap.get(socket.id);
    if (!code || socketRoomMap.get(to) !== code) return;
    io.to(to).emit('webrtc-offer', { from: socket.id, offer });
  });

  socket.on('webrtc-answer', ({ to, answer } = {}) => {
    const code = socketRoomMap.get(socket.id);
    if (!code || socketRoomMap.get(to) !== code) return;
    io.to(to).emit('webrtc-answer', { from: socket.id, answer });
  });

  socket.on('webrtc-ice', ({ to, candidate } = {}) => {
    const code = socketRoomMap.get(socket.id);
    if (!code || socketRoomMap.get(to) !== code) return;
    io.to(to).emit('webrtc-ice', { from: socket.id, candidate });
  });

  socket.on('disconnect', () => {
    removePlayerFromRoom(socket.id);
  });
});

function getLocalAddresses() {
  const interfaces = os.networkInterfaces();
  const addrs = [];
  for (const list of Object.values(interfaces)) {
    for (const iface of list || []) {
      if (iface.family === 'IPv4' && !iface.internal) addrs.push(iface.address);
    }
  }
  return addrs;
}

server.listen(PORT, () => {
  console.log(`\n🎬 Czołko 3D Studio (Sala Kinowa • 8 Drużyn + Edge TTS) działa!`);
  console.log(`   Lokalnie: http://localhost:${PORT}`);
  for (const ip of getLocalAddresses()) {
    console.log(`   W sieci:  http://${ip}:${PORT}`);
  }
  console.log(`\n   Uwaga: kamerka/mikrofon wymagają localhost lub HTTPS.\n`);
});
