const express = require('express');
const { getBucket } = require('../utils/gridfs');
const { ObjectId } = require('mongodb');
const router = express.Router();
const ParkingSlot = require('../models/ParkingSlot');
const authMiddleware = require('../middleware/auth');

// Get all active parking slots
router.get('/', async (req, res) => {
  try {
    const slots = await ParkingSlot.find({ active: true }).populate('host', 'name email');
    res.json(slots);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch slots' });
  }
});

// Create a new parking slot (host only)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { address, totalSlots, price, images, location, qrCode, host } = req.body;
    if (!address || !totalSlots || !price) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Validate host ID presence and correctness
    const hostId = req.user.userId;
    
    
    const newSlot = new ParkingSlot({
      host: hostId,
      address,
      totalSlots,
      availableSlots: totalSlots,
      price,
      images: Array.isArray(images) ? images : [],
      qrCode: qrCode || "", // 👈 save qrCode if provided
      location: location || { type: 'Point', coordinates: [0, 0] },
    });

    await newSlot.save();
    res.status(201).json({ message: 'Parking slot created', slot: newSlot });
  } catch (err) {
    console.error('Slot creation error:', err);
    res.status(500).json({ error: 'Failed to create slot' });
  }
});

// Update a parking slot (host or admin)
router.put('/:id', authMiddleware, async (req, res) => {
  console.log("Incoming PUT request for ID:", req.params.id);
  try {
    const slot = await ParkingSlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: 'Slot not found' });

    // Only host who owns the slot or admin can edit
    if (slot.host.toString() !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Update fields if they exist in request
    const {
      address,
      totalSlots,
      availableSlots,
      price,
      images,
      active,
      availability,
      location,
      qrCode, // 👈 include qrCode
    } = req.body;

    if (address !== undefined) slot.address = address;
    if (totalSlots !== undefined) slot.totalSlots = totalSlots;
    if (availableSlots !== undefined) slot.availableSlots = availableSlots;
    if (price !== undefined) slot.price = price;
    if (images !== undefined) slot.images = images;
    if (qrCode !== undefined) slot.qrCode = qrCode; // 👈 update qrCode
    if (active !== undefined) slot.active = active;
    if (availability !== undefined) slot.availability = availability;
    if (location !== undefined) slot.location = location;

    await slot.save();
    res.json({ message: 'Slot updated', slot });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Update failed' });
  }
});

// Delete a parking slot (host only)
// Delete a parking slot (host or admin)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const bucket = await getBucket();
    const slot = await ParkingSlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: 'Slot not found' });

    console.log('Requested slot host:', slot.host.toString());
    console.log('Authenticated userId:', req.user.userId);
    console.log('Authenticated user role:', req.user.role);

    // Allow delete if user owns slot or role is admin
    if (String(slot.host) !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this slot' });
    }

    // Delete associated images from GridFS
    if (slot.images && slot.images.length > 0) {
      for (const imgId of slot.images) {
        if (ObjectId.isValid(imgId)) {
          await bucket.delete(new ObjectId(imgId));
          console.log(`Deleted slot image with ID: ${slot.qrCode}`);
        }
      }
    }
    

    // Optionally delete QR code image if stored separately
    if (slot.qrCode) {
      try {
        if (ObjectId.isValid(slot.qrCode)) {
          await bucket.delete(new ObjectId(slot.qrCode));
          console.log(`Deleted QR code image with ID: ${slot.qrCode}`);
        }
      } catch (err) {
        console.error(`Failed to delete QR code image ${slot.qrCode}:`, err);
      }
    }

    await slot.deleteOne();
    res.json({ message: 'Slot deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete slot' });
  }
});


module.exports = router;
