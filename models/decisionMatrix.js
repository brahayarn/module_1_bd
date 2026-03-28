export class DecisionMatrix {
  constructor(alternatives, criteria) {
    this.alternatives = alternatives;
    this.criteria = criteria;
  }

  getValue(altId, critId) {
    const alt = this.alternatives.find(a => a.id === altId);
    if (!alt) throw new Error(`Alternative '${altId}' not found`);
    if (!(critId in alt.values)) throw new Error(`Criterion '${critId}' not found in alternative '${altId}'`);
    return alt.values[critId];
  }

  getColumn(critId) {
    return this.alternatives.map(a => a.values[critId]);
  }

  getRow(altId) {
    return this.criteria.map(c => this.getValue(altId, c.id));
  }

  validate() {
    const errors = [];

    const weightSum = this.criteria.reduce((s, c) => s + c.weight, 0);
    if (Math.abs(weightSum - 1.0) > 0.001) {
      errors.push(`Criterion weights sum to ${weightSum.toFixed(4)}, expected 1.0`);
    }

    for (const alt of this.alternatives) {
      for (const crit of this.criteria) {
        if (!(crit.id in alt.values)) {
          errors.push(`Alternative '${alt.name}' is missing value for criterion '${crit.name}'`);
        }
      }
    }

    if (this.alternatives.length === 0) errors.push('No alternatives defined');
    if (this.criteria.length === 0) errors.push('No criteria defined');

    return errors;
  }
}
