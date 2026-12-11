
import { useState } from 'react'
import {
  MousePointer2,
  Hand,
  Pencil,
  Square,
  Circle,
  ArrowUpRight,
  Type,
  ImagePlus,
  Share2,
} from 'lucide-react'

import Canvas, {
  type SelectedShape,
  type ShapeStyle,
} from './components/canvas/Canvas'

const tools = [
  { name: 'Select', icon: MousePointer2 },
  { name: 'Hand', icon: Hand },
  { name: 'Pen', icon: Pencil },
  { name: 'Rectangle', icon: Square },
  { name: 'Circle', icon: Circle },
  { name: 'Ellipse', icon: Circle },
  { name: 'Arrow', icon: ArrowUpRight },
  { name: 'Text', icon: Type },
  { name: 'Image', icon: ImagePlus },
] as const

export type ToolName = (typeof tools)[number]['name']

function App() {
  const [activeTool, setActiveTool] = useState<ToolName>('Select')
  const [selectedShape, setSelectedShape] =
    useState<SelectedShape | null>(null)

  const updateStyle = (patch: Partial<ShapeStyle>) => {
    if (!selectedShape) return

    window.dispatchEvent(
      new CustomEvent('canvas-update-style', {
        detail: {
          id: selectedShape.id,
          type: selectedShape.type,
          patch,
        },
      })
    )
  }

  return (
    <div className="h-screen flex flex-col bg-[#f8f9fb]">
      {/* Header */}
      <header className="h-16 border-b border-gray-200 bg-white flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-black rounded-xl flex items-center justify-center text-white font-bold">
            V
          </div>

          <div>
            <h1 className="font-bold text-lg">Varaipalagai</h1>
            <p className="text-xs text-gray-400">Creative workspace</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-400">All changes saved</span>

          <button className="bg-black text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm">
            <Share2 size={16} />
            Share
          </button>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        {/* Toolbar */}
        <aside className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-5 gap-3">
          {tools.map((tool) => {
            const Icon = tool.icon
            const isActive = activeTool === tool.name

            return (
              <button
                key={tool.name}
                title={tool.name}
                onClick={() => setActiveTool(tool.name)}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
                  isActive
                    ? 'bg-black text-white'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                <Icon size={19} />
              </button>
            )
          })}
        </aside>

        {/* Canvas */}
        <section className="flex-1 min-w-0 relative overflow-hidden">
          <Canvas
            activeTool={activeTool}
            onSelectionChange={setSelectedShape}
          />

          <div className="absolute top-5 left-6 z-10 pointer-events-none">
            <h2 className="font-semibold text-lg">Untitled Board</h2>
            <p className="text-xs text-gray-400">
              Start creating something amazing
            </p>
          </div>
        </section>

        {/* Properties panel */}
        <aside className="w-64 bg-white border-l border-gray-200 p-5 overflow-y-auto">
          <h3 className="font-semibold text-sm mb-2">Properties</h3>

          {!selectedShape ? (
            <p className="text-xs text-gray-400 mb-6">
              Select an element to edit its properties.
            </p>
          ) : (
            <div className="space-y-6 mt-5">
              <div>
                <p className="text-xs text-gray-400 mb-1">SELECTED ELEMENT</p>
                <p className="font-semibold text-sm capitalize">
                  {selectedShape.type}
                </p>
              </div>

              {/* Fill */}
              {selectedShape.type !== 'line' && (
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Fill color
                  </label>

                  <div className="flex items-center gap-3 mt-3">
                    <input
                      type="color"
                      value={selectedShape.fill}
                      onChange={(e) =>
                        updateStyle({ fill: e.target.value })
                      }
                      className="w-10 h-10 rounded-lg cursor-pointer border border-gray-200"
                    />

                    <span className="text-xs text-gray-500 uppercase">
                      {selectedShape.fill}
                    </span>
                  </div>
                </div>
              )}

              {/* Stroke */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Stroke color
                </label>

                <div className="flex items-center gap-3 mt-3">
                  <input
                    type="color"
                    value={selectedShape.stroke}
                    onChange={(e) =>
                      updateStyle({ stroke: e.target.value })
                    }
                    className="w-10 h-10 rounded-lg cursor-pointer border border-gray-200"
                  />

                  <span className="text-xs text-gray-500 uppercase">
                    {selectedShape.stroke}
                  </span>
                </div>
              </div>

              {/* Stroke width */}
              <div>
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Stroke width
                  </label>

                  <span className="text-xs text-gray-500">
                    {selectedShape.strokeWidth}px
                  </span>
                </div>

                <input
                  type="range"
                  min="1"
                  max="20"
                  value={selectedShape.strokeWidth}
                  onChange={(e) =>
                    updateStyle({
                      strokeWidth: Number(e.target.value),
                    })
                  }
                  className="w-full mt-4 accent-black"
                />
              </div>

              {/* Stroke style */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Stroke style
                </label>

                <select
                  value={selectedShape.strokeStyle}
                  onChange={(e) =>
                    updateStyle({
                      strokeStyle: e.target.value as ShapeStyle['strokeStyle'],
                    })
                  }
                  className="w-full mt-3 p-2.5 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-black"
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
              </div>
            </div>
          )}

          <div className="border-t border-gray-100 pt-5 mt-8">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Workspace
            </h4>

            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-gray-500">Background</span>
              <div className="w-6 h-6 rounded-md border border-gray-200 bg-[#f8f9fb]" />
            </div>
          </div>
        </aside>
      </main>
    </div>
  )
}

export default App
