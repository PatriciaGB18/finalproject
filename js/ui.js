/**
 * UI MODULE (User Interface Logic)
 * Handles rendering the list of recipes, search, and filter functionality.
 * Renders the recipe cards on the index.html page.
 */

// Imports the recipe list, favorites logic, and navigation
import RECIPES from './data.js'; // Recipe List
import { isFavorite } from './storage.js'; // Assuming storage.js handles favorites
import { getNutritionAnalysis, convertMeasurement } from './api.js'; // Imports proxy functions

// Variable to store the current state of all recipes (for search/filtering)
let filteredRecipes = RECIPES;

// Simulated user ID for favorites testing
const currentUserId = 'user-001';

// Renders the colored difficulty and diet tags on the card
function renderTags(recipe) {
    let tagsHtml = '';

    // Difficulty Tag
    tagsHtml += `<span class="recipe-tag tag-${recipe.difficulty}">${recipe.difficulty}</span>`;

    // Dietary Tags (Vegetarian, Gluten-Free, etc.)
    if (recipe.diet && recipe.diet.length > 0) {
        tagsHtml += recipe.diet.map(tag =>
            `<span class="recipe-tag tag-${tag.replace(/\s/g, '-')}">${tag}</span>`
        ).join('');
    }
    return tagsHtml;
}


// Creates the HTML for a single recipe card
function createRecipeCard(recipe) {
    const favStatus = isFavorite(recipe.id, currentUserId) ? '❤️' : '🤍';

    return `
        <div class="recipe-card">
            <div class="card-image-container">
                <img src="${recipe.image}" alt="${recipe.title}" onerror="this.onerror=null;this.src='https://placehold.co/400x250/EAEAEA/555?text=No+Photo'" class="card-image">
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

// Renders the list of recipes in the grid
function renderRecipes(recipes) {
    const container = document.getElementById('recipes-grid');
    if (!container) {
        console.error('Recipe container (ID: recipes-grid) not found in the DOM.');
        return;
    }

    if (recipes.length === 0) {
        container.innerHTML = '<p class="text-center col-span-full py-10 text-gray-600">No Recipe found on search.</p>';
        return;
    }

    const html = recipes.map(createRecipeCard).join('');
    container.innerHTML = html;
}

// Main search and filter function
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

    // Tokenizes the search by spaces and filters out empty tokens (e.g., when searching 'banana cake')
    const searchTokens = searchTerm ? searchTerm.split(/\s+/).filter(Boolean) : [];

    filteredRecipes = RECIPES.filter(recipe => {
        // 1. Search Filter (all tokens must appear in the title OR in an ingredient)
        let matchesSearch = true;
        if (searchTokens.length > 0) {
            matchesSearch = searchTokens.every(token => {
                const inTitle = recipe.title && recipe.title.toLowerCase().includes(token);
                const inIngredients = recipe.ingredients && recipe.ingredients.some(ing => ing.toLowerCase().includes(token));
                return inTitle || inIngredients;
            });
        }

        // 2. Time Filter
        // 2. Time Filter: treats 'more' as greater than the highest listed value (90)
        const recipeTime = typeof recipe.prepTimeMinutes === 'number' ? recipe.prepTimeMinutes : Infinity;
        const matchesTime = (!moreThan && (maxTime === Infinity || recipeTime <= maxTime)) || (moreThan && recipeTime > 90);

        // 3. Difficulty Filter
        const matchesDifficulty = !selectedDifficulty || (recipe.difficulty && recipe.difficulty.toLowerCase() === selectedDifficulty.toLowerCase());

        // 4. Diet Filter
        const matchesDiet = !selectedDiet || (recipe.diet && recipe.diet.some(d => d.toLowerCase() === selectedDiet.toLowerCase()));

        return matchesSearch && matchesTime && matchesDifficulty && matchesDiet;
    });

    renderRecipes(filteredRecipes);
}

// Initializes the main page
function initApp() {
    // 1. Renders the full list on load
    renderRecipes(RECIPES);

    // 2. Attaches Event Listeners for search and filters
    document.getElementById('recipe-search')?.addEventListener('input', applyFilters);
    document.getElementById('filter-time')?.addEventListener('change', applyFilters);
    document.getElementById('filter-difficulty')?.addEventListener('change', applyFilters);
    document.getElementById('filter-diet')?.addEventListener('change', applyFilters);
}

// Starts the application after the DOM loads
document.addEventListener('DOMContentLoaded', initApp);