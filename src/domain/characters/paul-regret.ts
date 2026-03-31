import { type CharacterScript } from './types'

export const paulRegret: CharacterScript = {
  id: 'paul-regret',
  name: 'Paul Regret',
  maxLife: 9,
  ability: 'You never lose HP from the Gatling.',
  rules: [
    'Ignore all damage from Gatling effects.',
  ],
}
