import chalk from 'chalk';
import Table from 'cli-table3';

const BAR_WIDTH = 20;

function scoreBar(score) {
  const filled = Math.round(score * BAR_WIDTH);
  return chalk.green('█'.repeat(filled)) + chalk.gray('░'.repeat(BAR_WIDTH - filled));
}

function medal(rank) {
  if (rank === 1) return chalk.yellow(' #1');
  if (rank === 2) return chalk.white(' #2');
  if (rank === 3) return chalk.hex('#cd7f32')(' #3');
  return chalk.gray(` #${rank}`);
}

function header(text) {
  const line = '─'.repeat(text.length + 4);
  console.log('\n' + chalk.cyan(`┌${line}┐`));
  console.log(chalk.cyan('│  ') + chalk.bold.white(text) + chalk.cyan('  │'));
  console.log(chalk.cyan(`└${line}┘`));
}

function panel(title, body) {
  const lines = body.split('\n');
  const width = Math.max(title.length, ...lines.map(l => l.length)) + 4;
  const hr = '─'.repeat(width);
  console.log('\n' + chalk.blue(`┌${hr}┐`));
  const pad = ' '.repeat(Math.floor((width - title.length) / 2));
  console.log(chalk.blue('│') + pad + chalk.bold.cyan(title) + pad + chalk.blue('│'));
  console.log(chalk.blue(`├${hr}┤`));
  for (const line of lines) {
    const right = width - line.length;
    console.log(chalk.blue('│') + ' ' + line + ' '.repeat(right - 1) + chalk.blue('│'));
  }
  console.log(chalk.blue(`└${hr}┘`));
}

export const reporter = {
  welcome() {
    console.clear();
    console.log(chalk.bold.cyan('\n╔══════════════════════════════════════════════════════╗'));
    console.log(chalk.bold.cyan('║') + chalk.bold.white('     DSS — Вибір гірськолижного спорядження      ') + chalk.bold.cyan('║'));
    console.log(chalk.bold.cyan('╚══════════════════════════════════════════════════════╝'));
    console.log(chalk.gray('  Система підтримки прийняття рішень | Методи: WSM & TOPSIS\n'));
  },

  displayAlternatives(alternatives) {
    header('Альтернативи  (Множина A)');
    const t = new Table({
      head: [chalk.cyan('#'), chalk.cyan('ID'), chalk.cyan('Назва'), chalk.cyan('Опис')],
      colWidths: [4, 22, 28, 46],
      wordWrap: true,
    });
    alternatives.forEach((a, i) => t.push([i + 1, a.id, chalk.white(a.name), chalk.gray(a.description)]));
    console.log(t.toString());
  },

  displayCriteria(criteria) {
    header('Критерії  (Множина C)');
    const t = new Table({
      head: [chalk.cyan('#'), chalk.cyan('Назва'), chalk.cyan('Тип'), chalk.cyan('Вага'), chalk.cyan('Одиниця'), chalk.cyan('Опис')],
      colWidths: [4, 28, 11, 8, 9, 34],
      wordWrap: true,
    });
    criteria.forEach((c, i) => {
      const typeStr = c.type === 'maximize' ? chalk.green('↑ max') : chalk.red('↓ min');
      t.push([i + 1, chalk.white(c.name), typeStr, chalk.yellow(c.weight.toFixed(2)), c.unit, chalk.gray(c.description)]);
    });
    console.log(t.toString());
    const sum = criteria.reduce((s, c) => s + c.weight, 0);
    console.log(chalk.gray(`  Сума ваг: ${sum.toFixed(4)} ${Math.abs(sum - 1) < 0.001 ? chalk.green('✓') : chalk.red('✗ (має бути 1.0)')}`));
  },

  displayDecisionMatrix(matrix) {
    header('Матриця оцінювання');
    const { alternatives, criteria } = matrix;
    const head = [chalk.cyan('Альтернатива'), ...criteria.map(c => chalk.cyan(c.name + '\n' + c.unit))];
    const colWidths = [26, ...criteria.map(() => 14)];
    const t = new Table({ head, colWidths, wordWrap: true });

    for (const alt of alternatives) {
      const row = [chalk.white(alt.name)];
      for (const crit of criteria) {
        const val = alt.values[crit.id];
        row.push(val !== undefined ? String(val) : chalk.red('N/A'));
      }
      t.push(row);
    }
    console.log(t.toString());
  },

  displayWSMResults(result, alternatives) {
    header('WSM — Метод зваженої суми');
    const t = new Table({
      head: [chalk.cyan('Ранг'), chalk.cyan('Спорядження'), chalk.cyan('Оцінка'), chalk.cyan('Візуалізація')],
      colWidths: [7, 30, 10, BAR_WIDTH + 4],
    });
    result.ranking.forEach(([altId, score], i) => {
      const alt = alternatives.find(a => a.id === altId);
      t.push([medal(i + 1), chalk.white(alt.name), chalk.yellow(score.toFixed(4)), scoreBar(score)]);
    });
    console.log(t.toString());
    const best = alternatives.find(a => a.id === result.bestAlternativeId);
    console.log(chalk.green(`\n  Найкращий вибір: ${chalk.bold(best.name)}`));
  },

  displayTOPSISResults(result, alternatives) {
    header('TOPSIS — Коефіцієнт близькості');
    const t = new Table({
      head: [chalk.cyan('Ранг'), chalk.cyan('Спорядження'), chalk.cyan('C*'), chalk.cyan('D+'), chalk.cyan('D-'), chalk.cyan('Візуалізація')],
      colWidths: [7, 30, 10, 10, 10, BAR_WIDTH + 4],
    });
    result.ranking.forEach(([altId, score], i) => {
      const alt = alternatives.find(a => a.id === altId);
      t.push([
        medal(i + 1),
        chalk.white(alt.name),
        chalk.yellow(score.toFixed(4)),
        chalk.red(result.distanceToBest[altId].toFixed(4)),
        chalk.green(result.distanceToWorst[altId].toFixed(4)),
        scoreBar(score),
      ]);
    });
    console.log(t.toString());
    const best = alternatives.find(a => a.id === result.bestAlternativeId);
    console.log(chalk.green(`\n  Найкращий вибір: ${chalk.bold(best.name)}`));
  },

  displayComparison(wsm, topsis, alternatives) {
    header('Порівняння методів: WSM vs TOPSIS');
    const t = new Table({
      head: [
        chalk.cyan('WSM Ранг'), chalk.cyan('Спорядження (WSM)'), chalk.cyan('Оцінка WSM'),
        chalk.cyan('TOPSIS Ранг'), chalk.cyan('Спорядження (TOPSIS)'), chalk.cyan('C*'),
      ],
      colWidths: [10, 28, 11, 12, 28, 10],
    });

    const n = wsm.ranking.length;
    for (let i = 0; i < n; i++) {
      const [wAltId, wScore] = wsm.ranking[i];
      const [tAltId, tScore] = topsis.ranking[i];
      const wName = alternatives.find(a => a.id === wAltId).name;
      const tName = alternatives.find(a => a.id === tAltId).name;
      const agree = wAltId === tAltId;
      const rankCell = agree ? chalk.green(`#${i + 1} ✓`) : chalk.yellow(`#${i + 1} ≠`);
      t.push([medal(i + 1), chalk.white(wName), wScore.toFixed(4), rankCell, chalk.white(tName), tScore.toFixed(4)]);
    }
    console.log(t.toString());

    const agreements = wsm.ranking.filter(([id], i) => topsis.ranking[i][0] === id).length;
    console.log(chalk.gray(`\n  Збіг рангів: ${agreements}/${n} позицій співпадають між методами`));
    if (wsm.bestAlternativeId === topsis.bestAlternativeId) {
      const best = alternatives.find(a => a.id === wsm.bestAlternativeId);
      console.log(chalk.green(`  Обидва методи погоджуються: ${chalk.bold(best.name)} — найкращий вибір.`));
    } else {
      const w = alternatives.find(a => a.id === wsm.bestAlternativeId);
      const tp = alternatives.find(a => a.id === topsis.bestAlternativeId);
      console.log(chalk.yellow(`  Методи розходяться: WSM → ${chalk.bold(w.name)}, TOPSIS → ${chalk.bold(tp.name)}`));
    }
  },

  displayExplanation(text) {
    panel('Пояснення рішення', text);
  },

  success(msg) {
    console.log(chalk.green(`\n  ✓ ${msg}`));
  },

  error(msg) {
    console.log(chalk.red(`\n  ✗ ${msg}`));
  },

  info(msg) {
    console.log(chalk.gray(`\n  ℹ ${msg}`));
  },
};
