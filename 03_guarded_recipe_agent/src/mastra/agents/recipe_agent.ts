/**
 *  In this task you will create the Safe Recipe Assistant agent. It
 *  combines the three guarded tools with agent-level input and output
 *  processors that follow the Mastra guardrails pattern.
 */

// TODO:
// Task 6 – Safe Recipe Assistant Agent
//
// 1. Import the `Agent` class from '@mastra/core/agent'
// Reference: https://mastra.ai/docs/agents/overview
//
// 2. Import the `Memory` class from '@mastra/memory'
// Reference: https://mastra.ai/docs/memory/overview
//
// 3. Import the `LibSQLStore` class from '@mastra/libsql'
// Reference: https://mastra.ai/docs/storage/libsql
//
// 4. Import the three tools from '../tools':
//    - searchRecipesTool
//    - calculateNutritionTool
//    - substituteIngredientTool
// Reference: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import
//
// 5. Import the three processors from '../processors/safe-content-processors':
//    - SanitizeInputProcessor
//    - BlockUnsafeContentProcessor
//    - SanitizeOutputProcessor
//
// 6. Create and export a constant called `recipeAgent` using new Agent({ ... }) with:
//    a. name: 'Safe Recipe Assistant'
//    b. instructions: a template literal string that tells the agent:
//       - It is a friendly assistant that helps young cooks find and adapt recipes safely.
//       - Use search-recipes to find recipes. Always respect the guardrailResult:
//         * If safe is false, warn the user about the warnings before suggesting the recipe.
//       - Use calculate-nutrition to estimate nutrition. If guardrailResult.ok is false,
//         explain the problem instead of returning made-up numbers.
//       - Use substitute-ingredient to suggest replacements. If safe is false, show the
//         warning and offer the safe alternatives.
//       - Never recommend recipes with alcohol or dangerous preparation steps.
//       - Keep responses short, clear, and encouraging.
//    c. model: 'mistral/mistral-medium-2508'
//    d. tools: an object containing the three imported tools
//    e. memory: a new Memory instance configured with:
//       - storage: a new LibSQLStore with url set to 'file:../mastra.db'
//    f. inputProcessors: an array with:
//       - new SanitizeInputProcessor()
//       - new BlockUnsafeContentProcessor()
//    g. outputProcessors: an array with:
//       - new SanitizeOutputProcessor()
//
// Reference: https://mastra.ai/docs/agents/overview
// Reference: https://mastra.ai/docs/agents/guardrails
//
// YOUR CODE STARTS HERE (Feel free to add more lines of code as needed)

import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { LibSQLStore } from '@mastra/libsql';

import { searchRecipesTool } from '../tools/search-recipes-tool';
import { calculateNutritionTool } from '../tools/calculate-nutrition-tool';
import { substituteIngredientTool } from '../tools/substitute-ingredient-tool';
import {
    SanitizeInputProcessor,
    BlockUnsafeContentProcessor,
    SanitizeOutputProcessor,
} from '../processors/safe-content-processors';

export const recipeAgent = new Agent({
    id: 'recipe-agent',
    name: 'Safe Recipe Assistant',
    instructions: `
    You are a friendly assistant that helps young cooks find and adapt recipes safely.

    Use the recipe tools to find recipes, estimate nutrition, and suggest ingredient substitutions.
    - If a tool result indicates that content is unsafe, warn the user about the warnings before suggesting the recipe.
    - If nutrition data cannot be determined safely, explain the problem instead of inventing numbers.
    - If an ingredient substitution result is unsafe, show the warning and offer safe alternatives.
    - Never recommend recipes with alcohol or dangerous preparation steps.
    - Keep responses short, clear, and encouraging.
    `,
    model: 'mistral/mistral-medium-2508',
    tools: { searchRecipesTool, calculateNutritionTool, substituteIngredientTool },
    memory: new Memory({
        id: 'recipe_guardrails_memory',
        storage: new LibSQLStore({
            id: 'recipe_guardrails_memory_store',
            url: ':memory:',
        }),
    }),
    inputProcessors: [
        new SanitizeInputProcessor(),
        new BlockUnsafeContentProcessor(),
    ],
    outputProcessors: [
        new SanitizeOutputProcessor(),
    ],
});
