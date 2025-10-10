/**
 * RECIPE DETAILS MODULE
 * Handles loading recipe data, rendering the detail page structure,
 * and initializing event listeners for buttons (Nutrition, Convert, Favorite, Servings).
 */

// Importa os dados de receitas (RECIPES), storage (Favoritos) e API (Nutrição/Conversão)
import RECIPES from './data.js';
import { isFavorite, toggleFavorite } from './storage.js';
import { getNutritionAnalysis, convertMeasurement } from './api.js';

// Variáveis globais para a receita e ID de usuário
let currentRecipe = null;
let originalServings = 1;
let currentServings = 1;
const currentUserId = 'user-001'; // ID de usuário simulado para testes

// --- UTILS E UI ---

/**
 * Formata as tags (Diet e Difficulty) em HTML estilizado.
 */
function renderTags(recipe) {
    let tagsHtml = '';

    // Tag de Dificuldade
    tagsHtml += `<span class="recipe-tag tag-${recipe.difficulty.toLowerCase()}">${recipe.difficulty}</span>`;

    // Tags Dietéticas
    if (recipe.diet && recipe.diet.length > 0) {
        tagsHtml += recipe.diet.map(tag =>
            `<span class="recipe-tag tag-${tag.toLowerCase().replace(/\s/g, '-')}" title="${tag}">${tag}</span>`
        ).join('');
    }
    return tagsHtml;
}

/**
 * Mostra a modal com conteúdo dinâmico.
 */
function showModal(title, content) {
    const modal = document.getElementById('api-modal');
    if (!modal) {
        console.error('Modal de API (ID: api-modal) não encontrado.');
        return;
    }

    // Garante que o modal está no DOM (do recipe.html)
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-content').innerHTML = content;
    modal.classList.remove('hidden');

    document.querySelector('.modal-close').onclick = () => { modal.classList.add('hidden'); };
    modal.onclick = (e) => {
        if (e.target === modal) modal.classList.add('hidden');
    };
}

// --- LÓGICA DE PORÇÕES (Semana 6) ---

/**
 * Atualiza a lista de ingredientes com base no novo número de porções.
 */
function updateIngredientsDisplay(newServings) {
    if (!currentRecipe) return;

    const scaleFactor = newServings / originalServings;
    const ingredientsListEl = document.getElementById('ingredients-list');

    // Regex para extrair a quantidade e a unidade
    const ingredientRegex = /^(\d+\s\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*([^\s,]+)\s*(.*)$/;

    const updatedIngredients = currentRecipe.ingredients.map(originalIng => {
        const match = originalIng.match(ingredientRegex);

        if (match) {
            // Função simples de parse de frações (já estava no js/recipe.js antes)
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

            // Formata o novo valor (arredonda para 2 casas decimais)
            return `${newValue.toFixed(2).replace(/\.00$/, '')} ${unit} ${name}`;
        }
        // Se não conseguir extrair, retorna a string original
        return originalIng;
    });

    // Renderiza a lista atualizada
    const ingredientsHtml = updatedIngredients.map(ing =>
        `<li class="border-b border-gray-200 py-1">${ing}</li>`
    ).join('');

    if (ingredientsListEl) ingredientsListEl.innerHTML = ingredientsHtml;

    // Atualiza a porção exibida
    const servingsEl = document.getElementById('servings');
    if (servingsEl) servingsEl.textContent = `${newServings} (Ajustado)`;
    currentServings = newServings;
}


// --- LÓGICA DE API (Semana 6) ---

/**
 * Lógica do botão "View Nutrition".
 */
async function handleNutritionClick() {
    if (!currentRecipe) return;

    showModal('Análise Nutricional', '<p class="text-center py-4 text-gray-600">Carregando dados nutricionais... ⏳</p>');

    const ingredientsList = currentRecipe.ingredients.map(ing => ing.trim());
    const result = await getNutritionAnalysis(currentRecipe.title, ingredientsList);

    if (result.success) {
        // Lógica de formatação de Nutrição (omisso para brevidade, mas deve estar aqui)
        const totalCalories = result.data.calories ? `${Math.round(result.data.calories)} kcal` : 'N/A';
        const content = `<p class="text-2xl font-extrabold text-indigo-600 text-center mb-4">${totalCalories}</p>
                         <p class="text-lg font-semibold text-center">Dados recebidos com sucesso da API!</p>`;
        showModal('Resultado da Análise Nutricional', content);
    } else {
        // Falha: exibir a mensagem de erro detalhada do proxy
        showModal('Análise Nutricional Indisponível', `<p class="text-red-600 font-semibold">${result.message}</p>`);
    }
}

/**
 * Lógica do botão "Convert Units".
 */
async function handleConvertClick() {
    if (!currentRecipe) return;

    // Apenas para demonstração: tenta converter o primeiro ingrediente
    const firstIngredient = currentRecipe.ingredients[0];

    // Regex simples para capturar valor e unidade
    const parts = firstIngredient.match(/^(\d+(?:\.\d+)?)\s*([^\s,]+)\s*(.*)$/);

    if (!parts) {
        showModal('Conversão de Unidades', `<p class="text-red-600">Não foi possível converter o ingrediente "${firstIngredient}". Formato inválido.</p>`);
        return;
    }

    const value = parseFloat(parts[1]);
    const fromUnit = parts[2];
    const ingredientName = parts[3] || "ingrediente";
    const toUnit = 'grams';

    showModal('Conversão de Unidades', `<p class="text-center py-4 text-gray-600">Tentando converter ${fromUnit} de ${ingredientName} para ${toUnit}... ⏳</p>`);

    const result = await convertMeasurement(value, fromUnit, toUnit, ingredientName);

    let content;
    if (result.success) {
        content = `<p class="text-center text-xl font-bold text-indigo-600">${value} ${fromUnit} de ${ingredientName}</p>
                   <p class="text-center text-lg font-medium py-3">equivale a</p>
                   <p class="text-center text-2xl font-bold text-green-600">${result.data.value.toFixed(2)} ${toUnit}.</p>`;
    } else {
        content = `<p class="text-red-600 font-semibold">Falha na API de Conversão. ${result.message}</p>`;
    }

    showModal('Resultado da Conversão', content);
}


// --- LÓGICA DE FAVORITOS E LISTENERS ---

/**
 * Atualiza o botão de Favoritos (cor e texto).
 */
function updateFavoriteButton(isFav) {
    const btn = document.getElementById('favorite-btn');
    if (btn) {
        btn.textContent = isFav ? '❤️ Remova dos Favoritos' : '🤍 Adicionar aos Favoritos';
        btn.classList.toggle('bg-red-500', isFav);
        btn.classList.toggle('hover:bg-red-600', isFav);
        btn.classList.toggle('bg-gray-300', !isFav);
        btn.classList.toggle('hover:bg-gray-400', !isFav);
    }
}

/**
 * Lógica do botão de Favoritos.
 */
function handleFavoriteClick() {
    if (!currentRecipe) return;
    const isCurrentlyFav = isFavorite(currentRecipe.id, currentUserId);
    toggleFavorite(currentRecipe.id, currentUserId);
    updateFavoriteButton(!isCurrentlyFav);
}

/**
 * Anexa os Event Listeners aos botões APÓS a renderização do HTML.
 * CHAVE DA CORREÇÃO: Isso só roda após o DOM estar pronto.
 */
function attachButtonListeners(recipe) {
    if (!recipe) return;

    const favBtn = document.getElementById('favorite-btn');
    const nutrBtn = document.getElementById('nutrition-btn');
    const convBtn = document.getElementById('convert-btn');

    // LIGA OS BOTÕES DE AÇÃO: Nutrição e Conversão
    if (nutrBtn) nutrBtn.addEventListener('click', handleNutritionClick);
    if (convBtn) convBtn.addEventListener('click', handleConvertClick);

    // LIGA O BOTÃO DE FAVORITOS
    if (favBtn) {
        favBtn.addEventListener('click', handleFavoriteClick);
        updateFavoriteButton(isFavorite(recipe.id, currentUserId));
    }
}

/**
 * Renderiza o conteúdo principal da receita.
 */
function renderRecipeDetails(recipe) {
    if (!recipe) {
        document.getElementById('recipe-title').textContent = 'Receita não encontrada.';
        return;
    }

    currentRecipe = recipe;
    originalServings = recipe.servings;
    currentServings = originalServings;

    // --- RENDERIZAÇÃO DA IMAGEM ---
    const heroImage = document.getElementById('recipe-hero-image');
    if (heroImage) {
        // CORREÇÃO: Define a imagem como background-image (pois é uma DIV)
        heroImage.style.backgroundImage = `url('${recipe.image}')`;
    }

    // Renderiza a meta-informação (tempo, porções, dificuldade)
    document.getElementById('recipe-title').textContent = recipe.title;
    document.getElementById('recipe-description').textContent = recipe.description;
    document.getElementById('prep-time').textContent = `${recipe.prepTimeMinutes} min`;
    document.getElementById('servings').textContent = recipe.servings;
    document.getElementById('difficulty').innerHTML = renderTags(recipe);

    // Renderiza a lista de ingredientes e passos
    updateIngredientsDisplay(currentServings); // Usa a função para iniciar a lista

    const stepsHtml = recipe.steps.map((step, index) =>
        `<li class="py-2"><span class="font-bold text-indigo-600">${index + 1}.</span> ${step}</li>`
    ).join('');
    document.getElementById('steps-list').innerHTML = stepsHtml;

    // 1. ANEXA OS LISTENERS
    attachButtonListeners(recipe);

    // 2. ATIVA O AJUSTE DE PORÇÕES
    // Você pode adicionar um input de porções no recipe.html e ligar um listener aqui
}

/**
 * Ponto de entrada da página de detalhes da receita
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

// Inicia a aplicação após o carregamento do DOM
document.addEventListener('DOMContentLoaded', initRecipePage);
