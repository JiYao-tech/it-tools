// Simple script to verify the development server is running
const http = require('http');

const options = {
  host: 'localhost',
  port: 5174, // Default port when 5173 is in use
  path: '/',
  timeout: 5000
};

const request = http.request(options, (res) => {
  console.log(`Status: ${res.statusCode}`);
  if (res.statusCode === 200) {
    console.log('✅ Development server is running and accessible!');
  } else {
    console.log('❌ Development server returned unexpected status code');
  }
});

request.on('error', (err) => {
  console.log('❌ Could not connect to development server');
  console.log('Error:', err.message);
});

request.on('timeout', () => {
  console.log('❌ Request to development server timed out');
  request.abort();
});

request.end();