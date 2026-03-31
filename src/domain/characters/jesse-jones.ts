import { type CharacterScript } from './types'

export const jesseJones: CharacterScript = {
  id: 'jesse-jones',
  name: 'Jesse Jones',
  maxLife: 9,
  ability: 'If you have 4 HP or less, you gain 2 HP when you use a Beer on yourself.',
  rules: [
    'When self-healing with Beer while at 4 HP or less, heal 2 HP instead of 1.',
  ],
}
