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

    // Debug log
    console.log('showModal: title=', title);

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
    // Ensure modal is visible (some CSS may use !important)
    modal.classList.remove('hidden');
    try { modal.style.display = 'flex'; } catch (e) { /* ignore */ }
    modal.setAttribute('aria-hidden', 'false');
    console.log('showModal: modal classList=', modal.classList.toString());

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

    // Regex to extract quantity and unit
    const ingredientRegex = /^(\d+\s\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*([^\s,]+)\s*(.*)$/;

    const updatedIngredients = currentRecipe.ingredients.map(originalIng => {
        const match = originalIng.match(ingredientRegex);

        if (match) {
            // Simple fraction parser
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

            // Round to 2 decimals and remove trailing zeros
            return `${newValue.toFixed(2).replace(/\.00$/, '')} ${unit} ${name}`;
        }
        return originalIng;
    });

    // Render updated ingredient list (use simple markup; CSS will style it)
    const ingredientsHtml = updatedIngredients.map(ing => `<li>${ing}</li>`).join('');
    if (ingredientsListEl) ingredientsListEl.innerHTML = ingredientsHtml;

    // Update servings display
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

    // Debug: log the full result we received from the API wrapper
    console.log('Nutrition API result:', result);

    if (result.success) {
        let content;
        try {
            content = formatNutritionData(result.data, result.data);
        } catch (err) {
            console.error('Error formatting nutrition data:', err);
            content = `<p class="text-red-600">Falha ao formatar dados nutricionais. Mostrando JSON bruto abaixo.</p><pre style="white-space:pre-wrap; max-height:400px; overflow:auto; background:#f6f6f6; padding:8px; border-radius:6px;">${JSON.stringify(result.data, null, 2)}</pre>`;
        }

        if (!content || typeof content !== 'string' || content.trim() === '') {
            content = `<p class="text-red-600">Não houve conteúdo formatado. Veja o JSON bruto:</p><pre style="white-space:pre-wrap; max-height:400px; overflow:auto; background:#f6f6f6; padding:8px; border-radius:6px;">${JSON.stringify(result.data, null, 2)}</pre>`;
        }

        showModal('Nutrition Analysis Result', content);
    } else {
        showModal('Nutrition Analysis Unavailable', `<p class="text-red-600 font-semibold">${result.message}</p>`);
    }
}


/**
 * Formata os dados retornados pela API de nutrição (Edamam) em HTML legível.
 * Mostra calorias totais, nutrientes principais e valores por porção (se possível).
 */
function formatNutritionData(data, rawData) {
    if (!data) {
        return '<p class="text-red-600 font-semibold">Dados nutricionais não encontrados pela API para esta lista de ingredientes.</p>';
    }

    const totalCalories = data.calories ? `${Math.round(data.calories)} kcal` : 'N/A';
    const totalWeight = data.totalWeight ? `${Math.round(data.totalWeight)} g` : 'N/A';
    const nutrients = data.totalNutrients || {};
    const totalDaily = data.totalDaily || {};
    const dietLabels = Array.isArray(data.dietLabels) ? data.dietLabels : [];
    const healthLabels = Array.isArray(data.healthLabels) ? data.healthLabels : [];
    const cautions = Array.isArray(data.cautions) ? data.cautions : [];

    // Tenta inferir porções (yield da Edamam ou do objeto recipe)
    const servings = (currentRecipe && currentRecipe.servings) || data.yield || 1;

    // Ordem preferida para destacar nutrientes importantes
    const preferredOrder = ['ENERC_KCAL', 'PROCNT', 'FAT', 'CHOCDF', 'FIBTG', 'SUGAR', 'NA', 'CA', 'FE', 'K', 'VITC'];

    // Converte objeto em array e ordena por relevância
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

    // Per-ingredient breakdown (pesos e nutrientes principais)
    const ingredientsHtml = (data.ingredients || []).map((ing, i) => {
        const parsedList = Array.isArray(ing.parsed) ? ing.parsed : [];
        const parsedHtml = parsedList.map(p => {
            const qty = p.quantity !== undefined ? p.quantity : '';
            const measure = p.measure || '';
            const food = p.food || '';
            const weight = p.weight ? `${Math.round(p.weight)} g` : '—';

            // pick a few nutrients from parsed nutrients if present
            const pn = p.nutrients || {};
            const e = pn.ENERC_KCAL ? `${Math.round(pn.ENERC_KCAL.quantity)} kcal` : '—';
            const pr = pn.PROCNT ? `${Math.round(pn.PROCNT.quantity)} g` : '—';
            const f = pn.FAT ? `${Math.round(pn.FAT.quantity)} g` : '—';
            const c = pn.CHOCDF ? `${Math.round(pn.CHOCDF.quantity)} g` : '—';

            return `<div class="parsed-entry" style="margin-bottom:6px;padding:6px;background:#fafafa;border-radius:6px;">` +
                `<div><strong>${qty} ${measure}</strong> — <em>${food}</em></div>` +
                `<div style="font-size:0.9rem;color:#555;">Peso: ${weight} • Energia: ${e} • Proteína: ${pr} • Carboidratos: ${c} • Gordura: ${f}</div>` +
                `</div>`;
        }).join('');

        return `<li style="margin-bottom:12px;">
                    <div style="font-weight:700;">${ing.text || 'Ingrediente ' + (i + 1)}</div>
                    <div style="margin-top:6px;">${parsedHtml || '<span style="color:#666;">Sem parsed data</span>'}</div>
                </li>`;
    }).join('');

    // Total Daily entries
    const totalDailyEntries = Object.keys(totalDaily).map(k => ({ key: k, ...totalDaily[k] }));
    const totalDailyHtml = totalDailyEntries.map(d => `<li style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed #eee;"><span>${d.label}</span><strong>${Math.round(d.quantity)} ${d.unit}</strong></li>`).join('');

    return `
        <div class="nutrition-modal">
            <h3 class="text-lg font-bold mb-3 text-center">Resumo Nutricional</h3>
            <p class="text-2xl font-extrabold text-indigo-600 text-center mb-2">${totalCalories}</p>
            <p class="text-sm text-center text-gray-600 mb-2">Peso total: ${totalWeight} • Porções: ${servings}</p>

            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:10px;margin-bottom:8px;justify-content:center;">
                ${dietLabels.length ? `<span style="background:#eef6ff;padding:6px 10px;border-radius:6px;font-weight:600;">Diet: ${dietLabels.join(', ')}</span>` : ''}
                ${healthLabels.length ? `<span style="background:#f0fff4;padding:6px 10px;border-radius:6px;font-weight:600;">Health: ${healthLabels.join(', ')}</span>` : ''}
                ${cautions.length ? `<span style="background:#fff6f6;padding:6px 10px;border-radius:6px;font-weight:600;color:#a00;">Cautions: ${cautions.join(', ')}</span>` : ''}
            </div>

            <div class="nutrition-table-wrapper" style="margin-top:12px;">
                <table class="nutrition-table" style="width:100%; border-collapse:collapse;">
                    <thead>
                        <tr>
                            <th style="text-align:left; padding:6px 8px; border-bottom:1px solid #eee;">Nutriente</th>
                            <th style="text-align:right; padding:6px 8px; border-bottom:1px solid #eee;">Total</th>
                            <th style="text-align:right; padding:6px 8px; border-bottom:1px solid #eee;">Por porção</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>
            <h4 style="margin-top:18px; margin-bottom:8px; font-weight:700;">Detalhe por ingrediente</h4>
            <ul style="list-style:none; padding:0; margin:0; max-height:260px; overflow:auto;">
                ${ingredientsHtml}
            </ul>

            ${totalDailyEntries.length ? `<h4 style="margin-top:14px; margin-bottom:8px; font-weight:700;">Total Daily (por receita)</h4><ul style="list-style:none;padding:0;margin:0 0 8px 0;max-height:140px;overflow:auto;">${totalDailyHtml}</ul>` : ''}
            ${rawData ? `<details style="margin-top:12px;"><summary style="cursor:pointer; font-weight:600;">Ver JSON bruto da API</summary><pre style="white-space:pre-wrap; max-height:320px; overflow:auto; background:#f6f6f6; padding:8px; border-radius:6px;">${JSON.stringify(rawData, null, 2)}</pre></details>` : ''}
        </div>
    `;
}



/* "Convert Units" button logic. */
async function handleConvertClick() {
    if (!currentRecipe || !currentRecipe.ingredients) return;

    // 1. Mostrar o estado de carregamento inicial
    showModal('Unit Conversion', '<p class="text-center py-4 text-gray-600">Converting all ingredients to grams... ⏳</p>');

    // 2. Preparar as chamadas à API para cada ingrediente
    // Usaremos Promise.all para executar todas as conversões em paralelo
    const conversionPromises = currentRecipe.ingredients
        .map(ingredientString => {
            // Regex melhorado para lidar com números, frações (1/2), e números mistos (1 1/2)
            const parts = ingredientString.match(/^(\d+\s+\d\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*([a-zA-Z]+(?:\(s\))?)\s*(.*)$/);

            if (!parts) {
                // Se o ingrediente não tiver um formato numérico claro (ex: "1 pinch of salt" ou um comentário)
                return {
                    original: ingredientString,
                    error: true,
                    message: 'Formato não reconhecido'
                };
            }

            // A API da Spoonacular lida bem com a conversão de "1 and 1/2" para 1.5, então enviamos a string
            const value = parts[1].trim(); // ex: "1", "1/2", "1 1/2"
            const fromUnit = parts[2].trim();
            const ingredientName = parts[3].replace(/^\s*of\s*/, '').trim() || fromUnit; // Remove "of" no início
            const toUnit = 'grams';

            // Retorna a PROMESSA da chamada da API
            return convertMeasurement(value, fromUnit, toUnit, ingredientName)
                .then(result => ({
                    original: ingredientString,
                    ...result // Adiciona { success, data, message }
                }));
        })
        .map(p => Promise.resolve(p)); // Garante que até os erros sejam tratados como promessas resolvidas

    // 3. Executar todas as promessas e aguardar os resultados
    const results = await Promise.all(conversionPromises);

    // 4. Formatar o HTML com a lista de resultados
    const resultsHtml = results.map(result => {
        // Caso A: O ingrediente não pôde ser parseado (ex: "a pinch of salt")
        if (result.error) {
            return `<li>${result.original} <span class="conversion-error">- ${result.message}</span></li>`;
        }

        // Caso B: A API retornou um erro para este ingrediente
        if (!result.success) {
            return `<li>${result.original} <span class="conversion-error">- Falha na conversão</span></li>`;
        }

        // Caso C: Sucesso! Mostra o resultado da conversão
        const { targetAmount, targetUnit, answer } = result.data;
        return `
            <li class="conversion-item">
                <span class="original-ingredient">${result.original}</span>
                <span class="equals-arrow">→</span>
                <span class="converted-ingredient">${targetAmount.toFixed(1)} ${targetUnit}</span>
            </li>`;
    }).join('');

    // Adiciona um pouco de CSS para a lista ficar bonita
    const finalContent = `
        <style>
            .conversion-list { list-style: none; padding: 0; }
            .conversion-item { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #eee; }
            .original-ingredient { flex-basis: 50%; }
            .equals-arrow { color: #888; }
            .converted-ingredient { font-weight: bold; color: #28a745; }
            .conversion-error { color: #dc3545; font-style: italic; }
        </style>
        <ul class="conversion-list">
            ${resultsHtml}
        </ul>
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
        // Update accessible state and simple label; styling handled via CSS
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
 * Key fix: Runs only after DOM is ready.
 */
function attachButtonListeners(recipe) {
    if (!recipe) return;

    const favBtn = document.getElementById('favorite-btn');
    const nutrBtn = document.getElementById('nutrition-btn');
    const convBtn = document.getElementById('convert-btn');


    // Connect action buttons: Nutrition & Conversion
    if (nutrBtn) nutrBtn.addEventListener('click', handleNutritionClick);
    if (convBtn) convBtn.addEventListener('click', handleConvertClick);

    // Connect Favorites button
    if (favBtn) {
        favBtn.addEventListener('click', handleFavoriteClick);
        updateFavoriteButton(isFavorite(recipe.id, currentUserId));
    }

    // Note: servings input removed from UI — ingredient quantities remain as in recipe data.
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

    // --- IMAGE RENDER ---
    const heroImage = document.getElementById('recipe-hero-image');
    if (heroImage) {
        // Use background-image (since it's a DIV)
        // Primary approach: set background-image for the hero container
        heroImage.style.backgroundImage = `url('${recipe.image}')`;

        // Fallback: inject an <img> element so browsers that block background images can still show it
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

    // Render meta information (time, servings, difficulty)
    document.getElementById('recipe-title').textContent = recipe.title;
    document.getElementById('recipe-description').textContent = recipe.description;
    document.getElementById('prep-time').textContent = `${recipe.prepTimeMinutes} min`;
    document.getElementById('servings').textContent = recipe.servings;
    document.getElementById('difficulty').innerHTML = renderTags(recipe);

    // Render ingredients and steps
    updateIngredientsDisplay(currentServings); // Initialize ingredient list

    const stepsHtml = recipe.steps.map((step, index) =>
        `<li class="py-2"><span class="font-bold text-indigo-600">${index + 1}.</span> ${step}</li>`
    ).join('');
    document.getElementById('steps-list').innerHTML = stepsHtml;

    // 1. Attach Listeners
    attachButtonListeners(recipe);

    // 2. Ensure servings input shows the correct initial value if present
    const servingsInput = document.getElementById('servings-input');
    if (servingsInput) servingsInput.value = currentServings;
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
