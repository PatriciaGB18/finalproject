/**
 * RECIPES DATA MODULE
 * This file holds the static list of recipes used for the application.
 */

export const RECIPES = [
    {
        id: 'chocolate-cake',
        title: 'Chocolate Cake',
        description: 'A rich and moist chocolate cake, perfect for any occasion.',
        image: 'images/chocolate3.webp',
        prepTimeMinutes: 35, // Estimativa
        servings: 8, // Estimativa
        difficulty: 'Medium',
        tags: ['Dessert', 'Chocolate'],
        diet: ['Vegetarian'],
        ingredients: [
            '2 cups flour',
            '1 cup sugar',
            '1 cup cocoa powder',
            '3 eggs',
            '1 cup milk'
        ],
        steps: [
            'Mix all ingredients.',
            'Bake at 180°C (350°F) for 35 minutes.'
        ]
    },
    {
        id: 'banana-cake',
        title: 'Caramelized Banana Cake',
        description: 'Sweet bananas caramelized to perfection in a delicious cake.',
        image: 'images/banana3.webp',
        prepTimeMinutes: 30,
        servings: 10,
        difficulty: 'Easy',
        tags: ['Dessert', 'Brazilian'],
        diet: ['Vegetarian'],
        ingredients: [
            // Ingredients - Batter
            '3 eggs',
            '3 tablespoons of margarine',
            '1 and 1/2 cups of sugar',
            '1 pinch of salt',
            '1 cup of milk',
            '2 cups of all-purpose flour',
            '1 level tablespoon of baking powder',
            // Ingredients - Topping
            '1 cup of sugar (for caramel)',
            '4 to 5 bananas'
        ],
        steps: [
            'Pour the sugar into a round bundt pan and melt it over low heat until fully caramelized.',
            'Slice the bananas and arrange them over the caramel.',
            'Mix the batter ingredients until smooth.',
            'Pour the batter over the bananas and caramel.',
            'Bake at 180°C (350°F) for 30 minutes.'
        ]
    },
    {
        id: 'brigadeiro',
        title: 'Brigadeiro',
        description: 'The classic Brazilian chocolate fudge ball, perfect for parties or a quick treat.',
        image: 'images/brigadeiro3.webp',
        prepTimeMinutes: 20,
        servings: 15, // Porções de enrolar
        difficulty: 'Easy',
        tags: ['Dessert', 'Brazilian', 'Quick'],
        diet: ['Vegetarian'],
        ingredients: [
            '3 tablespoons cocoa powder',
            '1 can sweetened condensed milk',
            '1 can heavy cream',
            '1 tablespoon butter'
        ],
        steps: [
            'Cook all ingredients over medium heat, stirring constantly until thickened (point of firm detachment from the pan).',
            'Let cool completely.',
            'Eat with a spoon, or roll into balls and garnish with chocolate sprinkles.'
        ]
    },
    {
        id: 'white-sauce',
        title: 'White Sauce (Béchamel)',
        description: 'A creamy, classic white sauce base for pasta, lasagna, or vegetables.',
        image: 'images/Mbranco3.webp',
        prepTimeMinutes: 25,
        servings: 4,
        difficulty: 'Easy',
        tags: ['Sauce', 'Dinner', 'Quick'],
        diet: ['Vegetarian'],
        ingredients: [
            '2 chicken bouillon cubes',
            '2 tablespoons flour',
            '1 tablespoon butter',
            '1 grated onion',
            '1 ½ cups milk'
        ],
        steps: [
            'Sauté onion in butter in a saucepan until soft.',
            'Add flour and bouillon cubes, stirring to form a roux (thick paste).',
            'Gradually pour in the milk, stirring constantly with a whisk to avoid lumps.',
            'Stir until thickened, then blend (or strain) for extra smoothness.',
            'Return to heat and add grated cheese or cream if desired.'
        ]
    },
    {
        id: 'italian-pasta',
        title: 'Italian Pasta (Simple Tomato Sauce)',
        description: 'Classic pasta dish with homemade tomato sauce and fresh herbs.',
        image: 'images/ItalianPasta3.webp',
        prepTimeMinutes: 30,
        servings: 2,
        difficulty: 'Easy',
        tags: ['Dinner', 'Italian', 'Main Dish'],
        diet: ['Vegetarian'],
        ingredients: [
            '200g pasta (spaghetti, penne, or your choice)',
            '2 cups canned tomato sauce',
            '2 cloves garlic, minced',
            '1 small onion, chopped',
            '1 tablespoon olive oil',
            '1 teaspoon salt',
            '½ teaspoon black pepper',
            '½ teaspoon dried oregano',
            '½ teaspoon dried basil',
            'Grated Parmesan cheese (optional)'
        ],
        steps: [
            'Cook the pasta according to the package instructions until al dente. Drain and set aside.',
            'In a pan, heat olive oil over medium heat and sauté the garlic and onion until fragrant.',
            'Add the canned tomato sauce, salt, black pepper, oregano, and basil. Stir and let simmer for 10 minutes.',
            'Toss the cooked pasta into the sauce and mix well.',
            'Serve hot, garnished with grated Parmesan cheese if desired.'
        ]
    },
    {
        id: 'pumpkin-soup',
        title: 'Pumpkin Soup',
        description: 'A comforting and easy creamy pumpkin soup.',
        image: 'images/pumpkin3.webp',
        prepTimeMinutes: 40,
        servings: 4,
        difficulty: 'Easy',
        tags: ['Soup', 'Dinner', 'Healthy'],
        diet: ['Vegetarian', 'Gluten-Free'],
        ingredients: [
            '2 cups diced pumpkin',
            '1 small onion, chopped',
            '2 cloves garlic, minced',
            '2 cups vegetable broth',
            '1 cup coconut milk or heavy cream',
            '1 teaspoon salt',
            '½ teaspoon black pepper',
            '½ teaspoon ground nutmeg',
            '1 tablespoon olive oil'
        ],
        steps: [
            'Heat olive oil in a pot over medium heat. Add the onion and garlic, and sauté until fragrant.',
            'Add the diced pumpkin and cook for 5 minutes, stirring occasionally.',
            'Pour in the vegetable broth, bring to a boil, then reduce heat and let simmer until the pumpkin is soft (about 15 minutes).',
            'Use a blender or immersion blender to puree the mixture until smooth.',
            'Stir in the coconut milk or cream, then season with salt, pepper, and nutmeg.',
            'Simmer for another 5 minutes and serve warm, garnished with fresh herbs or pumpkin seeds.'
        ]
    }
];

// Exporting the list of recipes so it can be imported by other files
export default RECIPES;
