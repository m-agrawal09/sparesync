const express = require('express');
const { getBucket } = require('../utils/gridfs');

const multer = require('multer');
// const { MongoClient, GridFSBucket } = require('mongodb');
const stream = require('stream');
const router = express.Router();
const { ObjectId } = require('mongodb');

const upload = multer({ storage: multer.memoryStorage() });

// Dynamically build MongoDB URI from env vars with encoding
const dbUser = encodeURIComponent(process.env.DB_USER);
const dbPass = encodeURIComponent(process.env.DB_PASS);
const dbName = process.env.DB_NAME;
const clusterUrl = process.env.CLUSTER_URL;

const mongoUri = `mongodb+srv://${dbUser}:${dbPass}@${clusterUrl}/${dbName}?retryWrites=true&w=majority`;

let bucket;

router.post('/', upload.single('image'), async (req, res) => {
  console.log("req.file:", req.file);
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const bucket = await getBucket();
    const readableStream = new stream.Readable();
    readableStream.push(req.file.buffer);
    readableStream.push(null);

    const uploadStream = bucket.openUploadStream(req.file.originalname, {
      contentType: req.file.mimetype,
    });

    readableStream.pipe(uploadStream)
      .on('error', (err) => res.status(500).json({ error: err.message }))
      .on('finish', () => {
        res.json({ fileId: uploadStream.id.toString() });
      });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    console.log("GET /api/upload/:id called with id:", req.params.id);
    const bucket = await getBucket();
    
    if (!ObjectId.isValid(req.params.id)) {
      console.error("Invalid ObjectId:", req.params.id);
      return res.status(400).send("Invalid file ID");
    }
    
    const fileId = new ObjectId(req.params.id);
    const downloadStream = bucket.openDownloadStream(fileId);

    // downloadStream.on('error', () => {
    //   console.error("GridFS downloadStream error:", err);
    //   res.status(404).send('File not found');
    // });

    res.setHeader('Access-Control-Allow-Origin', '*');  // Allow all origins or specify your frontend URL
    res.setHeader('Content-Type', 'image/jpeg');
    downloadStream.on('error', () => {
      res.status(404).send('File not found');
    });

    downloadStream.pipe(res);
  } catch (err) {
    console.error("GET /api/upload/:id error:", err);
    res.status(500).send('Error retrieving file');
  }
});

// Add DELETE route to delete image from GridFS by fileId
router.delete('/delete/:id', async (req, res) => {
  try {
    const bucket = await getBucket();
    const fileId = new ObjectId(req.params.id);
    await bucket.delete(fileId);
    res.json({ message: 'Image deleted successfully' });
  } catch (err) {
    console.error('Delete image error:', err);
    res.status(500).json({ error: 'Failed to delete image' });
  }
});

async function deleteImagesByIds(bucket, imageIds) {
  for (const id of imageIds) {
    try {
      if (ObjectId.isValid(id)) {
        await bucket.delete(new ObjectId(id));
        console.log(`Deleted image with ID: ${id}`);
      }
    } catch (err) {
      console.error(`Failed to delete image ${id}:`, err);
      // Decide whether to throw or continue deleting others
    }
  }
}


module.exports = router;
