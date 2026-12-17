const express = require('express');
const app = express();

app.use(require('./backend/app').app);

module.exports = app;
