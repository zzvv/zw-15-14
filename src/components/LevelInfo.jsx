import { ArrowLeft, RotateCcw, HelpCircle, Target } from 'lucide-react'

export default function LevelInfo({ level, activatedCount, totalTargets, won, onBack, onReset, onHint }) {
  return (
    <div className="h-14 bg-panel-bg border-b border-panel-border flex items-center justify-between px-4 md:px-6 shrink-0">
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="p-1.5 rounded-lg hover:bg-panel-border transition text-gray-400 hover:text-white"
          title="返回关卡选择"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-sm font-bold text-white leading-tight">
            {String(level.id).padStart(2, '0')}. {level.name}
          </h2>
          <p className="text-xs text-gray-500 leading-tight">{level.description}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-panel-border/50">
          <Target className={`w-4 h-4 ${won ? 'text-laser-green' : 'text-gray-500'}`} />
          <span className={`text-sm font-mono font-bold ${won ? 'text-laser-green' : 'text-gray-300'}`}>
            {activatedCount}/{totalTargets}
          </span>
        </div>

        <button
          onClick={onHint}
          className="p-1.5 rounded-lg hover:bg-panel-border transition text-gray-400 hover:text-laser-yellow"
          title="提示 (H)"
        >
          <HelpCircle className="w-5 h-5" />
        </button>

        <button
          onClick={onReset}
          className="p-1.5 rounded-lg hover:bg-panel-border transition text-gray-400 hover:text-white"
          title="重置关卡"
        >
          <RotateCcw className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}
