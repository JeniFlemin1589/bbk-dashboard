const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Middleware to parse JSON bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve the dashboard (index.html)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// THE API ENDPOINT: POST /send
app.post('/send', (req, res) => {
    const data = req.body;
    console.log('Received Data:', JSON.stringify(data).substring(0, 100) + '...');

    // Broadcast to all connected dashboard clients
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });

    res.status(200).json({ status: 'success', message: 'Data broadcasted to dashboard' });
});

// WebSocket connection handler
wss.on('connection', (ws) => {
    console.log('Dashboard connected via WebSocket');
    ws.send(JSON.stringify({
        message: 'System Connected to Local Server',
        status: 'Online',
        source: 'Localhost Node.js'
    }));
});

// Start the server
const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n>>> BBK INFINITY SERVER RUNNING <<<`);
    console.log(`- Connection URL:     http://localhost:${PORT}`);
    console.log(`- API Endpoint:      http://localhost:${PORT}/send`);
    console.log(`\nWaiting for data...`);
});

function MyIP() {
    const { networkInterfaces } = require('os');
    const nets = networkInterfaces();
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                return net.address;
            }
        }
    }
    return 'localhost';
}
