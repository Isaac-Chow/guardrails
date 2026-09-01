
// TODO:
// Task 7 – Mastra Instance Registration
//
// 1. Import the `Mastra` class from '@mastra/core/mastra'
// Reference: https://mastra.ai/docs/getting-started
//
// 2. Import the `PinoLogger` class from '@mastra/loggers'
// Reference: https://mastra.ai/docs/observability/logging
//
// 3. Import the `LibSQLStore` class from '@mastra/libsql'
// Reference: https://mastra.ai/docs/storage/libsql
//
// 4. Import the `recipeAgent` from './agents/recipe-agent'
// Reference: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import
//
// 5. Create and export a constant called `mastra` using new Mastra({ ... }) with:
//    a. agents: an object containing the recipeAgent
//       { recipeAgent }
//    b. storage: a new LibSQLStore with url set to ':memory:'
//       (This stores observability data in memory; change to 'file:../mastra.db' to persist)
//    c. logger: a new PinoLogger with:
//       - name: 'Mastra'
//       - level: 'info'
//    d. telemetry: an object with enabled set to false
//       (Telemetry is deprecated and will be removed in a future release)
//    e. observability: an object with:
//       - default: { enabled: true }
//       (Enables DefaultExporter and CloudExporter for AI tracing)
//
// Reference: https://mastra.ai/docs/getting-started
// Reference: https://mastra.ai/docs/observability/logging
//
// YOUR CODE STARTS HERE (Feel free to add more lines of code as needed)


import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore } from '@mastra/libsql';


/**
 * 
 * SQL -> NoSQL => Insane Headache
 * NoSQL -> SQL => Not Much Headache
 * 
 * [Users]
 * [uuid, fname, lname]
 * 01
 * 02
 * 
 * 
 * [Subscriptions]
 * [uuid, user_id, price, details]
 * 01, wvrewfe
 * 
 * 
 */

import { recipeAgent } from './agents/recipe_agent';


export const mastra = new Mastra({
  agents: { recipeAgent },
  storage: new LibSQLStore({
    id: 'recipe-guardrail-storage',
    url: ':memory:',
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
  // observability: new Observability({
  //   configs: {
  //     default: {
  //       serviceName: 'mastra',
  //       exporters: [
  //         new MastraStorageExporter(), // Persists observability events to Mastra Storage
  //         new MastraPlatformExporter(), // Sends observability events to Mastra Platform (if MASTRA_PLATFORM_ACCESS_TOKEN is set)
  //       ],
  //       spanOutputProcessors: [
  //         new SensitiveDataFilter(), // Redacts sensitive data like passwords, tokens, keys
  //       ],
  //     },
  //   },
  // }),
});
