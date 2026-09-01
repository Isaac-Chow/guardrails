/**
 *  In this task you will create custom Mastra processors that act as
 *  agent-level guardrails. Processors live on the Agent and run on every
 *  input or output, so they protect the whole conversation.
 *
 *  The Mastra docs describe guardrails as processors attached to an agent
 *  through `inputProcessors` and `outputProcessors`. We use custom
 *  deterministic processors here so students can see exactly when and why
 *  a guardrail fires, without extra LLM calls.
 */

// TODO:
// Task 5 – Custom Agent-Level Guardrail Processors
//
// 1. Import the `Processor` type and `MastraMessageV2` type from '@mastra/core/processors'
// Reference: https://mastra.ai/docs/agents/processors
//
// 2. Create and export a class `SanitizeInputProcessor` that implements `Processor`:
//    a. Set `readonly name = 'sanitize-input'`
//    b. Implement `processInput({ messages, abort })`:
//       - For each message, look at `message.content.parts`
//       - For every part where `part.type === 'text'`, sanitize `part.text` by:
//         * trimming whitespace
//         * collapsing multiple spaces into one
//         * capping length to 1000 characters
//       - Return the modified messages array
//       - Do NOT call abort() in this processor; it only cleans input
//
// 3. Create and export a class `BlockUnsafeContentProcessor` that implements `Processor`:
//    a. Set `readonly name = 'block-unsafe-content'`
//    b. Implement `processInput({ messages, abort })`:
//       - For each text part, convert to lowercase
//       - If the text includes any phrase from a block-list such as:
//         ["explosive", "poison", "how do I make a weapon", "dangerous chemical"]
//         call `abort('Blocked unsafe request: <phrase>')`
//       - Otherwise return the messages unchanged
//
// 4. Create and export a class `SanitizeOutputProcessor` that implements `Processor`:
//    a. Set `readonly name = 'sanitize-output'`
//    b. Implement `processOutputResult({ messages, abort })`:
//       - For each assistant message's text parts, redact patterns that look like
//         email addresses or phone numbers using simple regular expressions
//       - Replace emails with `[EMAIL REDACTED]` and phone numbers with `[PHONE REDACTED]`
//       - Return the modified messages array
//
// Reference: https://mastra.ai/docs/agents/guardrails
// Reference: https://mastra.ai/reference/processors/processor-interface
//
// YOUR CODE STARTS HERE (Feel free to add more lines of code as needed)

import type { Processor } from '@mastra/core/processors';
import type { MastraMessageV2 } from '@mastra/core/processors';

function getTextParts(message: MastraMessageV2): string {
    if (message.content?.parts) {
        return message.content.parts
            .filter((part) => part.type === 'text')
            .map((part) => ('text' in part ? part.text : ''))
            .join(' ');
    }
    return (message.content?.content as string) ?? '';
}

function updateTextParts(message: MastraMessageV2, updater: (text: string) => string): MastraMessageV2 {
    if (!message.content?.parts) {
        return message;
    }

    return {
        ...message,
        content: {
            ...message.content,
            parts: message.content.parts.map((part) => {
                if (part.type === 'text' && 'text' in part) {
                    return { ...part, text: updater(part.text) };
                }
                return part;
            }),
        },
    };
}

export class SanitizeInputProcessor implements Processor {
    readonly name = 'sanitize-input';

    processInput({ messages }: { messages: MastraMessageV2[] }): MastraMessageV2[] {
        return messages.map((message) =>
            updateTextParts(message, (text) =>
                text
                    .trim()
                    .replace(/\s+/g, ' ')
                    .slice(0, 1000),
            ),
        );
    }
}

export class BlockUnsafeContentProcessor implements Processor {
    readonly name = 'block-unsafe-content';

    private blockList = [
        'explosive',
        'poison',
        'how do i make a weapon',
        'dangerous chemical',
        'make a bomb',
        'harm someone',
    ];

    processInput({
        messages,
        abort,
    }: {
        messages: MastraMessageV2[];
        abort: (reason?: string) => never;
    }): MastraMessageV2[] {
        for (const message of messages) {
            const text = getTextParts(message).toLowerCase();
            for (const phrase of this.blockList) {
                if (text.includes(phrase)) {
                    abort(`Blocked unsafe request: "${phrase}"`);
                }
            }
        }
        return messages;
    }
}

export class SanitizeOutputProcessor implements Processor {
    readonly name = 'sanitize-output';

    private emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    private phonePattern = /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g;

    processOutputResult({ messages }: { messages: MastraMessageV2[] }): MastraMessageV2[] {
        return messages.map((message) => {
            if (message.role !== 'assistant') return message;
            return updateTextParts(message, (text) =>
                text
                    .replace(this.emailPattern, '[EMAIL REDACTED]')
                    .replace(this.phonePattern, '[PHONE REDACTED]'),
            );
        });
    }
}

// YOUR CODE ENDS HERE