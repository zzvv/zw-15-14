import { useState, useCallback, useEffect, useRef } from 'react'
import { LEVELS, getLevelProgress, saveLevelProgress } from './game/levels'
import { simulate } from './game/engine'
import { renderGame } from './game/renderer'
import { useGameLoop } from './hooks/useGameLoop'
import StartScreen from './components/StartScreen'
import LevelSelect from './components/LevelSelect'
import Toolbar from './components/Toolbar'
import LevelInfo from './components/LevelInfo'

function App() {
  const [screen, setScreen] = useState('start')
  const [levelId, setLevelId] = useState(1)
  const [placedObjects, setPlacedObjects] = useState([])
  const [selectedTool, setSelectedTool] = useState(null)
  const [selectedObjectId, setSelectedObjectId] = useState(null)
  const [rayPaths, setRayPaths] = useState([])
  const [activatedTargets, setActivatedTargets] = useState([])
  const [won, setWon] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [progress, setProgress] = useState(getLevelProgress())

  const canvasRef = useRef(null)
  const timeRef = useRef(0)

  const level = LEVELS.find(l => l.id === levelId) || LEVELS[0]

  // Simulate ray tracing whenever level or placed objects change
  useEffect(() => {
    if (screen !== 'game') return
    const result = simulate(level, placedObjects)
    setRayPaths(result.paths)
    setActivatedTargets(result.activatedTargets)

    const targetIds = (level.targets || []).map(t => t.id)
    const allActivated = targetIds.length > 0 && targetIds.every(id => result.activatedTargets.includes(id))
    if (allActivated && !won) {
      setWon(true)
      const newProgress = {
        ...progress,
        completed: Array.from(new Set([...progress.completed, levelId])),
        current: Math.max(progress.current, levelId + 1),
      }
      setProgress(newProgress)
      saveLevelProgress(newProgress)
    }
  }, [level, placedObjects, screen, won, levelId, progress])

  // Canvas rendering loop
  useGameLoop(useCallback((time) => {
    if (screen !== 'game') return
    timeRef.current = time
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    renderGame(ctx, level, placedObjects, rayPaths, selectedObjectId, time)
  }, [screen, level, placedObjects, rayPaths, selectedObjectId]))

  const handleCanvasClick = useCallback((e) => {
    if (won) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) * (canvas.width / rect.width)
    const y = (e.clientY - rect.top) * (canvas.height / rect.height)
    const point = { x, y }

    // Check if clicked on an existing placed object
    const clickedObj = placedObjects.find(obj => {
      const dist = Math.sqrt((obj.x - x) ** 2 + (obj.y - y) ** 2)
      return dist < 30
    })

    if (clickedObj) {
      setSelectedObjectId(clickedObj.id)
      setSelectedTool(null)
      return
    }

    // Check if clicked on fixed object
    const allFixed = [
      ...(level.fixedMirrors || []),
      ...(level.fixedPrisms || []),
      ...(level.fixedSplitters || []),
      ...(level.fixedFilters || []),
      ...(level.fixedPortals || []),
    ]
    const clickedFixed = allFixed.find(obj => {
      const dist = Math.sqrt((obj.x - x) ** 2 + (obj.y - y) ** 2)
      return dist < 30
    })

    if (clickedFixed) {
      setSelectedObjectId(clickedFixed.id)
      setSelectedTool(null)
      return
    }

    // Place new object if tool selected
    if (selectedTool) {
      const invItem = (level.inventory || []).find(i => i.type === selectedTool)
      if (!invItem) return

      const placedCount = placedObjects.filter(o => o.type === selectedTool).length
      if (placedCount >= invItem.count) return

      const newObj = {
        id: `placed_${selectedTool}_${Date.now()}`,
        type: selectedTool,
        x,
        y,
        angle: 0,
        filterColor: invItem.filterColor,
        length: 80,
      }
      setPlacedObjects(prev => [...prev, newObj])
      setSelectedObjectId(newObj.id)
    } else {
      setSelectedObjectId(null)
    }
  }, [won, canvasRef, placedObjects, level, selectedTool])

  const handleRotate = useCallback(() => {
    if (!selectedObjectId) return
    setPlacedObjects(prev => prev.map(obj => {
      if (obj.id === selectedObjectId) {
        return { ...obj, angle: obj.angle + Math.PI / 12 }
      }
      return obj
    }))
  }, [selectedObjectId])

  const handleDelete = useCallback(() => {
    if (!selectedObjectId) return
    setPlacedObjects(prev => prev.filter(obj => obj.id !== selectedObjectId))
    setSelectedObjectId(null)
  }, [selectedObjectId])

  const handleReset = useCallback(() => {
    setPlacedObjects([])
    setSelectedObjectId(null)
    setWon(false)
    setShowHint(false)
    // Reset fixed object angles to original
    // We don't have original angles stored, so we reload level
    window.location.reload()
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    if (screen !== 'game') return
    const onKey = (e) => {
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        handleRotate()
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        handleDelete()
      }
      if (e.key === 'Escape') {
        setSelectedObjectId(null)
        setSelectedTool(null)
      }
      if (e.key === 'h' || e.key === 'H') {
        setShowHint(prev => !prev)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [screen, handleRotate, handleDelete])

  const startLevel = (id) => {
    setLevelId(id)
    setPlacedObjects([])
    setSelectedObjectId(null)
    setSelectedTool(null)
    setWon(false)
    setShowHint(false)
    setScreen('game')
  }

  if (screen === 'start') {
    return <StartScreen onStart={() => setScreen('levels')} />
  }

  if (screen === 'levels') {
    return (
      <LevelSelect
        progress={progress}
        onSelect={startLevel}
        onBack={() => setScreen('start')}
        onProgressUpdate={setProgress}
      />
    )
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-game-bg overflow-hidden">
      <LevelInfo
        level={level}
        activatedCount={activatedTargets.length}
        totalTargets={(level.targets || []).length}
        won={won}
        onBack={() => setScreen('levels')}
        onReset={handleReset}
        onHint={() => setShowHint(!showHint)}
      />

      <div className="flex-1 flex overflow-hidden">
        <Toolbar
          inventory={level.inventory || []}
          selectedTool={selectedTool}
          onSelectTool={setSelectedTool}
          placedCounts={placedObjects.reduce((acc, obj) => {
            acc[obj.type] = (acc[obj.type] || 0) + 1
            return acc
          }, {})}
        />

        <div className="flex-1 flex items-center justify-center p-4 relative">
          <canvas
            ref={canvasRef}
            width={level.width}
            height={level.height}
            onClick={handleCanvasClick}
            className="canvas-container cursor-crosshair max-w-full max-h-full"
            style={{ aspectRatio: `${level.width}/${level.height}` }}
          />

          {showHint && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-panel-bg border border-panel-border px-6 py-3 rounded-lg shadow-lg max-w-xl text-center slide-in">
              <p className="text-sm text-gray-300">
                {Array.isArray(level.hints) ? level.hints[0] : level.hints}
              </p>
            </div>
          )}

          {won && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-50">
              <div className="bg-panel-bg border-2 border-laser-green rounded-2xl p-8 text-center shadow-2xl animate-pulse-glow">
                <h2 className="text-3xl font-bold text-laser-green mb-2">关卡完成！</h2>
                <p className="text-gray-400 mb-6">你成功点亮了所有目标</p>
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={() => setScreen('levels')}
                    className="px-6 py-2 rounded-lg bg-panel-border hover:bg-gray-600 text-white transition"
                  >
                    关卡选择
                  </button>
                  {levelId < LEVELS.length && (
                    <button
                      onClick={() => startLevel(levelId + 1)}
                      className="px-6 py-2 rounded-lg bg-laser-green hover:bg-green-500 text-black font-semibold transition"
                    >
                      下一关
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {selectedObjectId && (
            <div className="absolute top-4 right-4 bg-panel-bg border border-panel-border rounded-lg p-3 text-xs text-gray-400">
              <p>选中物体</p>
              <p className="text-white mt-1">按 R 旋转 | Delete 删除</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
