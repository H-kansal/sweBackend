require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const uploadRoutes = require('./routes/upload');
const reportRoutes = require('./routes/reports');
const { BugReport } = require('./database/schemas');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect('mongodb+srv://23ucs563:devansh@cluster1.wcbv9qf.mongodb.net/?appName=Cluster1', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(async () => {
  console.log('MongoDB connected');

  // Log collection name
  console.log("BugReport collection name:", BugReport.collection.name);

  // Optional: log latest 5 reports
  const latestReports = await BugReport.find().sort({ createdAt: -1 }).limit(5);
  console.log("Latest BugReports:", latestReports.map(r => ({ id: r._id, filename: r.filename })));
})
.catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/reports', reportRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
