import { type CharacterScript } from './types'

export const slabTheKiller: CharacterScript = {
  id: 'slab-the-killer',
  name: 'Slab the Killer',
  maxLife: 8,
  ability: 'Once per turn, you can use a Beer to double the damage of a (1) or (2).',
  rules: [
    'Once per turn, spend Beer to make one Bull\'s Eye deal +1 damage.',
  ],
}
