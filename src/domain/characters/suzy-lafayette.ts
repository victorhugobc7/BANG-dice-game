import { type CharacterScript } from './types'

export const suzyLafayette: CharacterScript = {
  id: 'suzy-lafayette',
  name: 'Suzy Lafayette',
  maxLife: 8,
  ability: 'If you did not roll any (1) or (2), you gain 2 HP.',
  rules: [
    'If no Bull\'s Eye 1 or 2 was rolled this turn, heal 2 HP.',
  ],
}
