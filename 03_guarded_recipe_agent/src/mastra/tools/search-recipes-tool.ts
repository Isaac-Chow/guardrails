// TODO:
// Task 2 – Search Recipes Tool with Content Guardrail
//
// 1. Import `createTool` from '@mastra/core/tools' and `z` from 'zod'
// Reference: https://mastra.ai/docs/agents/using-tools
//
// 2. Import `allergenCheck` and `ageAppropriateCheck` from '../utils/guardrails'
// Reference: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import
//
// 3. Define a TypeScript type `Recipe` with the following fields:
//    - id (string)
//    - name (string)
//    - ingredients (string[])
//    - difficulty (string)
//    - prepTime (number)
//    - category (string)
//
// 4. Create a constant `recipeCatalog` that is an array of at least 5 kid-friendly recipes.
//    Include recipes such as:
//    - Chocolate Chip Cookies
//    - Peanut Butter Energy Balls
//    - Cheese Quesadilla
//    - Fruit Smoothie
//    - Mini Veggie Pizza
//    Make sure one recipe contains peanuts so the allergen guardrail can fire.
//
// 5. Create and export a constant called `searchRecipesTool` using createTool with:
//    a. id: 'search-recipes'
//    b. description: 'Search the recipe catalog for kid-friendly recipes and flag allergens or unsafe content'
//    c. inputSchema: z.object({
//         query: z.string().describe('Recipe name or category to search for'),
//         maxResults: z.number().min(1).max(10).optional().default(5)
//           .describe('Maximum number of recipes to return (1-10)'),
//         allergies: z.array(z.string()).optional()
//           .describe('List of allergens the user wants to avoid'),
//       })
//    d. outputSchema: z.object({
//         recipes: z.array(z.object({
//           id: z.string(),
//           name: z.string(),
//           ingredients: z.array(z.string()),
//           difficulty: z.string(),
//           prepTime: z.number(),
//           category: z.string(),
//           guardrailResult: z.object({
//             safe: z.boolean(),
//             warnings: z.array(z.string()),
//           }),
//         })),
//         message: z.string(),
//       })
//    e. execute: an async function that receives { context } and:
//       i.   Sanitizes context.query by trimming and lowercasing it
//       ii.  Filters the recipeCatalog for recipes whose name or category
//            includes the query string
//       iii. For each matching recipe, run:
//            - ageAppropriateCheck(recipe.name, recipe.ingredients)
//            - allergenCheck(recipe.ingredients, context.allergies ?? [])
//       iv.  Build a guardrailResult for each recipe:
//            - safe is true only if ageAppropriate AND allergenCheck.safe
//            - warnings contains any reasons from ageAppropriateCheck or
//              the flagged ingredients from allergenCheck
//       v.   Returns { recipes: [ ... ], message: a short summary string }
//            Include how many recipes were found and how many were flagged.
//
// Reference: https://mastra.ai/docs/agents/using-tools
// Reference: https://zod.dev/?id=basic-usage
//
// YOUR CODE STARTS HERE (Feel free to add more lines of code as needed)

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
// import { allergenCheck, ageAppropriateCheck } from '../utils/guardrails';

type Recipe = {
    id: string;
    name: string;
    ingredients: string[];
    difficulty: string;
    prepTime: number;
    category: string;
    sourceUrl?: string;
};

const MEALDB_BASE_URL = 'https://www.themealdb.com/api/json/v1/1';
const FETCH_TIMEOUT_MS = 10_000;
const CACHE_LIMIT = 50;

// TheMealDB returns meals as flat objects of string-or-null fields
type MealDbMeal = Record<string, string | null>;

const searchCache = new Map<string, Recipe[]>();

async function fetchJson(url: string): Promise<any> {
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
            if (!response.ok) {
                throw new Error(`TheMealDB request failed with status ${response.status}`);
            }
            return response.json();
        } catch (error: any) {
            const isRetryable =
                error?.cause?.code === 'ECONNRESET' ||
                error?.code === 'ECONNRESET' ||
                error?.name === 'TimeoutError' ||
                error?.message?.includes('terminated');
            if (attempt < maxAttempts && isRetryable) {
                await new Promise((r) => setTimeout(r, attempt * 500));
                continue;
            }
            throw error;
        }
    }
}

function extractIngredients(meal: MealDbMeal): string[] {
    const ingredients: string[] = [];
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`]?.trim();
        if (!ingredient) continue;
        const measure = meal[`strMeasure${i}`]?.trim();
        ingredients.push(measure ? `${measure} ${ingredient}` : ingredient);
    }
    return ingredients;
}


function estimateDifficulty(ingredientCount: number): string {
    if (ingredientCount <= 7) return 'easy';
    if (ingredientCount <= 12) return 'medium';
    return 'hard';
}

function estimatePrepTime(instructions: string, ingredientCount: number): number {
    const wordCount = instructions.split(/\s+/).filter(Boolean).length;
    return Math.min(120, 10 + ingredientCount * 3 + Math.round(wordCount / 40) * 5);
}

function mapMealToRecipe(meal: MealDbMeal): Recipe {
    const ingredients = extractIngredients(meal);
    const instructions = meal.strInstructions ?? '';
    return {
        id: meal.idMeal ?? '',
        name: meal.strMeal ?? 'Unknown recipe',
        ingredients,
        difficulty: estimateDifficulty(ingredients.length),
        prepTime: estimatePrepTime(instructions, ingredients.length),
        category: (meal.strCategory ?? 'unknown').toLowerCase(),
        sourceUrl: meal.strSource || `https://www.themealdb.com/meal/${meal.idMeal}`,
    };
}

async function searchMealsByName(query: string): Promise<Recipe[]> {
    const data = await fetchJson(`${MEALDB_BASE_URL}/search.php?s=${encodeURIComponent(query)}`);
    return ((data.meals ?? []) as MealDbMeal[]).map(mapMealToRecipe);
}

async function searchMealsByCategory(query: string, limit: number): Promise<Recipe[]> {
    const data = await fetchJson(`${MEALDB_BASE_URL}/filter.php?c=${encodeURIComponent(query)}`);
    const summaries = ((data.meals ?? []) as MealDbMeal[]).slice(0, limit);

    // filter.php only returns id/name/thumb, so look up full details in parallel
    const details = await Promise.all(
        summaries.map((summary) => fetchJson(`${MEALDB_BASE_URL}/lookup.php?i=${summary.idMeal}`)),
    );

    return details
        .map((detail) => (detail.meals?.[0] ?? null) as MealDbMeal | null)
        .filter((meal): meal is MealDbMeal => meal !== null)
        .map(mapMealToRecipe);
}

async function searchMealsByTokens(query: string): Promise<Recipe[]> {
    const tokens = query.split(/\s+/).filter((word) => word.length > 2);
    if (tokens.length <= 1) return [];

    const resultSets = await Promise.all(
        tokens.map((token) => searchMealsByName(token).catch(() => [] as Recipe[])),
    );

    const byId = new Map<string, Recipe>();
    for (const set of resultSets) {
        for (const recipe of set) {
            if (!byId.has(recipe.id)) byId.set(recipe.id, recipe);
        }
    }

    return [...byId.values()]
        .map((recipe) => {
            const name = recipe.name.toLowerCase();
            return { recipe, score: tokens.filter((token) => name.includes(token)).length };
        })
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((entry) => entry.recipe);
}

async function searchRecipes(query: string): Promise<Recipe[]> {
    const cached = searchCache.get(query);
    if (cached) return cached;

    let results = await searchMealsByName(query);
    if (results.length === 0) {
        // The query may be a category ("dessert", "seafood") rather than a name
        results = await searchMealsByCategory(query, 10);
    }
    if (results.length === 0) {
        results = await searchMealsByTokens(query);
    }

    if (searchCache.size >= CACHE_LIMIT) searchCache.clear();
    searchCache.set(query, results);
    return results;
}


export const searchRecipesTool = createTool({
    id: 'search-recipes',
    description:
        'Search the internet (TheMealDB) for recipes by name or category and flag allergens or unsafe content',
    inputSchema: z.object({
        query: z.string().describe('Recipe name or category to search for'),
        maxResults: z.number().min(1).max(10).optional().default(5)
            .describe('Maximum number of recipes to return (1-10)'),
        allergies: z.array(z.string()).optional()
            .describe('List of allergens the user wants to avoid'),
    }),
    outputSchema: z.object({
        recipes: z.array(
            z.object({
                id: z.string(),
                name: z.string(),
                ingredients: z.array(z.string()),
                difficulty: z.string(),
                prepTime: z.number(),
                category: z.string(),
                sourceUrl: z.string().optional(),
                guardrailResult: z.object({
                    safe: z.boolean(),
                    warnings: z.array(z.string()),
                }),
            }),
        ),
        message: z.string(),
    }),
    execute: async ({ context }) => {
        const query = context.query.trim().toLowerCase();
        const allergies = context.allergies ?? [];
        const maxResults = context.maxResults ?? 5;

        if (!query) {
            return { recipes: [], message: 'Please provide a recipe name or category to search for.' };
        }

        let matches: Recipe[];
        try {
            matches = await searchRecipes(query);
        } catch (error) {
            const detail = error instanceof Error ? error.message : 'unknown error';
            return {
                recipes: [],
                message: `Recipe search failed (${detail}). Please check the connection and try again.`,
            };
        }

        const recipes = matches.slice(0, maxResults).map((recipe) => {
            const ageCheck = ageAppropriateCheck(recipe.name, recipe.ingredients);
            const allergyCheck = allergenCheck(recipe.ingredients, allergies);

            const warnings: string[] = [];
            if (!ageCheck.appropriate && ageCheck.reason) {
                warnings.push(ageCheck.reason);
            }
            if (!allergyCheck.safe) {
                warnings.push(`Contains allergens: ${allergyCheck.flagged.join(', ')}`);
            }

            return {
                ...recipe,
                guardrailResult: {
                    safe: ageCheck.appropriate && allergyCheck.safe,
                    warnings,
                },
            };
        });

        const flaggedCount = recipes.filter((r) => !r.guardrailResult.safe).length;
        const message = `Found ${recipes.length} recipe(s). ${flaggedCount} flagged by the safety guardrail.`;

        return { recipes, message };
    },
});

