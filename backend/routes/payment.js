// ✅ FILE: routes/payment.js

const express = require("express");
const router = express.Router();
const Booking = require("../models/Booking");
const ParkingSlot = require("../models/ParkingSlot");
const authMiddleware = require("../middleware/auth");
const sendBookingConfirmationToSeller = require("../utils/sendEmail");
const User = require("../models/User");
const QRCode = require("qrcode");          // ✅ [A] QR LIB
const jwt = require("jsonwebtoken");       // ✅ [B] JWT FOR ENTRY TOKEN

// ✅ [C] SIMPLE RFID CHECK (unchanged)
async function verifyPaymentRFID(rfid) {
  if (!rfid || rfid.trim() === "") {
    return false;
  }
  return true;
}

// ✅ [D] PAYMENT VERIFY + CONFIRM + EMAIL + QR
router.post("/verify", authMiddleware, async (req, res) => {
  try {
    console.log("Payment verification request body:", req.body);
    const { bookingId, paymentRFID } = req.body;

    // 1. Basic validation
    if (!bookingId) {
      return res.status(400).json({ error: "Booking ID required" });
    }
    if (!paymentRFID || paymentRFID.trim() === "") {
      return res.status(400).json({ error: "Valid payment RFID required" });
    }

    // 2. Find pending booking for this user
    const booking = await Booking.findOne({
      _id: bookingId,
      user: req.user.userId,
      status: "pending",
    })
      .populate({
        path: "user",
        select: "name email phone",
      })
      .populate({
        path: "parkingSlot",
        select: "address host price",
        populate: {
          path: "host",
          select: "name email phone",
        },
      });

    if (!booking) {
      return res.status(404).json({ error: "Pending booking not found" });
    }

    // 3. RFID check
    const isRFIDValid = await verifyPaymentRFID(paymentRFID);
    if (!isRFIDValid) {
      return res.status(400).json({ error: "Invalid Payment RFID" });
    }

    // 4. Check slot availability
    const slot = await ParkingSlot.findById(booking.parkingSlot).populate("host");
    if (!slot) {
      return res.status(404).json({ error: "Parking slot not found" });
    }

    if (slot.availableSlots < booking.noOfSlots) {
      return res.status(400).json({ error: "Insufficient slots available" });
    }

    // 5. Decrement available slots
    slot.availableSlots -= booking.noOfSlots;
    await slot.save();

    // 6. Confirm booking
    booking.status = "confirmed";
    booking.paymentRFID = paymentRFID;
    await booking.save();

    // 7. Get buyer & seller details
    const buyer = await User.findById(booking.user);
    if (!buyer) {
      return res.status(404).json({ error: "Buyer user details not found" });
    }
    const buyerName = buyer.name || "Buyer";
    const buyerEmail = buyer.email;
    if (!buyerEmail) return res.status(400).json({ error: "Buyer email is missing" });

    const seller = slot.host;
    if (!seller) return res.status(404).json({ error: "Parking slot host not found" });
    const sellerName = seller.name || "Landowner";
    const sellerEmail = seller.email;
    if (!sellerEmail) return res.status(400).json({ error: "Seller email is missing" });

    // ------- QR CONTENT (PLAIN TEXT) -------
    // booking id + person name + number
    const qrText =
      `Booking ID: ${booking._id}\n` +
      `Name: ${buyerName}\n` +
      `Phone: ${buyer.phone || "N/A"}`;

    // Generate QR PNG buffer from plain text
    const qrPngBuffer = await QRCode.toBuffer(qrText, {
      width: 300,
      margin: 2,
      errorCorrectionLevel: "M",
    });

    console.log("QR buffer length:", qrPngBuffer && qrPngBuffer.length);

    // 10. Send emails + SMS
    try {
      await sendBookingConfirmationToSeller(
        sellerEmail,                          // 1  sellerEmail
        buyerEmail,                           // 2  buyerEmail
        sellerName,                           // 3  sellerName
        buyerName,                            // 4  buyerName
        booking.fromTime,                     // 5  fromTime
        booking.toTime,                       // 6  toTime
        `Parking Slot Booking (ID: ${booking._id})`, // 7 bookingSubject
        "Paid",                               // 8  paymentStatus
        slot.address,                         // 9  parkingAddress
        sellerName,                           // 10 hostName
        seller.phone,                         // 11 ownerContact
        booking.totalAmount,                  // 12 totalAmount
        buyer.phone,                          // 13 userContact
        qrPngBuffer,                          // 14 qrPngBuffer (for QR image in buyer email)
        qrText                          // 15 entryToken (optional for logging)
      );
      console.log("Booking confirmation emails sent");
    } catch (emailErr) {
      console.error("Failed to send confirmation email: ", emailErr);
    }

    // 11. Response to client
    res.json({ message: "Payment verified and booking confirmed", booking });
  } catch (err) {
    console.error("Payment verification error:", err);
    res.status(500).json({ error: "Payment verification failed" });
  }
});

module.exports = router;
