import { useEffect, useRef } from 'react'
import { Zap, Play, Lightbulb } from 'lucide-react'

export default function StartScreen({ onStart }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let animId
    const beams = []
    for (let i = 0; i < 12; i++) {
      beams.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        angle: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 1.5,
        color: ['#ff3b30', '#34c759', '#007aff', '#ffcc00'][Math.floor(Math.random() * 4)],
        length: 50 + Math.random() * 100,
      })
    }

    const draw = () => {
      ctx.fillStyle = '#0f0f1a'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      for (const b of beams) {
        b.x += Math.cos(b.angle) * b.speed
        b.y += Math.sin(b.angle) * b.speed
        if (b.x < -200) b.x = canvas.width + 200
        if (b.x > canvas.width + 200) b.x = -200
        if (b.y < -200) b.y = canvas.height + 200
        if (b.y > canvas.height + 200) b.y = -200

        ctx.strokeStyle = b.color
        ctx.lineWidth = 2
        ctx.shadowColor = b.color
        ctx.shadowBlur = 10
        ctx.beginPath()
        ctx.moveTo(b.x, b.y)
        ctx.lineTo(b.x + Math.cos(b.angle) * b.length, b.y + Math.sin(b.angle) * b.length)
        ctx.stroke()
      }
      ctx.shadowBlur = 0
      animId = requestAnimationFrame(draw)
    }

    animId = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(animId)
  }, [])

  return (
    <div className="relative h-screen w-screen overflow-hidden flex items-center justify-center">
      <canvas ref={canvasRef} width={1920} height={1080} className="absolute inset-0 w-full h-full" />
      <div className="relative z-10 text-center">
        <div className="mb-2 flex justify-center">
          <Lightbulb className="w-12 h-12 text-laser-yellow animate-pulse-glow" />
        </div>
        <h1 className="text-5xl md:text-6xl font-bold text-white mb-2 tracking-wider">
          光路工程师
        </h1>
        <p className="text-lg text-gray-400 mb-10 font-light">
          放置光学元件 · 引导光束 · 点亮目标
        </p>
        <button
          onClick={onStart}
          className="group inline-flex items-center gap-3 px-10 py-4 bg-laser-blue hover:bg-blue-500 text-white text-xl font-semibold rounded-xl transition-all shadow-lg hover:shadow-blue-500/30"
        >
          <Play className="w-6 h-6 group-hover:scale-110 transition-transform" />
          开始挑战
        </button>
        <div className="mt-8 flex justify-center gap-8 text-sm text-gray-500">
          <span className="flex items-center gap-1"><Zap className="w-4 h-4 text-laser-yellow" /> 10 个关卡</span>
          <span className="flex items-center gap-1"><Zap className="w-4 h-4 text-laser-red" /> 6 种光学元件</span>
        </div>
      </div>
    </div>
  )
}
