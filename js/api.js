// js/api.js
const PROXY_URL = 'http://localhost:3000'; // Endereço do seu servidor proxy Node.js

/**
 * Converte uma medida chamando o proxy Node.js (/api/convert).
 * Nota: removido fallback local — a função retorna estritamente o que o proxy/externo retornar.
 * Retorna um objeto com a forma:
 *  - { success: true, data: { value, raw, source? } }
 *  - { success: false, message, raw? }
 */
// DENTRO DO SEU ARQUIVO api.js

export async function convertMeasurement(value, fromUnit, toUnit, ingredientName) {
    // Constrói a URL para o nosso servidor proxy
    const params = new URLSearchParams({
        value: value,
        from: fromUnit,
        to: toUnit,
        ingredient: ingredientName
    });

    const url = `/api/convert?${params.toString()}`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok) {
            // Se o servidor retornar um erro (4xx, 5xx), rejeitamos
            const message = data.message || 'O servidor retornou um erro.';
            return { success: false, message: message, raw: data };
        }

        // SUCESSO! Retorna o objeto no formato esperado,
        // incluindo os dados brutos para depuração.
        return { success: true, data: data };

    } catch (error) {
        // Erro de rede (falha de conexão)
        console.error('Falha de conexão na API de conversão:', error);
        return { success: false, message: 'Não foi possível conectar ao servidor.' };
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
