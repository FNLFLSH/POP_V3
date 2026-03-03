import Anthropic from '@anthropic-ai/sdk';
import { allTools } from './tools.js';
import { executeTool, ToolContext } from './toolHandlers.js';
import { EVENT_PLANNER_SYSTEM_PROMPT, AgentContext } from './agents/eventPlanner.js';

/**
 * MCP Server for POP Event Operating System
 * Handles agent message processing using Anthropic Claude
 */

let anthropicClient: Anthropic | null = null;

export async function initializeMCP() {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    console.warn('Warning: ANTHROPIC_API_KEY not set. MCP features will be disabled.');
    return;
  }

  try {
    anthropicClient = new Anthropic({
      apiKey,
    });
    console.log('MCP server initialized successfully');
  } catch (error: any) {
    console.error('Failed to initialize MCP server:', error.message);
    throw error;
  }
}

export interface ProcessMessageOptions {
  message: string;
  context: AgentContext;
}

export interface ProcessMessageResponse {
  content: string;
  toolCalls?: Array<{
    name: string;
    input: any;
    result: any;
  }>;
  updatedContext: AgentContext;
}

export async function processMessage(
  options: ProcessMessageOptions
): Promise<ProcessMessageResponse> {
  if (!anthropicClient) {
    throw new Error('MCP server not initialized. Set ANTHROPIC_API_KEY in environment.');
  }

  const { message, context } = options;

  // Build conversation history
  const messages: Anthropic.MessageParam[] = [
    ...context.conversationHistory.map((msg) => ({
      role: msg.role === 'user' ? 'user' as const : 'assistant' as const,
      content: msg.content,
    })),
    {
      role: 'user' as const,
      content: message,
    },
  ];

  const toolContext: ToolContext = {
    userId: context.userId,
    businessId: context.businessId,
  };

  const toolCallRecords: Array<{ name: string; input: any; result: any }> = [];

  try {
    // Call Claude with tools
    const response = await anthropicClient.messages.create({
      model: process.env.MCP_MODEL || 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      system: EVENT_PLANNER_SYSTEM_PROMPT,
      messages,
      tools: allTools,
    });

    let finalText = '';
    let updatedEventId = context.currentEventId;

    // Process response blocks
    for (const block of response.content) {
      if (block.type === 'text') {
        finalText += block.text;
      } else if (block.type === 'tool_use') {
        // Execute tool
        try {
          console.log(`Executing tool: ${block.name}`, block.input);
          const result = await executeTool(block.name as any, block.input, toolContext);

          toolCallRecords.push({
            name: block.name,
            input: block.input,
            result,
          });

          // Update event ID if this was createEvent
          if (block.name === 'createEvent' && result.event?.id) {
            updatedEventId = result.event.id;
          }

          // Continue conversation with tool result
          const toolResultResponse = await anthropicClient.messages.create({
            model: process.env.MCP_MODEL || 'claude-3-5-sonnet-20241022',
            max_tokens: 4096,
            system: EVENT_PLANNER_SYSTEM_PROMPT,
            messages: [
              ...messages,
              { role: 'assistant', content: response.content },
              {
                role: 'user',
                content: [
                  {
                    type: 'tool_result',
                    tool_use_id: block.id,
                    content: JSON.stringify(result),
                  },
                ],
              },
            ],
            tools: allTools,
          });

          // Extract text from tool result response
          for (const resultBlock of toolResultResponse.content) {
            if (resultBlock.type === 'text') {
              finalText += resultBlock.text;
            }
          }
        } catch (toolError: any) {
          console.error(`Tool execution error (${block.name}):`, toolError.message);

          // Return error to Claude
          const errorResponse = await anthropicClient.messages.create({
            model: process.env.MCP_MODEL || 'claude-3-5-sonnet-20241022',
            max_tokens: 4096,
            system: EVENT_PLANNER_SYSTEM_PROMPT,
            messages: [
              ...messages,
              { role: 'assistant', content: response.content },
              {
                role: 'user',
                content: [
                  {
                    type: 'tool_result',
                    tool_use_id: block.id,
                    content: JSON.stringify({ error: toolError.message }),
                    is_error: true,
                  },
                ],
              },
            ],
            tools: allTools,
          });

          // Extract error handling text
          for (const resultBlock of errorResponse.content) {
            if (resultBlock.type === 'text') {
              finalText += resultBlock.text;
            }
          }
        }
      }
    }

    // Update conversation history
    const updatedHistory = [
      ...context.conversationHistory,
      { role: 'user' as const, content: message },
      { role: 'assistant' as const, content: finalText },
    ];

    return {
      content: finalText,
      toolCalls: toolCallRecords.length > 0 ? toolCallRecords : undefined,
      updatedContext: {
        ...context,
        conversationHistory: updatedHistory,
        currentEventId: updatedEventId,
      },
    };
  } catch (error: any) {
    console.error('Error processing message:', error);
    throw new Error(`Failed to process message: ${error.message}`);
  }
}

export function isInitialized(): boolean {
  return anthropicClient !== null;
}
