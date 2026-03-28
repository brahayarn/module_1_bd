import inquirer from 'inquirer';
import chalk from 'chalk';
import { db, initDb } from './data/db.js';
import { Repository } from './data/repository.js';
import { reporter } from './output/reporter.js';
import { DSSService } from './services/dssService.js';

const repo = new Repository();
const service = new DSSService(repo, reporter);

let lastResults = null;

const MENU = [
  { name: '1. Переглянути альтернативи', value: '1' },
  { name: '2. Переглянути критерії та ваги', value: '2' },
  { name: '3. Матриця оцінювання', value: '3' },
  { name: '4. Запустити аналіз (WSM + TOPSIS)', value: '4' },
  { name: '5. Порівняти WSM vs TOPSIS', value: '5' },
  { name: '6. Пояснити рішення для спорядження', value: '6' },
  { name: '7. Додати нове спорядження', value: '7' },
  { name: '8. Змінити вагу критерію', value: '8' },
  { name: chalk.red('0. Вийти'), value: '0' },
];

async function handleViewAlternatives() {
  reporter.displayAlternatives(await repo.listAlternatives());
}

async function handleViewCriteria() {
  reporter.displayCriteria(await repo.listCriteria());
}

async function handleViewMatrix() {
  reporter.displayDecisionMatrix(await service.getMatrix());
}

async function handleRunAnalysis() {
  const results = await service.runAnalysis();
  if (results) lastResults = results;
}

async function handleCompare() {
  if (!lastResults) {
    reporter.info('Спочатку запустіть аналіз (пункт 4).');
    return;
  }
  reporter.displayComparison(lastResults.wsm, lastResults.topsis, await repo.listAlternatives());
}

async function handleExplain() {
  if (!lastResults) {
    reporter.info('Спочатку запустіть аналіз (пункт 4).');
    return;
  }
  const alts = await repo.listAlternatives();
  const { choice } = await inquirer.prompt([{
    type: 'list',
    name: 'choice',
    message: 'Оберіть спорядження для пояснення:',
    choices: alts.map(a => ({ name: a.name, value: a.id })),
  }]);
  const text = await service.explainDecision(lastResults.wsm, lastResults.topsis, choice);
  reporter.displayExplanation(text);
}

async function handleAddAlternative() {
  const criteria = await repo.listCriteria();
  const answers = await inquirer.prompt([
    { type: 'input', name: 'id', message: 'Унікальний ID (без пробілів):', validate: v => v.trim() !== '' || 'Обовʼязково' },
    { type: 'input', name: 'name', message: 'Назва:', validate: v => v.trim() !== '' || 'Обовʼязково' },
    { type: 'input', name: 'description', message: 'Короткий опис:', default: '' },
  ]);

  const values = {};
  for (const crit of criteria) {
    const { val } = await inquirer.prompt([{
      type: 'number',
      name: 'val',
      message: `${crit.name} (${crit.unit}):`,
      validate: v => (!isNaN(v) && v >= 0) || 'Має бути невідʼємним числом',
    }]);
    values[crit.id] = val;
  }

  try {
    await service.addAlternative(answers.id.trim(), answers.name.trim(), values, answers.description.trim());
    lastResults = null;
  } catch (e) {
    reporter.error(e.message);
  }
}

async function handleModifyWeight() {
  const criteria = await repo.listCriteria();
  const { critId } = await inquirer.prompt([{
    type: 'list',
    name: 'critId',
    message: 'Оберіть критерій для зміни ваги:',
    choices: criteria.map(c => ({ name: `${c.name}  (поточна: ${c.weight.toFixed(3)})`, value: c.id })),
  }]);
  const { newWeight } = await inquirer.prompt([{
    type: 'number',
    name: 'newWeight',
    message: 'Нова вага (0–1, інші перерахуються пропорційно):',
    validate: v => (v > 0 && v < 1) || 'Має бути між 0 і 1',
  }]);

  try {
    await service.updateCriterionWeight(critId, newWeight);
    reporter.displayCriteria(await repo.listCriteria());
    lastResults = null;
  } catch (e) {
    reporter.error(e.message);
  }
}

async function main() {
  try {
    await initDb();
    await repo.seedDefaults();
  } catch (e) {
    console.error(chalk.red(`\n  ✗ Не вдалось підключитись до MySQL: ${e.message}`));
    console.error(chalk.gray('  Перевір налаштування підключення у data/db.js\n'));
    process.exit(1);
  }

  reporter.welcome();

  const handlers = {
    '1': handleViewAlternatives,
    '2': handleViewCriteria,
    '3': handleViewMatrix,
    '4': handleRunAnalysis,
    '5': handleCompare,
    '6': handleExplain,
    '7': handleAddAlternative,
    '8': handleModifyWeight,
  };

  while (true) {
    const { action } = await inquirer.prompt([{
      type: 'list',
      name: 'action',
      message: chalk.bold('Оберіть пункт меню:'),
      choices: MENU,
      pageSize: 10,
    }]);

    if (action === '0') {
      await db.end();
      console.log(chalk.cyan('\n  До побачення!\n'));
      process.exit(0);
    }

    try {
      await handlers[action]();
    } catch (e) {
      reporter.error(e.message);
    }

    await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray('Натисніть Enter для продовження...') }]);
    reporter.welcome();
  }
}

main();
