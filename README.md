# XML vs Natural Language Prompting: An Experimental Comparison

A controlled experiment comparing XML-structured prompts against natural language prompts across Claude and Gemini models.

## Key Findings (Pilot Phase)

| Model | XML Token Savings | XML Latency Improvement |
|-------|-------------------|------------------------|
| **Claude Sonnet 4** | **17.3% fewer** | **19.0% faster** |
| Gemini 2.5 Flash | 3.6% fewer | 2.6% faster |

**Best performing category**: Code Generation (35.6% token reduction on Claude)

> **Note**: LLMs are stochastic in nature. Results will vary between runs and users due to temperature sampling, model updates, and other factors. This repository provides the methodology to reproduce the experiment—your results may differ.

## Experiment Categories

| Category | Description | Prompts |
|----------|-------------|---------|
| **Code Generation** | Data structures, algorithms, debugging | 9 prompts |
| **Mathematics** | Calculus, algebra, proofs | 9 prompts |
| **Reasoning** | Logic puzzles, deduction | 9 prompts |
| **Complex Multi-Step** | Chained reasoning, system design | 9 prompts |

Each category has 3 difficulty levels (simple, medium, complex) with 3 prompts each.

## Models Tested

- **Claude Sonnet 4**: `claude-sonnet-4-20250514`
- **Gemini 2.5 Flash**: `gemini-2.5-flash`

## Prompt Format Comparison

**XML Format:**
```xml
<task>
  <objective>Implement a Trie with autocomplete</objective>
  <language>Python</language>
  <requirements>
    <requirement>insert(word): Add word to trie</requirement>
    <requirement>search(word): Check if word exists</requirement>
    <requirement>autocomplete(prefix, limit): Return matching words</requirement>
  </requirements>
  <constraints>
    <constraint>Lexicographical ordering</constraint>
    <constraint>Include type hints</constraint>
  </constraints>
  <output_format>Only the class code</output_format>
</task>
```

**Natural Language Format:**
```
Implement a Trie data structure with autocomplete functionality in Python.
Include insert(word), search(word), and autocomplete(prefix, limit) methods.
Return words in lexicographical order. Use type hints. Return only the class code.
```

## Quick Start

```bash
# Clone the repository
git clone https://github.com/nsameerd/xml-vs-natural-prompting.git
cd xml-vs-natural-prompting

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with your API keys (if using API directly)

# Run pilot experiment (144 calls)
npm run pilot

# Run expanded experiment (720 calls)
npm run expand

# Analyze results
npm run analyze
```

## Repository Structure

```
xml-vs-natural-prompting/
├── prompts/
│   ├── code-generation/
│   │   ├── simple/    # CG-S1.json, CG-S2.json, CG-S3.json
│   │   ├── medium/    # CG-M1.json, CG-M2.json, CG-M3.json
│   │   └── complex/   # CG-C1.json, CG-C2.json, CG-C3.json
│   ├── mathematics/   # MA-S1 through MA-C3
│   ├── reasoning/     # RE-S1 through RE-C3
│   └── complex-multi-step/  # CM-S1 through CM-C3
├── src/
│   ├── run-experiment.ts    # Main experiment runner
│   ├── runners/
│   │   ├── claude-runner.ts # Claude CLI integration
│   │   └── gemini-runner.ts # Gemini CLI integration
│   └── types.ts             # TypeScript interfaces
├── package.json
└── tsconfig.json
```

## Experiment Phases

| Phase | Prompts | Runs/Prompt | Total Experiments |
|-------|---------|-------------|-------------------|
| **Pilot** | 12 (medium only) | 3 | 144 |
| **Expand** | 36 (all levels) | 5 | 720 |
| **Full** | 36 (all levels) | 5 | 720 |

## Prompt Schema

Each prompt JSON file follows this schema:

```typescript
interface Prompt {
  id: string;           // e.g., "CG-M1"
  category: string;     // e.g., "code-generation"
  level: 'simple' | 'medium' | 'complex';
  title: string;        // Human-readable task name
  xml: string;          // XML-formatted prompt
  natural: string;      // Natural language prompt
  evaluation: {
    type: string;       // e.g., "code", "math", "reasoning"
    checks: string[];   // Validation criteria
  };
}
```

## Configuration

Edit `src/types.ts` to customize experiment parameters:

```typescript
export const PHASE_CONFIG = {
  pilot: {
    runs_per_prompt: 3,
    models: ['claude-sonnet-4-20250514', 'gemini-2.5-flash'],
    levels: ['medium'],
  },
  expand: {
    runs_per_prompt: 5,
    models: ['claude-sonnet-4-20250514', 'gemini-2.5-flash'],
    levels: ['simple', 'medium', 'complex'],
  },
};
```

## CLI Requirements

This experiment uses CLI tools rather than direct API calls:

- **Claude**: Install [Claude Code CLI](https://claude.ai/claude-code)
- **Gemini**: Install [Gemini CLI](https://github.com/google-gemini/gemini-cli)

Both CLIs handle authentication through their own mechanisms.

## Results (Not Included)

Results are excluded from this repository (see `.gitignore`). Run the experiments yourself to generate results in the `results/` directory.

## Related Article

For detailed analysis and practical recommendations, see: [XML vs Natural Language Prompts: An Experimental Comparison](https://mathematicon.com/vibe-coding/xml-vs-natural-language-prompting-experiment)

## License

MIT

## Author

[@nsameerd](https://github.com/nsameerd)
