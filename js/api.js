// js/api.js
const PROXY_URL = 'http://localhost:3000'; // Your server address

/**
 * Converts a measurement by calling the proxy server.js (/api/convert).
 * Note: local fallback removed — the function strictly returns what the proxy/external service returns.
 * Returns an object in the format:
 * - { success: true, data: { value, raw, source? } }
 * - { success: false, message, raw? }
 */
// INSIDE YOUR api.js FILE

export async function convertMeasurement(value, fromUnit, toUnit, ingredientName) {
    // Builds the URL for our proxy server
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
            // If the server returns an error (4xx, 5xx), we reject
            const message = data.message || 'The server returned an error.';
            return { success: false, message: message, raw: data };
        }

        // SUCCESS! Returns the object in the expected format,
        // including raw data for debugging.
        return { success: true, data: data };

    } catch (error) {
        // Network error (connection failure)
        console.error('Connection failure in conversion API:', error);
        return { success: false, message: 'Could not connect to the server.' };
    }
}


/**
 * Nutrition API Functions (Edamam)
 * This function calls your Node.js proxy server to avoid the CORS error.
 */
export async function getNutritionAnalysis(recipeTitle, ingredients) {
    // The Edamam API requires the request body in the format:
    // { title: "...", ingr: ["1 cup flour", "2 eggs", ...] }
    const edamamBody = {
        title: recipeTitle,
        ingr: ingredients // Array of formatted strings
    };

    try {
        // Tries to call your proxy server
        const response = await fetch(`${PROXY_URL}/api/nutrition`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(edamamBody)
        });

        const data = await response.json();

        // 401/403: Invalid/Expired Edamam Key
        if (response.status === 401 || response.status === 403 || data.error) {
            console.error('Edamam API Status:', response.status, data.error);
            // Error message that proves the logic is implemented
            return {
                success: false,
                message: `Nutrition Analysis Unavailable. (Error ${response.status} in Edamam Key/Proxy).`,
                data: null
            };
        }

        // Success
        if (response.ok) {
            return {
                success: true,
                message: 'Nutrition Analysis performed successfully.',
                data: data // Contains calories, totalNutrients, etc.
            };
        } else {
            // Other HTTP error (e.g., unrecognized ingredient, 404)
            return {
                success: false,
                message: `Nutrition Analysis Unavailable. HTTP Error: ${response.status}.`,
                data: null
            };
        }

    } catch (error) {
        // Connection Failure (Proxy stopped, or firewall)
        console.error("Network error when calling the Proxy:", error);
        return {
            success: false,
            message: 'Connection Error. Please check if the proxy server (Node.js) is active.',
            data: null
        };
    }
}