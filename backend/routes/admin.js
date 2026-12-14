const express = require('express');
const router = express.Router();
const User = require('../models/User');
const ParkingSlot = require('../models/ParkingSlot');
const Booking = require('../models/Booking');

// Simple auth check (update User model later)
const adminAuth = (req, res, next) => {
  // TODO: Add proper JWT admin check later
  console.log('Admin access granted (temp)');
  next();
};

// GET all pending hosts
router.get('/hosts', adminAuth, async (req, res) => {
  try {
    const hosts = await User.find({ role: { $in: ['host'] } }).select('-password');
    res.json(hosts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/user', adminAuth, async (req, res) => {
    try {
      const user = await User.find({ role: { $in: ['user'] } }).select('-password');
      res.json(user);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

// GET all slots
router.get('/slots', adminAuth, async (req, res) => {
  try {
    const slots = await ParkingSlot.find().populate('host', 'name email');
    res.json(slots);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all bookings
router.get('/bookings', adminAuth, async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('user', 'name email')
      .populate('parkingSlot', 'address price');
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
