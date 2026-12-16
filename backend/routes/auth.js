const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const axios = require('axios');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://vsumlsdanklsnmwmdiek.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_GqsiZ5wNpXlGCKmcyHvTKg_zTiB5jzy';

const supabaseHeaders = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json',
};

router.post('/register', async (req, res) => {
  const { name, email, password, role, phone, aadhar } = req.body;
  try {
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const existingRes = await axios.get(
      `${SUPABASE_URL}/rest/v1/users?email=eq.${encodeURIComponent(email)}&select=id`,
      { headers: supabaseHeaders }
    );
    if (Array.isArray(existingRes.data) && existingRes.data.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const insertRes = await axios.post(
      `${SUPABASE_URL}/rest/v1/users`,
      {
        name,
        email,
        password: hashedPassword,
        role: role || 'user',
        phone: phone || null,
        aadhar: aadhar || null,
      },
      {
        headers: {
          ...supabaseHeaders,
          Prefer: 'return=representation',
        },
      }
    );

    const user = Array.isArray(insertRes.data) ? insertRes.data[0] : insertRes.data;
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });

    res.status(201).json({ token, userId: user.id, role: user.role });
  } catch (err) {
    console.error('Register error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const userRes = await axios.get(
      `${SUPABASE_URL}/rest/v1/users?email=eq.${encodeURIComponent(email)}&select=*`,
      { headers: supabaseHeaders }
    );
    const user = Array.isArray(userRes.data) ? userRes.data[0] : null;
    if (!user) return res.status(400).json({ error: 'User not found' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });

    res.json({ token, userId: user.id, role: user.role });
  } catch (err) {
    console.error('Login error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
