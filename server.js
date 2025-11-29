const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const Datastore = require('nedb');
const multer = require('multer');
const fs = require('fs');

// Initialize express app and related utilities near the top
const app = express();
const PORT = process.env.PORT || 3000;

// Initialize NeDB database
const db = new Datastore({ filename: 'produce.db', autoload: true });

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer disk storage configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + ext;
    cb(null, uniqueName);
  }
});
const upload = multer({ storage: storage });

// Body-parser middleware (for application/json and urlencoded except where multer is used)
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// POST route to list produce (uses multer to parse multipart/form-data including file)
app.post('/api/list-produce', upload.single('image'), (req, res) => {
  const { name, price, quantity, unit } = req.body;
  // Define imagePath based on upload or default
  let imagePath;
  if (req.file) {
    imagePath = '/uploads/' + req.file.filename;
  } else {
    imagePath = '/images/default.jpg'; // default placeholder
  }

  if (!name || price === undefined || quantity === undefined || !unit) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Compose the item with the imagePath
  const item = {
    name,
    price,
    quantity,
    unit,
    timestamp: Date.now(),
    imagePath
    // optionally any other fields
  };

  db.insert(item, (err, doc) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ success: true, item: doc });
  });
});

// GET route to retrieve available produce
app.get('/api/available-produce', (req, res) => {
  db.find({}, (err, items) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to load produce' });
    }
    res.json(items);
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
