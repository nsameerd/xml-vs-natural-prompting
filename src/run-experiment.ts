import * as fs from 'fs';
import * as path from 'path';
import { config } from 'dotenv';
import { runClaudeExperiment } from './runners/claude-runner.js';
import { runGeminiExperiment } from './runners/gemini-runner.js';
import type { Prompt, ExperimentResult, ExperimentConfig } from './types.js';
import { PHASE_CONFIG } from './types.js';

// Load environment variables
config({ path: '.env.local' });

const PROMPTS_DIR = path.join(process.cwd(), 'prompts');
const RESULTS_DIR = path.join(process.cwd(), 'results');

function loadPrompts(config: ExperimentConfig): Prompt[] {
  const prompts: Prompt[] = [];

  for (const category of config.categories) {
    for (const level of config.levels) {
      const levelDir = path.join(PROMPTS_DIR, category, level);
      if (!fs.existsSync(levelDir)) continue;

      const files = fs.readdirSync(levelDir).filter((f) => f.endsWith('.json'));
      for (const file of files) {
        const content = fs.readFileSync(path.join(levelDir, file), 'utf-8');
        prompts.push(JSON.parse(content));
      }
    }
  }

  return prompts;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runExperiments(phase: string) {
  const config = PHASE_CONFIG[phase];
  if (!config) {
    console.error(`Unknown phase: ${phase}`);
    process.exit(1);
  }

  console.log(`\n========================================`);
  console.log(`Running ${phase.toUpperCase()} phase experiments`);
  console.log(`Runs per prompt: ${config.runs_per_prompt}`);
  console.log(`Models: ${config.models.join(', ')}`);
  console.log(`Categories: ${config.categories.join(', ')}`);
  console.log(`Levels: ${config.levels.join(', ')}`);
  console.log(`========================================\n`);

  const prompts = loadPrompts(config);
  console.log(`Loaded ${prompts.length} prompts`);

  // Calculate total experiments
  const totalExperiments =
    prompts.length * 2 * config.models.length * config.runs_per_prompt;
  console.log(`Total experiments to run: ${totalExperiments}\n`);

  const resultsDir = path.join(RESULTS_DIR, phase);
  fs.mkdirSync(resultsDir, { recursive: true });

  const results: ExperimentResult[] = [];
  let completed = 0;

  for (const prompt of prompts) {
    console.log(`\nProcessing: ${prompt.id} - ${prompt.title}`);

    for (const format of ['xml', 'natural'] as const) {
      const promptText = format === 'xml' ? prompt.xml : prompt.natural;

      for (const model of config.models) {
        for (let run = 1; run <= config.runs_per_prompt; run++) {
          completed++;
          const progress = ((completed / totalExperiments) * 100).toFixed(1);
          console.log(
            `  [${progress}%] ${prompt.id} | ${format} | ${model} | run ${run}`
          );

          let result: ExperimentResult;

          if (model.startsWith('claude')) {
            result = await runClaudeExperiment(
              prompt.id,
              promptText,
              format,
              run,
              model
            );
          } else {
            result = await runGeminiExperiment(
              prompt.id,
              promptText,
              format,
              run,
              model
            );
          }

          results.push(result);

          // Save incrementally (every 10 results)
          if (results.length % 10 === 0) {
            const outputPath = path.join(resultsDir, 'results.json');
            fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
          }

          // Rate limiting: delay between requests
          await delay(1000); // 1 second delay
        }
      }
    }
  }

  // Final save
  const outputPath = path.join(resultsDir, 'results.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

  // Generate summary
  const summary = generateSummary(results);
  const summaryPath = path.join(resultsDir, 'summary.json');
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));

  console.log(`\n========================================`);
  console.log(`${phase.toUpperCase()} phase complete!`);
  console.log(`Results saved to: ${outputPath}`);
  console.log(`Summary saved to: ${summaryPath}`);
  console.log(`========================================\n`);

  // Print quick summary
  printQuickSummary(summary);
}

interface Summary {
  total_experiments: number;
  successful: number;
  failed: number;
  by_model: Record<
    string,
    {
      xml_avg_tokens: number;
      natural_avg_tokens: number;
      xml_avg_latency: number;
      natural_avg_latency: number;
    }
  >;
  by_category: Record<
    string,
    {
      xml_experiments: number;
      natural_experiments: number;
    }
  >;
  errors: string[];
}

function generateSummary(results: ExperimentResult[]): Summary {
  const summary: Summary = {
    total_experiments: results.length,
    successful: results.filter((r) => !r.error).length,
    failed: results.filter((r) => r.error).length,
    by_model: {},
    by_category: {},
    errors: results.filter((r) => r.error).map((r) => `${r.prompt_id}: ${r.error}`),
  };

  // Group by model
  const models = [...new Set(results.map((r) => r.model))];
  for (const model of models) {
    const modelResults = results.filter((r) => r.model === model && !r.error);
    const xmlResults = modelResults.filter((r) => r.format === 'xml');
    const naturalResults = modelResults.filter((r) => r.format === 'natural');

    summary.by_model[model] = {
      xml_avg_tokens:
        xmlResults.reduce((sum, r) => sum + r.output_tokens, 0) /
          xmlResults.length || 0,
      natural_avg_tokens:
        naturalResults.reduce((sum, r) => sum + r.output_tokens, 0) /
          naturalResults.length || 0,
      xml_avg_latency:
        xmlResults.reduce((sum, r) => sum + r.latency_ms, 0) / xmlResults.length ||
        0,
      natural_avg_latency:
        naturalResults.reduce((sum, r) => sum + r.latency_ms, 0) /
          naturalResults.length || 0,
    };
  }

  // Group by category
  const categories = [
    ...new Set(results.map((r) => r.prompt_id.split('-')[0])),
  ];
  for (const category of categories) {
    const catResults = results.filter((r) => r.prompt_id.startsWith(category));
    summary.by_category[category] = {
      xml_experiments: catResults.filter((r) => r.format === 'xml').length,
      natural_experiments: catResults.filter((r) => r.format === 'natural')
        .length,
    };
  }

  return summary;
}

function printQuickSummary(summary: Summary) {
  console.log('\n--- Quick Summary ---');
  console.log(`Total: ${summary.total_experiments}`);
  console.log(`Successful: ${summary.successful}`);
  console.log(`Failed: ${summary.failed}`);

  console.log('\nBy Model:');
  for (const [model, stats] of Object.entries(summary.by_model)) {
    console.log(`  ${model}:`);
    console.log(
      `    XML avg output tokens: ${stats.xml_avg_tokens.toFixed(0)}`
    );
    console.log(
      `    Natural avg output tokens: ${stats.natural_avg_tokens.toFixed(0)}`
    );
    console.log(`    XML avg latency: ${stats.xml_avg_latency.toFixed(0)}ms`);
    console.log(
      `    Natural avg latency: ${stats.natural_avg_latency.toFixed(0)}ms`
    );
  }

  if (summary.errors.length > 0) {
    console.log('\nErrors:');
    summary.errors.slice(0, 5).forEach((e) => console.log(`  - ${e}`));
    if (summary.errors.length > 5) {
      console.log(`  ... and ${summary.errors.length - 5} more`);
    }
  }
}

// Parse command line args
const args = process.argv.slice(2);
const phaseArg = args.find((a) => a.startsWith('--phase='));
const phase = phaseArg ? phaseArg.split('=')[1] : 'pilot';

runExperiments(phase).catch(console.error);
