import { execSync } from 'child_process';
import type { ExperimentResult } from '../types.js';

export async function runClaudeExperiment(
  promptId: string,
  promptText: string,
  format: 'xml' | 'natural',
  runNumber: number,
  model: string = 'claude-sonnet-4-20250514'
): Promise<ExperimentResult> {
  const startTime = Date.now();

  try {
    // Use claude CLI with stdin for prompt (more reliable for complex prompts)
    const response = execSync(`claude -p --tools ""`, {
      input: promptText,
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      timeout: 180000, // 3 minute timeout
    });

    const latency = Date.now() - startTime;

    // Estimate tokens (rough approximation)
    const inputTokens = Math.ceil(promptText.length / 4);
    const outputTokens = Math.ceil(response.length / 4);

    return {
      prompt_id: promptId,
      format,
      model,
      run_number: runNumber,
      timestamp: new Date().toISOString(),
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      response: response.trim(),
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
