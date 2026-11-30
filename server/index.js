// server/index.js
import app from './app.js';

const PORT = parseInt(process.env.PORT, 10) || 8080;
const HOST = '0.0.0.0';

app.listen(PORT, HOST, () => {
  // Server startup notice
  process.stdout.write(`[LabLink Server] Running on http://${HOST}:${PORT}\n`);
});
