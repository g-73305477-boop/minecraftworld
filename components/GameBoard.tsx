import React, { useState, useLayoutEffect } from 'react';
import { BlockType } from '../types';
import { BLOCK_STYLES, BLOCK_ICONS } from '../constants';

interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
}
interface GameBoardProps {
  world: BlockType[][];
  floatingTexts: FloatingText[];
  onCellClick: (x: number, y: number) => void;
  onExpandWorld: (direction: 'left' | 'right') => void;
  scrollContainerRef: React.RefObject<HTMLDivElement>;
  gridRef: React.RefObject<HTMLDivElement>;
}

const GameBoard: React.FC<GameBoardProps> = ({
  world,
  floatingTexts,
  onCellClick,
  onExpandWorld,
  scrollContainerRef,
  gridRef,
}) => {
  const [cellSize, setCellSize] = useState(36); // Default size for mobile

  useLayoutEffect(() => {
    const updateCellSize = () => {
       if (gridRef.current?.children[0]) {
        const cell = gridRef.current.children[0] as HTMLElement;
        setCellSize(cell.offsetWidth);
      }
    }
    updateCellSize();
    window.addEventListener('resize', updateCellSize);
    return () => window.removeEventListener('resize', updateCellSize);
  }, [world[0].length]); // Recalculate if world width changes

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const threshold = 300; // pixels from edge to trigger generation

    if (el.scrollWidth - el.scrollLeft - el.clientWidth < threshold) {
      onExpandWorld('right');
    }

    if (el.scrollLeft < threshold) {
      onExpandWorld('left');
    }
  };

  if (!world || world.length === 0 || world[0].length === 0) {
    return null;
  }

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="overflow-auto border-2 border-gray-700 rounded-lg relative h-full"
    >
      <div
        ref={gridRef}
        className="grid w-max"
        style={{
          gridTemplateColumns: `repeat(${world[0].length}, minmax(0, 1fr))`,
        }}
      >
        {world.map((row, y) =>
          row.map((block, x) => (
            <div
              key={`${x}-${y}`}
              className={`w-9 h-9 md:w-7 md:h-7 ${BLOCK_STYLES[block]} cursor-pointer hover:border-2 hover:border-yellow-300 hover:brightness-125 flex items-center justify-center text-sm md:text-base`}
              onClick={() => onCellClick(x, y)}
            >
              {BLOCK_ICONS[block]}
            </div>
          ))
        )}
      </div>
      {floatingTexts.map(({ id, text, x, y }) => (
        <div
          key={id}
          className="floating-text absolute text-white font-bold text-sm bg-black bg-opacity-60 px-2 py-1 rounded-md shadow-lg"
          style={{
            left: `${x * cellSize + cellSize / 2}px`,
            top: `${y * cellSize}px`,
          }}
        >
          {text}
        </div>
      ))}
    </div>
  );
};

export default GameBoard;