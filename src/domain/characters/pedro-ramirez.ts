import { type CharacterScript } from './types'

export const pedroRamirez: CharacterScript = {
  id: 'pedro-ramirez',
  name: 'Pedro Ramirez',
  maxLife: 8,
  ability: 'Each time you lose HP, you may discard one of your Arrow tokens.',
  rules: [
    'After losing HP, may discard 1 Arrow token.',
  ],
}
