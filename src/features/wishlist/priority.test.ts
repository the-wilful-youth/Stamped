import { expect, test } from 'vitest'
import { groupByPriority, priorityLabel } from './priority'

test('groups High to Unset, sorted by name, skipping empty groups', () => {
  const groups = groupByPriority([
    { name: 'Puri', priority: null },
    { name: 'Kedarnath', priority: 1 },
    { name: 'Badrinath', priority: 1 },
    { name: 'Hampi', priority: 3 },
  ])
  expect(groups.map((g) => [priorityLabel(g.priority), g.items.map((i) => i.name)])).toEqual([
    ['High', ['Badrinath', 'Kedarnath']],
    ['Low', ['Hampi']],
    ['Unset', ['Puri']],
  ])
})
