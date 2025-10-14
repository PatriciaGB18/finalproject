// server.js (Node.js Proxy Server)
const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');
const path = require('path');

// --- SECRET KEYS (use environment variables in production) ---
// For Edamam API (Nutrition)
const EDAMAM_APP_ID = process.env.EDAMAM_APP_ID || 'ff87c17b';
const EDAMAM_APP_KEY = process.env.EDAMAM_APP_KEY || 'ab6f277f716e6583839faed696023476';

// For Spoonacular API (Unit Conversion)
const SPOONACULAR_API_KEY = process.env.SPOONACULAR_API_KEY || 'b6289c720b964fb080b828952815c9cb';
// -----------------------------------------------------------

const app = express();
const port = process.env.PORT || 3000;

// Configuration
app.use(cors()); // Allows your front-end (localhost) to connect
app.use(express.json()); // Allows reading the body of POST requests

// Serves static files from the project root directory (index.html, css/, js/, images/)
app.use(express.static(path.join(__dirname)));

// Root route: sends index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ------------------------------------------------
// ROUTE 1: Nutrition Analysis API (Edamam) - NO MOCKING
// ------------------------------------------------
app.post('/api/nutrition', async (req, res) => {
    console.log('/api/nutrition request body:', JSON.stringify(req.body));

    // STRICT CHECK: If credentials are not configured, return a server error.
    // This forces the developer to configure the keys correctly.
    if (!EDAMAM_APP_ID || !EDAMAM_APP_KEY || EDAMAM_APP_KEY.length < 10) {
        console.error('ERROR: Edamam API credentials have not been configured on the server (environment variables or in the file).');
        return res.status(500).json({ error: 'The Nutrition API credentials are not configured on the server.' });
    }

    const url = `https://api.edamam.com/api/nutrition-details?app_id=${EDAMAM_APP_ID}&app_key=${EDAMAM_APP_KEY}`;
    const options = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body)
    };

    try {
        console.log('Forwarding request to Edamam API...');
        const apiResponse = await fetch(url, options);
        const data = await apiResponse.json(); // Tries to read JSON regardless of status

        console.log('Edamam response status:', apiResponse.status);
        console.log('Edamam response body:', JSON.stringify(data));

        // If the API response is not successful, pass the status and error body to the front-end.
        // NO MOCKING HERE. The front-end will receive the actual error.
        if (!apiResponse.ok) {
            console.warn('The Edamam API returned an error.');
            return res.status(apiResponse.status).json(data);
        }

        // If the response is successful, pass the nutrition data.
        return res.status(200).json(data);

    } catch (error) {
        console.error('Connection error when calling the Edamam API:', error);
        res.status(502).json({ error: 'Connection failure with the nutrition analysis service.' });
    }
});


// ------------------------------------------------
// ROUTE 2: Unit Conversion API (Spoonacular)
// ------------------------------------------------
app.get('/api/convert', async (req, res) => {
    const { ingredient, from, to, value } = req.query;

    if (!ingredient || !from || !to || !value) {
        return res.status(400).json({ success: false, message: 'Missing parameters: ingredient, from, to, and value are required.' });
    }

    if (!SPOONACULAR_API_KEY || SPOONACULAR_API_KEY.length < 10) {
        console.error('ERROR: Spoonacular API Key not configured on the server.');
        return res.status(500).json({ success: false, message: 'The conversion API key is not configured on the server.' });
    }

    const params = new URLSearchParams({
        ingredientName: ingredient,
        sourceAmount: value,
        sourceUnit: from,
        targetUnit: to,
        apiKey: SPOONACULAR_API_KEY
    });

    const spoonacularUrl = `https://api.spoonacular.com/recipes/convert?${params.toString()}`;

    try {
        console.log('Calling Spoonacular URL:', spoonacularUrl);
        const apiResponse = await fetch(spoonacularUrl);
        const data = await apiResponse.json();

        console.log('Spoonacular response status:', apiResponse.status);
        console.log('Spoonacular response body:', data);

        if (!apiResponse.ok) {
            console.error('Spoonacular Converter returned an error:', apiResponse.status, data);
            return res.status(apiResponse.status).json(data);
        }

        // Structure a consistent success response for the front-end
        const response = {
            success: true,
            sourceAmount: data.sourceAmount,
            sourceUnit: data.sourceUnit,
            targetAmount: data.targetAmount,
            targetUnit: data.targetUnit,
            answer: data.answer
        };

        return res.status(200).json(response);

    } catch (error) {
        console.error('Error calling Spoonacular conversion API:', error);
        return res.status(502).json({ success: false, message: 'Connection failure with the conversion API.' });
    }
});


// Starts the Server with friendly error handling
const server = app.listen(port, () => {
    console.log(`🚀 Proxy Server running at http://localhost:${port}`);
    console.log(`Call routes /api/nutrition (POST) or /api/convert (GET).`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Port ${port} is already in use. Try using another port, for example: PORT=3001 node server.js`);
    } else {
        console.error('Server error:', err);
    }
    process.exit(1);
});
