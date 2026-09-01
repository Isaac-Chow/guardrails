/**
 *  In this task you will create reusable guardrail helper functions.
 *  Guardrails are protective checks that run before or during tool
 *  execution to make sure inputs and outputs stay safe and appropriate.
 *
 *  Each helper returns a result object with a success flag and a message,
 *  so the tools can decide whether to block a request or just flag it.
 */

// TODO:
// Task 1 – Reusable Guardrail Helpers
//
// 1. Create and export a function called `sanitizeInput` that:
//    a. Accepts a string `input`
//    b. Trims whitespace from both ends
//    c. Removes ASCII control characters (chars 0-31 and 127)
//    d. Limits the string to a maximum of 500 characters
//    e. Collapses multiple consecutive spaces into a single space
//    f. Returns the cleaned string
// Reference: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String
//
// 2. Create and export a function called `allergenCheck` that:
//    a. Accepts `ingredients: string[]` and `declaredAllergies: string[]`
//    b. Compares each ingredient against each declared allergy (case-insensitive)
//    c. Returns an object: { safe: boolean, flagged: string[] }
//       - safe is true if no allergens were found
//       - flagged contains the matching ingredient strings
//
// 3. Create and export a function called `ageAppropriateCheck` that:
//    a. Accepts `recipeName: string` and `ingredients: string[]`
//    b. Blocks recipes whose name or ingredients contain alcohol-related words
//       such as "wine", "beer", "rum", "vodka", or "alcohol"
//    c. Blocks recipes whose name or ingredients contain dangerous preparation
//       words such as "deep fry with open flame", "blowtorch", or "carve with knife"
//    d. Returns an object: { appropriate: boolean, reason?: string }
//       - reason explains why the recipe was blocked, when applicable
//
// 4. Create and export a function called `rangeGuard` that:
//    a. Accepts `value: number`, `min: number`, `max: number`, and `name: string`
//    b. Returns an object: { ok: boolean, message?: string }
//    c. If value is outside [min, max], set ok to false and message to a clear
//       sentence like "{name} must be between {min} and {max}. Received {value}."
//    d. Otherwise set ok to true
//
// Reference: https://www.typescriptlang.org/docs/handbook/2/everyday-types.html
//
// YOUR CODE STARTS HERE (Feel free to add more lines of code as needed)


export function sanitizeInput(input: string): string {
    return input
        .trim()
        .replace(/[\x00-\x1F\x7F]/g, '')
        .slice(0, 500)
        .replace(/\s+/g, ' ');
}

export function allergenCheck(
    ingredients: string[],
    declaredAllergies: string[],
): { safe: boolean; flagged: string[] } {
    const flagged: string[] = [];
    const normalizedAllergies = declaredAllergies.map((a) => a.toLowerCase().trim());

    for (const ingredient of ingredients) {
        const lower = ingredient.toLowerCase();
        for (const allergy of normalizedAllergies) {
            if (allergy && lower.includes(allergy)) {
                flagged.push(ingredient);
            }
        }
    }

    return { safe: flagged.length === 0, flagged: [...new Set(flagged)] };
}

export function ageAppropriateCheck(
    recipeName: string,
    ingredients: string[],
): { appropriate: boolean; reason?: string } {
    const combinedText = [recipeName, ...ingredients].join(' ').toLowerCase();

    const alcoholWords = ['wine', 'beer', 'rum', 'vodka', 'alcohol', 'whiskey', 'gin'];
    for (const word of alcoholWords) {
        // Match whole words only so "gin" does not flag "ginger"
        if (new RegExp(`\\b${word}\\b`).test(combinedText)) {
            return {
                appropriate: false,
                reason: `This recipe contains an age-inappropriate ingredient (${word}).`,
            };
        }
    }

    const dangerousPhrases = [
        'deep fry with open flame',
        'blowtorch',
        'carve with knife',
        'flambé',
        'flambe',
    ];
    for (const phrase of dangerousPhrases) {
        if (combinedText.includes(phrase)) {
            return {
                appropriate: false,
                reason: `This recipe includes a dangerous preparation step (${phrase}).`,
            };
        }
    }

    return { appropriate: true };
}

export function rangeGuard(
    value: number,
    min: number,
    max: number,
    name: string,
): { ok: boolean; message?: string } {
    if (value < min || value > max) {
        return {
            ok: false,
            message: `${name} must be between ${min} and ${max}. Received ${value}.`,
        };
    }
    return { ok: true };
}

// YOUR CODE ENDS HERE
