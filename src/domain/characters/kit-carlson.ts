import { type CharacterScript } from './types'

export const kitCarlson: CharacterScript = {
  id: 'kit-carlson',
  name: 'Kit Carlson',
  maxLife: 7,
  ability: 'You may discard one of your Arrows for each Gatling you roll.',
  rules: [
    'For each rolled Gatling die, may discard 1 Arrow token before resolution.',
  ],
}
