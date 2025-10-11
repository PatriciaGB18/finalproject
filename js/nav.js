// js/nav.js
// Simple mobile menu toggle for the hamburger button

function initMobileMenu() {
    const menuToggle = document.querySelector('.menu-toggle');
    const mainNav = document.querySelector('.main-nav');

    if (!menuToggle || !mainNav) return;

    menuToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        mainNav.classList.toggle('open');
        // toggle aria-expanded for accessibility
        const expanded = mainNav.classList.contains('open');
        menuToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    });

    // Close the menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!mainNav.classList.contains('open')) return;
        if (!mainNav.contains(e.target) && !menuToggle.contains(e.target)) {
            mainNav.classList.remove('open');
            menuToggle.setAttribute('aria-expanded', 'false');
        }
    });

    // Close when a nav link is clicked (useful for single-page behavior)
    mainNav.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            if (mainNav.classList.contains('open')) {
                mainNav.classList.remove('open');
                menuToggle.setAttribute('aria-expanded', 'false');
            }
        });
    });
}

// Initialize when DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileMenu);
} else {
    initMobileMenu();
}
