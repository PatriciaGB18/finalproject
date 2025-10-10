/**
 * UI MODULE (User Interface Logic)
 * Handles rendering the list of recipes, search, and filter functionality.
 * Renders the recipe cards on the index.html page.
 */

// Importa a lista de receitas, a lógica de favoritos e a navegação
import RECIPES from './data.js'; // Lista de Receitas
import { isFavorite } from './storage.js'; // Assumindo que storage.js lida com favoritos
import { getNutritionAnalysis, convertMeasurement } from './api.js'; // Importa as funções do proxy

// Variável para armazenar o estado atual de todas as receitas (para busca/filtro)
let filteredRecipes = RECIPES;

// ID de usuário simulado para testes de favoritos
const currentUserId = 'user-001';

// Renderiza as tags coloridas de dificuldade e dieta no card
function renderTags(recipe) {
    let tagsHtml = '';

    // Tag de Dificuldade
    tagsHtml += `<span class="recipe-tag tag-${recipe.difficulty}">${recipe.difficulty}</span>`;

    // Tags Dietéticas (Vegetarian, Gluten-Free, etc.)
    if (recipe.diet && recipe.diet.length > 0) {
        tagsHtml += recipe.diet.map(tag =>
            `<span class="recipe-tag tag-${tag.replace(/\s/g, '-')}">${tag}</span>`
        ).join('');
    }
    return tagsHtml;
}


// Cria o HTML de um único card de receita
function createRecipeCard(recipe) {
    const favStatus = isFavorite(recipe.id, currentUserId) ? '❤️' : '🤍';

    return `
        <div class="recipe-card">
            <div class="card-image-container">
                <img src="${recipe.image}" alt="${recipe.title}" onerror="this.onerror=null;this.src='https://placehold.co/400x250/EAEAEA/555?text=Sem+Foto'" class="card-image">
                <span class="prep-time">${recipe.prepTimeMinutes} min</span>
                <span class="favorite-status">${favStatus}</span>
            </div>
            <div class="card-content">
                <h3 class="card-title">${recipe.title}</h3>
                <p class="card-description">${recipe.description.substring(0, 100)}...</p>
                <div class="card-tags">
                    ${renderTags(recipe)}
                </div>
                <a href="recipe.html?id=${recipe.id}" class="view-recipe-link">View Recipe</a>
            </div>
        </div>
    `;
}

// Renderiza a lista de receitas na grade
function renderRecipes(recipes) {
    const container = document.getElementById('recipes-grid');
    if (!container) {
        console.error('Container de receitas (ID: recipes-grid) não encontrado no DOM.');
        return;
    }

    if (recipes.length === 0) {
        container.innerHTML = '<p class="text-center col-span-full py-10 text-gray-600">Nenhuma receita encontrada com os filtros atuais.</p>';
        return;
    }

    const html = recipes.map(createRecipeCard).join('');
    container.innerHTML = html;
}

// Função de busca e filtro principal
function applyFilters() {
    const searchInput = document.getElementById('recipe-search');
    const timeFilter = document.getElementById('filter-time');
    const difficultyFilter = document.getElementById('filter-difficulty');
    const dietFilter = document.getElementById('filter-diet');

    const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const timeValue = timeFilter ? timeFilter.value : '';
    const maxTime = timeValue && timeValue !== 'more' ? parseInt(timeValue) : Infinity;
    const moreThan = timeValue === 'more';
    const selectedDifficulty = difficultyFilter ? (difficultyFilter.value || '') : '';
    const selectedDiet = dietFilter ? (dietFilter.value || '') : '';

    // Tokeniza a busca por espaços e filtra tokens vazios (ex: ao pesquisar 'banana cake')
    const searchTokens = searchTerm ? searchTerm.split(/\s+/).filter(Boolean) : [];

    filteredRecipes = RECIPES.filter(recipe => {
        // 1. Filtro de Busca (todas os tokens devem aparecer no título OU em algum ingrediente)
        let matchesSearch = true;
        if (searchTokens.length > 0) {
            matchesSearch = searchTokens.every(token => {
                const inTitle = recipe.title && recipe.title.toLowerCase().includes(token);
                const inIngredients = recipe.ingredients && recipe.ingredients.some(ing => ing.toLowerCase().includes(token));
                return inTitle || inIngredients;
            });
        }

        // 2. Filtro de Tempo
        // 2. Filtro de Tempo: trata 'more' como maior que o maior valor listado (90)
        const recipeTime = typeof recipe.prepTimeMinutes === 'number' ? recipe.prepTimeMinutes : Infinity;
        const matchesTime = (!moreThan && (maxTime === Infinity || recipeTime <= maxTime)) || (moreThan && recipeTime > 90);

        // 3. Filtro de Dificuldade
        const matchesDifficulty = !selectedDifficulty || (recipe.difficulty && recipe.difficulty.toLowerCase() === selectedDifficulty.toLowerCase());

        // 4. Filtro de Dieta
        const matchesDiet = !selectedDiet || (recipe.diet && recipe.diet.some(d => d.toLowerCase() === selectedDiet.toLowerCase()));

        return matchesSearch && matchesTime && matchesDifficulty && matchesDiet;
    });

    renderRecipes(filteredRecipes);
}

// Inicializa a página principal
function initApp() {
    // 1. Renderiza a lista completa ao carregar
    renderRecipes(RECIPES);

    // 2. Anexa Listeners de Evento para busca e filtros
    document.getElementById('recipe-search')?.addEventListener('input', applyFilters);
    document.getElementById('filter-time')?.addEventListener('change', applyFilters);
    document.getElementById('filter-difficulty')?.addEventListener('change', applyFilters);
    document.getElementById('filter-diet')?.addEventListener('change', applyFilters);
}

// Inicia o aplicativo após o carregamento do DOM
document.addEventListener('DOMContentLoaded', initApp);
