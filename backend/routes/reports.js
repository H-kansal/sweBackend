const express = require('express');
const { BugReport } = require('../database/schemas');
const router = express.Router();

// === Get all reports (admin/general view) ===
router.get('/', async (req, res) => {
  try {
    const reports = await BugReport.find().sort({ createdAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// === Get a report by ID (without user restriction) ===
router.get('/:id', async (req, res) => {
  try {
    const report = await BugReport.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
