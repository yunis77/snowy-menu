require('dotenv').config();
const { app, initializeApp } = require('./app');
const { closeDatabase } = require('./config/database');

const port = Number(process.env.PORT) || 3000;
let server;

async function shutdown(signal) {
  console.log(`${signal} received; closing SNOWY and its database.`);
  if (!server) {
    await closeDatabase();
    return;
  }
  server.close(async (error) => {
    if (error) {
      console.error(error);
      process.exitCode = 1;
    }
    await closeDatabase();
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

async function start() {
  await initializeApp();
  server = app.listen(port, () => console.log(`SNOWY is ready at http://localhost:${port}`));
}

start().catch(async (error) => {
  console.error('SNOWY could not start:', error);
  await closeDatabase();
  process.exitCode = 1;
});
