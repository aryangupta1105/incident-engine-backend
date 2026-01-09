require('dotenv').config();

const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 3000;

async function startServer() {
  await connectDB();
  
  const server = http.createServer(app);

  server.listen(PORT, () => {
    console.log(`Incident Engine backend running on port ${PORT}`);
  });
}

startServer();
