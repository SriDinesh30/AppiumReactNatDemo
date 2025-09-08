// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const {ensureUsersTable, createUser, getUserByEmail} = require('./dbUtils');

const app = express();
app.use(cors());
app.use(express.json());

// Health
app.get('/health', (_req, res) => res.json({ok: true}));

// POST /register
app.post('/register', async (req, res) => {
  try {
    const {first_name, last_name, email, password, mobile_number} =
      req.body || {};
    if (!first_name || !last_name || !email || !password || !mobile_number) {
      return res.status(400).json({error: 'All fields are required.'});
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return res.status(409).json({error: 'User already exists.'});
    }

    await createUser({first_name, last_name, email, password, mobile_number});
    return res.json({message: 'Registration successful'});
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({error: 'Server error'});
  }
});

// GET /user/:email
app.get('/user/:email', async (req, res) => {
  try {
    const email = decodeURIComponent(req.params.email);
    const user = await getUserByEmail(email);
    return res.json({exists: !!user, user: user || null});
  } catch (err) {
    console.error('Get user error:', err);
    return res.status(500).json({error: 'Server error'});
  }
});

(async () => {
  try {
    await ensureUsersTable();
    const port = process.env.PORT || process.env.BACKEND_PORT || 3000;
    app.listen(port, () =>
      console.log(`Backend listening on http://127.0.0.1:${port}`),
    );
  } catch (e) {
    console.error('Failed to start backend:', e);
    process.exit(1);
  }
})();
