export const STORAGE_KEY = 'optical-engineer-progress'
export const DATA_VERSION = 1
export const EXPORT_FILE_EXT = '.optp'

export function validateProgress(data, totalLevels, strict = false) {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: '无效的数据格式' }
  }
  if (!data.completed || !Array.isArray(data.completed)) {
    return { valid: false, error: '缺少 completed 数组字段' }
  }
  if (typeof data.current !== 'number' || data.current < 1 || !Number.isInteger(data.current)) {
    return { valid: false, error: 'current 字段无效' }
  }
  if (!data.completed.every(id => typeof id === 'number' && Number.isInteger(id) && id >= 1)) {
    return { valid: false, error: 'completed 数组包含无效元素' }
  }
  if (typeof totalLevels === 'number' && totalLevels > 0) {
    if (data.current > totalLevels + 1) {
      return { valid: false, error: `解锁进度超出当前关卡范围（最大 ${totalLevels + 1}）` }
    }
    const outOfRange = data.completed.filter(id => id > totalLevels)
    if (outOfRange.length > 0) {
      return { valid: false, error: `通关记录包含超出范围的关卡（第 ${outOfRange[0]} 关）` }
    }
  }

  if (strict) {
    const uniqueSorted = Array.from(new Set(data.completed)).sort((a, b) => a - b)
    for (let i = 0; i < uniqueSorted.length; i++) {
      if (uniqueSorted[i] !== i + 1) {
        const missing = i + 1
        const hasUnexpected = uniqueSorted[i]
        return {
          valid: false,
          error: missing < hasUnexpected
            ? `通关记录缺少前置关卡：第 ${missing} 关未通关却标记了第 ${hasUnexpected} 关`
            : `通关记录缺少前置关卡：第 ${missing} 关未通关`,
        }
      }
    }
    if (uniqueSorted.length > 0) {
      const maxCompleted = uniqueSorted[uniqueSorted.length - 1]
      if (data.current > maxCompleted + 1) {
        return {
          valid: false,
          error: `解锁进度与通关记录不匹配：当前解锁到第 ${data.current} 关，但只通关到第 ${maxCompleted} 关`,
        }
      }
    } else if (data.current > 1) {
      return {
        valid: false,
        error: `解锁进度与通关记录不匹配：无任何通关记录却解锁到第 ${data.current} 关`,
      }
    }
  }

  return { valid: true }
}

export function normalizeProgress(progress, totalLevels) {
  const completed = [...(progress.completed || [])]
    .filter(id => typeof id === 'number' && Number.isInteger(id) && id >= 1 && id <= totalLevels)

  const uniqueCompleted = Array.from(new Set(completed))
  uniqueCompleted.sort((a, b) => a - b)

  let maxContinuous = 0
  for (let i = 0; i < uniqueCompleted.length; i++) {
    if (uniqueCompleted[i] === i + 1) {
      maxContinuous = i + 1
    } else {
      break
    }
  }

  const validCompleted = uniqueCompleted.filter(id => id <= maxContinuous)

  const rawCurrent = typeof progress.current === 'number' ? progress.current : 1
  const maxCurrentFromCompleted = maxContinuous + 1
  const current = Math.min(
    Math.max(1, Math.min(rawCurrent, maxCurrentFromCompleted)),
    totalLevels + 1
  )

  return {
    completed: validCompleted,
    current,
    version: DATA_VERSION,
  }
}

export function getLevelProgress(totalLevels) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { completed: [], current: 1, version: DATA_VERSION }
    const parsed = JSON.parse(raw)
    const result = validateProgress(parsed, totalLevels)
    if (!result.valid) {
      return { completed: [], current: 1, version: DATA_VERSION }
    }
    if (typeof totalLevels === 'number' && totalLevels > 0) {
      return normalizeProgress(parsed, totalLevels)
    }
    return { version: DATA_VERSION, ...parsed }
  } catch {
    return { completed: [], current: 1, version: DATA_VERSION }
  }
}

export function saveLevelProgress(progress, totalLevels) {
  let dataToSave = {
    completed: progress.completed || [],
    current: progress.current || 1,
    version: DATA_VERSION,
    exportedAt: Date.now(),
  }
  if (typeof totalLevels === 'number' && totalLevels > 0) {
    dataToSave = normalizeProgress(dataToSave, totalLevels)
    dataToSave.exportedAt = Date.now()
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave))
}

export function mergeProgress(existing, imported, totalLevels) {
  const mergedCompleted = Array.from(new Set([...(existing.completed || []), ...(imported.completed || [])]))

  const rawCurrent = Math.max(existing.current || 1, imported.current || 1)

  const rawMerged = {
    completed: mergedCompleted,
    current: rawCurrent,
  }

  const normalized = normalizeProgress(rawMerged, totalLevels)

  return {
    ...normalized,
    mergedAt: Date.now(),
  }
}

export function createExportData(progress, totalLevels) {
  return {
    version: DATA_VERSION,
    exportedAt: Date.now(),
    app: 'optical-engineer',
    totalLevels,
    progress: {
      completed: [...progress.completed],
      current: progress.current,
    },
  }
}

export function parseImportData(fileContent, totalLevels) {
  try {
    const data = JSON.parse(fileContent)

    if (!data || typeof data !== 'object') {
      return { success: false, error: '文件内容不是有效的JSON格式' }
    }

    if (data.app && data.app !== 'optical-engineer') {
      return { success: false, error: '这不是本游戏的存档文件' }
    }

    if (typeof data.version === 'undefined' && data.completed) {
      const result = validateProgress(data, totalLevels, true)
      if (!result.valid) {
        return { success: false, error: `存档格式不匹配：${result.error}` }
      }
      return {
        success: true,
        data: {
          completed: data.completed,
          current: data.current,
          version: 0,
        },
      }
    }

    if (typeof data.version !== 'number' || data.version < 0) {
      return { success: false, error: '存档格式不匹配：无效的版本号' }
    }

    if (data.version > DATA_VERSION) {
      return {
        success: false,
        error: `存档版本过高（v${data.version}），请更新游戏到最新版本后再导入`,
      }
    }

    if (!data.progress || typeof data.progress !== 'object') {
      return { success: false, error: '存档格式不匹配：缺少 progress 字段' }
    }

    const result = validateProgress(data.progress, totalLevels, true)
    if (!result.valid) {
      return { success: false, error: `存档格式不匹配：${result.error}` }
    }

    if (data.totalLevels && data.totalLevels > totalLevels) {
      return {
        success: false,
        error: `存档包含 ${data.totalLevels} 个关卡，但当前游戏只有 ${totalLevels} 个关卡，请更新游戏`,
      }
    }

    return {
      success: true,
      data: {
        completed: data.progress.completed,
        current: data.progress.current,
        version: data.version,
        exportedAt: data.exportedAt,
      },
    }
  } catch (e) {
    if (e instanceof SyntaxError) {
      return { success: false, error: '文件损坏或不是有效的JSON格式' }
    }
    return { success: false, error: `解析失败：${e.message}` }
  }
}

export function exportToFile(progress, totalLevels) {
  const exportData = createExportData(progress, totalLevels)
  const jsonStr = JSON.stringify(exportData, null, 2)
  const blob = new Blob([jsonStr], { type: 'application/json' })
  const url = URL.createObjectURL(blob)

  const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const filename = `optical-engineer-save-${timestamp}${EXPORT_FILE_EXT}`

  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function importFromFile(file) {
  return new Promise((resolve) => {
    if (!file) {
      resolve({ success: false, error: '未选择文件' })
      return
    }

    const maxSize = 100 * 1024
    if (file.size > maxSize) {
      resolve({ success: false, error: `文件过大（${Math.round(file.size / 1024)}KB），最大允许 ${maxSize / 1024}KB` })
      return
    }

    const validExts = [EXPORT_FILE_EXT, '.json']
    const hasValidExt = validExts.some(ext => file.name.toLowerCase().endsWith(ext))
    if (!hasValidExt) {
      resolve({ success: false, error: `文件格式不正确，请选择 ${EXPORT_FILE_EXT} 或 .json 文件` })
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const content = e.target.result
        resolve({ success: true, content })
      } catch (err) {
        resolve({ success: false, error: '读取文件失败' })
      }
    }
    reader.onerror = () => {
      resolve({ success: false, error: '文件读取错误' })
    }
    reader.readAsText(file)
  })
}

export function resetProgress() {
  localStorage.removeItem(STORAGE_KEY)
  return { completed: [], current: 1, version: DATA_VERSION }
}
