/**
 * RECIPE DETAILS MODULE
 * Handles loading recipe data, rendering the recipe detail page,
 * and initializing event listeners for Nutrition, Convert, Favorite, and Servings buttons.
 */

// Imports recipe data, local storage (Favorites), and API modules (Nutrition / Conversion)
import RECIPES from './data.js';
import { isFavorite, toggleFavorite } from './storage.js';
import { getNutritionAnalysis, convertMeasurement } from './api.js';

// Global variables for recipe and user ID
let currentRecipe = null;
let originalServings = 1;
let currentServings = 1;
const currentUserId = 'user-001'; // Simulated user ID for testing

// --- UTILS & UI ---

/**
 * Formats the tags (Diet and Difficulty) into styled HTML.
 */
function renderTags(recipe) {
    let tagsHtml = '';

    // Difficulty Tag
    tagsHtml += `<span class="recipe-tag tag-${recipe.difficulty.toLowerCase()}">${recipe.difficulty}</span>`;

    // Dietary Tags
    if (recipe.diet && recipe.diet.length > 0) {
        tagsHtml += recipe.diet.map(tag =>
            `<span class="recipe-tag tag-${tag.toLowerCase().replace(/\s/g, '-')}" title="${tag}">${tag}</span>`
        ).join('');
    }
    return tagsHtml;
}

/**
 * Displays a modal with dynamic content.
 */
function showModal(title, content) {
    const modal = document.getElementById('api-modal');
    let targetModal = modal;
    if (!targetModal) {
        console.warn('API modal (ID: api-modal) not found. Creating fallback modal.');
        // Create a minimal fallback modal so users always see API output
        targetModal = document.createElement('div');
        targetModal.id = 'api-modal-fallback';
        targetModal.className = 'modal';
        targetModal.style.zIndex = 9999;
        targetModal.innerHTML = `
            <div class="modal-content">
                <button class="modal-close">&times;</button>
                <h2 id="modal-title">${title}</h2>
                <div id="modal-content">${content}</div>
            </div>`;
        document.body.appendChild(targetModal);
        // wire the close button
        const cb = targetModal.querySelector('.modal-close');
        if (cb) cb.onclick = () => { targetModal.remove(); };
        return; // we've already shown fallback content
    }

    // Ensure modal is in the DOM (from recipe.html)
    const titleEl = document.getElementById('modal-title');
    const contentEl = document.getElementById('modal-content');
    if (!titleEl || !contentEl) {
        console.warn('Modal elements not found (modal-title/modal-content) — using fallback injection.');
        // If the expected content slots are missing, replace innerHTML of the modal container
        try {
            targetModal.innerHTML = `<div class="modal-content"><button class="modal-close">&times;</button><h2 id="modal-title">${title}</h2><div id="modal-content">${content}</div></div>`;
        } catch (e) {
            console.error('Failed to inject into modal:', e);
            return;
        }
    }

    titleEl.textContent = title;
    contentEl.innerHTML = content;
    modal.classList.remove('hidden');
    try { modal.style.display = 'flex'; } catch (e) { /* ignore */ }
    modal.setAttribute('aria-hidden', 'false');

    const closeBtn = document.querySelector('.modal-close');
    if (closeBtn) closeBtn.onclick = () => { modal.classList.add('hidden'); };
    modal.onclick = (e) => {
        if (e.target === modal) modal.classList.add('hidden');
    };
}

// --- SERVINGS LOGIC ---

/**
 * Updates the ingredient list based on the new number of servings.
 */
function updateIngredientsDisplay(newServings) {
    if (!currentRecipe) return;

    const scaleFactor = newServings / originalServings;
    const ingredientsListEl = document.getElementById('ingredients-list');

    const ingredientRegex = /^(\d+\s\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*([^\s,]+)\s*(.*)$/;

    const updatedIngredients = currentRecipe.ingredients.map(originalIng => {
        const match = originalIng.match(ingredientRegex);

        if (match) {
            function parseQuantity(q) {
                q = q.trim();
                if (/^\d+\s\d+\/\d+$/.test(q)) {
                    const [whole, frac] = q.split(' ');
                    const [num, den] = frac.split('/').map(Number);
                    return Number(whole) + (num / den);
                }
                if (/^\d+\/\d+$/.test(q)) {
                    const [num, den] = q.split('/').map(Number);
                    return num / den;
                }
                return parseFloat(q);
            }

            const originalValue = parseQuantity(match[1]);
            const unit = match[2];
            const name = match[3];
            const newValue = originalValue * scaleFactor;
            return `${newValue.toFixed(2).replace(/\.00$/, '')} ${unit} ${name}`;
        }
        return originalIng;
    });

    const ingredientsHtml = updatedIngredients.map(ing => `<li>${ing}</li>`).join('');
    if (ingredientsListEl) ingredientsListEl.innerHTML = ingredientsHtml;

    const servingsEl = document.getElementById('servings');
    if (servingsEl) servingsEl.textContent = `${newServings} (Adjusted)`;
    currentServings = newServings;
}

// --- API LOGIC ---

/**
 * "View Nutrition" button logic.
 */
async function handleNutritionClick() {
    if (!currentRecipe) return;

    showModal('Nutrition Analysis', '<p class="text-center py-4 text-gray-600">Loading nutritional data... ⏳</p>');

    const ingredientsList = currentRecipe.ingredients.map(ing => ing.trim());
    const result = await getNutritionAnalysis(currentRecipe.title, ingredientsList);

    if (result.success) {
        let content;
        try {
            content = formatNutritionData(result.data, result.data);
        } catch (err) {
            console.error('Error formatting nutrition data:', err);
            content = `<p class="text-red-600">Failed to format nutrition data. Showing raw JSON below.</p><pre style="white-space:pre-wrap; max-height:400px; overflow:auto; background:#f6f6f6; padding:8px; border-radius:6px;">${JSON.stringify(result.data, null, 2)}</pre>`;
        }
        showModal('Nutrition Analysis Result', content);
    } else {
        showModal('Nutrition Analysis Unavailable', `<p class="text-red-600 font-semibold">${result.message}</p>`);
    }
}


/**
 * Formats the data returned by the nutrition API (Edamam) into readable HTML.
 */
function formatNutritionData(data, rawData) {
    if (!data) {
        return '<p class="text-red-600 font-semibold">Nutrition data not found by the API for this list of ingredients.</p>';
    }

    const totalCalories = data.calories ? `${Math.round(data.calories)} kcal` : 'N/A';
    const totalWeight = data.totalWeight ? `${Math.round(data.totalWeight)} g` : 'N/A';
    const nutrients = data.totalNutrients || {};
    const servings = (currentRecipe && currentRecipe.servings) || data.yield || 1;
    const preferredOrder = ['ENERC_KCAL', 'PROCNT', 'FAT', 'CHOCDF', 'FIBTG', 'SUGAR', 'NA', 'CA', 'FE', 'K', 'VITC'];

    const nutrientEntries = Object.keys(nutrients).map(key => ({ key, ...nutrients[key] }));
    nutrientEntries.sort((a, b) => {
        const ia = preferredOrder.indexOf(a.key);
        const ib = preferredOrder.indexOf(b.key);
        if (ia === -1 && ib === -1) return (a.label || '').localeCompare(b.label || '');
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
    });

    const rowsHtml = nutrientEntries.map(n => {
        const total = n.quantity !== undefined ? `${Math.round(n.quantity)} ${n.unit}` : 'N/A';
        const per = (servings && n.quantity !== undefined) ? `${Math.round(n.quantity / servings)} ${n.unit}` : 'N/A';
        return `<tr>
                    <td class="nutrition-key">${n.label || n.key}</td>
                    <td class="nutrition-value text-right">${total}</td>
                    <td class="nutrition-value text-right">${per}</td>
                </tr>`;
    }).join('');

    const ingredientsHtml = (data.ingredients || []).map((ing, i) => {
        const parsedHtml = (ing.parsed || []).map(p => {
            const weight = p.weight ? `${Math.round(p.weight)} g` : '—';
            const pn = p.nutrients || {};
            const e = pn.ENERC_KCAL ? `${Math.round(pn.ENERC_KCAL.quantity)} kcal` : '—';
            return `<div class="parsed-entry" style="margin-bottom:6px;padding:6px;background:#fafafa;border-radius:6px;">
                        <div><strong>${p.quantity || ''} ${p.measure || ''}</strong> — <em>${p.food || ''}</em></div>
                        <div style="font-size:0.9rem;color:#555;">Weight: ${weight} • Energy: ${e}</div>
                    </div>`;
        }).join('');
        return `<li style="margin-bottom:12px;">
                    <div style="font-weight:700;">${ing.text || 'Ingredient ' + (i + 1)}</div>
                    <div style="margin-top:6px;">${parsedHtml || '<span style="color:#666;">No parsed data</span>'}</div>
                </li>`;
    }).join('');

    return `
        <div class="nutrition-modal">
            <h3 class="text-lg font-bold mb-3 text-center">Nutrition Summary</h3>
            <p class="text-2xl font-extrabold text-indigo-600 text-center mb-2">${totalCalories}</p>
            <p class="text-sm text-center text-gray-600 mb-2">Total weight: ${totalWeight} • Servings: ${servings}</p>
            <div class="nutrition-table-wrapper" style="margin-top:12px;">
                <table class="nutrition-table" style="width:100%; border-collapse:collapse;">
                    <thead>
                        <tr>
                            <th style="text-align:left; padding:6px 8px; border-bottom:1px solid #eee;">Nutrient</th>
                            <th style="text-align:right; padding:6px 8px; border-bottom:1px solid #eee;">Total</th>
                            <th style="text-align:right; padding:6px 8px; border-bottom:1px solid #eee;">Per serving</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            </div>
            <h4 style="margin-top:18px; margin-bottom:8px; font-weight:700;">Per-Ingredient Breakdown</h4>
            <ul style="list-style:none; padding:0; margin:0; max-height:260px; overflow:auto;">${ingredientsHtml}</ul>
            ${rawData ? `<details style="margin-top:12px;"><summary style="cursor:pointer; font-weight:600;">View raw API JSON</summary><pre style="white-space:pre-wrap; max-height:320px; overflow:auto; background:#f6f6f6; padding:8px; border-radius:6px;">${JSON.stringify(rawData, null, 2)}</pre></details>` : ''}
        </div>
    `;
}

/**
 * "Convert Units" button logic.
 * Tries to convert ALL ingredients in the recipe to 'grams'.
 */
async function handleConvertClick() {
    if (!currentRecipe || !currentRecipe.ingredients) return;

    showModal('Unit Conversion', '<p class="text-center py-4 text-gray-600">Converting all ingredients to grams... ⏳</p>');

    const conversionPromises = currentRecipe.ingredients
        .map(ingredientString => {
            const parts = ingredientString.match(/^(\d+\s+\d\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*([a-zA-Z]+(?:\(s\))?)\s*(.*)$/);

            if (!parts) {
                return {
                    original: ingredientString,
                    error: true,
                    message: 'Unrecognized format'
                };
            }

            const value = parts[1].trim();
            const fromUnit = parts[2].trim();
            const ingredientName = parts[3].replace(/^\s*of\s*/, '').trim() || fromUnit;
            const toUnit = 'grams';

            return convertMeasurement(value, fromUnit, toUnit, ingredientName)
                .then(result => ({
                    original: ingredientString,
                    ...result
                }));
        })
        .map(p => Promise.resolve(p));

    const results = await Promise.all(conversionPromises);

    const resultsHtml = results.map(result => {
        if (result.error) {
            return `<li>${result.original} <span class="conversion-error">- ${result.message}</span></li>`;
        }
        if (!result.success) {
            return `<li>${result.original} <span class="conversion-error">- Conversion failed</span></li>`;
        }
        const { targetAmount, targetUnit } = result.data;
        return `
            <li class="conversion-item">
                <span class="original-ingredient">${result.original}</span>
                <span class="equals-arrow">→</span>
                <span class="converted-ingredient">${targetAmount.toFixed(1)} ${targetUnit}</span>
            </li>`;
    }).join('');

    const finalContent = `
        <style>
            .conversion-list { list-style: none; padding: 0; }
            .conversion-item { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #eee; }
            .original-ingredient { flex-basis: 50%; }
            .equals-arrow { color: #888; }
            .converted-ingredient { font-weight: bold; color: #28a745; }
            .conversion-error { color: #dc3545; font-style: italic; }
        </style>
        <ul class="conversion-list">${resultsHtml}</ul>
        <details style="margin-top:20px;">
            <summary style="cursor:pointer; font-weight:600;">View raw API results</summary>
            <pre style="white-space:pre-wrap; max-height:200px; overflow:auto; background:#f6f6f6; padding:8px; border-radius:6px;">${JSON.stringify(results, null, 2)}</pre>
        </details>
    `;

    showModal('Conversion Results (to grams)', finalContent);
}

// --- FAVORITES LOGIC & LISTENERS ---

/**
 * Updates the Favorite button (color and text).
 */
function updateFavoriteButton(isFav) {
    const btn = document.getElementById('favorite-btn');
    if (btn) {
        btn.textContent = isFav ? '❤️ Remove from Favorites' : '🤍 Add to Favorites';
        btn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
    }
}

/**
 * Favorite button logic.
 */
function handleFavoriteClick() {
    if (!currentRecipe) return;
    const isCurrentlyFav = isFavorite(currentRecipe.id, currentUserId);
    toggleFavorite(currentRecipe.id, currentUserId);
    updateFavoriteButton(!isCurrentlyFav);
}

/**
 * Attaches event listeners AFTER the HTML has been rendered.
 */
function attachButtonListeners(recipe) {
    if (!recipe) return;

    const favBtn = document.getElementById('favorite-btn');
    const nutrBtn = document.getElementById('nutrition-btn');
    const convBtn = document.getElementById('convert-btn');

    if (nutrBtn) nutrBtn.addEventListener('click', handleNutritionClick);
    if (convBtn) convBtn.addEventListener('click', handleConvertClick);

    if (favBtn) {
        favBtn.addEventListener('click', handleFavoriteClick);
        updateFavoriteButton(isFavorite(recipe.id, currentUserId));
    }
}

/**
 * Renders the main recipe content.
 */
function renderRecipeDetails(recipe) {
    if (!recipe) {
        document.getElementById('recipe-title').textContent = 'Recipe not found.';
        return;
    }

    currentRecipe = recipe;
    originalServings = recipe.servings || 1;
    currentServings = originalServings;

    const heroImage = document.getElementById('recipe-hero-image');
    if (heroImage) {
        heroImage.style.backgroundImage = `url('${recipe.image}')`;
        let img = heroImage.querySelector('.recipe-hero-img');
        if (!img) {
            img = document.createElement('img');
            img.className = 'recipe-hero-img';
            heroImage.prepend(img);
        }
        img.src = recipe.image;
        img.alt = recipe.title;
        img.onerror = () => { img.src = 'https://placehold.co/1200x420/EAEAEA/555?text=No+Image'; };
    }

    document.getElementById('recipe-title').textContent = recipe.title;
    document.getElementById('recipe-description').textContent = recipe.description;
    document.getElementById('prep-time').textContent = `${recipe.prepTimeMinutes} min`;
    document.getElementById('servings').textContent = recipe.servings;
    document.getElementById('difficulty').innerHTML = renderTags(recipe);

    updateIngredientsDisplay(currentServings);

    const stepsHtml = recipe.steps.map((step, index) =>
        `<li class="py-2"><span class="font-bold text-indigo-600">${index + 1}.</span> ${step}</li>`
    ).join('');
    document.getElementById('steps-list').innerHTML = stepsHtml;

    attachButtonListeners(recipe);
}

/**
 * Entry point for the recipe details page.
 */
function initRecipePage() {
    const urlParams = new URLSearchParams(window.location.search);
    const recipeId = urlParams.get('id');

    if (recipeId) {
        const recipe = RECIPES.find(r => r.id === recipeId);
        renderRecipeDetails(recipe);
    } else {
        renderRecipeDetails(null);
    }
}

// Start app after DOM load
document.addEventListener('DOMContentLoaded', initRecipePage);