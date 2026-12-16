const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const paymentRoutes = require("./routes/payment");

dotenv.config();

const app = express();

app.use(cors({
  origin: function(origin, callback) {
    // Allow localhost during dev
    if (!origin || origin.startsWith('http://localhost')) {
      return callback(null, true);
    }
    // Allow any devotee-ease-parktechies subdomain on vercel.app
    if (/^https:\/\/devotee-ease-parktechies.*\.vercel\.app$/.test(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'), false);
  },
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  credentials: true
}));


app.use(express.json());

// Serve static files publicly, including manifest.json
app.use(express.static(path.join(__dirname, 'public')));

const { getMongoUri } = require('./utils/mongo');

const mongoUri = getMongoUri();
// MongoDB connection
console.log("starting connection with mongodb...")
mongoose.connect(mongoUri)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));



// // Mongo DB connection
// mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
//   .then(() => console.log('MongoDB connected'))
//   .catch(err => console.error('MongoDB connection error:', err));

// async function startServer() {
//   console.log("Starting connection with MongoDB...");
//   try {
//     await mongoose.connect(mongoUri);
//     console.log('MongoDB connected');

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/slots', require('./routes/slots'));
//payment routes
app.use("/api/payment", paymentRoutes);
app.use('/api/booking', require('./routes/booking'));

const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes);
console.log('✅ Admin routes mounted at /api/admin'); 


// Add payment, admin routes similarly when ready

// Upload route and static folder for uploaded files
const uploadRouter = require('./routes/upload');
const { connect } = require('http2');
app.use('/api/upload', uploadRouter);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Start server
const PORT = process.env.PORT || 5000;
// Serve favicon if exists
app.use('/favicon.ico', express.static(path.join(__dirname, 'public', 'favicon.ico')));

// Example of other routes, e.g. /api
app.get('/api/hello', (req, res) => {
  res.json({ message: "Hello from backend" });
});

const chatbotRoutes = require('./routes/chatbot');
app.use('/api/chatbot', chatbotRoutes);

// Serve React frontend build on the same origin in production
const fs = require('fs');
const frontendBuildPath = path.join(__dirname, '..', 'frontend-app', 'build');
if (fs.existsSync(frontendBuildPath)) {
  app.use(express.static(frontendBuildPath));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(frontendBuildPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('Server is running');
  });
}

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
//   }

//   catch (err) {
//     console.error('MongoDB connection error:', err);
//     // process.exit(1); // Optionally exit if DB connection fails
//   }
// }

// startServer();

// module.exports = app;
