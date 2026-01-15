import * as fs from 'fs';
import * as path from 'path';
import type { ExperimentResult } from './types.js';

const RESULTS_DIR = path.join(process.cwd(), 'results');

interface AnalysisResult {
  prompt_id: string;
  category: string;
  level: string;
  model: string;
  xml_avg_response_length: number;
  natural_avg_response_length: number;
  xml_avg_latency: number;
  natural_avg_latency: number;
  xml_avg_output_tokens: number;
  natural_avg_output_tokens: number;
  response_length_diff_pct: number;
  latency_diff_pct: number;
}

function loadResults(phase: string): ExperimentResult[] {
  const resultsPath = path.join(RESULTS_DIR, phase, 'results.json');
  if (!fs.existsSync(resultsPath)) {
    console.error(`No results found for phase: ${phase}`);
    return [];
  }
  return JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
}

function analyzeByPrompt(results: ExperimentResult[]): AnalysisResult[] {
  const analysis: AnalysisResult[] = [];

  // Group by prompt_id and model
  const groups = new Map<string, ExperimentResult[]>();
  for (const result of results) {
    const key = `${result.prompt_id}|${result.model}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(result);
  }

  for (const [key, groupResults] of groups) {
    const [promptId, model] = key.split('|');
    const xmlResults = groupResults.filter((r) => r.format === 'xml' && !r.error);
    const naturalResults = groupResults.filter(
      (r) => r.format === 'natural' && !r.error
    );

    if (xmlResults.length === 0 || naturalResults.length === 0) continue;

    const xmlAvgLength =
      xmlResults.reduce((sum, r) => sum + r.response.length, 0) /
      xmlResults.length;
    const naturalAvgLength =
      naturalResults.reduce((sum, r) => sum + r.response.length, 0) /
      naturalResults.length;
    const xmlAvgLatency =
      xmlResults.reduce((sum, r) => sum + r.latency_ms, 0) / xmlResults.length;
    const naturalAvgLatency =
      naturalResults.reduce((sum, r) => sum + r.latency_ms, 0) /
      naturalResults.length;
    const xmlAvgTokens =
      xmlResults.reduce((sum, r) => sum + r.output_tokens, 0) / xmlResults.length;
    const naturalAvgTokens =
      naturalResults.reduce((sum, r) => sum + r.output_tokens, 0) /
      naturalResults.length;

    // Extract category and level from prompt_id (e.g., "CG-M1" -> "code-generation", "medium")
    const parts = promptId.split('-');
    const categoryMap: Record<string, string> = {
      CG: 'code-generation',
      MA: 'mathematics',
      RE: 'reasoning',
      CM: 'complex-multi-step',
    };
    const levelMap: Record<string, string> = {
      S: 'simple',
      M: 'medium',
      C: 'complex',
    };

    analysis.push({
      prompt_id: promptId,
      category: categoryMap[parts[0]] || parts[0],
      level: levelMap[parts[1]?.[0]] || 'unknown',
      model,
      xml_avg_response_length: xmlAvgLength,
      natural_avg_response_length: naturalAvgLength,
      xml_avg_latency: xmlAvgLatency,
      natural_avg_latency: naturalAvgLatency,
      xml_avg_output_tokens: xmlAvgTokens,
      natural_avg_output_tokens: naturalAvgTokens,
      response_length_diff_pct:
        ((xmlAvgLength - naturalAvgLength) / naturalAvgLength) * 100,
      latency_diff_pct:
        ((xmlAvgLatency - naturalAvgLatency) / naturalAvgLatency) * 100,
    });
  }

  return analysis;
}

function generateReport(analysis: AnalysisResult[]): string {
  let report = '# XML vs Natural Language Prompting Analysis\n\n';

  // Overall statistics
  report += '## Overall Statistics\n\n';

  const xmlBetter = analysis.filter((a) => a.response_length_diff_pct > 5).length;
  const naturalBetter = analysis.filter(
    (a) => a.response_length_diff_pct < -5
  ).length;
  const similar = analysis.length - xmlBetter - naturalBetter;

  report += `| Metric | Value |\n`;
  report += `|--------|-------|\n`;
  report += `| Total prompt-model pairs | ${analysis.length} |\n`;
  report += `| XML produced longer responses (>5%) | ${xmlBetter} |\n`;
  report += `| Natural produced longer responses (>5%) | ${naturalBetter} |\n`;
  report += `| Similar length (±5%) | ${similar} |\n\n`;

  // By model
  report += '## By Model\n\n';
  const models = [...new Set(analysis.map((a) => a.model))];

  for (const model of models) {
    const modelAnalysis = analysis.filter((a) => a.model === model);
    const avgXmlLatency =
      modelAnalysis.reduce((sum, a) => sum + a.xml_avg_latency, 0) /
      modelAnalysis.length;
    const avgNaturalLatency =
      modelAnalysis.reduce((sum, a) => sum + a.natural_avg_latency, 0) /
      modelAnalysis.length;
    const avgXmlTokens =
      modelAnalysis.reduce((sum, a) => sum + a.xml_avg_output_tokens, 0) /
      modelAnalysis.length;
    const avgNaturalTokens =
      modelAnalysis.reduce((sum, a) => sum + a.natural_avg_output_tokens, 0) /
      modelAnalysis.length;

    report += `### ${model}\n\n`;
    report += `| Metric | XML | Natural | Difference |\n`;
    report += `|--------|-----|---------|------------|\n`;
    report += `| Avg Latency (ms) | ${avgXmlLatency.toFixed(0)} | ${avgNaturalLatency.toFixed(0)} | ${((avgXmlLatency - avgNaturalLatency) / avgNaturalLatency * 100).toFixed(1)}% |\n`;
    report += `| Avg Output Tokens | ${avgXmlTokens.toFixed(0)} | ${avgNaturalTokens.toFixed(0)} | ${((avgXmlTokens - avgNaturalTokens) / avgNaturalTokens * 100).toFixed(1)}% |\n\n`;
  }

  // By category
  report += '## By Category\n\n';
  const categories = [...new Set(analysis.map((a) => a.category))];

  for (const category of categories) {
    const catAnalysis = analysis.filter((a) => a.category === category);
    const avgLengthDiff =
      catAnalysis.reduce((sum, a) => sum + a.response_length_diff_pct, 0) /
      catAnalysis.length;

    report += `### ${category}\n\n`;
    report += `- Avg response length difference: ${avgLengthDiff > 0 ? '+' : ''}${avgLengthDiff.toFixed(1)}% (XML vs Natural)\n`;
    report += `- Sample size: ${catAnalysis.length} prompt-model pairs\n\n`;
  }

  // By complexity level
  report += '## By Complexity Level\n\n';
  const levels = [...new Set(analysis.map((a) => a.level))];

  for (const level of levels) {
    const levelAnalysis = analysis.filter((a) => a.level === level);
    const avgLatencyDiff =
      levelAnalysis.reduce((sum, a) => sum + a.latency_diff_pct, 0) /
      levelAnalysis.length;

    report += `### ${level}\n\n`;
    report += `- Avg latency difference: ${avgLatencyDiff > 0 ? '+' : ''}${avgLatencyDiff.toFixed(1)}% (XML vs Natural)\n`;
    report += `- Sample size: ${levelAnalysis.length} prompt-model pairs\n\n`;
  }

  // Key observations
  report += '## Key Observations\n\n';
  report += 'TODO: Fill in after reviewing results\n\n';
  report += '1. \n';
  report += '2. \n';
  report += '3. \n\n';

  return report;
}

function main() {
  const args = process.argv.slice(2);
  const phase = args[0] || 'pilot';

  console.log(`Analyzing results for phase: ${phase}\n`);

  const results = loadResults(phase);
  if (results.length === 0) {
    console.log('No results to analyze');
    return;
  }

  console.log(`Loaded ${results.length} experiment results`);

  const analysis = analyzeByPrompt(results);
  console.log(`Analyzed ${analysis.length} prompt-model pairs\n`);

  // Save analysis
  const analysisPath = path.join(RESULTS_DIR, phase, 'analysis.json');
  fs.writeFileSync(analysisPath, JSON.stringify(analysis, null, 2));
  console.log(`Analysis saved to: ${analysisPath}`);

  // Generate and save report
  const report = generateReport(analysis);
  const reportPath = path.join(RESULTS_DIR, phase, 'report.md');
  fs.writeFileSync(reportPath, report);
  console.log(`Report saved to: ${reportPath}`);

  // Print report to console
  console.log('\n' + '='.repeat(50) + '\n');
  console.log(report);
}

main();
