import { createCriterion, CriterionType } from '../models/criterion.js';
import { createAlternative } from '../models/alternative.js';

export function getDefaultCriteria() {
  return [
    createCriterion('price', 'Ціна (USD)', CriterionType.MINIMIZE, 0.25, 'USD',
      'Нижча ціна зменшує фінансове навантаження при виборі спорядження.'),
    createCriterion('performance', 'Продуктивність', CriterionType.MAXIMIZE, 0.25, 'pts',
      'Вища продуктивність означає кращий контроль, швидкість та відгук на трасі.'),
    createCriterion('weight', 'Вага', CriterionType.MINIMIZE, 0.20, 'кг',
      'Легше спорядження зменшує втому та полегшує транспортування.'),
    createCriterion('versatility', 'Універсальність трас', CriterionType.MAXIMIZE, 0.15, '/10',
      'Вища універсальність дозволяє комфортно кататись на різних типах трас і снігу.'),
    createCriterion('beginner', 'Доступність для початківців', CriterionType.MAXIMIZE, 0.15, '/10',
      'Вищий показник означає простіше освоєння для новачків та ширшу аудиторію.'),
  ];
}

export function getDefaultAlternatives() {
  return [
    createAlternative('rossignol_exp86', 'Rossignol Experience 86',
      { price: 550, performance: 82, weight: 2.1, versatility: 8.5, beginner: 7.0 },
      'Популярні all-mountain лижі середнього класу, підходять для різних умов.'),
    createAlternative('salomon_qst98', 'Salomon QST 98',
      { price: 720, performance: 88, weight: 2.3, versatility: 9.2, beginner: 6.5 },
      'Широкі лижі для фрірайду та цілини, відмінна плавучість у глибокому снігу.'),
    createAlternative('burton_custom', 'Burton Custom (сноуборд)',
      { price: 650, performance: 85, weight: 2.5, versatility: 8.8, beginner: 7.5 },
      'Культова модель сноуборду з відмінним балансом між контролем та свободою.'),
    createAlternative('atomic_redster_x9', 'Atomic Redster X9',
      { price: 950, performance: 95, weight: 1.9, versatility: 6.5, beginner: 4.0 },
      'Спортивні гоночні лижі для досвідчених спортсменів, максимальна швидкість на трасі.'),
    createAlternative('head_kore99', 'Head Kore 99',
      { price: 480, performance: 78, weight: 1.8, versatility: 8.0, beginner: 8.5 },
      'Легкі універсальні лижі для початківців та аматорів, зручні та прощаючі помилки.'),
  ];
}
