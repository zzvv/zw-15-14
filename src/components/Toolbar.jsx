import { FlipHorizontal, Triangle, GitBranch, Filter, CircleDot } from 'lucide-react'

const TOOL_CONFIG = {
  mirror: { label: '镜子', icon: FlipHorizontal, color: 'text-gray-300', bg: 'hover:bg-gray-700' },
  prism: { label: '棱镜', icon: Triangle, color: 'text-laser-magenta', bg: 'hover:bg-pink-900/30' },
  splitter: { label: '分光器', icon: GitBranch, color: 'text-laser-yellow', bg: 'hover:bg-yellow-900/30' },
  filter: { label: '滤光片', icon: Filter, color: 'text-laser-cyan', bg: 'hover:bg-cyan-900/30' },
  portal: { label: '传送门', icon: CircleDot, color: 'text-laser-green', bg: 'hover:bg-green-900/30' },
}

export default function Toolbar({ inventory, selectedTool, onSelectTool, placedCounts }) {
  if (!inventory || inventory.length === 0) {
    return (
      <div className="w-16 md:w-20 bg-panel-bg border-r border-panel-border flex flex-col items-center py-4">
        <p className="text-xs text-gray-600 -rotate-90 whitespace-nowrap mt-8">无可用道具</p>
      </div>
    )
  }

  return (
    <div className="w-20 md:w-24 bg-panel-bg border-r border-panel-border flex flex-col items-center py-4 gap-3 overflow-y-auto">
      <p className="text-xs text-gray-500 font-medium mb-1">工具箱</p>
      {inventory.map((item) => {
        const config = TOOL_CONFIG[item.type] || TOOL_CONFIG.mirror
        const Icon = config.icon
        const used = placedCounts[item.type] || 0
        const remaining = item.count - used
        const isSelected = selectedTool === item.type
        const isDepleted = remaining <= 0

        return (
          <button
            key={item.type}
            onClick={() => !isDepleted && onSelectTool(isSelected ? null : item.type)}
            disabled={isDepleted}
            className={`relative w-16 h-16 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all ${
              isSelected
                ? 'border-laser-blue bg-laser-blue/20 shadow-lg shadow-blue-500/20'
                : isDepleted
                ? 'border-gray-800 bg-gray-900/30 opacity-40 cursor-not-allowed'
                : 'border-panel-border bg-panel-bg hover:border-gray-500'
            }`}
            title={`${config.label}${item.filterColor ? ` (${item.filterColor})` : ''}`}
          >
            <Icon className={`w-6 h-6 ${isDepleted ? 'text-gray-600' : config.color}`} />
            <span className={`text-[10px] font-mono ${isDepleted ? 'text-gray-700' : 'text-gray-400'}`}>
              {used}/{item.count}
            </span>
            {isSelected && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-laser-blue rounded-full border-2 border-panel-bg" />
            )}
          </button>
        )
      })}

      <div className="mt-auto pt-4 border-t border-panel-border px-2">
        <p className="text-[10px] text-gray-600 text-center leading-relaxed">
          点击工具<br />再点击画布放置
        </p>
      </div>
    </div>
  )
}
