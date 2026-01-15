import { execSync } from 'child_process';
import type { ExperimentResult } from '../types.js';

export async function runGeminiExperiment(
  promptId: string,
  promptText: string,
  format: 'xml' | 'natural',
  runNumber: number,
  model: string = 'gemini-2.0-flash'
): Promise<ExperimentResult> {
  const startTime = Date.now();

  try {
    // Escape the prompt for shell
    const escapedPrompt = promptText
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\$/g, '\\$')
      .replace(/`/g, '\\`');

    // Use gemini CLI with specified model
    const response = execSync(`gemini -m "${model}" -p "${escapedPrompt}"`, {
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      timeout: 120000, // 2 minute timeout
    });

    const latency = Date.now() - startTime;

    // Estimate tokens (rough approximation for Gemini)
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
