const express = require('express');
const multer = require('multer');
const crypto = require('node:crypto');
const path = require('node:path');
const { writeFile, mkdir, unlink } = require('node:fs/promises');
const uploadDirectory = require('../config/uploads');
const { query } = require('../config/database');
const { requireAuth } = require('../middleware/auth');
const asyncRoute = require('../utils/asyncRoute');
const { isConfigured, uploadImage, deleteImage } = require('../services/storageService');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      const error = new Error('Only JPEG, PNG, and WebP images are supported.');
      error.status = 400;
      return callback(error);
    }
    return callback(null, true);
  }
});

router.post('/', requireAuth, upload.single('image'), asyncRoute(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose an image to upload.' });
  const signatures = {
    'image/jpeg': req.file.buffer[0] === 0xff && req.file.buffer[1] === 0xd8 && req.file.buffer[2] === 0xff,
    'image/png': req.file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    'image/webp': req.file.buffer.toString('ascii', 0, 4) === 'RIFF' && req.file.buffer.toString('ascii', 8, 12) === 'WEBP'
  };
  if (!signatures[req.file.mimetype]) {
    return res.status(400).json({ error: 'The uploaded file content does not match a supported image format.' });
  }
  const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[req.file.mimetype];
  const fileName = `${crypto.randomUUID()}${ext}`;
  let url;
  if (isConfigured()) {
    url = await uploadImage(fileName, req.file.buffer, req.file.mimetype);
  } else {
    if (process.env.VERCEL) {
      throw new Error('Configure Supabase Storage before uploading images on Vercel.');
    }
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(path.join(uploadDirectory, fileName), req.file.buffer, { flag: 'wx' });
    const origin = (process.env.APP_ORIGIN || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    url = `${origin}/uploads/${fileName}`;
  }
  res.status(201).json({ url });
}));

router.delete('/:filename', requireAuth, asyncRoute(async (req, res) => {
  const { filename } = req.params;
  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}\.(?:jpg|png|webp)$/i.test(filename)) {
    return res.status(400).json({ error: 'The image filename is invalid.' });
  }

  const { rows } = await query(`
    SELECT EXISTS (
      SELECT 1 FROM menu_items
      WHERE image_url LIKE '%' || '/uploads/' || $1
        OR image_url LIKE '%' || '/storage/v1/object/public/menu-images/' || $1
      UNION ALL
      SELECT 1 FROM restaurant_settings
      WHERE logo_url LIKE '%' || '/uploads/' || $1
        OR logo_url LIKE '%' || '/storage/v1/object/public/menu-images/' || $1
    ) AS in_use
  `, [filename]);
  if (rows[0].in_use) {
    return res.status(409).json({ error: 'This image is still in use by a menu item or restaurant logo.' });
  }

  if (isConfigured()) {
    await deleteImage(filename);
  } else {
    try {
      await unlink(path.join(uploadDirectory, filename));
    } catch (error) {
      if (error.code === 'ENOENT') return res.status(404).json({ error: 'Uploaded image not found.' });
      throw error;
    }
  }
  res.status(204).end();
}));

module.exports = router;
