import { type CharacterScript } from './types'

export const luckyDuke: CharacterScript = {
  id: 'lucky-duke',
  name: 'Lucky Duke',
  maxLife: 8,
  ability: 'You may make one extra reroll (4 total rolls instead of 3).',
  rules: [
    'Turn maximum rolls become 4.',
  ],
}
