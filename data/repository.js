import { db } from './db.js';
import { createCriterion } from '../models/criterion.js';
import { createAlternative } from '../models/alternative.js';
import { getDefaultCriteria, getDefaultAlternatives } from './sampleData.js';

export class Repository {
  async seedDefaults() {
    const [rows] = await db.execute('SELECT COUNT(*) as cnt FROM criteria');
    if (rows[0].cnt > 0) return;

    for (const c of getDefaultCriteria()) await this.addCriterion(c);
    for (const a of getDefaultAlternatives()) await this.addAlternative(a);
  }

  async addCriterion(criterion) {
    await db.execute(
      'INSERT INTO criteria (id, name, type, weight, unit, description) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name)',
      [criterion.id, criterion.name, criterion.type, criterion.weight, criterion.unit, criterion.description],
    );
  }

  async getCriterion(id) {
    const [rows] = await db.execute('SELECT * FROM criteria WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    const r = rows[0];
    return createCriterion(r.id, r.name, r.type, r.weight, r.unit, r.description);
  }

  async listCriteria() {
    const [rows] = await db.execute('SELECT * FROM criteria');
    return rows.map(r => createCriterion(r.id, r.name, r.type, r.weight, r.unit, r.description));
  }

  async updateCriterionWeight(id, newWeight) {
    const criteria = await this.listCriteria();
    const target = criteria.find(c => c.id === id);
    if (!target) throw new Error(`Criterion '${id}' not found`);
    if (newWeight <= 0 || newWeight >= 1) throw new Error('Weight must be in (0, 1)');

    const others = criteria.filter(c => c.id !== id);
    const scale = (1 - newWeight) / others.reduce((s, c) => s + c.weight, 0);

    await db.execute('UPDATE criteria SET weight = ? WHERE id = ?', [newWeight, id]);
    for (const c of others) {
      const scaled = parseFloat((c.weight * scale).toFixed(6));
      await db.execute('UPDATE criteria SET weight = ? WHERE id = ?', [scaled, c.id]);
    }
  }

  async addAlternative(alternative) {
    await db.execute(
      'INSERT INTO alternatives (id, name, description) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name)',
      [alternative.id, alternative.name, alternative.description],
    );
    for (const [critId, value] of Object.entries(alternative.values)) {
      await db.execute(
        'INSERT INTO alternative_values (alternative_id, criterion_id, value) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE value=VALUES(value)',
        [alternative.id, critId, value],
      );
    }
  }

  async removeAlternative(id) {
    const [rows] = await db.execute('SELECT id FROM alternatives WHERE id = ?', [id]);
    if (rows.length === 0) throw new Error(`Alternative '${id}' not found`);
    await db.execute('DELETE FROM alternative_values WHERE alternative_id = ?', [id]);
    await db.execute('DELETE FROM alternatives WHERE id = ?', [id]);
  }

  async getAlternative(id) {
    const [rows] = await db.execute('SELECT * FROM alternatives WHERE id = ?', [id]);
    if (rows.length === 0) return null;
    const [vals] = await db.execute('SELECT criterion_id, value FROM alternative_values WHERE alternative_id = ?', [id]);
    const values = Object.fromEntries(vals.map(v => [v.criterion_id, v.value]));
    const r = rows[0];
    return createAlternative(r.id, r.name, values, r.description);
  }

  async listAlternatives() {
    const [alts] = await db.execute('SELECT * FROM alternatives');
    const [vals] = await db.execute('SELECT * FROM alternative_values');
    return alts.map(a => {
      const values = Object.fromEntries(
        vals.filter(v => v.alternative_id === a.id).map(v => [v.criterion_id, v.value]),
      );
      return createAlternative(a.id, a.name, values, a.description);
    });
  }
}
