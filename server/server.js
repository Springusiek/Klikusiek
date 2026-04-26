const express = require('express');
const cors = require('cors');
const path = require('path');
const { register, login } = require('./auth');
const db = require('./database');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

// Rejestracja
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await register(username, password);
    const save = db.prepare('SELECT * FROM saves WHERE user_id = ?').get(user.id);
    res.json({ success: true, user, save: formatSave(save) });
  } catch (e) {
    res.status(400).json({ success: false, error: e.message });
  }
});

// Logowanie
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await login(username, password);
    const save = db.prepare('SELECT * FROM saves WHERE user_id = ?').get(user.id);
    res.json({ success: true, user, save: formatSave(save) });
  } catch (e) {
    res.status(400).json({ success: false, error: e.message });
  }
});

// Zapis postępu
app.post('/api/save', (req, res) => {
  try {
    const { user_id, clicks, multiplier, owned_upgrades } = req.body;
    db.prepare(`
      UPDATE saves SET clicks = ?, multiplier = ?, owned_upgrades = ?
      WHERE user_id = ?
    `).run(clicks, multiplier, JSON.stringify(owned_upgrades), user_id);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, error: e.message });
  }
});

function formatSave(save) {
  return {
    clicks: save.clicks,
    multiplier: save.multiplier,
    ownedUpgrades: JSON.parse(save.owned_upgrades),
  };
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Klikusiek działa na http://localhost:${PORT}`);
});