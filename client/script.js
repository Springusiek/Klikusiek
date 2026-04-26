const API = 'https://klikusiek-production.up.railway.app/api';

const UPGRADES = [
  { id: 1, name: '×2 Mnożnik',  desc: 'Podwaja każde kliknięcie',       multiplier: 2,  cost: 100    },
  { id: 2, name: '×3 Mnożnik',  desc: 'Potraja każde kliknięcie',       multiplier: 3,  cost: 1000   },
  { id: 3, name: '×4 Mnożnik',  desc: 'Cztery razy więcej punktów',     multiplier: 4,  cost: 10000  },
  { id: 4, name: '×5 Mnożnik',  desc: 'Pięć razy więcej punktów',       multiplier: 5,  cost: 100000 },
  { id: 5, name: '×10 Mnożnik', desc: 'Dziesiątkuje Twoje kliknięcia!', multiplier: 10, cost: 1000000},
];

const CAT_MESSAGES = {
  start:        'Hej! Klikaj wielki przycisk żeby zdobywać punkty!',
  first_click:  'Świetnie! Patrz na sklep — możesz kupić mnożniki!',
  affordable:   'Masz dość kliknięć żeby kupić ulepszenie! 🛒',
  bought:       'Nieźle! Mnożnik aktywny! Teraz zdobywasz więcej! 🎉',
  milestone50:  'Już 50 kliknięć! Dobrze Ci idzie! 💪',
  milestone500: '500 kliknięć! Jesteś maszyną! 🔥',
};

let state = { clicks: 0, multiplier: 1, ownedUpgrades: [], isGuest: false, username: null, userId: null };
let catShown = {};
let saveTimer = null;

// === AUTH ===
function switchTab(tab) {
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
}

async function login() {
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const err = document.getElementById('login-error');

  const res = await fetch(`${API}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();

  if (!data.success) { err.textContent = data.error; return; }
  err.textContent = '';
  state = { ...data.save, isGuest: false, username: data.user.username, userId: data.user.id };
  startGame();
}

async function register() {
  const username = document.getElementById('reg-username').value.trim();
  const password = document.getElementById('reg-password').value;
  const password2 = document.getElementById('reg-password2').value;
  const err = document.getElementById('reg-error');

  if (password !== password2) { err.textContent = 'Hasła się nie zgadzają!'; return; }

  const res = await fetch(`${API}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();

  if (!data.success) { err.textContent = data.error; return; }
  err.textContent = '';
  state = { ...data.save, isGuest: false, username: data.user.username, userId: data.user.id };
  startGame();
}

function playAsGuest() {
  state = { clicks: 0, multiplier: 1, ownedUpgrades: [], isGuest: true, username: null, userId: null };
  startGame();
}

function logout() {
  saveProgress();
  document.getElementById('game-screen').classList.remove('active');
  document.getElementById('auth-screen').classList.add('active');
  state = { clicks: 0, multiplier: 1, ownedUpgrades: [], isGuest: false, username: null, userId: null };
  catShown = {};
}

// === GRA ===
function startGame() {
  document.getElementById('auth-screen').classList.remove('active');
  document.getElementById('game-screen').classList.add('active');
  document.getElementById('player-badge').textContent = state.isGuest ? '🎭 Gość' : '👤 ' + state.username;
  renderShop();
  updateUI();
  setCatMessage(CAT_MESSAGES.start);
}

function handleClick() {
  state.clicks += state.multiplier;
  updateUI();
  spawnParticle();
  scheduleSave();

  if (!catShown.first_click) { catShown.first_click = true; setCatMessage(CAT_MESSAGES.first_click); }
  if (state.clicks >= 50  && !catShown.m50)  { catShown.m50  = true; setCatMessage(CAT_MESSAGES.milestone50); }
  if (state.clicks >= 500 && !catShown.m500) { catShown.m500 = true; setCatMessage(CAT_MESSAGES.milestone500); }

  const canAfford = UPGRADES.find(u => !state.ownedUpgrades.includes(u.id) && state.clicks >= u.cost);
  if (canAfford && !catShown['afford_' + canAfford.id]) {
    catShown['afford_' + canAfford.id] = true;
    setCatMessage(CAT_MESSAGES.affordable);
  }

  renderShop();
}

async function buyUpgrade(id) {
  const upgrade = UPGRADES.find(u => u.id === id);
  if (!upgrade || state.ownedUpgrades.includes(id) || state.clicks < upgrade.cost) return;

  state.clicks -= upgrade.cost;
  state.multiplier = upgrade.multiplier;
  state.ownedUpgrades.push(id);
  updateUI();
  renderShop();
  setCatMessage(CAT_MESSAGES.bought);
  saveProgress();
}

function updateUI() {
  document.getElementById('clicks-display').textContent = formatNumber(state.clicks);
  document.getElementById('multiplier-display').textContent = '×' + state.multiplier;
}

function renderShop() {
  const container = document.getElementById('shop-items');
  container.innerHTML = '';
  UPGRADES.forEach(u => {
    const owned = state.ownedUpgrades.includes(u.id);
    const canAfford = state.clicks >= u.cost && !owned;
    const item = document.createElement('div');
    item.className = 'shop-item' + (owned ? ' owned' : canAfford ? ' affordable' : '');
    item.innerHTML = `
      <div class="shop-item-info">
        <span class="shop-item-name">${u.name}</span>
        <span class="shop-item-desc">${owned ? '✅ Zakupione' : u.desc + ' · ' + formatNumber(u.cost) + ' kliknięć'}</span>
      </div>
      ${owned
        ? '<button class="shop-item-btn owned-label">Masz!</button>'
        : `<button class="shop-item-btn buy" onclick="buyUpgrade(${u.id})" ${canAfford ? '' : 'disabled'}>Kup</button>`
      }
    `;
    container.appendChild(item);
  });
}

function setCatMessage(msg) {
  document.getElementById('cat-bubble').textContent = msg;
}

function spawnParticle() {
  const container = document.getElementById('particles');
  const p = document.createElement('div');
  p.className = 'particle';
  p.textContent = '+' + state.multiplier;
  p.style.setProperty('--dx', ((Math.random() - 0.5) * 80) + 'px');
  container.appendChild(p);
  setTimeout(() => p.remove(), 800);
}

function formatNumber(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return Math.floor(n).toString();
}

// Zapis co 3 sekundy żeby nie bombardować serwera
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => { saveProgress(); saveTimer = null; }, 3000);
}

async function saveProgress() {
  if (state.isGuest || !state.userId) return;
  await fetch(`${API}/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: state.userId,
      clicks: state.clicks,
      multiplier: state.multiplier,
      owned_upgrades: state.ownedUpgrades,
    }),
  });
}