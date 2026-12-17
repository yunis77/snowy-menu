const path = require('node:path');

const uploadDirectory = path.resolve(
  process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads')
);

module.exports = uploadDirectory;
