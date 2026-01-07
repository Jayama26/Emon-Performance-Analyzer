/**
 * EMON Performance Analyzer - Local Server
 * 
 * A simple Express server to run the EMON analyzer locally.
 * This allows you to easily share and run the application.
 */

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from current directory
app.use(express.static(__dirname));

// Serve index.html for root path
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║                                                            ║');
    console.log('║   🔬 EMON Performance Analyzer                             ║');
    console.log('║   Intel® Event Monitor Data Analysis Tool                  ║');
    console.log('║                                                            ║');
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log('║                                                            ║');
    console.log(`║   ✅ Server running at: http://localhost:${PORT}              ║`);
    console.log('║                                                            ║');
    console.log('║   📁 Open the URL above in your browser                    ║');
    console.log('║   🛑 Press Ctrl+C to stop the server                       ║');
    console.log('║                                                            ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
});
