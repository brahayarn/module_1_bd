export const CriterionType = Object.freeze({
  MAXIMIZE: 'maximize',
  MINIMIZE: 'minimize',
});

export function createCriterion(id, name, type, weight, unit, description) {
  if (!Object.values(CriterionType).includes(type)) {
    throw new Error(`Invalid criterion type: '${type}'. Must be 'maximize' or 'minimize'.`);
  }
  if (weight <= 0 || weight > 1) {
    throw new Error(`Criterion '${id}' weight must be in (0, 1], got ${weight}`);
  }
  return Object.freeze({ id, name, type, weight, unit, description });
}
