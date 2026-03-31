import { type CharacterScript } from './types'

export const calamityJanet: CharacterScript = {
  id: 'calamity-janet',
  name: 'Calamity Janet',
  maxLife: 8,
  ability: 'You can use (1) as (2) and vice versa.',
  rules: [
    'Bull\'s Eye 1 can be treated as Bull\'s Eye 2.',
    'Bull\'s Eye 2 can be treated as Bull\'s Eye 1.',
  ],
}
