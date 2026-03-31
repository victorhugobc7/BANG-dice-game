export type Role = 'SHERIFF' | 'DEPUTY' | 'OUTLAW' | 'RENEGADE'

export type GameStatus = 'IN_PROGRESS' | 'GAME_OVER'

export type DieFace =
  | 'ARROW'
  | 'DAMAGE_1'
  | 'DAMAGE_2'
  | 'HEAL'
  | 'GATLING'
  | 'DYNAMITE'

export interface Character {
  id: string
  name: string
  maxLife: number
  ability: string
  rules: string[]
}

export interface Player {
  id: string
  name: string
  role: Role
  revealedRole: boolean
  character: Character
  maxLife: number
  life: number
  arrows: number
  isAlive: boolean
}

export interface TurnChoices {
  bullsEye1Targets: string[]
  bullsEye2Targets: string[]
  beerTargets: string[]
}

export interface GameResult {
  winner: 'LAW' | 'OUTLAWS' | 'RENEGADE'
  reason: string
}

export interface TurnState {
  currentPlayerIndex: number
  rollNumber: number
  maxRolls: number
  dice: DieFace[]
  lockedDiceIndexes: number[]
  resolvedDiceIndexes: number[]
  gatlingTriggered: boolean
  bustedByDynamite: boolean
  arrowsTakenThisTurn: number
  log: string[]
}

export interface GameState {
  players: Player[]
  sheriffPlayerId: string
  arrowPool: number
  maxArrowPool: number
  dicePerTurn: number
  status: GameStatus
  result: GameResult | null
  turn: TurnState
}

export interface NewGameConfig {
  playerNames: string[]
  random?: () => number
}
