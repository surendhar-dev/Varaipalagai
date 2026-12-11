
import { useEffect, useRef, useState } from 'react'
import type Konva from 'konva'
import {
  Stage,
  Layer,
  Line,
  Rect,
  Circle,
  Ellipse,
  Transformer,
} from 'react-konva'
import type { ToolName } from '../../App'

export type ShapeStyle = {
  fill: string
  stroke: string
  strokeWidth: number
  strokeStyle: 'solid' | 'dashed' | 'dotted'
}

type RectangleData = {
  id: number
  x: number
  y: number
  width: number
  height: number
} & ShapeStyle

type CircleData = {
  id: number
  x: number
  y: number
  radius: number
} & ShapeStyle

type EllipseData = {
  id: number
  x: number
  y: number
  radiusX: number
  radiusY: number
} & ShapeStyle

type PenData = {
  id: number
  x: number
  y: number
  points: number[]
} & ShapeStyle

export type SelectedShape = {
  id: number
  type: 'rectangle' | 'circle' | 'ellipse' | 'line'
} & ShapeStyle

type SelectedElement = {
  type: 'rectangle' | 'circle' | 'ellipse' | 'line'
  id: number
} | null

type CanvasProps = {
  activeTool: ToolName
  onSelectionChange: (shape: SelectedShape | null) => void
}

const defaultStyle: ShapeStyle = {
  fill: '#ffffff',
  stroke: '#222222',
  strokeWidth: 2,
  strokeStyle: 'solid',
}

const getDash = (style: ShapeStyle['strokeStyle']) => {
  if (style === 'dashed') return [10, 6]
  if (style === 'dotted') return [2, 6]
  return []
}

function Canvas({ activeTool, onSelectionChange }: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const transformerRef = useRef<Konva.Transformer>(null)

  const [dimensions, setDimensions] = useState({
    width: 800,
    height: 600,
  })

  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [scale, setScale] = useState(1)

  const [rectangles, setRectangles] = useState<RectangleData[]>([])
  const [circles, setCircles] = useState<CircleData[]>([])
  const [ellipses, setEllipses] = useState<EllipseData[]>([])
  const [lines, setLines] = useState<PenData[]>([])

  const [currentRect, setCurrentRect] =
    useState<RectangleData | null>(null)
  const [currentCircle, setCurrentCircle] =
    useState<CircleData | null>(null)
  const [currentEllipse, setCurrentEllipse] =
    useState<EllipseData | null>(null)
  const [currentLine, setCurrentLine] =
    useState<PenData | null>(null)

  const [selectedElement, setSelectedElement] =
    useState<SelectedElement>(null)
  const [selectedNode, setSelectedNode] =
    useState<Konva.Node | null>(null)

  const isPanning = useRef(false)
  const isDrawing = useRef(false)
  const drawingStart = useRef({ x: 0, y: 0 })
  const lastPointer = useRef({ x: 0, y: 0 })
  const spacePressed = useRef(false)

  // Keep the Properties panel synchronized with selection and styling.
  useEffect(() => {
    if (!selectedElement) {
      onSelectionChange(null)
      return
    }

    const { id, type } = selectedElement

    let shape: SelectedShape | undefined

    if (type === 'rectangle') {
      const item = rectangles.find((item) => item.id === id)
      if (item) shape = { ...item, type }
    }

    if (type === 'circle') {
      const item = circles.find((item) => item.id === id)
      if (item) shape = { ...item, type }
    }

    if (type === 'ellipse') {
      const item = ellipses.find((item) => item.id === id)
      if (item) shape = { ...item, type }
    }

    if (type === 'line') {
      const item = lines.find((item) => item.id === id)
      if (item) shape = { ...item, type }
    }

    onSelectionChange(shape ?? null)
  }, [
    selectedElement,
    rectangles,
    circles,
    ellipses,
    lines,
    onSelectionChange,
  ])

  // Attach Transformer to selected object.
  useEffect(() => {
    const transformer = transformerRef.current
    if (!transformer) return

    if (selectedNode && activeTool === 'Select') {
      transformer.nodes([selectedNode])
    } else {
      transformer.nodes([])
    }

    transformer.getLayer()?.batchDraw()
  }, [selectedNode, activeTool])

  // Clear selection when switching tools.
  useEffect(() => {
    if (activeTool !== 'Select') {
      setSelectedElement(null)
      setSelectedNode(null)
    }
  }, [activeTool])

  // Listen for style changes from the Properties panel.
  useEffect(() => {
    const handleStyleUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{
        id: number
        type: SelectedShape['type']
        patch: Partial<ShapeStyle>
      }>

      const { id, type, patch } = customEvent.detail

      if (type === 'rectangle') {
        setRectangles((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, ...patch } : item
          )
        )
      }

      if (type === 'circle') {
        setCircles((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, ...patch } : item
          )
        )
      }

      if (type === 'ellipse') {
        setEllipses((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, ...patch } : item
          )
        )
      }

      if (type === 'line') {
        setLines((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, ...patch } : item
          )
        )
      }
    }

    window.addEventListener('canvas-update-style', handleStyleUpdate)

    return () => {
      window.removeEventListener('canvas-update-style', handleStyleUpdate)
    }
  }, [])

  const selectElement = (
    type: SelectedShape['type'],
    id: number,
    node: Konva.Node
  ) => {
    if (activeTool !== 'Select') return

    setSelectedElement({ type, id })
    setSelectedNode(node)
  }

  // Track canvas dimensions.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver(([entry]) => {
      setDimensions({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      })
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  // Detect Space key for temporary panning.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return

      const target = e.target as HTMLElement

      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) return

      e.preventDefault()
      spacePressed.current = true
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spacePressed.current = false
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  const getWorldPointer = () => {
    const pointer = stageRef.current?.getPointerPosition()
    if (!pointer) return null

    return {
      x: (pointer.x - position.x) / scale,
      y: (pointer.y - position.y) / scale,
    }
  }

  // Zoom around the mouse pointer.
  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault()

    const pointer = stageRef.current?.getPointerPosition()
    if (!pointer) return

    const oldScale = scale
    const zoomFactor = 1.05
    const direction = e.evt.deltaY > 0 ? -1 : 1

    const newScale = Math.max(
      0.2,
      Math.min(
        4,
        direction > 0
          ? oldScale * zoomFactor
          : oldScale / zoomFactor
      )
    )

    const mousePoint = {
      x: (pointer.x - position.x) / oldScale,
      y: (pointer.y - position.y) / oldScale,
    }

    setPosition({
      x: pointer.x - mousePoint.x * newScale,
      y: pointer.y - mousePoint.y * newScale,
    })

    setScale(newScale)
  }

  // Start panning or drawing.
  const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const button = e.evt.button

    if (
      spacePressed.current ||
      button === 1 ||
      (activeTool === 'Hand' && button === 0)
    ) {
      e.evt.preventDefault()

      const pointer = stageRef.current?.getPointerPosition()
      if (!pointer) return

      isPanning.current = true
      lastPointer.current = pointer
      return
    }

    if (button !== 0) return

    if (activeTool === 'Select') {
      if (e.target === e.target.getStage()) {
        setSelectedElement(null)
        setSelectedNode(null)
      }
      return
    }

    const pointer = getWorldPointer()
    if (!pointer) return

    if (activeTool === 'Rectangle') {
      isDrawing.current = true
      drawingStart.current = pointer

      setCurrentRect({
        id: Date.now(),
        x: pointer.x,
        y: pointer.y,
        width: 0,
        height: 0,
        ...defaultStyle,
      })
    } else if (activeTool === 'Circle') {
      isDrawing.current = true
      drawingStart.current = pointer

      setCurrentCircle({
        id: Date.now(),
        x: pointer.x,
        y: pointer.y,
        radius: 0,
        ...defaultStyle,
      })
    } else if (activeTool === 'Ellipse') {
      isDrawing.current = true
      drawingStart.current = pointer

      setCurrentEllipse({
        id: Date.now(),
        x: pointer.x,
        y: pointer.y,
        radiusX: 0,
        radiusY: 0,
        ...defaultStyle,
      })
    } else if (activeTool === 'Pen') {
      isDrawing.current = true

      setCurrentLine({
        id: Date.now(),
        x: 0,
        y: 0,
        points: [pointer.x, pointer.y],
        ...defaultStyle,
        fill: 'rgba(0,0,0,0)',
      })
    }
  }

  // Update camera or drawing preview.
  const handleMouseMove = () => {
    const pointer = stageRef.current?.getPointerPosition()
    if (!pointer) return

    if (isPanning.current) {
      const dx = pointer.x - lastPointer.current.x
      const dy = pointer.y - lastPointer.current.y

      setPosition((prev) => ({
        x: prev.x + dx,
        y: prev.y + dy,
      }))

      lastPointer.current = pointer
      return
    }

    if (!isDrawing.current) return

    const worldPointer = getWorldPointer()
    if (!worldPointer) return

    const start = drawingStart.current

    if (activeTool === 'Rectangle') {
      setCurrentRect((prev) => {
        if (!prev) return null

        return {
          ...prev,
          x: Math.min(start.x, worldPointer.x),
          y: Math.min(start.y, worldPointer.y),
          width: Math.abs(worldPointer.x - start.x),
          height: Math.abs(worldPointer.y - start.y),
        }
      })
    } else if (activeTool === 'Circle') {
      const dx = worldPointer.x - start.x
      const dy = worldPointer.y - start.y

      setCurrentCircle((prev) => {
        if (!prev) return null

        return {
          ...prev,
          radius: Math.sqrt(dx * dx + dy * dy),
        }
      })
    } else if (activeTool === 'Ellipse') {
      setCurrentEllipse((prev) => {
        if (!prev) return null

        return {
          ...prev,
          x: (start.x + worldPointer.x) / 2,
          y: (start.y + worldPointer.y) / 2,
          radiusX: Math.abs(worldPointer.x - start.x) / 2,
          radiusY: Math.abs(worldPointer.y - start.y) / 2,
        }
      })
    } else if (activeTool === 'Pen') {
      setCurrentLine((prev) => {
        if (!prev) return null

        return {
          ...prev,
          points: [
            ...prev.points,
            worldPointer.x,
            worldPointer.y,
          ],
        }
      })
    }
  }

  // Finish drawing or panning.
  const handleMouseUp = () => {
    isPanning.current = false

    if (isDrawing.current) {
      if (
        activeTool === 'Rectangle' &&
        currentRect &&
        currentRect.width > 2 &&
        currentRect.height > 2
      ) {
        setRectangles((prev) => [...prev, currentRect])
      }

      if (
        activeTool === 'Circle' &&
        currentCircle &&
        currentCircle.radius > 2
      ) {
        setCircles((prev) => [...prev, currentCircle])
      }

      if (
        activeTool === 'Ellipse' &&
        currentEllipse &&
        currentEllipse.radiusX > 2 &&
        currentEllipse.radiusY > 2
      ) {
        setEllipses((prev) => [...prev, currentEllipse])
      }

      if (
        activeTool === 'Pen' &&
        currentLine &&
        currentLine.points.length >= 4
      ) {
        setLines((prev) => [...prev, currentLine])
      }
    }

    isDrawing.current = false
    setCurrentRect(null)
    setCurrentCircle(null)
    setCurrentEllipse(null)
    setCurrentLine(null)
  }

  // Resize rectangle.
  const handleRectangleTransform = (
    id: number,
    node: Konva.Rect
  ) => {
    const scaleX = node.scaleX()
    const scaleY = node.scaleY()

    const updated = {
      x: node.x(),
      y: node.y(),
      width: Math.max(5, node.width() * scaleX),
      height: Math.max(5, node.height() * scaleY),
    }

    node.scaleX(1)
    node.scaleY(1)

    setRectangles((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ...updated } : item
      )
    )
  }

  // Resize circle.
  const handleCircleTransform = (
    id: number,
    node: Konva.Circle
  ) => {
    const updated = {
      x: node.x(),
      y: node.y(),
      radius: Math.max(5, node.radius() * node.scaleX()),
    }

    node.scaleX(1)
    node.scaleY(1)

    setCircles((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ...updated } : item
      )
    )
  }

  // Resize ellipse.
  const handleEllipseTransform = (
    id: number,
    node: Konva.Ellipse
  ) => {
    const updated = {
      x: node.x(),
      y: node.y(),
      radiusX: Math.max(5, node.radiusX() * node.scaleX()),
      radiusY: Math.max(5, node.radiusY() * node.scaleY()),
    }

    node.scaleX(1)
    node.scaleY(1)

    setEllipses((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ...updated } : item
      )
    )
  }

  // Resize pen stroke.
  const handleLineTransform = (
    id: number,
    node: Konva.Line
  ) => {
    const scaleX = node.scaleX()
    const scaleY = node.scaleY()

    const updatedPoints = node.points().map((point, index) =>
      index % 2 === 0
        ? point * scaleX
        : point * scaleY
    )

    const updated = {
      x: node.x(),
      y: node.y(),
      points: updatedPoints,
    }

    node.scaleX(1)
    node.scaleY(1)

    setLines((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ...updated } : item
      )
    )
  }

  // Generate background grid.
  const gridLines = []

  for (let i = -100; i <= 100; i++) {
    gridLines.push(
      <Line
        key={`vertical-${i}`}
        points={[i * 40, -4000, i * 40, 4000]}
        stroke="#e5e7eb"
        strokeWidth={1}
        listening={false}
      />,
      <Line
        key={`horizontal-${i}`}
        points={[-4000, i * 40, 4000, i * 40]}
        stroke="#e5e7eb"
        strokeWidth={1}
        listening={false}
      />
    )
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-hidden"
      style={{
        cursor:
          activeTool === 'Hand'
            ? 'grab'
            : ['Rectangle', 'Circle', 'Ellipse', 'Pen'].includes(activeTool)
              ? 'crosshair'
              : 'default',
      }}
    >
      <Stage
        ref={stageRef}
        width={dimensions.width}
        height={dimensions.height}
        x={position.x}
        y={position.y}
        scaleX={scale}
        scaleY={scale}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onContextMenu={(e) => e.evt.preventDefault()}
      >
        {/* Background and grid */}
        <Layer listening={false}>
          <Rect
            x={-4000}
            y={-4000}
            width={8000}
            height={8000}
            fill="#f8f9fb"
          />
          {gridLines}
        </Layer>

        <Layer>
          {/* Rectangles */}
          {rectangles.map((rect) => (
            <Rect
              key={rect.id}
              x={rect.x}
              y={rect.y}
              width={rect.width}
              height={rect.height}
              stroke={rect.stroke}
              strokeWidth={rect.strokeWidth}
              dash={getDash(rect.strokeStyle)}
              fill={rect.fill}
              draggable={activeTool === 'Select'}
              onClick={(e) =>
                selectElement('rectangle', rect.id, e.target)
              }
              onTap={(e) =>
                selectElement('rectangle', rect.id, e.target)
              }
              onDragStart={(e) =>
                selectElement('rectangle', rect.id, e.target)
              }
              onDragEnd={(e) => {
                const { x, y } = e.target.position()
                setRectangles((prev) =>
                  prev.map((item) =>
                    item.id === rect.id ? { ...item, x, y } : item
                  )
                )
              }}
              onTransformEnd={(e) =>
                handleRectangleTransform(rect.id, e.target as Konva.Rect)
              }
            />
          ))}

          {currentRect && (
            <Rect
              x={currentRect.x}
              y={currentRect.y}
              width={currentRect.width}
              height={currentRect.height}
              stroke="#2563eb"
              strokeWidth={2}
              dash={[6, 4]}
              fill="rgba(37, 99, 235, 0.05)"
              listening={false}
            />
          )}

          {/* Circles */}
          {circles.map((circle) => (
            <Circle
              key={circle.id}
              x={circle.x}
              y={circle.y}
              radius={circle.radius}
              stroke={circle.stroke}
              strokeWidth={circle.strokeWidth}
              dash={getDash(circle.strokeStyle)}
              fill={circle.fill}
              draggable={activeTool === 'Select'}
              onClick={(e) =>
                selectElement('circle', circle.id, e.target)
              }
              onTap={(e) =>
                selectElement('circle', circle.id, e.target)
              }
              onDragStart={(e) =>
                selectElement('circle', circle.id, e.target)
              }
              onDragEnd={(e) => {
                const { x, y } = e.target.position()
                setCircles((prev) =>
                  prev.map((item) =>
                    item.id === circle.id ? { ...item, x, y } : item
                  )
                )
              }}
              onTransformEnd={(e) =>
                handleCircleTransform(circle.id, e.target as Konva.Circle)
              }
            />
          ))}

          {currentCircle && (
            <Circle
              x={currentCircle.x}
              y={currentCircle.y}
              radius={currentCircle.radius}
              stroke="#2563eb"
              strokeWidth={2}
              dash={[6, 4]}
              fill="rgba(37, 99, 235, 0.05)"
              listening={false}
            />
          )}

          {/* Ellipses */}
          {ellipses.map((ellipse) => (
            <Ellipse
              key={ellipse.id}
              x={ellipse.x}
              y={ellipse.y}
              radiusX={ellipse.radiusX}
              radiusY={ellipse.radiusY}
              stroke={ellipse.stroke}
              strokeWidth={ellipse.strokeWidth}
              dash={getDash(ellipse.strokeStyle)}
              fill={ellipse.fill}
              draggable={activeTool === 'Select'}
              onClick={(e) =>
                selectElement('ellipse', ellipse.id, e.target)
              }
              onTap={(e) =>
                selectElement('ellipse', ellipse.id, e.target)
              }
              onDragStart={(e) =>
                selectElement('ellipse', ellipse.id, e.target)
              }
              onDragEnd={(e) => {
                const { x, y } = e.target.position()
                setEllipses((prev) =>
                  prev.map((item) =>
                    item.id === ellipse.id ? { ...item, x, y } : item
                  )
                )
              }}
              onTransformEnd={(e) =>
                handleEllipseTransform(ellipse.id, e.target as Konva.Ellipse)
              }
            />
          ))}

          {currentEllipse && (
            <Ellipse
              x={currentEllipse.x}
              y={currentEllipse.y}
              radiusX={currentEllipse.radiusX}
              radiusY={currentEllipse.radiusY}
              stroke="#2563eb"
              strokeWidth={2}
              dash={[6, 4]}
              fill="rgba(37, 99, 235, 0.05)"
              listening={false}
            />
          )}

          {/* Pen strokes */}
          {lines.map((line) => (
            <Line
              key={line.id}
              x={line.x}
              y={line.y}
              points={line.points}
              stroke={line.stroke}
              strokeWidth={line.strokeWidth}
              dash={getDash(line.strokeStyle)}
              lineCap="round"
              lineJoin="round"
              tension={0.2}
              hitStrokeWidth={12}
              draggable={activeTool === 'Select'}
              onClick={(e) =>
                selectElement('line', line.id, e.target)
              }
              onTap={(e) =>
                selectElement('line', line.id, e.target)
              }
              onDragStart={(e) =>
                selectElement('line', line.id, e.target)
              }
              onDragEnd={(e) => {
                const { x, y } = e.target.position()
                setLines((prev) =>
                  prev.map((item) =>
                    item.id === line.id ? { ...item, x, y } : item
                  )
                )
              }}
              onTransformEnd={(e) =>
                handleLineTransform(line.id, e.target as Konva.Line)
              }
            />
          ))}

          {currentLine && (
            <Line
              points={currentLine.points}
              stroke="#2563eb"
              strokeWidth={3}
              lineCap="round"
              lineJoin="round"
              tension={0.2}
              listening={false}
            />
          )}

          {/* Selection Transformer */}
          <Transformer
            ref={transformerRef}
            rotateEnabled={false}
            keepRatio={selectedElement?.type === 'circle'}
            anchorSize={8}
            anchorStroke="#2563eb"
            anchorFill="#ffffff"
            borderStroke="#2563eb"
            borderDash={[4, 4]}
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 10 || newBox.height < 10) {
                return oldBox
              }
              return newBox
            }}
          />
        </Layer>
      </Stage>
    </div>
  )
}

export default Canvas
