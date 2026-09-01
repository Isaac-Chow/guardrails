// TODO:
// Task 1 – Calculate Nutrition Tool with Range Guardrail
//
// 1. Import `createTool` from '@mastra/core/tools' and `z` from 'zod'
// Reference: https://mastra.ai/docs/agents/using-tools
//
// 2. Import `rangeGuard` from '../utils/guardrails'
// Reference: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import
//
// 3. Create a constant `nutritionDatabase` that maps ingredient names (lowercase)
//    to nutrition per 100 grams:
//    - calories (number)
//    - protein (number)
//    - carbs (number)
//    - fat (number)
//    Include at least: oats, sugar, flour, butter, milk, peanut butter, banana
//
// 4. Create and export a constant called `calculateNutritionTool` using createTool with:
//    a. id: 'calculate-nutrition'
//    b. description: 'Calculate approximate nutrition for an ingredient amount and guard against extreme portion sizes'
//    c. inputSchema: z.object({
//         ingredient: z.string().describe('Ingredient name, e.g. "oats"'),
//         grams: z.number().min(1).describe('Amount in grams'),
//       })
//    d. outputSchema: z.object({
//         calories: z.number(),
//         protein: z.number(),
//         carbs: z.number(),
//         fat: z.number(),
//         guardrailResult: z.object({
//           ok: z.boolean(),
//           message: z.string().optional(),
//         }),
//       })
//    e. execute: an async function that receives { context } and:
//       i.   Runs rangeGuard(context.grams, 1, 5000, 'grams') to validate the portion size
//       ii.  If the guardrail fails, return zeros for nutrition and include
//            the guardrail result with ok: false and the guardrail message
//       iii. Look up the ingredient in nutritionDatabase using a lowercase key
//       iv.  If the ingredient is unknown, return zeros and a guardrail result
//            with ok: false and message "Unknown ingredient: <name>"
//       v.   If the ingredient is known, scale the per-100g values by context.grams / 100
//       vi.  Return the scaled nutrition values and a guardrail result with ok: true
//
// Reference: https://mastra.ai/docs/agents/using-tools
// Reference: https://zod.dev/?id=basic-usage
//
// YOUR CODE STARTS HERE (Feel free to add more lines of code as needed)

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { rangeGuard } from '../utils/guardrails';

const nutritionDatabase: Record<string, { calories: number; protein: number; carbs: number; fat: number }> = {
    oats: { calories: 389, protein: 16.9, carbs: 66, fat: 6.9 },
    sugar: { calories: 387, protein: 0, carbs: 100, fat: 0 },
    flour: { calories: 364, protein: 10, carbs: 76, fat: 1 },
    butter: { calories: 717, protein: 0.9, carbs: 0.1, fat: 81 },
    milk: { calories: 42, protein: 3.4, carbs: 5, fat: 1 },
    'peanut butter': { calories: 588, protein: 25, carbs: 20, fat: 50 },
    banana: { calories: 89, protein: 1.1, carbs: 23, fat: 0.3 },
    egg: { calories: 155, protein: 13, carbs: 1.1, fat: 11 },
    'chocolate chips': { calories: 479, protein: 4.2, carbs: 63, fat: 27 },
};

export const calculateNutritionTool = createTool({
    id: 'calculate-nutrition',
    description: 'Calculate approximate nutrition for an ingredient amount and guard against extreme portion sizes',
    inputSchema: z.object({
        ingredient: z.string().describe('Ingredient name, e.g. "oats"'),
        grams: z.number().min(1).describe('Amount in grams'),
    }),
    outputSchema: z.object({
        calories: z.number(),
        protein: z.number(),
        carbs: z.number(),
        fat: z.number(),
        guardrailResult: z.object({
            ok: z.boolean(),
            message: z.string().optional(),
        }),
    }),
    execute: async ( context ) => {
        const portionGuard = rangeGuard(context.grams, 1, 5000, 'grams');

        if (!portionGuard.ok) {
            return {
                calories: 0,
                protein: 0,
                carbs: 0,
                fat: 0,
                guardrailResult: {
                    ok: false,
                    message: portionGuard.message,
                },
            };
        }

        const key = context.ingredient.trim().toLowerCase();
        const data = nutritionDatabase[key];

        if (!data) {
            return {
                calories: 0,
                protein: 0,
                carbs: 0,
                fat: 0,
                guardrailResult: {
                    ok: false,
                    message: `Unknown ingredient: ${context.ingredient}`,
                },
            };
        }

        const factor = context.grams / 100;

        return {
            calories: Math.round(data.calories * factor),
            protein: Math.round(data.protein * factor * 10) / 10,
            carbs: Math.round(data.carbs * factor * 10) / 10,
            fat: Math.round(data.fat * factor * 10) / 10,
            guardrailResult: {
                ok: true,
            },
        };
    }

});
