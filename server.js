// server.js (Servidor Proxy Node.js)
const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');

// --- CHAVES SECRETAS (prefira usar variáveis de ambiente em vez de alterar o arquivo) ---
// Para a API Edamam (Nutrição)
const EDAMAM_APP_ID = "ff87c17b";
const EDAMAM_APP_KEY = "ab6f277f716e6583839faed696023476";

// Para a API de Conversão de Medidas (RapidAPI)
const CONVERTER_HOST = process.env.CONVERTER_HOST || 'unit-converter-api.p.rapidapi.com';
const CONVERTER_KEY = process.env.CONVERTER_KEY || '00000000000000000000000000000000';
// -----------------------------------------------------------

const app = express();
const port = process.env.PORT || 3000;

// Configurações
app.use(cors()); // Permite que seu front-end (localhost) se conecte
app.use(express.json()); // Permite ler o corpo das requisições POST

// Serve arquivos estáticos do diretório raiz do projeto (index.html, css/, js/, images/)
const path = require('path');
app.use(express.static(path.join(__dirname)));

// Rota raiz: envia index.html (caso queira abrir o site em http://localhost:PORT)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ------------------------------------------------
// ROTA 1: API de Análise Nutricional (Edamam)
// ------------------------------------------------
app.post('/api/nutrition', async (req, res) => {
    // Log do corpo recebido (útil para debug em dev)
    console.log('/api/nutrition request body:', JSON.stringify(req.body));

    // Detecta se as credenciais EDAMAM foram configuradas (via env ou no próprio arquivo)
    // Consideramos credenciais válidas se ambas as strings existirem e tiverem um tamanho razoável.
    const credentialsProvided = Boolean(EDAMAM_APP_ID && EDAMAM_APP_KEY && EDAMAM_APP_ID.length > 5 && EDAMAM_APP_KEY.length > 10);
    if (!credentialsProvided) {
        console.warn('Edamam credentials NOT provided (env/file) — returning mock nutrition data for development.');
        // Monta um mock simples baseado nos ingredientes recebidos
        const mock = {
            calories: 800,
            totalWeight: 900,
            totalNutrients: {
                PROCNT: { label: 'Protein', quantity: 40, unit: 'g' },
                FAT: { label: 'Fat', quantity: 50, unit: 'g' },
                CHOCDF: { label: 'Carbs', quantity: 90, unit: 'g' },
                FIBTG: { label: 'Fiber', quantity: 8, unit: 'g' },
                SUGAR: { label: 'Sugars', quantity: 30, unit: 'g' },
                NA: { label: 'Sodium', quantity: 600, unit: 'mg' }
            },
            yield: req.body && req.body.yield ? req.body.yield : 4
        };
        return res.status(200).json(mock);
    }

    // Se temos credenciais, encaminhamos para Edamam
    console.log('Edamam credentials detected, proxy will forward requests to Edamam.');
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

        // Log para ajudar debug
        console.log('Edamam response status:', apiResponse.status);
        if (!apiResponse.ok) {
            console.warn('Edamam response body (erro):', JSON.stringify(data));

            // Caso comum: credenciais válidas para outro produto (e.g., Recipe Search) mas não para Nutrition
            // Mensagem típica: "Authentication failed: This app is for another API."
            const msg = (data && data.message) ? String(data.message) : '';
            if (apiResponse.status === 401 && msg.includes('another API')) {
                console.warn('Detected Edamam "another API" error — returning MOCK data so UI can function for development.');
                const mock = {
                    calories: 800,
                    totalWeight: 900,
                    totalNutrients: {
                        PROCNT: { label: 'Protein', quantity: 40, unit: 'g' },
                        FAT: { label: 'Fat', quantity: 50, unit: 'g' },
                        CHOCDF: { label: 'Carbs', quantity: 90, unit: 'g' },
                        FIBTG: { label: 'Fiber', quantity: 8, unit: 'g' },
                        SUGAR: { label: 'Sugars', quantity: 30, unit: 'g' },
                        NA: { label: 'Sodium', quantity: 600, unit: 'mg' }
                    },
                    yield: req.body && req.body.yield ? req.body.yield : 4
                };
                return res.status(200).json(mock);
            }

            // Senão, retorna o erro original
            return res.status(apiResponse.status).json(data);
        } else {
            console.log('Edamam response body:', JSON.stringify(data));
            return res.status(apiResponse.status).json(data);
        }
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

// Inicia o Servidor com tratamento de erro amigável
const server = app.listen(port, () => {
    console.log(`🚀 Servidor Proxy rodando em http://localhost:${port}`);
    console.log(`Chame as rotas /api/nutrition (POST) ou /api/convert (GET).`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Porta ${port} já está em uso. Tente usar outra porta definindo a variável de ambiente PORT, por exemplo: PORT=3001 node server.js`);
    } else {
        console.error('Erro no servidor:', err);
    }
    process.exit(1);
});