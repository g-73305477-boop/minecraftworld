import React from 'react';
import { BlockType, ToolType } from '../types';
import { BLOCK_ICONS } from '../constants';

interface ToolbarProps {
  inventoryBlocks: BlockType[];
  selectedBlock: BlockType;
  onBlockChange: (block: BlockType) => void;
  selectedTool: ToolType;
  onToolChange: (tool: ToolType) => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
}

const Toolbar: React.FC<ToolbarProps> = ({
  inventoryBlocks,
  selectedBlock,
  onBlockChange,
  selectedTool,
  onToolChange,
  volume,
  onVolumeChange,
}) => {
  return (
    <footer className="sticky bottom-0 left-0 right-0 bg-gray-800 bg-opacity-90 p-2 md:p-4 shadow-2xl">
      <div className="container mx-auto flex flex-col sm:flex-row justify-center items-center gap-4">
        {/* Tool Selector */}
        <div className="flex items-center gap-2 bg-gray-700 p-2 rounded-lg">
          <h3 className="text-white font-bold mr-2 hidden md:block">Tool:</h3>
          <button
            onClick={() => onToolChange(ToolType.Pickaxe)}
            className={`p-2 md:p-3 rounded-lg text-2xl transition-all duration-200 ${
              selectedTool === ToolType.Pickaxe
                ? 'bg-blue-500 ring-4 ring-blue-300'
                : 'bg-gray-600 hover:bg-gray-500'
            }`}
            aria-label="Select Pickaxe"
          >
            ⛏️
          </button>
          <button
            onClick={() => onToolChange(ToolType.Place)}
            className={`p-2 md:p-3 rounded-lg text-2xl transition-all duration-200 ${
              selectedTool === ToolType.Place
                ? 'bg-blue-500 ring-4 ring-blue-300'
                : 'bg-gray-600 hover:bg-gray-500'
            }`}
            aria-label="Select Place Tool"
          >
            ✋
          </button>
        </div>

        <div className="h-8 w-px bg-gray-600 hidden sm:block"></div>

        {/* Block Inventory */}
        <div className="flex items-center gap-2 bg-gray-700 p-2 rounded-lg flex-wrap justify-center">
            <h3 className="text-white font-bold mr-2 hidden md:block">Block:</h3>
            {inventoryBlocks.map((block) => (
                <button
                    key={block}
                    onClick={() => onBlockChange(block)}
                    className={`p-2 md:p-3 rounded-lg text-2xl transition-all duration-200 ${
                        selectedTool === ToolType.Place && selectedBlock === block
                        ? 'bg-green-500 ring-4 ring-green-400 shadow-lg shadow-green-400/50 scale-110'
                        : 'bg-gray-600 hover:bg-gray-500'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                    disabled={selectedTool !== ToolType.Place}
                    title={BlockType[block]}
                    aria-label={`Select ${BlockType[block]} block`}
                >
                    {BLOCK_ICONS[block]}
                </button>
            ))}
        </div>

        <div className="h-8 w-px bg-gray-600 hidden sm:block"></div>

        {/* Volume Control */}
        <div className="flex items-center gap-2 bg-gray-700 p-2 rounded-lg">
          <label htmlFor="volume-slider" className="text-white text-2xl" aria-label="Volume">
            🔊
          </label>
          <input
            id="volume-slider"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="w-24 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>
      </div>
    </footer>
  );
};

export default Toolbar;