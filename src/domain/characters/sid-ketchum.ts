import { type CharacterScript } from './types'

export const sidKetchum: CharacterScript = {
  id: 'sid-ketchum',
  name: 'Sid Ketchum',
  maxLife: 8,
  ability: 'At the start of your turn, you may give 1 HP to any player (including yourself).',
  rules: [
    'At turn start, may transfer 1 HP to any player.',
  ],
}
