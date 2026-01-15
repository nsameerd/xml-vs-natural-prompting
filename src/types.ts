export interface Prompt {
  id: string;
  category: string;
  level: 'simple' | 'medium' | 'complex';
  title: string;
  xml: string;
  natural: string;
  evaluation: {
    type: string;
    checks: string[];
    expected_answer?: string;
  };
}

export interface ExperimentResult {
  prompt_id: string;
  format: 'xml' | 'natural';
  model: string;
  run_number: number;
  timestamp: string;
  input_tokens: number;
  output_tokens: number;
  response: string;
  latency_ms: number;
  error?: string;
}

export interface ExperimentConfig {
  phase: 'pilot' | 'expand' | 'full';
  runs_per_prompt: number;
  models: string[];
  categories: string[];
  levels: string[];
}

export const PHASE_CONFIG: Record<string, ExperimentConfig> = {
  pilot: {
    phase: 'pilot',
    runs_per_prompt: 3,
    models: ['claude-sonnet-4-20250514', 'gemini-2.5-flash'],
    categories: ['code-generation', 'mathematics', 'reasoning', 'complex-multi-step'],
    levels: ['medium'], // Only medium level for pilot
  },
  expand: {
    phase: 'expand',
    runs_per_prompt: 5,
    models: ['claude-sonnet-4-20250514', 'gemini-2.5-flash'],
    categories: ['code-generation', 'mathematics', 'reasoning', 'complex-multi-step'],
    levels: ['simple', 'medium', 'complex'],
  },
  full: {
    phase: 'full',
    runs_per_prompt: 5,
    models: ['claude-sonnet-4-20250514', 'gemini-2.5-flash'],
    categories: ['code-generation', 'mathematics', 'reasoning', 'complex-multi-step'],
    levels: ['simple', 'medium', 'complex'],
  },
};
