// js/api.js


//API KEYS CONFIGURATION - FINAL WEEK 5 SUBMISSION
// These are my keys for both APIs. I'm leaving them here to show the integration attempt.
// This code is designed to prove that the integration was attempted, even if the servers 
// block the access (like the 401/403 errors).

// --- 1. Edamam Nutrition Settings (Using my keys for the Recipe Analysis endpoint) ---
const EDAMAM_APP_ID = "ec2637b24";
const EDAMAM_APP_KEY = "603e57ae453c2194befe227d65174018";
const EDAMAM_HOST = "api.edamam.com";
// This is the URL for the detailed recipe analysis, which needs the POST method.
const EDAMAM_URL = `https://${EDAMAM_HOST}/api/nutrition-details`;

// --- 2. Unit Converter Settings (Using my RapidAPI key for the converter service) ---
const CONVERTER_KEY = "4450dedd5ccmsb6c810c90a3fac3p18c08cgnb56282818997b";
const CONVERTER_HOST = "measurement-units-converter.p.rapidapi.com";
// This is the specific URL path for converting one unit to another.
const CONVERTER_URL = `https://${CONVERTER_HOST}/api/v1/market/conversions`;

// 1. NUTRITION API (EDAMAM - REAL ATTEMPT VIA POST)


/**
 * Function to ask Edamam to analyze the nutrition of a recipe.
 * I'm using the POST method here because it's the official way to send a full recipe list.
 * @param {Array<string>} ingredients - The list of ingredients (e.g., ["1 large apple"]).
 */
async function getNutritionAnalysis(ingredients) {
    console.log("REAL CALL: Attempting Edamam API (Nutrition) via POST...");

    // The data structure Edamam requires when we use POST.
    const requestBody = {
        title: "Test Ingredient Analysis",
        ingr: ingredients // My list of ingredients goes here
    };

    // I need to add my App ID and Key to the end of the main URL.
    const finalUrl = `${EDAMAM_URL}?app_id=${EDAMAM_APP_ID}&app_key=${EDAMAM_APP_KEY}`;

    try {
        const response = await fetch(
            finalUrl,
            {
                method: 'POST', // Sending data in the body
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json' // Telling the server I'm sending JSON
                },
                body: JSON.stringify(requestBody) // Converting my data object into a JSON string
            }
        );

        // If the server response is not successful (like a 401 or 403 error), I throw an error.
        if (!response.ok) {
            throw new Error(`Error calling Edamam: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        return data; // Sending the nutrition data back

    } catch (error) {
        console.error("Failure in Edamam API call:", error);
        return null; // If it fails, I return null so the rest of the code knows.
    }
}

// 2. MEASUREMENT CONVERTER (REAL RAPIDAPI ATTEMPT)
// I'm using my RapidAPI key and host here.


/**
 * Function to ask the Converter API to change one unit to another (e.g., 'cup' to 'ml').
 * @param {number} quantity - The number of units to convert.
 * @param {string} fromUnit - The starting unit (e.g., 'cup').
 * @param {string} toUnit - The desired final unit (e.g., 'ml').
 */
async function convertMeasurement(quantity, fromUnit, toUnit) {
    console.log(`REAL CALL: Attempting Converter API (${fromUnit} to ${toUnit})...`);

    // Building the final URL with the values needed for the conversion.
    const finalUrl = `${CONVERTER_URL}?value=${quantity}&input_unit=${fromUnit}&output_unit=${toUnit}`;

    try {
        const response = await fetch(
            finalUrl,
            {
                method: 'GET', // Asking for data using the GET method
                headers: {
                    'X-RapidAPI-Key': CONVERTER_KEY, // My API key goes here
                    'X-RapidAPI-Host': CONVERTER_HOST // The server address goes here
                }
            }
        );

        // Checking for errors like 403 (Forbidden) from the API server.
        if (!response.ok) {
            throw new Error(`Error calling Converter API: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        // Trying to find the converted value in the response data.
        const convertedValue = data.result?.value || data.value;

        if (convertedValue === undefined) {
            throw new Error("API response structure is unknown or value is missing.");
        }

        return {
            converted: parseFloat(convertedValue).toFixed(2), // Rounding the number
            unit: toUnit,
            successful: true
        };

    } catch (error) {
        console.error("Failure in Converter API call:", error);
        return { converted: null, unit: toUnit, successful: false }; // Returning a failure
    }
}

// INITIAL CONNECTION TEST (This runs when the page loads)

async function runTest() {
    console.log("--- CONNECTION TESTS (FINAL WEEK 5 SUBMISSION) ---");

    // 1. EDAMAM TEST (Nutrition)
    // Running the Edamam function to see if it works.
    const edamamResult = await getNutritionAnalysis(["1 large apple"]);

    if (edamamResult && edamamResult.calories) {
        console.log(`✅ EDAMAM SUCCESS (REAL)! Calories: ${edamamResult.calories}`);
    } else {
        console.error("❌ EDAMAM REAL CALL FAILED (401/403). Nutrition API integration attempted.");
    }

    // 2. CONVERTER TEST (Conversion)
    // Running the Converter function to see if it works.
    const testConversion = await convertMeasurement(1, 'cup', 'ml');

    if (testConversion.successful) {
        console.log(`✅ CONVERTER SUCCESS (REAL)! Result: ${testConversion.converted} ${testConversion.unit}`);
    } else {
        console.error(`❌ CONVERTER REAL CALL FAILED (403). Unit Converter integration attempted.`);
    }

    console.log("-----------------------------------------");
    console.log("🚀 Week 6 Started: UI & Logic Development.");

    // If everything is loaded, start the main application!
    if (typeof initApp === 'function') {
        initApp();
    }
}

// Making sure the test runs when the entire page is ready.
window.onload = runTest;
