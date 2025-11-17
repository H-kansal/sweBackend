const express = require('express');
const jwt = require('jsonwebtoken');
const { exec } = require('child_process');
const { BugReport } = require('../database/schemas');
const upload = require('./multer'); // your multer config
const fs = require('fs');
const path = require('path');
const router = express.Router();

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Access denied' });
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET || 'secret');
        next();
    } catch (err) {
        res.status(403).json({ error: 'Invalid token' });
    }
};

// === Upload and Analyze Code ===
router.post('/', verifyToken, upload.single('code'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const filePath = req.file.path;
    const userId = req.user.id;
    const codeContent = fs.readFileSync(filePath, 'utf-8');

    // Run pipeline.py with timeout
    exec(
        `timeout 30 /home/dell/swe/venv/bin/python3 /home/dell/swe/symbolic_execution/pipeline.py "${filePath}"`,
        { maxBuffer: 1024 * 1024 * 10 }, // 10MB buffer for stdout
        async (error, stdout, stderr) => {
            if (error && !stdout) { // fatal error
                return res.status(500).json({ error: 'Error running KLEE analysis', details: stderr });
            }

            let result = { bugs: [], repairs: [] };

            try {
                // Parse JSON from stdout
                const jsonStart = stdout.indexOf('{');
                const jsonEnd = stdout.lastIndexOf('}') + 1;
                const jsonString = stdout.substring(jsonStart, jsonEnd);
                result = JSON.parse(jsonString);
            } catch (parseError) {
                console.error("Parse error:", parseError);
                return res.status(500).json({ error: 'Failed to parse pipeline output', details: stdout + stderr });
            }

            // Get paths explored and details from result
            const pathsExplored = result.paths_explored || 0;
            const pathsDetails = result.paths_details || [];

            // Map bugs and repairs to schema
            const bugs = (result.bugs || []).map(bug => ({
                type: bug.type || 'unknown',
                location: bug.location || 'unknown',
                description: bug.description || 'No description',
                severity: bug.severity || 'medium'
            }));

            const repairSuggestions = (result.repairs || []).map(rep => ({
                bugId: null,
                suggestion: rep.description || 'No suggestion',
                confidence: rep.confidence ?? 0
            }));

            try {
                const bugReport = new BugReport({
                    userId,
                    filename: req.file.originalname,
                    code: codeContent,
                    bugs,
                    repairSuggestions,
                    status: bugs.length > 0 ? 'completed' : 'pending',
                    pathsExplored
                });

                const savedReport = await bugReport.save();
                res.json({
                    message: 'Analysis complete!',
                    report: savedReport,
                    pathsExplored,
                    paths_details: pathsDetails
                });
            } catch (dbError) {
                console.error("Database save error:", dbError);
                res.status(500).json({ error: 'Failed to save report', details: dbError.message });
            }
        }
    );
});

// === Get all reports for logged-in user ===
router.get('/user', verifyToken, async (req, res) => {
    try {
        const reports = await BugReport.find({ userId: req.user.id }).sort({ createdAt: -1 });
        res.json(reports);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// === Get a specific report by ID ===
router.get('/:id', verifyToken, async (req, res) => {
    try {
        const report = await BugReport.findOne({ _id: req.params.id, userId: req.user.id });
        if (!report) return res.status(404).json({ error: 'Report not found' });
        res.json(report);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
