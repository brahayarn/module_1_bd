import { DecisionMatrix } from '../models/decisionMatrix.js';
import { createAlternative } from '../models/alternative.js';
import { WSMMethod } from './wsmMethod.js';
import { TOPSISMethod } from './topsisMethod.js';

export class DSSService {
  constructor(repository, reporter) {
    this._repo = repository;
    this._reporter = reporter;
    this._wsm = new WSMMethod();
    this._topsis = new TOPSISMethod();
  }

  async getMatrix() {
    return new DecisionMatrix(await this._repo.listAlternatives(), await this._repo.listCriteria());
  }

  async runAnalysis() {
    const matrix = await this.getMatrix();
    const errors = matrix.validate();
    if (errors.length > 0) {
      errors.forEach(e => this._reporter.error(e));
      return null;
    }

    const wsm = this._wsm.run(matrix);
    const topsis = this._topsis.run(matrix);

    const alts = await this._repo.listAlternatives();
    this._reporter.displayWSMResults(wsm, alts);
    this._reporter.displayTOPSISResults(topsis, alts);
    this._reporter.displayComparison(wsm, topsis, alts);

    return { wsm, topsis };
  }

  async explainDecision(wsmResult, topsisResult, altId) {
    const criteria = await this._repo.listCriteria();
    const alt = await this._repo.getAlternative(altId);
    if (!alt) throw new Error(`Alternative '${altId}' not found`);

    const alts = await this._repo.listAlternatives();
    const n = alts.length;
    const wsmRank = wsmResult.ranking.findIndex(([id]) => id === altId) + 1;
    const topsisRank = topsisResult.ranking.findIndex(([id]) => id === altId) + 1;
    const wsmScore = wsmResult.scores[altId];
    const topsisScore = topsisResult.scores[altId];

    const lines = [];

    lines.push(`Спорядження: ${alt.name}`);
    lines.push(`WSM rank: #${wsmRank}/${n}  (score: ${wsmScore.toFixed(4)})`);
    lines.push(`TOPSIS rank: #${topsisRank}/${n}  (closeness C* = ${topsisScore.toFixed(4)})`);
    lines.push('');

    lines.push('Нормалізовані оцінки по критеріях (WSM):');
    const contributions = criteria.map(crit => {
      const norm = wsmResult.normalizedMatrix[altId][crit.id];
      const contribution = norm * crit.weight;
      return { crit, norm, contribution };
    });
    contributions.sort((a, b) => b.contribution - a.contribution);
    for (const { crit, norm, contribution } of contributions) {
      const bar = '█'.repeat(Math.round(norm * 10)) + '░'.repeat(10 - Math.round(norm * 10));
      lines.push(`  ${crit.name.padEnd(28)} [${bar}] ${(norm * 100).toFixed(1).padStart(5)}%  внесок: ${contribution.toFixed(4)}`);
    }
    lines.push('');

    const ranked = criteria.map(crit => {
      const altNorm = wsmResult.normalizedMatrix[altId][crit.id];
      const allNorms = alts.map(a => wsmResult.normalizedMatrix[a.id][crit.id]);
      const sortedDesc = [...allNorms].sort((a, b) => b - a);
      const rank = sortedDesc.indexOf(altNorm) + 1;
      return { crit, rank };
    });

    const strengths = ranked.filter(r => r.rank <= 2);
    const weaknesses = ranked.filter(r => r.rank >= n - 1);

    if (strengths.length > 0) {
      lines.push('Сильні сторони (топ-2 за критерієм):');
      for (const { crit, rank } of strengths) {
        lines.push(`  + ${crit.name}: #${rank}/${n}. ${crit.description}`);
      }
      lines.push('');
    }

    if (weaknesses.length > 0) {
      lines.push('Слабкі сторони (останні за критерієм):');
      for (const { crit, rank } of weaknesses) {
        lines.push(`  - ${crit.name}: #${rank}/${n}. ${crit.description}`);
      }
      lines.push('');
    }

    lines.push('Деталі TOPSIS:');
    lines.push(`  Відстань до ідеалу  (D+): ${topsisResult.distanceToBest[altId].toFixed(6)}`);
    lines.push(`  Відстань до антиідеалу (D-): ${topsisResult.distanceToWorst[altId].toFixed(6)}`);
    lines.push(`  Близькість до ідеалу: ${(topsisScore * 100).toFixed(1)}%`);
    lines.push('');

    const bestId = wsmResult.bestAlternativeId;
    if (altId !== bestId) {
      const best = await this._repo.getAlternative(bestId);
      lines.push(`Порівняння з найкращим (${best.name}):`);
      for (const crit of criteria) {
        const diff = alt.values[crit.id] - best.values[crit.id];
        if (diff === 0) continue;
        const sign = diff > 0 ? '+' : '';
        lines.push(`  ${crit.name}: ${sign}${diff.toFixed(2)} ${crit.unit}`);
      }
    }

    return lines.join('\n');
  }

  async addAlternative(id, name, values, description) {
    const alt = createAlternative(id, name, values, description);
    await this._repo.addAlternative(alt);
    this._reporter.success(`Альтернативу '${name}' додано.`);
  }

  async removeAlternative(id) {
    await this._repo.removeAlternative(id);
    this._reporter.success(`Альтернативу '${id}' видалено.`);
  }

  async updateCriterionWeight(id, weight) {
    await this._repo.updateCriterionWeight(id, weight);
    this._reporter.success(`Вагу '${id}' оновлено. Інші ваги перераховано пропорційно.`);
  }
}
