# XML vs Natural Language Prompting: An Experimental Comparison

A rigorous experimental study comparing XML-structured prompts against natural language prompts across Claude and Gemini models.

## Research Questions

1. Does XML structuring improve task completion accuracy?
2. Which task categories benefit most from structured prompts?
3. How do different models respond to prompt formatting?
4. Is the additional token cost of XML justified by improved results?

## Experiment Categories

| Category | Description | Complexity Levels |
|----------|-------------|-------------------|
| **Code Generation** | Function writing, debugging, algorithm implementation | Simple → Complex |
| **Mathematics** | Calculus, algebra, proofs, optimization | Simple → Complex |
| **Reasoning** | Logic puzzles, deduction, constraint satisfaction | Simple → Complex |
| **Complex Multi-Step** | Chained reasoning with dependencies | Simple → Complex |

## Methodology

### Models Tested
- **Claude**: claude-sonnet-4-20250514
- **Gemini**: gemini-2.0-flash (via CLI)

### Phases
1. **Pilot Phase**: 4 prompts × 2 formats × 2 models × 3 runs = 48 calls
2. **Expand Phase**: 12 prompts × 2 formats × 2 models × 5 runs = 240 calls
3. **Full Phase**: 36 prompts × 2 formats × 2 models × 5 runs = 720 calls

### Evaluation Metrics
- Task completion accuracy (0-100%)
- Constraint adherence rate
- Output quality score (1-5)
- Token efficiency

## Repository Structure

```
├── src/
│   ├── runners/          # API runners for Claude and Gemini
│   ├── evaluators/       # Scoring logic
│   └── analyze.ts        # Analysis scripts
├── prompts/              # All experiment prompts (XML + Natural pairs)
├── results/              # Raw outputs from experiments
└── audits/               # Phase audit reports
```

## Usage

```bash
# Install dependencies
npm install

# Copy and configure environment
cp .env.example .env.local
# Add your ANTHROPIC_API_KEY

# Run experiments by phase
npm run pilot     # Phase 1: Pilot (48 calls)
npm run expand    # Phase 2: Expand (240 calls)
npm run full      # Phase 3: Full (720 calls)

# Analyze results
npm run analyze
```

## Audit Checkpoints

- **Audit 1** (Post-Pilot): Validate methodology, check for issues
- **Audit 2** (Post-Expand): Early pattern analysis, adjust if needed
- **Audit 3** (Final): Full statistical analysis, observations

## Author

[@nsameerd](https://github.com/nsameerd)

## License

MIT
