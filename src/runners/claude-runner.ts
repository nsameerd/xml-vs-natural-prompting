import Anthropic from '@anthropic-ai/sdk';
import type { ExperimentResult } from '../types.js';

const client = new Anthropic();

export async function runClaudeExperiment(
  promptId: string,
  promptText: string,
  format: 'xml' | 'natural',
  runNumber: number,
  model: string = 'claude-sonnet-4-20250514'
): Promise<ExperimentResult> {
  const startTime = Date.now();

  try {
    const response = await client.messages.create({
      model,
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: promptText,
        },
      ],
    });

    const latency = Date.now() - startTime;
    const responseText = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('\n');

    return {
      prompt_id: promptId,
      format,
      model,
      run_number: runNumber,
      timestamp: new Date().toISOString(),
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
      response: responseText,
      latency_ms: latency,
    };
  } catch (error) {
    return {
      prompt_id: promptId,
      format,
      model,
      run_number: runNumber,
      timestamp: new Date().toISOString(),
      input_tokens: 0,
      output_tokens: 0,
      response: '',
      latency_ms: Date.now() - startTime,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
