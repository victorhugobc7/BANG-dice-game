import { type CharacterScript } from './types'

export const blackJack: CharacterScript = {
  id: 'black-jack',
  name: 'Black Jack',
  maxLife: 8,
  ability: 'You may reroll Dynamite (unless you roll 3 or more, which still ends your turn).',
  rules: [
    'Dynamite dice are rerollable before the 3-dynamite bust condition is met.',
    'If 3 or more Dynamite are rolled, turn still ends immediately.',
  ],
}
