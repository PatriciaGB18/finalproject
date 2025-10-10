// server.js (Servidor Proxy Node.js)
const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');

// --- CHAVES SECRETAS (Substitua por suas chaves reais!) ---
// Para a API Edamam (Nutrição)
const EDAMAM_APP_ID = '00000000'; // SUBSTITUA PELO SEU ID
const EDAMAM_APP_KEY = '00000000000000000000000000000000'; // SUBSTITUA PELA SUA CHAVE

// Para a API de Conversão de Medidas (RapidAPI)
const CONVERTER_HOST = 'unit-converter-api.p.rapidapi.com';
const CONVERTER_KEY = '00000000000000000000000000000000'; // SUBSTITUA PELA SUA CHAVE
// -----------------------------------------------------------

const app = express();
const port = 3000;

// Configurações
app.use(cors()); // Permite que seu front-end (localhost) se conecte
app.use(express.json()); // Permite ler o corpo das requisições POST

// ------------------------------------------------
// ROTA 1: API de Análise Nutricional (Edamam)
// ------------------------------------------------
app.post('/api/nutrition', async (req, res) => {
    const url = `https://api.edamam.com/api/nutrition-details?app_id=${EDAMAM_APP_ID}&app_key=${EDAMAM_APP_KEY}`;
    
    // O corpo da requisição POST (o JSON com os ingredientes)
    const options = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body) 
    };

    try {
        const apiResponse = await fetch(url, options);
        const data = await apiResponse.json();
        
        // Retorna a resposta (incluindo erros 401, 404) diretamente para o front-end
        res.status(apiResponse.status).json(data);
    } catch (error) {
        console.error('Erro ao chamar Edamam:', error);
        res.status(500).json({ error: 'Erro de conexão com o Edamam API.' });
    }
});

// ------------------------------------------------
// ROTA 2: API de Conversão de Unidades
// ------------------------------------------------
app.get('/api/convert', async (req, res) => {
    // Pega os parâmetros passados pelo seu js/api.js
    const { from, to, value } = req.query; 

    // Monta a URL da RapidAPI
    const url = `https://${CONVERTER_HOST}/api/convert?from=${from}&to=${to}&value=${value}`;

    const options = {
        method: 'GET',
        headers: {
            'X-RapidAPI-Host': CONVERTER_HOST,
            'X-RapidAPI-Key': CONVERTER_KEY 
        }
    };

    try {
        const apiResponse = await fetch(url, options);
        const data = await apiResponse.json();

        // Retorna a resposta diretamente para o front-end
        res.status(apiResponse.status).json(data);
    } catch (error) {
        console.error('Erro ao chamar Conversor:', error);
        res.status(500).json({ error: 'Erro de conexão com o Conversor API.' });
    }
});

// Inicia o Servidor
app.listen(port, () => {
    console.log(`🚀 Servidor Proxy rodando em http://localhost:${port}`);
    console.log(`Chame as rotas /api/nutrition (POST) ou /api/convert (GET).`);
});