import { type CharacterScript } from './types'

export const elGringo: CharacterScript = {
  id: 'el-gringo',
  name: 'El Gringo',
  maxLife: 7,
  ability: 'When a player makes you lose HP, they must take an Arrow.',
  rules: [
    'Whenever damage is received from another player source, attacker takes 1 Arrow.',
  ],
}
