const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../uploads'); // dedicated uploads dir
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        // simpler unique name
        const filename = Date.now() + path.extname(file.originalname);
        cb(null, filename);
    }
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (ext !== '.c' && ext !== '.cpp') {
            return cb(new Error('Only C/C++ files are allowed'), false);
        }
        cb(null, true);
    },
    limits: { fileSize: 200 * 1024 * 1024 } // 200 MB
});

module.exports = upload;
