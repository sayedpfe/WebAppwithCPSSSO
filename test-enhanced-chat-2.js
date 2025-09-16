const http = require('http');

// Options for the HTTP request
const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/copilot-studio-enhanced',
  method: 'GET'
};

console.log('Testing access to /copilot-studio-enhanced...');

const req = http.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  console.log(`HEADERS: ${JSON.stringify(res.headers)}`);
  
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Response completed');
    if (res.statusCode === 200) {
      console.log('Success! The page loaded successfully');
      // Print first 200 characters of response to confirm
      console.log('Response preview:', data.substring(0, 200) + '...');
    } else if (res.statusCode === 302) {
      console.log('Redirected to:', res.headers.location);
      console.log('Note: This is normal if the route requires authentication');
    } else {
      console.log('Error response preview:', data.substring(0, 500) + '...');
    }
  });
});

req.on('error', (e) => {
  console.error(`Problem with request: ${e.message}`);
});

req.end();
