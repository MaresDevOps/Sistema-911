const { io } = require('socket.io-client');

console.log('Testing /api/socket.io ...');
const socket = io('http://localhost:3000', {
  path: '/api/socket.io',
  transports: ['websocket', 'polling'],
  timeout: 5000,
});

socket.on('connect', () => {
  console.log('SUCCESS: Connected to /api/socket.io with id:', socket.id);
  process.exit(0);
});

socket.on('connect_error', (err) => {
  console.error('ERROR connecting to /api/socket.io:', err.message);
  process.exit(1);
});
