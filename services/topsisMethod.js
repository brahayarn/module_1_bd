import { CriterionType } from '../models/criterion.js';

export class TOPSISMethod {
  run(matrix) {
    const { alternatives, criteria } = matrix;
    const weighted = this._weightedNormalize(matrix);
    const { idealBest, idealWorst } = this._computeIdealSolutions(weighted, criteria);

    const distanceToBest = {};
    const distanceToWorst = {};

    for (const alt of alternatives) {
      distanceToBest[alt.id] = Math.sqrt(
        criteria.reduce((sum, crit) => {
          return sum + Math.pow(weighted[alt.id][crit.id] - idealBest[crit.id], 2);
        }, 0),
      );
      distanceToWorst[alt.id] = Math.sqrt(
        criteria.reduce((sum, crit) => {
          return sum + Math.pow(weighted[alt.id][crit.id] - idealWorst[crit.id], 2);
        }, 0),
      );
    }

    const scores = {};
    for (const alt of alternatives) {
      const dPlus = distanceToBest[alt.id];
      const dMinus = distanceToWorst[alt.id];
      scores[alt.id] = dPlus + dMinus === 0 ? 0 : dMinus / (dPlus + dMinus);
    }

    const ranking = Object.entries(scores).sort((a, b) => b[1] - a[1]);

    return {
      method: 'TOPSIS',
      scores,
      weightedMatrix: weighted,
      idealBest,
      idealWorst,
      distanceToBest,
      distanceToWorst,
      ranking,
      bestAlternativeId: ranking[0][0],
    };
  }

  _weightedNormalize(matrix) {
    const { alternatives, criteria } = matrix;
    const weighted = {};
    for (const alt of alternatives) weighted[alt.id] = {};

    for (const crit of criteria) {
      const col = alternatives.map(a => a.values[crit.id]);
      const norm = Math.sqrt(col.reduce((s, v) => s + v * v, 0));

      for (const alt of alternatives) {
        const r = norm === 0 ? 0 : alt.values[crit.id] / norm;
        weighted[alt.id][crit.id] = r * crit.weight;
      }
    }

    return weighted;
  }

  _computeIdealSolutions(weighted, criteria) {
    const idealBest = {};
    const idealWorst = {};

    for (const crit of criteria) {
      const col = Object.values(weighted).map(row => row[crit.id]);

      if (crit.type === CriterionType.MAXIMIZE) {
        idealBest[crit.id] = Math.max(...col);
        idealWorst[crit.id] = Math.min(...col);
      } else {
        idealBest[crit.id] = Math.min(...col);
        idealWorst[crit.id] = Math.max(...col);
      }
    }

    return { idealBest, idealWorst };
  }
}
