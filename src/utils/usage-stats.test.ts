import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { DailyUsage, ModelBreakdown } from '../types/usage.ts';
import { computeMonthlyStats, deriveToolsTracked, formatAgentName } from './usage-stats.ts';

function day(overrides: Partial<DailyUsage> & { period: string }): DailyUsage {
  return {
    agent: '',
    cacheCreationTokens: 0,
    cacheReadTokens: 0,
    inputTokens: 0,
    modelBreakdowns: [],
    modelsUsed: [],
    outputTokens: 0,
    totalCost: 0,
    totalTokens: 0,
    ...overrides,
  };
}

function breakdown(modelName: string, cost: number): ModelBreakdown {
  return {
    modelName,
    cost,
    cacheCreationTokens: 0,
    cacheReadTokens: 0,
    inputTokens: 0,
    outputTokens: 0,
  };
}

describe('computeMonthlyStats', () => {
  it('sums only current-month days up to and including today', () => {
    const stats = computeMonthlyStats(
      [
        day({ period: '2026-03-10', totalCost: 10, totalTokens: 100 }),
        day({ period: '2026-03-15', totalCost: 5, totalTokens: 50 }),
        day({ period: '2026-03-16', totalCost: 100, totalTokens: 999 }), // future day
        day({ period: '2025-03-10', totalCost: 100, totalTokens: 999 }), // same month, other year
        day({ period: '2026-04-01', totalCost: 100, totalTokens: 999 }), // other month
      ],
      new Date(2026, 2, 15),
    );

    assert.equal(stats.mtd.cost, 15);
    assert.equal(stats.mtd.tokens, 150);
    assert.equal(stats.mtd.dayOfMonth, 15);
    assert.equal(stats.mtd.daysInMonth, 31);
    assert.equal(stats.mtd.monthLabel, 'March');
  });

  it('counts only days with nonzero cost as active, while still summing their tokens', () => {
    const stats = computeMonthlyStats(
      [
        day({ period: '2026-03-01', totalCost: 3, totalTokens: 10 }),
        day({ period: '2026-03-02', totalCost: 0, totalTokens: 40 }), // free day
        day({ period: '2026-03-03', totalCost: 2, totalTokens: 50 }),
      ],
      new Date(2026, 2, 10),
    );

    assert.equal(stats.mtd.activeDays, 2);
    assert.equal(stats.mtd.tokens, 100);
  });

  it('projects month-to-date pace across the full month, rounding tokens', () => {
    const stats = computeMonthlyStats(
      [day({ period: '2026-03-01', totalCost: 15, totalTokens: 1000 })],
      new Date(2026, 2, 15), // day 15 of a 31-day month
    );

    assert.equal(stats.projection.cost, (15 / 15) * 31);
    assert.equal(stats.projection.tokens, 2067); // round(1000 / 15 * 31)
  });

  it('picks the top model by cost aggregated across days, with share of total', () => {
    const stats = computeMonthlyStats(
      [
        day({
          period: '2026-03-05',
          totalCost: 4,
          modelBreakdowns: [breakdown('claude-opus-4-5', 4)],
        }),
        day({
          period: '2026-03-10',
          totalCost: 4,
          modelBreakdowns: [breakdown('claude-opus-4-5', 2), breakdown('gpt-5.2', 2)],
        }),
      ],
      new Date(2026, 2, 15),
    );

    assert.deepEqual(stats.topModel, { modelName: 'claude-opus-4-5', cost: 6, share: 0.75 });
  });

  it('reports no top model when spend exists but no model breakdowns do', () => {
    const stats = computeMonthlyStats(
      [day({ period: '2026-03-10', totalCost: 5 })],
      new Date(2026, 2, 15),
    );

    assert.equal(stats.topModel, null);
  });

  it('compares against last month at the same point in time', () => {
    const stats = computeMonthlyStats(
      [
        day({ period: '2026-03-10', totalCost: 15 }),
        day({ period: '2026-02-10', totalCost: 10 }),
        day({ period: '2026-02-20', totalCost: 100 }), // past the same-point cutoff (day 15)
      ],
      new Date(2026, 2, 15),
    );

    assert.deepEqual(stats.vsLastMonth, {
      deltaPct: 50,
      direction: 'up',
      lastSamePointCost: 10,
      lastMonthLabel: 'February',
    });
  });

  it('clamps the comparison window to shorter previous months (Mar 31 vs 28-day Feb)', () => {
    const stats = computeMonthlyStats(
      [
        day({ period: '2026-03-31', totalCost: 30 }),
        day({ period: '2026-02-27', totalCost: 5 }),
        day({ period: '2026-02-28', totalCost: 7 }),
      ],
      new Date(2026, 2, 31),
    );

    assert.deepEqual(stats.vsLastMonth, {
      deltaPct: 150,
      direction: 'up',
      lastSamePointCost: 12,
      lastMonthLabel: 'February',
    });
  });

  it('crosses the year boundary: January compares against last December', () => {
    const stats = computeMonthlyStats(
      [day({ period: '2026-01-10', totalCost: 10 }), day({ period: '2025-12-08', totalCost: 20 })],
      new Date(2026, 0, 15),
    );

    assert.deepEqual(stats.vsLastMonth, {
      deltaPct: -50,
      direction: 'down',
      lastSamePointCost: 20,
      lastMonthLabel: 'December',
    });
  });

  it('reports a flat direction when spend matches last month exactly', () => {
    const stats = computeMonthlyStats(
      [day({ period: '2026-03-10', totalCost: 10 }), day({ period: '2026-02-10', totalCost: 10 })],
      new Date(2026, 2, 15),
    );

    assert.equal(stats.vsLastMonth?.deltaPct, 0);
    assert.equal(stats.vsLastMonth?.direction, 'flat');
  });

  it('omits the comparison when last month has no data', () => {
    const stats = computeMonthlyStats(
      [day({ period: '2026-03-10', totalCost: 10 })],
      new Date(2026, 2, 15),
    );

    assert.equal(stats.vsLastMonth, null);
  });

  it('omits the comparison when last month had only zero-cost days', () => {
    const stats = computeMonthlyStats(
      [day({ period: '2026-03-10', totalCost: 10 }), day({ period: '2026-02-10', totalCost: 0 })],
      new Date(2026, 2, 15),
    );

    assert.equal(stats.vsLastMonth, null);
  });

  it('produces a coherent zero state for no usage at all', () => {
    const stats = computeMonthlyStats([], new Date(2026, 5, 10));

    assert.deepEqual(stats, {
      mtd: {
        cost: 0,
        tokens: 0,
        activeDays: 0,
        dayOfMonth: 10,
        daysInMonth: 30,
        monthLabel: 'June',
      },
      projection: { cost: 0, tokens: 0 },
      topModel: null,
      vsLastMonth: null,
    });
  });
});

describe('deriveToolsTracked', () => {
  it('lists providers in canonical order regardless of encounter order, deduped', () => {
    const { providers } = deriveToolsTracked([
      day({
        period: '2026-03-01',
        modelBreakdowns: [breakdown('gemini-3-pro-preview', 1), breakdown('gpt-5.2', 1)],
      }),
      day({
        period: '2026-03-02',
        modelBreakdowns: [breakdown('claude-opus-4-5', 1), breakdown('gpt-5.3-codex', 1)],
      }),
    ]);

    assert.deepEqual(providers, ['anthropic', 'openai', 'gemini']);
  });

  it('ignores models that map to no known provider', () => {
    const { providers } = deriveToolsTracked([
      day({ period: '2026-03-01', modelBreakdowns: [breakdown('mystery-model-9000', 1)] }),
    ]);

    assert.deepEqual(providers, []);
  });

  it('prefers metadata agents over the day-level agent, excludes "none", sorts and dedupes', () => {
    const { agents } = deriveToolsTracked([
      day({ period: '2026-03-01', agent: 'claude-code' }),
      day({
        period: '2026-03-02',
        agent: 'shadowed', // must be ignored when metadata.agents is present
        metadata: { agents: ['opencode', 'codex-cli'] },
      }),
      day({ period: '2026-03-03', agent: 'none' }),
      day({ period: '2026-03-04', agent: 'claude-code' }), // duplicate
    ]);

    assert.deepEqual(agents, ['claude-code', 'codex-cli', 'opencode']);
  });
});

describe('formatAgentName', () => {
  const cases: { input: string; expected: string }[] = [
    { input: 'claude-code', expected: 'Claude Code' },
    { input: 'codex_cli', expected: 'Codex CLI' },
    { input: 'gpt-pilot', expected: 'GPT Pilot' },
    { input: 'some_ai_tool', expected: 'Some AI Tool' },
    { input: 'glm-coding', expected: 'GLM Coding' },
    { input: 'opencode', expected: 'Opencode' },
  ];

  for (const { input, expected } of cases) {
    it(`formats "${input}" as "${expected}"`, () => {
      assert.equal(formatAgentName(input), expected);
    });
  }
});
