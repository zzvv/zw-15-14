import { useState, useRef } from 'react'
import { Download, Upload, RotateCcw, CheckCircle, XCircle, Info } from 'lucide-react'
import { exportToFile, importFromFile, parseImportData, mergeProgress, saveLevelProgress, resetProgress, EXPORT_FILE_EXT } from '../game/storage'
import { LEVELS } from '../game/levels'

export default function ImportExport({ currentProgress, onProgressUpdate }) {
  const [message, setMessage] = useState(null)
  const [showConfirm, setShowConfirm] = useState(null)
  const fileInputRef = useRef(null)

  const showStatus = (type, text, duration = 4000) => {
    setMessage({ type, text })
    if (duration > 0) {
      setTimeout(() => setMessage(null), duration)
    }
  }

  const handleExport = () => {
    try {
      exportToFile(currentProgress, LEVELS.length)
      showStatus('success', `进度已导出到文件，共 ${currentProgress.completed.length} 个通关记录`)
    } catch (e) {
      showStatus('error', '导出失败：' + e.message)
    }
  }

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const readResult = await importFromFile(file)
    if (!readResult.success) {
      showStatus('error', readResult.error)
      e.target.value = ''
      return
    }

    const parseResult = parseImportData(readResult.content, LEVELS.length)
    if (!parseResult.success) {
      showStatus('error', parseResult.error)
      e.target.value = ''
      return
    }

    const imported = parseResult.data
    const mergedPreview = mergeProgress(currentProgress, imported, LEVELS.length)

    const newLevels = mergedPreview.completed.length - currentProgress.completed.length

    if (newLevels <= 0 && mergedPreview.current <= currentProgress.current) {
      showStatus('info', '导入的进度没有新内容，无需更新')
      e.target.value = ''
      return
    }

    setShowConfirm({
      type: 'import',
      imported,
      merged: mergedPreview,
      newCount: Math.max(0, newLevels),
      existingCount: currentProgress.completed.length,
    })
    e.target.value = ''
  }

  const confirmImport = () => {
    if (!showConfirm || showConfirm.type !== 'import') return

    const merged = showConfirm.merged
    saveLevelProgress(merged, LEVELS.length)
    onProgressUpdate?.(merged)

    const newLevels = merged.completed.length - currentProgress.completed.length
    showStatus('success', `导入成功！新增 ${Math.max(0, newLevels)} 个通关记录，当前共 ${merged.completed.length} 个`)
    setShowConfirm(null)
  }

  const handleReset = () => {
    if (currentProgress.completed.length === 0) {
      showStatus('info', '当前没有可重置的进度')
      return
    }
    setShowConfirm({
      type: 'reset',
      count: currentProgress.completed.length,
    })
  }

  const confirmReset = () => {
    const fresh = resetProgress()
    onProgressUpdate?.(fresh)
    showStatus('success', '进度已重置')
    setShowConfirm(null)
  }

  const cancelConfirm = () => {
    setShowConfirm(null)
  }

  const formatDate = (timestamp) => {
    if (!timestamp) return '未知时间'
    return new Date(timestamp).toLocaleString('zh-CN')
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1">
        <button
          onClick={handleExport}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-laser-blue/20 border border-laser-blue/40 text-laser-blue hover:bg-laser-blue/30 transition text-sm"
          title="导出当前进度到文件"
        >
          <Download className="w-4 h-4" />
          <span>导出</span>
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-laser-green/20 border border-laser-green/40 text-laser-green hover:bg-laser-green/30 transition text-sm"
          title="从文件导入进度"
        >
          <Upload className="w-4 h-4" />
          <span>导入</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept={EXPORT_FILE_EXT + ',application/json,.json'}
          onChange={handleFileSelect}
          className="hidden"
        />

        <button
          onClick={handleReset}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-900/30 border border-red-700/50 text-red-400 hover:bg-red-900/50 transition text-sm"
          title="重置所有进度"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {message && (
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm animate-fade-in ${
          message.type === 'success' ? 'bg-green-900/40 text-green-300 border border-green-700/50' :
          message.type === 'error' ? 'bg-red-900/40 text-red-300 border border-red-700/50' :
          'bg-blue-900/40 text-blue-300 border border-blue-700/50'
        }`}>
          {message.type === 'success' && <CheckCircle className="w-4 h-4" />}
          {message.type === 'error' && <XCircle className="w-4 h-4" />}
          {message.type === 'info' && <Info className="w-4 h-4" />}
          <span>{message.text}</span>
        </div>
      )}

      {showConfirm && showConfirm.type === 'import' && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-panel-bg border border-panel-border rounded-xl p-6 max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-4">确认导入进度</h3>
            <div className="space-y-3 mb-6 text-sm">
              <div className="flex justify-between text-gray-300">
                <span>当前通关：</span>
                <span className="text-white">{showConfirm.existingCount} 个关卡</span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>导入新增：</span>
                <span className="text-laser-green font-medium">+{showConfirm.newCount} 个关卡</span>
              </div>
              {showConfirm.imported.exportedAt && (
                <div className="flex justify-between text-gray-400">
                  <span>导出时间：</span>
                  <span>{formatDate(showConfirm.imported.exportedAt)}</span>
                </div>
              )}
              <div className="pt-3 border-t border-panel-border text-gray-400">
                <p className="flex items-start gap-2">
                  <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>导入将合并双方进度，保留所有已通关记录，不会覆盖现有进度。</span>
                </p>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={cancelConfirm}
                className="px-4 py-2 rounded-lg bg-panel-border hover:bg-gray-600 text-white transition"
              >
                取消
              </button>
              <button
                onClick={confirmImport}
                className="px-4 py-2 rounded-lg bg-laser-green hover:bg-green-500 text-black font-semibold transition"
              >
                确认导入
              </button>
            </div>
          </div>
        </div>
      )}

      {showConfirm && showConfirm.type === 'reset' && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-panel-bg border border-red-800/50 rounded-xl p-6 max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-red-400 mb-4">确认重置进度</h3>
            <div className="space-y-3 mb-6 text-sm">
              <p className="text-gray-300">
                你确定要重置所有进度吗？这将清除 <span className="text-red-400 font-medium">{showConfirm.count}</span> 个通关记录。
              </p>
              <p className="text-gray-500">
                此操作不可撤销，建议先导出备份。
              </p>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={cancelConfirm}
                className="px-4 py-2 rounded-lg bg-panel-border hover:bg-gray-600 text-white transition"
              >
                取消
              </button>
              <button
                onClick={confirmReset}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold transition"
              >
                确认重置
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
