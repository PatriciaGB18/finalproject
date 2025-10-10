const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch'); // Usado para fazer chamadas HTTP do lado do servidor

const app = express();
const PORT = 3000; // Seu front-end (navegador) chamará esta porta

// Chaves da Edamam (Substituídas pelos seus valores confirmados)
const EDAMAM_APP_ID = "c2637b24"; 
const EDAMAM_APP_KEY = "603a67ae453c2194befe227d95174018";

// Chaves do Conversor de Unidades (RapidAPI)
const CONVERTER_KEY = "4450dedd5ccmsb6c810c90a3fac3p18c08cgnb56282818997b";
const CONVERTER_HOST = "measurement-units-converter.p.rapidapi.com";

// Permite requisições do seu front-end (porta 8000 ou qualquer que seja)
// Para testes locais, usamos '*'
app.use(cors()); 
app.use(express.json()); // Permite ler o corpo das requisições JSON

// ====================================================================
// 1. ROTA PROXY PARA EDAMAM (NUTRIÇÃO)
// ====================================================================

app.post('/api/nutrition', async (req, res) => {
    console.log('-> Proxy: Requisição de Nutrição Recebida');

    const ingredients = req.body.ingr;
    
    // Constrói o corpo da requisição para a API Edamam
    const edamamBody = {
        title: "Recipe Analysis (Proxied)",
        ingr: ingredients
    };

    const edamamUrl = `https://api.edamam.com/api/nutrition-details?app_id=${EDAMAM_APP_ID}&app_key=${EDAMAM_APP_KEY}`;

    try {
        const apiResponse = await fetch(edamamUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(edamamBody)
        });

        // Envia a resposta da Edamam de volta ao seu front-end
        const data = await apiResponse.json();
        res.status(apiResponse.status).json(data);

    } catch (error) {
        console.error('Erro no proxy Edamam:', error);
        res.status(500).json({ error: 'Falha na comunicação com a API Edamam.' });
    }
});


// ====================================================================
// 2. ROTA PROXY PARA CONVERSOR DE UNIDADES (RapidAPI)
// ====================================================================

app.get('/api/convert', async (req, res) => {
    console.log('-> Proxy: Requisição de Conversão Recebida');
    
    // Pega os parâmetros da URL que seu front-end enviou
    const { quantity, fromUnit, toUnit } = req.query;

    if (!quantity || !fromUnit || !toUnit) {
        return res.status(400).json({ error: 'Parâmetros de conversão incompletos.' });
    }

    // Nota: Esta API (RapidAPI) geralmente é mais restrita e pode exigir
    // uma assinatura ativa. Usaremos os parâmetros para demonstrar a chamada
    // correta, mas a chave pode falhar.
    const rapidApiUrl = `https://${CONVERTER_HOST}/api/v1/market/conversions?from_value=${quantity}&from_unit=${fromUnit}&to_unit=${toUnit}`;

    try {
        const apiResponse = await fetch(rapidApiUrl, {
            method: 'GET',
            headers: {
                'X-RapidAPI-Key': CONVERTER_KEY,
                'X-RapidAPI-Host': CONVERTER_HOST
            }
        });

        const data = await apiResponse.json();
        res.status(apiResponse.status).json(data);
        
    } catch (error) {
        console.error('Erro no proxy Conversor:', error);
        res.status(500).json({ error: 'Falha na comunicação com a API Conversor.' });
    }
});


// Inicia o servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor Proxy rodando em http://localhost:${PORT}`);
    console.log('Chame as rotas /api/nutrition (POST) ou /api/convert (GET).');
});
