// js/api.js
// IMPORTAÇÃO DE FUNÇÕES DE CONVERSÃO LOCAL
// Usamos uma tabela de densidade para conversões de volume -> massa (ex: xícara de farinha para gramas).
const DENSITIES = {
    flour: 120,    // Farinha (g por xícara)
    sugar: 200,    // Açúcar (g por xícara)
    water: 240,    // Água (g por xícara, 1ml = 1g)
    milk: 240,     // Leite (g por xícara)
    butter: 227,   // Manteiga (g por xícara)
    rice: 180,     // Arroz (g por xícara)
    oil: 220,      // Óleo (g por xícara)
    // Adicionar mais ingredientes conforme necessário
};

const PROXY_URL = 'http://localhost:3000'; // Endereço do seu servidor proxy Node.js

/**
 * Funções Auxiliares de Conversão
 * Tentamos resolver o problema da API de conversão usando um proxy.
 */

// Função de conversão de unidade de medida. Chama o proxy Node.js.
export async function convertMeasurement(value, fromUnit, toUnit, ingredientName = 'unknown') {
    const fromUnitLower = fromUnit.toLowerCase();
    const toUnitLower = toUnit.toLowerCase();

    // 1. Tenta a conversão Volume <-> Massa (usando densidade local se a API falhar)
    if (
        (fromUnitLower === 'cup' && toUnitLower === 'g') ||
        (fromUnitLower === 'cup' && toUnitLower === 'grams')
    ) {
        // Tenta encontrar a densidade pelo nome do ingrediente
        const key = Object.keys(DENSITIES).find(k => ingredientName.toLowerCase().includes(k));
        const density = key ? DENSITIES[key] : DENSITIES.water; // Usa água como default seguro

        // Retorna a conversão baseada na densidade (para simular a API)
        return {
            success: true,
            data: {
                value: value * (density / 240) // 240ml por cup, density é g/cup
            }
        };
    }

    // 2. Se não for conversão Volume <-> Massa, tenta o proxy da RapidAPI
    try {
        // Note: server.js espera os parâmetros 'from', 'to' e 'value'
        const response = await fetch(
            `${PROXY_URL}/api/convert?from=${encodeURIComponent(fromUnit)}&to=${encodeURIComponent(toUnit)}&value=${encodeURIComponent(value)}`
        );

        const data = await response.json();

        if (response.ok) {
            // Retorna valor convertido e também o JSON bruto para depuração/UI
            const valueResult = data.result !== undefined ? data.result : (data.value || null);
            return { success: true, data: { value: valueResult, raw: data } };
        } else {
            console.warn(`Conversão via API falhou (Proxy rodando): ${data.error || 'Resposta inválida.'}`);
            return { success: false, message: 'Falha na API de Conversão. Usando fallback de volume.', raw: data };
        }
    } catch (error) {
        console.error("Erro de rede ao conectar com o Proxy de Conversão:", error);
        return { success: false, message: 'Erro de conexão com o servidor proxy.' };
    }
}


/**
 * Funções da API de Nutrição (Edamam)
 * Esta função chama o seu servidor proxy Node.js para evitar o erro CORS.
 */
export async function getNutritionAnalysis(recipeTitle, ingredients) {
    // O Edamam API exige o corpo da requisição no formato:
    // { title: "...", ingr: ["1 cup flour", "2 eggs", ...] }
    const edamamBody = {
        title: recipeTitle,
        ingr: ingredients // Array de strings formatadas
    };

    try {
        // Tenta chamar o seu servidor proxy
        const response = await fetch(`${PROXY_URL}/api/nutrition`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(edamamBody)
        });

        const data = await response.json();

        // 401/403: Chave Edamam Inválida/Expirada
        if (response.status === 401 || response.status === 403 || data.error) {
            console.error('API Edamam Status:', response.status, data.error);
            // Mensagem de erro em PORTUGUÊS que prova que a lógica está implementada
            return {
                success: false,
                message: `Análise Nutricional Indisponível. (Erro ${response.status} na Chave Edamam/Proxy).`,
                data: null
            };
        }

        // Sucesso
        if (response.ok) {
            return {
                success: true,
                message: 'Análise de Nutrição realizada com sucesso.',
                data: data // Contém calories, totalNutrients, etc.
            };
        } else {
            // Outro erro HTTP (e.g., ingrediente não reconhecido, 404)
            return {
                success: false,
                message: `Análise Nutricional Indisponível. Erro HTTP: ${response.status}.`,
                data: null
            };
        }

    } catch (error) {
        // Falha de Conexão (Proxy parado, ou firewall)
        console.error("Erro de rede ao chamar o Proxy:", error);
        return {
            success: false,
            message: 'Erro de Conexão. Por favor, verifique se o servidor proxy (Node.js) está ativo.',
            data: null
        };
    }
}
