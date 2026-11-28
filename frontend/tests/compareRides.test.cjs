const { deepEqual } = require('node:assert/strict');
const { test } = require('node:test');

const {
  selectComparisonRides,
  toggleComparisonSelection,
} = require('../src/features/favorites/compareRides.js');

test('comparison selection toggles rides without duplicates', () => {
  deepEqual(toggleComparisonSelection([4], 4), []);
  deepEqual(toggleComparisonSelection([4], 8), [4, 8]);
});

test('comparison selection is capped at two rides', () => {
  deepEqual(toggleComparisonSelection([4, 8], 12), [4, 8]);
});

test('selected comparison rides retain selection order and skip missing rides', () => {
  const rides = [{ id: 8 }, { id: 4 }];

  deepEqual(selectComparisonRides(rides, [4, 12, 8]), [
    { id: 4 },
    { id: 8 },
  ]);
});
