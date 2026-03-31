import { useEffect, useMemo, useRef, useState } from 'react'
import {
  buildNewGame,
  canExecuteRoll,
  executeResolveDie,
  executeRoll,
  getObjectiveByRole,
} from '../../application/game-service'

export const useBangGame = () => {
  const [gameState, setGameState] = useState(buildNewGame)
  const [selectedDiceIndexes, setSelectedDiceIndexes] = useState<number[]>([])
  const selectedDiceRef = useRef<number[]>([])

  const currentPlayer = gameState.players[gameState.turn.currentPlayerIndex]

  const canRollNow = useMemo(() => canExecuteRoll(gameState), [gameState])

  const rollDice = () => {
    const selectedSnapshot = selectedDiceRef.current

    setGameState((current) => {
      if (current.turn.rollNumber === 0) {
        return executeRoll(current)
      }

      const rerollIndexes = current.turn.dice
        .map((_, index) => index)
        .filter((index) => !selectedSnapshot.includes(index))

      if (rerollIndexes.length === 0) {
        return current
      }

      return executeRoll(current, Math.random, rerollIndexes)
    })
  }

  const toggleSelectedDie = (dieIndex: number) => {
    if (gameState.status === 'GAME_OVER' || gameState.turn.rollNumber === 0) {
      return
    }

    if (gameState.turn.resolvedDiceIndexes.includes(dieIndex)) {
      return
    }

    setSelectedDiceIndexes((current) => {
      if (current.includes(dieIndex)) {
        return current.filter((index) => index !== dieIndex)
      }
      return [...current, dieIndex]
    })
  }

  const resolveSelectedDice = () => {
    const selectedSnapshot = selectedDiceRef.current

    setGameState((current) => {
      const unresolvedIndexes = current.turn.dice
        .map((_, index) => index)
        .filter((index) => !current.turn.resolvedDiceIndexes.includes(index))

      const indexesToResolve =
        selectedSnapshot.length > 0
          ? selectedSnapshot.filter((index) => unresolvedIndexes.includes(index))
          : unresolvedIndexes

      let nextState = current
      for (const index of indexesToResolve) {
        nextState = executeResolveDie(nextState, index)
      }

      return nextState
    })
    setSelectedDiceIndexes([])
  }

  const resetGame = () => {
    setSelectedDiceIndexes([])
    setGameState(buildNewGame())
  }

  useEffect(() => {
    selectedDiceRef.current = selectedDiceIndexes
  }, [selectedDiceIndexes])

  useEffect(() => {
    if (
      gameState.status === 'IN_PROGRESS' &&
      gameState.turn.rollNumber === 0 &&
      gameState.turn.dice.length === 0 &&
      canExecuteRoll(gameState)
    ) {
      const isFirstTurn = gameState.turn.log.length <= 1
      const delay = isFirstTurn ? 0 : 3600

      const timer = setTimeout(() => {
        setSelectedDiceIndexes([])
        setGameState((current) => executeRoll(current))
      }, delay)

      return () => clearTimeout(timer)
    }
  }, [gameState])

  useEffect(() => {
    if (gameState.turn.rollNumber === 0) {
      setSelectedDiceIndexes([])
      return
    }

    setSelectedDiceIndexes((current) =>
      current.filter(
        (index) =>
          index >= 0 &&
          index < gameState.turn.dice.length &&
          !gameState.turn.resolvedDiceIndexes.includes(index),
      ),
    )
  }, [gameState.turn.rollNumber, gameState.turn.dice.length, gameState.turn.resolvedDiceIndexes])

  return {
    gameState,
    currentPlayer,
    canRollNow,
    selectedDiceIndexes,
    currentObjective: getObjectiveByRole(currentPlayer.role),
    rollDice,
    toggleSelectedDie,
    resolveSelectedDice,
    resetGame,
  }
}
