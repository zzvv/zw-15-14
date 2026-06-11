import { ArrowLeft, Lock, CheckCircle, Circle } from 'lucide-react'
import { LEVELS } from '../game/levels'
import ImportExport from './ImportExport'

export default function LevelSelect({ progress, onSelect, onBack, onProgressUpdate }) {
  const isUnlocked = (id) => id === 1 || progress.completed.includes(id - 1) || id <= progress.current
  const isCompleted = (id) => progress.completed.includes(id)

  return (
    <div className="h-screen w-screen bg-game-bg flex flex-col">
      <div className="flex items-center justify-between p-6 border-b border-panel-border">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 rounded-lg hover:bg-panel-border transition text-gray-400 hover:text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-2xl font-bold text-white">选择关卡</h2>
        </div>
        <ImportExport currentProgress={progress} onProgressUpdate={onProgressUpdate} />
      </div>

      <div className="flex-1 overflow-auto p-8">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {LEVELS.map((level) => {
            const unlocked = isUnlocked(level.id)
            const completed = isCompleted(level.id)
            return (
              <button
                key={level.id}
                onClick={() => unlocked && onSelect(level.id)}
                disabled={!unlocked}
                className={`relative p-4 rounded-xl border text-left transition-all ${
                  completed
                    ? 'border-laser-green/40 bg-laser-green/5 hover:bg-laser-green/10'
                    : unlocked
                    ? 'border-panel-border bg-panel-bg hover:border-laser-blue/50 hover:bg-laser-blue/5'
                    : 'border-gray-800 bg-gray-900/50 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-lg font-bold ${completed ? 'text-laser-green' : unlocked ? 'text-white' : 'text-gray-600'}`}>
                    {String(level.id).padStart(2, '0')}
                  </span>
                  {completed && <CheckCircle className="w-5 h-5 text-laser-green" />}
                  {!unlocked && <Lock className="w-4 h-4 text-gray-600" />}
                  {unlocked && !completed && <Circle className="w-4 h-4 text-gray-500" />}
                </div>
                <h3 className={`text-sm font-medium mb-1 ${unlocked ? 'text-gray-200' : 'text-gray-600'}`}>
                  {level.name}
                </h3>
                <p className={`text-xs ${unlocked ? 'text-gray-500' : 'text-gray-700'}`}>
                  {level.description}
                </p>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
