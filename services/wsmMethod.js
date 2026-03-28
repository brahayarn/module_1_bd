import { CriterionType } from '../models/criterion.js';

export class WSMMethod {
  run(matrix) {
    const { alternatives, criteria } = matrix;
    const normalized = this._normalize(matrix);

    const scores = {};
    for (const alt of alternatives) {
      scores[alt.id] = criteria.reduce((sum, crit) => {
        return sum + normalized[alt.id][crit.id] * crit.weight;
      }, 0);
    }

    const ranking = Object.entries(scores).sort((a, b) => b[1] - a[1]);

    return {
      method: 'WSM',
      scores,
      normalizedMatrix: normalized,
      ranking,
      bestAlternativeId: ranking[0][0],
    };
  }

  _normalize(matrix) {
    const { alternatives, criteria } = matrix;
    const normalized = {};

    for (const alt of alternatives) normalized[alt.id] = {};

    for (const crit of criteria) {
      const col = alternatives.map(a => a.values[crit.id]);
      const min = Math.min(...col);
      const max = Math.max(...col);
      const range = max - min;

      for (const alt of alternatives) {
        const x = alt.values[crit.id];
        if (range === 0) {
          normalized[alt.id][crit.id] = 1.0;
        } else if (crit.type === CriterionType.MAXIMIZE) {
          normalized[alt.id][crit.id] = (x - min) / range;
        } else {
          normalized[alt.id][crit.id] = (max - x) / range;
        }
      }
    }

    return normalized;
  }
}
