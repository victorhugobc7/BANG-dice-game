import {
  canRoll,
  createGame,
  getRoleObjective,
  resolveDieByIndex,
  resolveTurn,
  rollTurnDice,
} from '../domain/rules'
import { type GameState, type Role } from '../domain/model'

export const buildNewGame = (): GameState => {
  return createGame({
    playerNames: ['Ana', 'Bruno', 'Carla', 'Diego'],
  })
}

export const executeRoll = (
  state: GameState,
  random: () => number = Math.random,
  rerollIndexes?: number[],
): GameState => {
  return rollTurnDice(state, random, rerollIndexes)
}

export const executeResolveTurn = (state: GameState): GameState => {
  return resolveTurn(state)
}

export const executeResolveDie = (state: GameState, dieIndex: number): GameState => {
  return resolveDieByIndex(state, dieIndex)
}

export const canExecuteRoll = (state: GameState): boolean => {
  return canRoll(state)
}

export const getObjectiveByRole = (role: Role): string => {
  return getRoleObjective(role)
}
