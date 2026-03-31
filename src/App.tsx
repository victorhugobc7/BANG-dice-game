import { useEffect, useMemo, useRef, useState } from 'react'
import { animate, remove } from 'animejs'
import { useBangGame } from './presentation/hooks/use-bang-game'
import './App.css'

const dieLabel: Record<string, string> = {
  ARROW: '➤',
  DYNAMITE: '🧨',
  DAMAGE_1: '1',
  DAMAGE_2: '2',
  HEAL: '✚',
  GATLING: '⚙',
}

const reelSymbols = Object.keys(dieLabel)

const pickRandomReelSymbol = () => {
  const index = Math.floor(Math.random() * reelSymbols.length)
  return reelSymbols[index]
}

const buildReelStrip = (finalFace: string, spins: number) => {
  const strip: string[] = []
  for (let i = 0; i < spins; i += 1) {
    strip.push(pickRandomReelSymbol())
  }
  strip.push(finalFace)
  return strip
}

function App() {
  const {
    gameState,
    currentPlayer,
    canRollNow,
    selectedDiceIndexes,
    currentObjective,
    rollDice,
    toggleSelectedDie,
    resolveSelectedDice,
    resetGame,
  } = useBangGame()

  const diceTrayRef = useRef<HTMLDivElement | null>(null)
  const logFeedRef = useRef<HTMLDivElement | null>(null)
  const occupancyRef = useRef<HTMLDivElement | null>(null)
  const selectedDiceRef = useRef<number[]>([])

  const prevPlayersRef = useRef(gameState.players)
  const prevArrowPoolRef = useRef(gameState.arrowPool)
  const prevResolvedRef = useRef(gameState.turn.resolvedDiceIndexes)

  const hasDiceToReroll = gameState.turn.dice.some((die, index) => {
    if (die === 'DYNAMITE' || die === 'ARROW') return false
    return !selectedDiceIndexes.includes(index) && !gameState.turn.lockedDiceIndexes.includes(index)
  })

  // Determine if rolling is possible right now (considering game limits and die selection)
  const effectiveCanRollNow = canRollNow && hasDiceToReroll

  const rollButtonLabel =
    gameState.turn.rollNumber === 0
      ? 'ROLL DICE'
      : effectiveCanRollNow
        ? `REROLL (${gameState.turn.maxRolls - gameState.turn.rollNumber} LEFT)`
        : 'RESOLVE'

  const alivePlayers = gameState.players.filter((player) => player.isAlive)
  const potTotal = useMemo(() => alivePlayers.length * 350, [alivePlayers.length])
  const [displayPot, setDisplayPot] = useState(potTotal)
  const [reelStrips, setReelStrips] = useState<string[][]>([])
  const lastLogs = gameState.turn.log.slice(-4).reverse()

  type FloatingTextMsg = { id: string; playerId: string; text: string; type: 'damage' | 'heal' }
  const [floatingTexts, setFloatingTexts] = useState<FloatingTextMsg[]>([])
  const [showIndianAttack, setShowIndianAttack] = useState(false)
  const [showExplosion, setShowExplosion] = useState(false)
  const [turnBanner, setTurnBanner] = useState<string | null>(null)
  const [turnEndReason, setTurnEndReason] = useState<string | null>(null)
  const prevPlayerIndexRef = useRef(gameState.turn.currentPlayerIndex)
  const wasDynamiteBustRef = useRef(false)

  useEffect(() => {
    selectedDiceRef.current = selectedDiceIndexes
  }, [selectedDiceIndexes])

  const onDieClick = (index: number) => {
    if (gameState.status === 'GAME_OVER') {
      return
    }

    toggleSelectedDie(index)
  }

  useEffect(() => {
    if (gameState.turn.dice.length === 0) {
      setReelStrips([])
      return
    }

    const strips = gameState.turn.dice.map((die, index) => {
      const keptStaticByUser =
        selectedDiceRef.current.includes(index) && gameState.turn.rollNumber > 1
      const isLocked =
        gameState.turn.rollNumber > 1 && gameState.turn.lockedDiceIndexes.includes(index)
      if (isLocked || keptStaticByUser) {
        return [die]
      }

      const extraSpins = 7 + Math.floor(Math.random() * 4)
      return buildReelStrip(die, extraSpins)
    })

    setReelStrips(strips)
  }, [
    gameState.turn.dice,
    gameState.turn.rollNumber,
    gameState.turn.lockedDiceIndexes,
  ])

  useEffect(() => {
    const container = diceTrayRef.current
    if (!container || reelStrips.length === 0) {
      return
    }

    const cards = container.querySelectorAll('.die-card')
    const reels = container.querySelectorAll('.die-reel')

    remove(cards)
    remove(reels)

    animate(cards, {
      translateZ: [-30, 0],
      opacity: [0.35, 1],
      easing: 'easeOutBack',
      duration: 620,
    })

    animate(reels, {
      translateY: (target: unknown) => {
        const offset = Number((target as HTMLElement).dataset.offset ?? '0')
        return [0, -offset]
      },
      easing: 'easeOutQuart',
      duration: (target: unknown) => {
        const steps = Number((target as HTMLElement).dataset.steps ?? '1')
        return 520 + steps * 95
      },
    })
  }, [reelStrips])

  useEffect(() => {
    const prevPlayers = prevPlayersRef.current
    const currentPlayers = gameState.players

    currentPlayers.forEach(player => {
      const prevPlayer = prevPlayers.find(p => p.id === player.id)
      if (!prevPlayer) return

      if (player.life < prevPlayer.life) {
        animate(`[data-player-id="${player.id}"]`, {
          translateX: [0, -4, 4, -4, 4, 0],
          duration: 600,
          easing: 'easeOutQuad'
        })
        const fid = Math.random().toString(36)
        setFloatingTexts(prev => [...prev, { id: fid, playerId: player.id, text: `-${prevPlayer.life - player.life}`, type: 'damage' }])
        setTimeout(() => setFloatingTexts(prev => prev.filter(t => t.id !== fid)), 1500)
      }
      
      if (player.life > prevPlayer.life) {
        animate(`[data-player-id="${player.id}"]`, {
          translateY: [0, -4, 0],
          duration: 400,
          easing: 'easeOutQuad'
        })
        const fid = Math.random().toString(36)
        setFloatingTexts(prev => [...prev, { id: fid, playerId: player.id, text: `+${player.life - prevPlayer.life}`, type: 'heal' }])
        setTimeout(() => setFloatingTexts(prev => prev.filter(t => t.id !== fid)), 1500)
      }

      const chipsTarget = `[data-player-id="${player.id}"] .chips span:first-child, [data-player-id="${player.id}"] .arrow-chip`
      if (player.arrows > prevPlayer.arrows) {
        animate(chipsTarget, {
          scale: [1, 1.3, 1],
          color: ['#19352d', '#b94033', '#19352d'],
          duration: 500,
          easing: 'easeOutQuad'
        })
      }
    })

    prevPlayersRef.current = currentPlayers
  }, [gameState.players])

  useEffect(() => {
    const prevPool = prevArrowPoolRef.current
    const currentPool = gameState.arrowPool

    if (currentPool < prevPool) {
      animate('.effect-card', {
        backgroundColor: ['#f8f6f2', '#faebd7', '#f8f6f2'],
        scale: [1, 1.05, 1],
        duration: 400,
        easing: 'easeOutQuad'
      })
    } else if (currentPool > prevPool && currentPool === gameState.maxArrowPool && gameState.turn.rollNumber > 0) {
      setShowIndianAttack(true)
      setTimeout(() => setShowIndianAttack(false), 2000)
      animate('.effect-card', {
        backgroundColor: ['#f8f6f2', '#fceded', '#f8f6f2'],
        scale: [1, 1.1, 1],
        translateX: [0, -5, 5, -5, 5, 0],
        duration: 700,
        easing: 'easeOutQuad'
      })
    }

    prevArrowPoolRef.current = currentPool
  }, [gameState.arrowPool, gameState.maxArrowPool])

  useEffect(() => {
    const prevResolved = prevResolvedRef.current
    const currentResolved = gameState.turn.resolvedDiceIndexes

    const newResolved = currentResolved.filter(i => !prevResolved.includes(i))
    if (newResolved.length > 0) {
      newResolved.forEach(index => {
        animate(`.die-card[data-index="${index}"]`, {
          scale: [1.03, 0.9],
          opacity: [1, 0.6],
          duration: 400,
          easing: 'easeOutCubic'
        })
      })
    }

    prevResolvedRef.current = currentResolved
  }, [gameState.turn.resolvedDiceIndexes])

  // Explosion Detonation Sequence
  useEffect(() => {
    if (gameState.turn.bustedByDynamite) {
      wasDynamiteBustRef.current = true

      // 1. Visually lock and agitate the dynamites
      animate('.locked-dynamite', {
        scale: [1, 1.4, 1.4],
        filter: ['brightness(1)', 'brightness(1.5)', 'brightness(1)'],
        duration: 1500,
        easing: 'easeInOutQuad'
      })
      
      const layout = document.querySelector('.layout') as HTMLElement
      if (layout) layout.classList.add('screen-shake')

      // 2. Trigger blast mid-way
      const blastTimer = setTimeout(() => {
        setShowExplosion(true)
      }, 700)

      // 3. Remove CSS, Clean overlay, Transition Turn
      const cleanupTimer = setTimeout(() => {
        if (layout) layout.classList.remove('screen-shake')
        setShowExplosion(false)
        resolveSelectedDice() // End the turn automatically
      }, 1900)

      return () => {
        clearTimeout(blastTimer)
        clearTimeout(cleanupTimer)
        if (layout) layout.classList.remove('screen-shake')
      }
    }
  }, [gameState.turn.bustedByDynamite]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const container = logFeedRef.current
    if (!container) {
      return
    }

    remove(container.querySelectorAll('article'))
    animate(container.querySelectorAll('article'), {
      translateX: [-22, 0],
      opacity: [0, 1],
      easing: 'easeOutCubic',
      duration: 420,
    })
  }, [lastLogs])

  // Two-phase turn transition: Reason → Next Turn
  useEffect(() => {
    const prevIndex = prevPlayerIndexRef.current
    const currentIndex = gameState.turn.currentPlayerIndex
    const timers: ReturnType<typeof setTimeout>[] = []

    if (prevIndex !== currentIndex && gameState.status === 'IN_PROGRESS') {
      const nextPlayer = gameState.players[currentIndex]
      if (!nextPlayer) { prevPlayerIndexRef.current = currentIndex; return }

      const skipReason = wasDynamiteBustRef.current
      wasDynamiteBustRef.current = false

      if (skipReason) {
        // Dynamite explosion already shown — go straight to banner
        setTurnBanner(nextPlayer.name)
        timers.push(setTimeout(() => setTurnBanner(null), 2000))
      } else {
        // Phase 1: Show reason (last meaningful log entry)
        const logs = gameState.turn.log
        const reason = logs.filter(l => !l.startsWith('Game started') && !l.startsWith('Roll ')).slice(-1)[0] || 'Dice Resolved'
        setTurnEndReason(reason)

        // Phase 2: After 1.5s, swap to next-turn banner
        timers.push(setTimeout(() => {
          setTurnEndReason(null)
          setTurnBanner(nextPlayer.name)
        }, 1500))

        // Phase 3: Clear banner
        timers.push(setTimeout(() => {
          setTurnBanner(null)
        }, 3500))
      }
    }

    prevPlayerIndexRef.current = currentIndex
    return () => timers.forEach(clearTimeout)
  }, [gameState.turn.currentPlayerIndex, gameState.status, gameState.players, gameState.turn.log])

  useEffect(() => {
    const container = occupancyRef.current
    if (!container) {
      return
    }

    const targets = container.querySelectorAll('.occupancy-item.active')
    remove(targets)
    animate(targets, {
      scale: [0.97, 1],
      backgroundColor: ['#f2efe6', '#f8f6f2'],
      duration: 500,
      easing: 'easeOutQuad',
    })
  }, [gameState.turn.currentPlayerIndex])

  useEffect(() => {
    const counter = { value: displayPot }
    remove(counter)
    animate(counter, {
      value: potTotal,
      round: 1,
      easing: 'easeOutExpo',
      duration: 800,
      update: () => {
        setDisplayPot(counter.value)
      },
    })
  }, [potTotal])

  return (
    <main className="casino-page">
      <section className="layout">
        <aside className="left-column">
          <div className="mini-panel">
            <p className="mini-title">ACTIVE EFFECTS</p>
            <div className="effect-card">
              <div className="effect-icon">➜</div>
              <div>
                <strong>Indian Attack</strong>
                <p>{gameState.arrowPool} arrows remaining in pile</p>
              </div>
            </div>
          </div>

          <div className="mini-panel">
            <p className="mini-title">GAME LOG</p>
            <div className="log-feed" ref={logFeedRef}>
              {lastLogs.map((entry, index) => (
                <article key={`${entry}-${index}`}>
                  <p>{entry}</p>
                </article>
              ))}
            </div>
          </div>
        </aside>

        <section className="center-column">
          <div className="table-area">
            <div className="opponents-strip">
              {alivePlayers
                .filter((player) => player.id !== currentPlayer.id)
                .slice(0, 2)
                .map((player) => (
                  <div key={player.id} className="opponent-card" data-player-id={player.id} style={{ position: 'relative' }}>
                    {floatingTexts.filter(t => t.playerId === player.id).map(t => (
                      <span key={t.id} className={`floating-text ${t.type}`}>{t.text}</span>
                    ))}
                    <p>{player.name}</p>
                    <small>{player.revealedRole ? player.role : 'HIDDEN ROLE'}</small>
                  </div>
                ))}
            </div>

            <div className="dice-tray" ref={diceTrayRef}>
              {gameState.turn.dice.length === 0 && <span className="empty">Roll to start your turn</span>}
              {gameState.turn.dice.map((die, index) => (
                <button
                  key={`${die}-${index}`}
                  type="button"
                  className={`die-card ${gameState.turn.lockedDiceIndexes.includes(index) ? (die === 'DYNAMITE' ? 'locked-dynamite' : die === 'ARROW' ? 'locked-arrow' : 'locked') : ''} ${selectedDiceIndexes.includes(index) ? 'selected' : ''} ${gameState.turn.resolvedDiceIndexes.includes(index) ? 'resolved' : ''}`}
                  onClick={() => onDieClick(index)}
                  data-index={index}
                  disabled={
                    gameState.status === 'GAME_OVER' ||
                    gameState.turn.resolvedDiceIndexes.includes(index)
                  }
                >
                  <span className="die-window">
                    <span
                      className="die-reel"
                      data-offset={Math.max(0, (reelStrips[index]?.length ?? 1) - 1) * 56}
                      data-steps={Math.max(1, reelStrips[index]?.length ?? 1)}
                    >
                      {(reelStrips[index] ?? [die]).map((reelFace, reelIndex) => (
                        <span key={`${die}-${index}-${reelIndex}`} className="die-face">
                          {dieLabel[reelFace] ?? reelFace}
                        </span>
                      ))}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            <div className="table-actions">
              <button onClick={effectiveCanRollNow ? rollDice : resolveSelectedDice}>
                {rollButtonLabel}
              </button>
              <button onClick={resetGame}>NEW GAME</button>
            </div>
        </div>

          <div className={`player-main-card ${gameState.status === 'IN_PROGRESS' ? 'active-player' : ''}`} data-player-id={currentPlayer.id} style={{position: 'relative'}}>
            {gameState.status === 'IN_PROGRESS' && <div className="active-badge">YOUR TURN</div>}
            {floatingTexts.filter(t => t.playerId === currentPlayer.id).map(t => (
              <span key={t.id} className={`floating-text ${t.type}`}>{t.text}</span>
            ))}
            <div className="portrait" aria-hidden="true">★</div>
            <div className="player-main-content">
              <small>THE SHERIFF</small>
              <h2>{currentPlayer.name}</h2>
              <p className="hearts">{'❤'.repeat(Math.max(0, currentPlayer.life))}</p>
              <div className="chips">
                <span>{currentPlayer.arrows} ARROWS</span>
                <span>TURN {gameState.turn.rollNumber}/{gameState.turn.maxRolls}</span>
              </div>
              <p className="objective">Objetivo: {currentObjective}</p>
              {gameState.result && <p className="winner">Game Over: {gameState.result.reason}</p>}
            </div>
            <div className="ability-card">
              <h3>{currentPlayer.character.name}</h3>
              <p>{currentPlayer.character.ability}</p>
            </div>
          </div>
        </section>

        <aside className="right-column">
          <div className="mini-panel">
            <p className="mini-title">TABLE OCCUPANCY</p>
            <div className="occupancy-list" ref={occupancyRef}>
              {gameState.players.map((player) => (
                <article
                  key={player.id}
                  className={`occupancy-item ${player.id === currentPlayer.id ? 'active' : ''}`}
                  data-player-id={player.id}
                  style={{ position: 'relative' }}
                >
                  {floatingTexts.filter(t => t.playerId === player.id).map(t => (
                    <span key={t.id} className={`floating-text ${t.type}`}>{t.text}</span>
                  ))}
                  <div>
                    <strong>{player.name}</strong>
                    <p>{player.revealedRole ? player.role : 'HIDDEN ROLE'}</p>
                  </div>
                  <div style={{display: 'flex', gap: '8px', alignItems: 'center'}}>
                    {player.arrows > 0 && <span className="arrow-chip" style={{color: '#b0322a', fontSize: '12px'}}>➤ {player.arrows}</span>}
                    <span>{'❤'.repeat(Math.max(0, player.life))}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="info-card">
            <p>YOUR TURN</p>
            <strong>{currentPlayer.name}</strong>
            <small>{gameState.status}</small>
          </div>
        </aside>
      </section>

      <section className="mobile-status">
        <p>Jogador atual: {currentPlayer.name}</p>
        <p>Papel: {currentPlayer.revealedRole ? currentPlayer.role : 'HIDDEN'}</p>
        <p>Status: {gameState.status}</p>
        <p>Pool de flechas: {gameState.arrowPool}</p>
      </section>

      {showIndianAttack && (
        <div className="indian-attack-overlay">
          <h1>Indian Attack!</h1>
        </div>
      )}

      {showExplosion && (
        <div className="explosion-overlay" />
      )}

      {turnEndReason && (
        <div className="turn-banner-overlay">
          <div className="turn-banner-card">
            <p className="turn-banner-label">TURN ENDED</p>
            <h2 className="turn-banner-name turn-banner-reason">{turnEndReason}</h2>
          </div>
        </div>
      )}

      {turnBanner && (
        <div className="turn-banner-overlay">
          <div className="turn-banner-card">
            <p className="turn-banner-label">NEXT TURN</p>
            <h2 className="turn-banner-name">{turnBanner}</h2>
          </div>
        </div>
      )}

      {gameState.status === 'GAME_OVER' && gameState.result && (
        <div className="game-over-overlay">
          <div className="game-over-card">
            <p className="result-label">Game Over</p>
            <h2 className={`result-winner ${gameState.result.winner.toLowerCase()}`}>
              {gameState.result.winner === 'LAW'
                ? 'The Law Wins'
                : gameState.result.winner === 'OUTLAWS'
                  ? 'The Outlaws Win'
                  : 'The Renegade Wins'}
            </h2>
            <hr className="result-divider" />
            <p className="result-reason">{gameState.result.reason}</p>
            <button className="play-again-btn" onClick={resetGame}>
              PLAY AGAIN
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

export default App
