import { type CharacterScript } from './types'

export const bartCassidy: CharacterScript = {
  id: 'bart-cassidy',
  name: 'Bart Cassidy',
  maxLife: 8,
  ability: 'You may take an Arrow instead of losing 1 HP (except for Dynamite or Gatling).',
  rules: [
    'When about to lose 1 HP from non-Dynamite and non-Gatling damage, may take 1 Arrow instead.',
  ],
}
