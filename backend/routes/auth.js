const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../database/schemas');

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, email, password: hashedPassword });
    await user.save();
    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    let errorMessage = 'Registration failed';
    if (error.code === 11000) {
      // Duplicate key error
      if (error.message.includes('username_1')) {
        errorMessage = 'Username already taken';
      } else if (error.message.includes('email_1')) {
        errorMessage = 'Email already registered';
      } else if (error.message.includes('normalizedEmail')) {
        errorMessage = 'Email already registered';
      }
    } else if (error.message.includes('Email already registered')) {
      errorMessage = 'Email already registered';
    }
    res.status(400).json({ error: errorMessage });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });
    res.json({ token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
