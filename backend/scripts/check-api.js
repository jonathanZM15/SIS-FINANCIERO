const http = require('http');

const options = {
  hostname: '127.0.0.1',
  port: 3001,
  path: '/api/transactions',
  method: 'GET',
  headers: {
    'Authorization': 'Bearer test' // I don't have a valid token!
  }
};
