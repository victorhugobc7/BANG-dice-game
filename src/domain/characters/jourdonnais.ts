import { type CharacterScript } from './types'

export const jourdonnais: CharacterScript = {
  id: 'jourdonnais',
  name: 'Jourdonnais',
  maxLife: 7,
  ability: 'You never lose more than 1 HP from a single Gatling roll.',
  rules: [
    'Damage from one Gatling event is capped at 1 HP.',
  ],
}
