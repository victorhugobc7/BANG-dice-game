import { type CharacterScript } from './types'

export const vultureSam: CharacterScript = {
  id: 'vulture-sam',
  name: 'Vulture Sam',
  maxLife: 9,
  ability: 'Each time another player is eliminated, you regain 2 HP.',
  rules: [
    'Whenever another player is eliminated, heal 2 HP.',
  ],
}
