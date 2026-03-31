import {
  type DieFace,
  type GameResult,
  type GameState,
  type NewGameConfig,
  type Player,
  type Role,
  type TurnChoices,
} from './model'
import { baseCharacterScripts } from './characters'

const DIE_FACES: DieFace[] = ['ARROW', 'DYNAMITE', 'DAMAGE_1', 'DAMAGE_2', 'HEAL', 'GATLING']

const ROLES_BY_PLAYER_COUNT: Record<number, Role[]> = {
  4: ['SHERIFF', 'OUTLAW', 'OUTLAW', 'RENEGADE'],
  5: ['SHERIFF', 'DEPUTY', 'OUTLAW', 'OUTLAW', 'RENEGADE'],
  6: ['SHERIFF', 'DEPUTY', 'OUTLAW', 'OUTLAW', 'OUTLAW', 'RENEGADE'],
  7: ['SHERIFF', 'DEPUTY', 'DEPUTY', 'OUTLAW', 'OUTLAW', 'OUTLAW', 'RENEGADE'],
  8: [
    'SHERIFF',
    'DEPUTY',
    'DEPUTY',
    'OUTLAW',
    'OUTLAW',
    'OUTLAW',
    'OUTLAW',
    'RENEGADE',
  ],
}

const DEFAULT_ARROW_POOL = 9
const DEFAULT_DICE_PER_TURN = 5

const getMaxRollsForCharacter = (player: Player): number => {
  return player.character.id === 'lucky-duke' ? 4 : 3
}

const getGatlingThresholdForCharacter = (player: Player): number => {
  return player.character.id === 'willy-the-kid' ? 2 : 3
}

const buildPlayerState = (
  name: string,
  index: number,
  role: Role,
  character: (typeof baseCharacterScripts)[number],
): Player => {
  const sheriffBonus = role === 'SHERIFF' ? 2 : 0
  const maxLife = character.maxLife + sheriffBonus

  return {
    id: `player-${index + 1}`,
    name,
    role,
    revealedRole: role === 'SHERIFF',
    character,
    maxLife,
    life: maxLife,
    arrows: 0,
    isAlive: true,
  }
}

const buildInitialTurnState = (currentPlayerIndex: number, maxRolls: number): GameState['turn'] => {
  return {
    currentPlayerIndex,
    rollNumber: 0,
    maxRolls,
    dice: [],
    lockedDiceIndexes: [],
    resolvedDiceIndexes: [],
    gatlingTriggered: false,
    bustedByDynamite: false,
    arrowsTakenThisTurn: 0,
    log: ['Game started. Sheriff begins.'],
  }
}

const shuffle = <T>(items: T[], random: () => number): T[] => {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const getRoleDeck = (playerCount: number): Role[] => {
  const normalized = Math.max(4, Math.min(8, playerCount))
  return ROLES_BY_PLAYER_COUNT[normalized]
}

const getAlivePlayers = (state: GameState): Player[] => {
  return state.players.filter((player) => player.isAlive)
}

const markElimination = (target: Player, logs: string[]): void => {
  if (target.life > 0 || !target.isAlive) {
    return
  }

  target.isAlive = false
  target.revealedRole = true
  logs.push(`${target.name} was eliminated and revealed as ${target.role}.`)
}

const damagePlayer = (target: Player, amount: number, logs: string[]): void => {
  if (!target.isAlive || amount <= 0) {
    return
  }

  target.life = Math.max(0, target.life - amount)
  logs.push(`${target.name} took ${amount} damage.`)
  markElimination(target, logs)
}

const healPlayer = (target: Player, amount: number, logs: string[]): void => {
  if (!target.isAlive || amount <= 0) {
    return
  }

  const previous = target.life
  target.life = Math.min(target.maxLife, target.life + amount)
  const restored = target.life - previous
  if (restored > 0) {
    logs.push(`${target.name} healed ${restored} HP.`)
  }
}

const resolveArrowRain = (state: GameState, logs: string[]): void => {
  logs.push('Arrow pile is empty: Indian attack triggers!')

  let recoveredArrows = 0
  state.players.forEach((player) => {
    if (!player.isAlive) {
      recoveredArrows += player.arrows
      player.arrows = 0
      return
    }

    const damage = player.arrows
    recoveredArrows += player.arrows
    player.arrows = 0
    if (damage > 0) {
      damagePlayer(player, damage, logs)
    }
  })

  state.arrowPool = Math.min(state.maxArrowPool, recoveredArrows)
}

const takeArrows = (state: GameState, player: Player, amount: number): string[] => {
  const logs: string[] = []
  for (let i = 0; i < amount; i += 1) {
    if (state.arrowPool === 0) {
      resolveArrowRain(state, logs)
    }

    if (state.arrowPool > 0) {
      player.arrows += 1
      state.arrowPool -= 1
      logs.push(`${player.name} took 1 arrow.`)
    }
  }

  return logs
}

const aliveCircularIndexes = (state: GameState): number[] => {
  return state.players
    .map((player, index) => ({ player, index }))
    .filter((item) => item.player.isAlive)
    .map((item) => item.index)
}

const getDamageOneTarget = (state: GameState, currentPlayer: Player): Player | undefined => {
  const targetsAt1 = playersAtDistance(state, state.turn.currentPlayerIndex, 1)
  const targetsAt2 = playersAtDistance(state, state.turn.currentPlayerIndex, 2)
  return currentPlayer.character.id === 'rose-doolan' ? [...targetsAt1, ...targetsAt2][0] : targetsAt1[0]
}

const getDamageTwoTarget = (state: GameState, currentPlayer: Player): Player | undefined => {
  const targetsAt2 = playersAtDistance(state, state.turn.currentPlayerIndex, 2)
  const targetsAt1 = playersAtDistance(state, state.turn.currentPlayerIndex, 1)
  return currentPlayer.character.id === 'calamity-janet' ? [...targetsAt2, ...targetsAt1][0] : targetsAt2[0]
}

const getBeerHealAmount = (currentPlayer: Player): number => {
  return currentPlayer.character.id === 'jesse-jones' && currentPlayer.life <= 4 ? 2 : 1
}

const buildRerolledDice = (
  state: GameState,
  random: () => number,
  rerollSet: Set<number>,
): DieFace[] => {
  const rerolledDice: DieFace[] = []
  for (let index = 0; index < state.dicePerTurn; index += 1) {
    const isLocked = state.turn.lockedDiceIndexes.includes(index)
    const forceRoll = state.turn.rollNumber === 0
    const shouldReroll = forceRoll || rerollSet.size === 0 || rerollSet.has(index)

    if (isLocked && state.turn.dice[index]) {
      rerolledDice.push(state.turn.dice[index])
      continue
    }

    if (!forceRoll && !shouldReroll && state.turn.dice[index]) {
      rerolledDice.push(state.turn.dice[index])
      continue
    }

    rerolledDice.push(rollOneDie(random))
  }

  return rerolledDice
}

const getLockedDiceIndexes = (dice: DieFace[], currentPlayer: Player): number[] => {
  const canRerollDynamite = currentPlayer.character.id === 'black-jack'

  return dice
    .map((face, index) => ({ face, index }))
    .filter((item) => {
      if (item.face === 'ARROW') return true
      if (item.face === 'DYNAMITE' && !canRerollDynamite) return true
      return false
    })
    .map((item) => item.index)
}

const applyArrowEffect = (state: GameState, currentPlayer: Player, logs: string[]): void => {
  state.turn.arrowsTakenThisTurn += 1
  logs.push(...takeArrows(state, currentPlayer, 1))
}

const applyDamageOneEffect = (state: GameState, currentPlayer: Player, logs: string[]): void => {
  const target = getDamageOneTarget(state, currentPlayer)
  if (!target) {
    logs.push('Bull\'s Eye 1 had no valid target.')
    return
  }
  damagePlayer(target, 1, logs)
}

const applyDamageTwoEffect = (state: GameState, currentPlayer: Player, logs: string[]): void => {
  const target = getDamageTwoTarget(state, currentPlayer)
  if (!target) {
    logs.push('Bull\'s Eye 2 had no valid target.')
    return
  }
  damagePlayer(target, 1, logs)
}

const applyBeerEffect = (currentPlayer: Player, logs: string[]): void => {
  healPlayer(currentPlayer, getBeerHealAmount(currentPlayer), logs)
}

const applyGatlingEffect = (state: GameState, currentPlayer: Player, logs: string[]): void => {
  const resolvedGatlings = state.turn.resolvedDiceIndexes.filter(
    (index) => state.turn.dice[index] === 'GATLING',
  ).length

  const gatlingThreshold = getGatlingThresholdForCharacter(currentPlayer)
  if (resolvedGatlings < gatlingThreshold || state.turn.gatlingTriggered) {
    return
  }

  state.turn.gatlingTriggered = true
  state.players.forEach((player, index) => {
    if (index === state.turn.currentPlayerIndex || !player.isAlive) {
      return
    }
    damagePlayer(player, 1, logs)
  })

  if (currentPlayer.arrows > 0) {
    state.arrowPool = Math.min(state.maxArrowPool, state.arrowPool + currentPlayer.arrows)
    logs.push(`${currentPlayer.name} discarded ${currentPlayer.arrows} arrows due to Gatling.`)
    currentPlayer.arrows = 0
  }
}

const applyDynamiteEffect = (currentPlayer: Player, logs: string[]): void => {
  logs.push(`${currentPlayer.name} locked one dynamite die.`)
}

const resolveDieEffect = (
  state: GameState,
  currentPlayer: Player,
  die: DieFace,
  logs: string[],
): void => {
  switch (die) {
    case 'ARROW':
      // Arrows are immediately resolved on roll.
      break
    case 'DAMAGE_1':
      applyDamageOneEffect(state, currentPlayer, logs)
      break
    case 'DAMAGE_2':
      applyDamageTwoEffect(state, currentPlayer, logs)
      break
    case 'HEAL':
      applyBeerEffect(currentPlayer, logs)
      break
    case 'GATLING':
      applyGatlingEffect(state, currentPlayer, logs)
      break
    case 'DYNAMITE':
      applyDynamiteEffect(currentPlayer, logs)
      break
    default:
      break
  }
}

const playersAtDistance = (state: GameState, attackerIndex: number, distance: 1 | 2): Player[] => {
  const aliveIndexes = aliveCircularIndexes(state)
  const currentPos = aliveIndexes.indexOf(attackerIndex)
  if (currentPos < 0 || aliveIndexes.length <= 1) {
    return []
  }

  const resultIndexes = new Set<number>()
  const leftIndex = aliveIndexes[(currentPos - distance + aliveIndexes.length) % aliveIndexes.length]
  const rightIndex = aliveIndexes[(currentPos + distance) % aliveIndexes.length]
  resultIndexes.add(leftIndex)
  resultIndexes.add(rightIndex)

  return [...resultIndexes]
    .filter((index) => index !== attackerIndex)
    .map((index) => state.players[index])
    .filter((player) => player.isAlive)
}

const nextAlivePlayerIndex = (state: GameState, currentIndex: number): number => {
  for (let step = 1; step <= state.players.length; step += 1) {
    const nextIndex = (currentIndex + step) % state.players.length
    if (state.players[nextIndex].isAlive) {
      return nextIndex
    }
  }

  return currentIndex
}

const getGameResult = (state: GameState): GameResult | null => {
  const sheriff = state.players.find((player) => player.id === state.sheriffPlayerId)
  const alive = getAlivePlayers(state)

  if (!sheriff || !sheriff.isAlive) {
    const renegadeAlive = alive.some((player) => player.role === 'RENEGADE')
    if (alive.length === 1 && renegadeAlive) {
      return {
        winner: 'RENEGADE',
        reason: 'Sheriff died and Renegade is the last player alive.',
      }
    }
    return {
      winner: 'OUTLAWS',
      reason: 'Sheriff was killed.',
    }
  }

  const outlawsOrRenegadeAlive = alive.some(
    (player) => player.role === 'OUTLAW' || player.role === 'RENEGADE',
  )
  if (!outlawsOrRenegadeAlive) {
    return {
      winner: 'LAW',
      reason: 'All Outlaws and Renegade are dead.',
    }
  }

  return null
}

const finishTurn = (state: GameState, logs: string[]): GameState => {
  const endingPlayer = state.players[state.turn.currentPlayerIndex]

  if (
    endingPlayer?.isAlive &&
    endingPlayer.character.id === 'suzy-lafayette' &&
    state.turn.dice.every((face) => face !== 'DAMAGE_1' && face !== 'DAMAGE_2')
  ) {
    healPlayer(endingPlayer, 2, logs)
  }

  const result = getGameResult(state)
  const nextPlayerIndex = nextAlivePlayerIndex(state, state.turn.currentPlayerIndex)
  const nextPlayer = state.players[nextPlayerIndex]
  const maxRolls = nextPlayer ? getMaxRollsForCharacter(nextPlayer) : state.turn.maxRolls

  state.status = result ? 'GAME_OVER' : 'IN_PROGRESS'
  state.result = result
  state.turn = {
    currentPlayerIndex: nextPlayerIndex,
    rollNumber: 0,
    maxRolls,
    dice: [],
    lockedDiceIndexes: [],
    resolvedDiceIndexes: [],
    gatlingTriggered: false,
    bustedByDynamite: false,
    arrowsTakenThisTurn: 0,
    log: [...state.turn.log, ...logs, ...(result ? [`Game Over: ${result.reason}`] : [])],
  }

  return state
}

export const getRoleObjective = (role: Role): string => {
  switch (role) {
    case 'SHERIFF':
      return 'Kill all Outlaws and the Renegade.'
    case 'DEPUTY':
      return 'Protect the Sheriff and kill the Outlaws.'
    case 'OUTLAW':
      return 'Kill the Sheriff.'
    case 'RENEGADE':
      return 'Be the last player standing, with the Sheriff killed last.'
    default:
      return ''
  }
}

export const rollOneDie = (random: () => number): DieFace => {
  const index = Math.floor(random() * DIE_FACES.length)
  return DIE_FACES[index]
}

export const createGame = (config: NewGameConfig): GameState => {
  const random = config.random ?? Math.random
  const roleDeck = shuffle(getRoleDeck(config.playerNames.length), random)
  const characters = shuffle(baseCharacterScripts, random)

  const players = config.playerNames.map((name, index) => {
    const role = roleDeck[index]
    const character = characters[index % characters.length]
    return buildPlayerState(name, index, role, character)
  })

  const sheriff = players.find((player) => player.role === 'SHERIFF')
  const sheriffIndex = sheriff ? players.findIndex((player) => player.id === sheriff.id) : 0
  const firstPlayer = players[sheriffIndex] ?? players[0]

  return {
    players,
    sheriffPlayerId: sheriff?.id ?? players[0].id,
    arrowPool: DEFAULT_ARROW_POOL,
    maxArrowPool: DEFAULT_ARROW_POOL,
    dicePerTurn: DEFAULT_DICE_PER_TURN,
    status: 'IN_PROGRESS',
    result: null,
    turn: buildInitialTurnState(
      sheriffIndex,
      firstPlayer ? getMaxRollsForCharacter(firstPlayer) : 3,
    ),
  }
}

export const canRoll = (state: GameState): boolean => {
  const currentPlayer = state.players[state.turn.currentPlayerIndex]
  if (!currentPlayer?.isAlive || state.status === 'GAME_OVER') {
    return false
  }

  if (state.turn.bustedByDynamite) {
    return false
  }

  if (state.turn.resolvedDiceIndexes.length > 0) {
    return false
  }

  return state.turn.rollNumber < state.turn.maxRolls
}

export const rollTurnDice = (
  state: GameState,
  random: () => number,
  rerollIndexes?: number[],
): GameState => {
  if (!canRoll(state)) {
    return state
  }

  const nextState: GameState = structuredClone(state)
  const nextRollNumber = nextState.turn.rollNumber + 1
  const logs: string[] = []
  const rerollSet = new Set(rerollIndexes ?? [])

  const rerolledDice = buildRerolledDice(nextState, random, rerollSet)

  nextState.turn.dice = rerolledDice
  nextState.turn.rollNumber = nextRollNumber
  const currentPlayer = nextState.players[nextState.turn.currentPlayerIndex]
  nextState.turn.lockedDiceIndexes = getLockedDiceIndexes(rerolledDice, currentPlayer)
  nextState.turn.resolvedDiceIndexes = []
  nextState.turn.gatlingTriggered = false

  logs.push(`Roll ${nextRollNumber}: ${rerolledDice.join(', ')}`)

  let newArrowsCount = 0
  for (let index = 0; index < nextState.dicePerTurn; index += 1) {
    const forceRoll = state.turn.rollNumber === 0
    const isLocked = state.turn.lockedDiceIndexes.includes(index)
    const shouldReroll = forceRoll || rerollSet.size === 0 || rerollSet.has(index)
    const wasRolled = !isLocked && shouldReroll

    if (wasRolled && rerolledDice[index] === 'ARROW') {
      newArrowsCount += 1
    }
  }

  for (let i = 0; i < newArrowsCount; i += 1) {
    applyArrowEffect(nextState, currentPlayer, logs)
  }

  const result = getGameResult(nextState)
  if (result) {
    nextState.status = 'GAME_OVER'
    nextState.result = result
    nextState.turn.log = [...nextState.turn.log, ...logs, `Game Over: ${result.reason}`]
    return nextState
  }

  if (!currentPlayer.isAlive) {
    nextState.turn.log = [...nextState.turn.log, ...logs]
    return finishTurn(nextState, [])
  }

  const dynamiteCount = rerolledDice.filter((face) => face === 'DYNAMITE').length
  if (dynamiteCount >= 3) {
    nextState.turn.bustedByDynamite = true
    logs.push('3 or more dynamites rolled: turn ends immediately.')
  }

  nextState.turn.log = [...nextState.turn.log, ...logs]
  return nextState
}

export const resolveDieByIndex = (state: GameState, dieIndex: number): GameState => {
  if (state.status === 'GAME_OVER') {
    return state
  }

  if (dieIndex < 0 || dieIndex >= state.turn.dice.length || state.turn.rollNumber === 0) {
    return state
  }

  if (state.turn.resolvedDiceIndexes.includes(dieIndex)) {
    return state
  }

  const nextState: GameState = structuredClone(state)
  const currentPlayer = nextState.players[nextState.turn.currentPlayerIndex]
  const logs: string[] = []

  if (!currentPlayer?.isAlive) {
    return finishTurn(nextState, logs)
  }

  const die = nextState.turn.dice[dieIndex]
  nextState.turn.resolvedDiceIndexes = [...nextState.turn.resolvedDiceIndexes, dieIndex]

  if (nextState.turn.bustedByDynamite) {
    damagePlayer(currentPlayer, 1, logs)
    return finishTurn(nextState, logs)
  }

  resolveDieEffect(nextState, currentPlayer, die, logs)

  const result = getGameResult(nextState)
  if (result) {
    return finishTurn(nextState, logs)
  }

  const allResolved = nextState.turn.resolvedDiceIndexes.length >= nextState.turn.dice.length
  if (allResolved) {
    return finishTurn(nextState, logs)
  }

  nextState.turn.log = [...nextState.turn.log, ...logs]
  return nextState
}

export const resolveTurn = (state: GameState, choices: Partial<TurnChoices> = {}): GameState => {
  if (state.status === 'GAME_OVER') {
    return state
  }

  let nextState = state
  const unresolvedIndexes = state.turn.dice
    .map((_, index) => index)
    .filter((index) => !state.turn.resolvedDiceIndexes.includes(index))

  for (const index of unresolvedIndexes) {
    nextState = resolveDieByIndex(nextState, index)
    if (nextState.turn.rollNumber === 0 || nextState.status === 'GAME_OVER') {
      break
    }
  }

  void choices
  return nextState
}
