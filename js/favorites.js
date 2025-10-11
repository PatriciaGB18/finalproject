import RECIPES from './data.js';
import { getFavorites, toggleFavorite, isFavorite } from './storage.js';

function createFavoriteCard(recipe) {
    return `
        <div class="recipe-card" data-id="${recipe.id}">
            <div class="card-image-container">
                <img src="${recipe.image}" alt="${recipe.title}" onerror="this.onerror=null;this.src='https://placehold.co/400x250/EAEAEA/555?text=Sem+Foto'" class="card-image">
                <span class="prep-time">${recipe.prepTimeMinutes} min</span>
            </div>
            <div class="card-content">
                <h3 class="card-title">${recipe.title}</h3>
                <p class="card-description">${recipe.description.substring(0, 120)}...</p>
                <div class="card-tags">${(recipe.diet || []).map(d => `<span class="tag">${d}</span>`).join('')}</div>
                <div class="fav-card-actions" style="margin-top:12px;">
                    <a href="recipe.html?id=${recipe.id}" class="btn-go-to-recipe">Open Recipe</a>
                    <button class="remove-fav-btn">Remove</button>
                </div>
            </div>
        </div>
    `;
}

function renderFavorites() {
    const container = document.getElementById('favorites-grid');
    if (!container) return;

    const favIds = getFavorites();
    if (!favIds || favIds.length === 0) {
        container.innerHTML = '<p class="text-center col-span-full py-10 text-gray-600">Você ainda não marcou receitas como favoritas.</p>';
        return;
    }

    const favRecipes = RECIPES.filter(r => favIds.includes(r.id));
    container.innerHTML = favRecipes.map(createFavoriteCard).join('');

    // attach remove listeners
    container.querySelectorAll('.remove-fav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const card = e.target.closest('.recipe-card');
            const id = card.getAttribute('data-id');
            toggleFavorite(id);
            renderFavorites();
        });
    });
}

document.addEventListener('DOMContentLoaded', renderFavorites);