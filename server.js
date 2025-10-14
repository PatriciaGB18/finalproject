// server.js (Servidor Proxy Node.js)
const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');
const path = require('path');

// --- CHAVES SECRETAS (use variáveis de ambiente em produção) ---
// Para a API Edamam (Nutrição)
const EDAMAM_APP_ID = process.env.EDAMAM_APP_ID || 'ff87c17b';
const EDAMAM_APP_KEY = process.env.EDAMAM_APP_KEY || 'ab6f277f716e6583839faed696023476';

// Para a API Spoonacular (Conversão de Unidades)
const SPOONACULAR_API_KEY = process.env.SPOONACULAR_API_KEY || 'b6289c720b964fb080b828952815c9cb';
// -----------------------------------------------------------

const app = express();
const port = process.env.PORT || 3000;

// Configurações
app.use(cors()); // Permite que seu front-end (localhost) se conecte
app.use(express.json()); // Permite ler o corpo das requisições POST

// Serve arquivos estáticos do diretório raiz do projeto (index.html, css/, js/, images/)
app.use(express.static(path.join(__dirname)));

// Rota raiz: envia index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ------------------------------------------------
// ROTA 1: API de Análise Nutricional (Edamam) - SEM MOCKING
// ------------------------------------------------
app.post('/api/nutrition', async (req, res) => {
    console.log('/api/nutrition request body:', JSON.stringify(req.body));

    // VERIFICAÇÃO RÍGIDA: Se as credenciais não estiverem configuradas, retorna um erro de servidor.
    // Isso força o desenvolvedor a configurar as chaves corretamente.
    if (!EDAMAM_APP_ID || !EDAMAM_APP_KEY || EDAMAM_APP_KEY.length < 10) {
        console.error('ERRO: Credenciais da API Edamam não foram configuradas no servidor (variáveis de ambiente ou no arquivo).');
        return res.status(500).json({ error: 'As credenciais da API de Nutrição não estão configuradas no servidor.' });
    }

    const url = `https://api.edamam.com/api/nutrition-details?app_id=${EDAMAM_APP_ID}&app_key=${EDAMAM_APP_KEY}`;
    const options = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body)
    };

    try {
        console.log('Encaminhando requisição para a API Edamam...');
        const apiResponse = await fetch(url, options);
        const data = await apiResponse.json(); // Tenta ler o JSON independentemente do status

        console.log('Edamam response status:', apiResponse.status);
        console.log('Edamam response body:', JSON.stringify(data));

        // Se a resposta da API não for bem-sucedida, repassa o status e o corpo do erro para o front-end.
        // NENHUM MOCK AQUI. O front-end receberá o erro real.
        if (!apiResponse.ok) {
            console.warn('A API Edamam retornou um erro.');
            return res.status(apiResponse.status).json(data);
        }

        // Se a resposta for bem-sucedida, repassa os dados de nutrição.
        return res.status(200).json(data);

    } catch (error) {
        console.error('Erro de conexão ao chamar a API Edamam:', error);
        res.status(502).json({ error: 'Falha na conexão com o serviço de análise nutricional.' });
    }
});


// ------------------------------------------------
// ROTA 2: API de Conversão de Unidades (Spoonacular)
// ------------------------------------------------
app.get('/api/convert', async (req, res) => {
    const { ingredient, from, to, value } = req.query;

    if (!ingredient || !from || !to || !value) {
        return res.status(400).json({ success: false, message: 'Parâmetros ausentes: são necessários ingredient, from, to, value.' });
    }

    if (!SPOONACULAR_API_KEY || SPOONACULAR_API_KEY.length < 10) {
        console.error('ERRO: Chave da API Spoonacular não configurada no servidor.');
        return res.status(500).json({ success: false, message: 'A chave da API de conversão não está configurada no servidor.' });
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
        console.log('Chamando a URL da Spoonacular:', spoonacularUrl);
        const apiResponse = await fetch(spoonacularUrl);
        const data = await apiResponse.json();

        console.log('Spoonacular response status:', apiResponse.status);
        console.log('Spoonacular response body:', data);

        if (!apiResponse.ok) {
            console.error('Conversor Spoonacular retornou um erro:', apiResponse.status, data);
            return res.status(apiResponse.status).json(data);
        }

        // Estrutura uma resposta de sucesso consistente para o front-end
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
        console.error('Erro ao chamar a API de conversão da Spoonacular:', error);
        return res.status(502).json({ success: false, message: 'Falha de conexão com a API de conversão.' });
    }
});


// Inicia o Servidor com tratamento de erro amigável
const server = app.listen(port, () => {
    console.log(`🚀 Servidor Proxy rodando em http://localhost:${port}`);
    console.log(`Chame as rotas /api/nutrition (POST) ou /api/convert (GET).`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Porta ${port} já está em uso. Tente usar outra porta, por exemplo: PORT=3001 node server.js`);
    } else {
        console.error('Erro no servidor:', err);
    }
    process.exit(1);
});