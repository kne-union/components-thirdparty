let rowSeed = 0;
export const createRowId = () => `row-${(rowSeed += 1)}`;

export const getEmptyDefaultValue = type => (type === 'boolean' ? false : type === 'number' ? null : '');
