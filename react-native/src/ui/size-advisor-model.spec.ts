import { askedFields, runSizeAdvisor, sizeAdvisorApplies } from './size-advisor-model.js';
import type { PublicSizeChartResponse } from '../vendor/size-chart.js';

const ANSWER: PublicSizeChartResponse = {
  chart: {
    id: 'c1',
    name: 'Tee',
    system: 'letter',
    rows: [
      { label: 'S', heightCm: [160, 170], weightKg: [55, 65] },
      { label: 'M', heightCm: [170, 178], weightKg: [65, 75] },
      { label: 'L', heightCm: [178, 186], weightKg: [75, 85] },
    ],
  },
  fit: null,
  sizes: [
    { size: 'S', variantCode: 'v-s', inStock: true },
    { size: 'M', variantCode: 'v-m', inStock: false },
    { size: 'L', variantCode: 'v-l', inStock: true },
  ],
  product: { code: 'TEE-1', category: 'Giyim > Erkek' },
};

describe('the app size advisor model', () => {
  it('applies only where a chart serves the product and there are sizes to choose between', () => {
    expect(sizeAdvisorApplies(ANSWER)).toBe(true);
    expect(sizeAdvisorApplies(null)).toBe(false);
    expect(sizeAdvisorApplies({ chart: null, fit: null, sizes: [], product: null })).toBe(false);
    expect(sizeAdvisorApplies({ ...ANSWER, sizes: ANSWER.sizes.slice(0, 1) })).toBe(false);
  });

  it('asks the measures the chart carries, in drawing order', () => {
    expect(askedFields(ANSWER)).toEqual(['heightCm', 'weightKg']);
    expect(askedFields(null)).toEqual([]);
  });

  it('asks for what is missing before it advises, and reads a comma decimal', () => {
    expect(runSizeAdvisor(ANSWER, { heightCm: '174' }, 'regular')).toEqual({
      status: 'issues',
      issues: [{ measure: 'weightKg', problem: 'empty' }],
    });
    const ok = runSizeAdvisor(ANSWER, { heightCm: '174,0', weightKg: '70' }, 'regular');
    expect(ok.status).toBe('view');
  });

  it('tells a number past the bounds and text that is no number from a blank field — the web window’s reading', () => {
    expect(runSizeAdvisor(ANSWER, { heightCm: '250', weightKg: 'abc' }, 'regular')).toEqual({
      status: 'issues',
      issues: [
        { measure: 'heightCm', problem: 'out_of_range' },
        { measure: 'weightKg', problem: 'not_a_number' },
      ],
    });
    expect(runSizeAdvisor(ANSWER, { heightCm: '174 cm', weightKg: '70 kg' }, 'regular').status).toBe('view');
  });

  it('gives the size, the sold-out line and the closest size in stock as the target — the web window’s answer', () => {
    const outcome = runSizeAdvisor(ANSWER, { heightCm: '174', weightKg: '70' }, 'regular');
    expect(outcome).toMatchObject({
      status: 'view',
      view: { kind: 'advice', label: 'M', stock: 'sold_out', target: { variantCode: 'v-l' } },
      event: { chartId: 'c1', size: 'M', confidence: 'high', inStock: false, productItemCode: 'TEE-1', category: 'Giyim > Erkek' },
    });
  });

  it('puts no measurement in the event it reports', () => {
    const outcome = runSizeAdvisor(ANSWER, { heightCm: '174', weightKg: '70' }, 'regular');
    expect(JSON.stringify(outcome.status === 'view' ? outcome.event : {})).not.toMatch(/174|70|height|weight/i);
  });
});
