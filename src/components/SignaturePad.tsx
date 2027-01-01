import React, { useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'

interface SignaturePadProps {
  initialDataUrl?: string | null
  onChange: (dataUrl: string | null) => void
  signerName?: string
  height?: number
}

export function SignaturePad({
  initialDataUrl = null,
  onChange,
  signerName = '',
  height = 170,
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDrawingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const [hasInk, setHasInk] = useState(Boolean(initialDataUrl))

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.max(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.floor(rect.width * dpr))
    canvas.height = Math.max(1, Math.floor(height * dpr))

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 2.8

    if (initialDataUrl) {
      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, height)
      }
      img.src = initialDataUrl
    }
  }, [height, initialDataUrl])

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.setPointerCapture(e.pointerId)
    const pt = getCoords(e)
    isDrawingRef.current = true
    lastPointRef.current = pt

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, 1.3, 0, Math.PI * 2)
    ctx.fill()
    setHasInk(true)
  }

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return
    e.preventDefault()
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !lastPointRef.current) return

    const pt = getCoords(e)
    const midX = (lastPointRef.current.x + pt.x) / 2
    const midY = (lastPointRef.current.y + pt.y) / 2

    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 2.9
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y)
    ctx.quadraticCurveTo(lastPointRef.current.x, lastPointRef.current.y, midX, midY)
    ctx.stroke()

    lastPointRef.current = pt
  }

  const endDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return
    e.preventDefault()
    isDrawingRef.current = false
    lastPointRef.current = null
    const canvas = canvasRef.current
    if (canvas) {
      onChange(canvas.toDataURL('image/png'))
    }
  }

  const handleClear = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.restore()
    setHasInk(false)
    onChange(null)
  }

  return (
    <div className="w-full">
      <div className="relative rounded-[20px] border border-white/15 bg-[#0D0D11] overflow-hidden shadow-inner">
        <canvas
          ref={canvasRef}
          className="w-full block touch-canvas cursor-crosshair"
          style={{ height }}
          onPointerDown={startDraw}
          onPointerMove={moveDraw}
          onPointerUp={endDraw}
          onPointerCancel={endDraw}
        />

        {/* Baseline */}
        <div className="pointer-events-none absolute left-5 right-5 bottom-9 border-b border-dashed border-white/20" />
        <div className="pointer-events-none absolute left-5 bottom-3 text-[11px] font-medium tracking-wide text-white/35">
          {signerName ? `Signed by ${signerName}` : 'Signature'}
        </div>

        {!hasInk && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-5">
            <span className="text-sm font-medium text-white/28 tracking-wide">
              Sign here with your finger
            </span>
          </div>
        )}

        {hasInk && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/18 px-3 py-1.5 text-xs font-semibold text-white/85 transition active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>
    </div>
  )
}
