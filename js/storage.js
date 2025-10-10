/**
 * STORAGE MODULE
 * Handles saving and loading data (like favorite recipe IDs) using the browser's 
 * local storage (localStorage). This is used for the Favorites feature (Semana 6).
 */

const FAVORITES_KEY = 'recipe_site_favorites';

/**
 * Loads the list of favorite recipe IDs from localStorage.
 * @returns {Array<string>} An array of favorited recipe IDs.
 */
function getFavorites() {
    try {
        const stored = localStorage.getItem(FAVORITES_KEY);
        // If data exists, parse it; otherwise, return an empty array.
        return stored ? JSON.parse(stored) : [];
    } catch (e) {
        console.error("Error loading favorites from storage:", e);
        return [];
    }
}

/**
 * Saves the current list of favorite IDs to localStorage.
 * @param {Array<string>} favoritesArray - The list of IDs to save.
 */
function saveFavorites(favoritesArray) {
    try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoritesArray));
    } catch (e) {
        console.error("Error saving favorites to storage:", e);
    }
}

/**
 * Adds or removes a recipe ID from the favorites list.
 * @param {string} recipeId - The ID of the recipe to toggle.
 * @returns {boolean} True if the recipe is now favorited, false otherwise.
 */
function toggleFavorite(recipeId) {
    const favorites = getFavorites();
    const index = favorites.indexOf(recipeId);

    if (index === -1) {
        // Not found, so add it
        favorites.push(recipeId);
        saveFavorites(favorites);
        return true;
    } else {
        // Found, so remove it
        favorites.splice(index, 1);
        saveFavorites(favorites);
        return false;
    }
}

/**
 * Checks if a specific recipe is currently marked as a favorite.
 * @param {string} recipeId - The ID of the recipe to check.
 * @returns {boolean} True if the recipe is a favorite, false otherwise.
 */
function isFavorite(recipeId) {
    const favorites = getFavorites();
    return favorites.includes(recipeId);
}

// Export all utility functions for use in ui.js
export { getFavorites, saveFavorites, toggleFavorite, isFavorite };
