const { io } = require('socket.io-client');

console.log('Connecting to http://localhost:3000 ...');
const socket = io('http://localhost:3000', {
  transports: ['websocket', 'polling'],
  timeout: 5000,
});

socket.on('connect', () => {
  console.log('SUCCESS: Connected to Socket.IO with id:', socket.id);
  process.exit(0);
});

socket.on('connect_error', (err) => {
  console.error('ERROR connecting to Socket.IO:', err.message, err);
  process.exit(1);
});
