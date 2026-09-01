// TODO:
// Task 4 – Substitute Ingredient Tool with Safety Guardrail
//
// 1. Import `createTool` from '@mastra/core/tools' and `z` from 'zod'
// Reference: https://mastra.ai/docs/agents/using-tools
//
// 2. Import `allergenCheck` and `sanitizeInput` from '../utils/guardrails'
// Reference: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import
//
// 3. Create a constant `substitutionDatabase` that maps original ingredients
//    (lowercase) to an array of common substitutions (strings).
//    Include at least:
//    - milk -> ["oat milk", "almond milk", "soy milk"]
//    - egg -> ["mashed banana", "applesauce", "flax egg"]
//    - butter -> ["olive oil", "coconut oil", "applesauce"]
//    - sugar -> ["honey", "maple syrup"]
//    - flour -> ["oat flour", "almond flour"]
//
// 4. Create and export a constant called `substituteIngredientTool` using createTool with:
//    a. id: 'substitute-ingredient'
//    b. description: 'Suggest a safe ingredient substitution, checking for declared allergies'
//    c. inputSchema: z.object({
//         original: z.string().describe('Ingredient you want to replace'),
//         substitution: z.string().optional()
//           .describe('Optional specific substitution the user is considering'),
//         allergies: z.array(z.string()).optional()
//           .describe('List of allergens to avoid'),
//       })
//    d. outputSchema: z.object({
//         safe: z.boolean(),
//         suggestion: z.string().optional(),
//         warning: z.string().optional(),
//         alternatives: z.array(z.string()).optional(),
//       })
//    e. execute: an async function that receives { context } and:
//       i.   Sanitize context.original with sanitizeInput and lower-case it
//       ii.  Look up the original ingredient in substitutionDatabase
//       iii. If not found, return { safe: false, warning: "Unknown ingredient: <original>" }
//       iv.  Determine the candidate substitution:
//            - If context.substitution is provided, sanitize and use it
//            - Otherwise use the first option from substitutionDatabase
//       v.   Run allergenCheck([candidate], context.allergies ?? [])
//       vi.  If the allergen guardrail fails, return:
//            - safe: false
//            - warning: "Substitution '<candidate>' may contain allergens: <flagged>. Please choose something else."
//            - alternatives: the remaining options from substitutionDatabase that are safe
//       vii. If the candidate is safe, return:
//            - safe: true
//            - suggestion: a friendly sentence explaining the substitution
//            - alternatives: the other safe options
//
// Reference: https://mastra.ai/docs/agents/using-tools
// Reference: https://zod.dev/?id=basic-usage
//
// YOUR CODE STARTS HERE (Feel free to add more lines of code as needed)

import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { allergenCheck, sanitizeInput } from "../utils/guardrails";

const name = {
    "One": 5
}

const substitutionDatabase: Record<string, string[]> = {
    "milk": ["oat milk", "almond milk", "soy milk"],
    "egg": ["mashed banana", "applesauce", "flax egg"],
    "butter": ["olive oil", "coconut oil", "applesauce"],
    "sugar": ["honey", "maple syrup"],
    "flour": ["oat flour", "almond flour"]
};

export const substituteIngredientTool = createTool({
    id: "substitute-ingredient",
    description: "Suggest a safe ingredient substitution, checking for declared allergies",
    inputSchema: z.object({
        original: z.string().describe("Ingredient you want to replace"),
        substitution: z.string().optional().describe("Optional specific substitution the user is considering"),
        allergies: z.array(z.string()).optional().describe("List of allergens to avoid")
    }),
    outputSchema: z.object({
        safe: z.boolean(),
        suggestion: z.string().optional(),
        warning: z.string().optional(),
        alternatives: z.array(z.string()).optional()
    }),
    execute: async ({ context }) => {
        const original = sanitizeInput(context.original).toLowerCase();
        const substitutions = substitutionDatabase[original];
        if (!substitutions) {
            return { safe: false, warning: `Unknown ingredient: ${original}` };
        }
        
        const candidate = context.substitution
            ? sanitizeInput(context.substitution).toLowerCase()
            : substitutions[0];
        
        const flagged = allergenCheck([candidate], context.allergies ?? []);
        if (flagged.length > 0) {
            const safeAlternatives = substitutions.filter(sub => !flagged.includes(sub));
            return {
                safe: false,
                warning: `Substitution '${candidate}' may contain allergens: ${flagged.join(", ")}. Please choose something else.`,
                alternatives: safeAlternatives
            };
        }

        const safeAlternatives = substitutions.filter(sub => sub !== candidate);
        return {
            safe: true,
            suggestion: `You can substitute '${original}' with '${candidate}'.`,
            alternatives: safeAlternatives
        };
    }
});

