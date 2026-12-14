// ✅ FILE: utils/sendEmail.js

const nodemailer = require("nodemailer");

let twilioClient;

// LABEL [1]: Twilio lazy loader
async function getTwilioClient() {
  if (!twilioClient) {
    const twilioModule = await import("twilio");
    twilioClient = twilioModule.default(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
  }
  return twilioClient;
}

function formatDateSimple(date) {
  const options = {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  };
  return new Date(date).toLocaleString("en-IN", options);
}

function formatPhoneNumber(number) {
  if (!number) return number;
  if (number.startsWith("+")) return number;
  return "+91" + number;
}

// LABEL [2]: MAIN FUNCTION SIGNATURE (ORDER MUST MATCH CALL)
async function sendBookingConfirmation(
  sellerEmail,   // 1
  buyerEmail,    // 2
  sellerName,    // 3
  buyerName,     // 4
  fromTime,      // 5
  toTime,        // 6
  bookingSubject,// 7
  paymentStatus, // 8
  parkingAddress,// 9
  hostName,      // 10
  ownerContact,  // 11
  totalAmount,   // 12
  userContact,   // 13
  qrPngBuffer,   // 14 - Buffer or null
  entryToken     // 15 - optional
) {
  // Quick safety log
  const QR_CID = "booking-qr@devoteeease";

  console.log("sendBookingConfirmation sellerEmail:", sellerEmail);
  console.log("sendBookingConfirmation buyerEmail:", buyerEmail);

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const formattedFromTime = formatDateSimple(fromTime);
  const formattedToTime = formatDateSimple(toTime);

  // LABEL [3]: SELLER EMAIL (NO QR)
  const sellerMailOptions = {
    from: '"DevoteeEase" <no-reply@DevoteeEase.com>',
    to: sellerEmail,
    subject: "Parking Slot Booked for Ujjain Mahakumbh",
    html: `
      <p>Hello <strong>${sellerName}</strong>,</p>
      <p>A new parking slot has been booked by <strong>${buyerName}</strong> for the Mahakumbh festival.</p>
      <h3>Booking Details: </h3>
      <ul>
        <li>${bookingSubject}</li>
        <li><strong>From:</strong> ${formattedFromTime}</li>
        <li><strong>To:</strong> ${formattedToTime}</li>
        <li><strong>Amount Paid:</strong> ₹${totalAmount}</li>
        <li><strong>Payment Status:</strong> ${paymentStatus}</li>
        <li><strong>User's Contact:</strong> ${userContact}</li>
      </ul>
      <p>Please check your dashboard for more details.</p>
      <p>Thank you,<br/>
      The ParkTechies<br/>
      DevoteeEase</p>
    `,
  };

  // LABEL [4]: BUYER EMAIL (WITH INLINE QR VIA CID)
  const buyerHtml = `
      <p>Hello <strong>${buyerName}</strong>,</p>
      <p>Your parking slot for the <strong>Mahakumbh festival</strong> has been successfully booked and confirmed.</p>
      <p><strong>Slot provided by:</strong> ${sellerName}</p>

      <h3>Booking Details</h3>
      <ul>
        <li>${bookingSubject}</li>
        <li><strong>From:</strong> ${formattedFromTime}</li>
        <li><strong>To:</strong> ${formattedToTime}</li>
        <li><strong>Amount Paid:</strong> ₹${totalAmount}</li>
        <li><strong>Payment Status:</strong> ${paymentStatus}</li>
      </ul>

      <h3>Parking Information:</h3>
      <ul>
        <li><strong>Address:</strong> ${parkingAddress}</li>
        <li><strong>Slot Provided By:</strong> ${hostName}</li>
        <li><strong>Owner's Contact:</strong> ${ownerContact}</li>
      </ul>

      ${
        qrPngBuffer
          ? `
      <h3>Your QR Entry Pass</h3>
      <p>Show this QR code at the parking entry gate for verification:</p>
      <img src="cid:${QR_CID}" alt="Entry QR Code"
           style="width:200px;height:200px;border:1px solid #ccc;border-radius:8px;" />
      `
          : ""
      }

      <p>Thank you,<br/>
      The ParkTechies<br/>
      DevoteeEase</p>
  `;

  const buyerMailOptions = {
    from: '"DevoteeEase" <no-reply@DevoteeEase.com>',
    to: buyerEmail,
    subject: "Parking Slot Booking Confirmation for Ujjain Mahakumbh",
    html: buyerHtml,
    attachments: qrPngBuffer
      ? [
          {
            filename: "entry-qr.png",
            content: qrPngBuffer,
            cid: QR_CID,                 // MUST match img src
            contentType: "image/png",
            contentDisposition: "inline",  
          },
        ]
      : [],
  };

  console.log("Sending email to buyer:", buyerEmail);
  await transporter.sendMail(buyerMailOptions);
  console.log("qrPngBuffer present:", !!qrPngBuffer);
  console.log("Attachments length:", buyerMailOptions.attachments.length);
  console.log("Sending email to seller:", sellerEmail);
  await transporter.sendMail(sellerMailOptions);

  // LABEL [5]: SMS CONTENT (NO QR, JUST TEXT)
  const sellerSMS = `Hi ${sellerName}, a new booking from ${buyerName} for Mahakumbh from ${formattedFromTime} to ${formattedToTime} has been made. Check your dashboard.`;
  const buyerSMS = `Hi ${buyerName}, your booking for Mahakumbh from ${formattedFromTime} to ${formattedToTime} is confirmed. Thank you!`;

  const twilioClient = await getTwilioClient();

  const formattedSellerPhone = formatPhoneNumber(ownerContact);
  const formattedBuyerPhone = formatPhoneNumber(userContact);

  if (formattedSellerPhone) {
    try {
      await twilioClient.messages.create({
        body: sellerSMS,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: formattedSellerPhone,
      });
      console.log("SMS sent to seller");
    } catch (err) {
      console.error("Failed to send SMS to seller:", err.message);
    }
  }

  if (formattedBuyerPhone) {
    try {
      await twilioClient.messages.create({
        body: buyerSMS,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: formattedBuyerPhone,
      });
      console.log("SMS sent to buyer");
    } catch (err) {
      console.error("Failed to send SMS to buyer:", err.message);
    }
  }
}

module.exports = sendBookingConfirmation;
