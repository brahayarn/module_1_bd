export function createAlternative(id, name, values, description) {
  if (!id || typeof id !== 'string') throw new Error('Alternative id must be a non-empty string');
  if (!name || typeof name !== 'string') throw new Error('Alternative name must be a non-empty string');
  for (const [k, v] of Object.entries(values)) {
    if (typeof v !== 'number' || isNaN(v)) {
      throw new Error(`Value for criterion '${k}' in alternative '${id}' must be a number`);
    }
  }
  return Object.freeze({ id, name, values: Object.freeze({ ...values }), description });
}
