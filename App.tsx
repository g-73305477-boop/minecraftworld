import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useLayoutEffect,
} from 'react';
import GameBoard from './components/GameBoard';
import Toolbar from './components/Toolbar';
import { BlockType, ToolType, LivingStatus } from './types';
import {
  GRID_WIDTH,
  GRID_HEIGHT,
  INVENTORY_BLOCKS,
  CHUNK_WIDTH,
  TREE_PROBABILITY,
  BLOCK_LIVING_STATUS,
} from './constants';

interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
}

const App: React.FC = () => {
  const [world, setWorld] = useState<BlockType[][]>([]);
  const [worldOriginX, setWorldOriginX] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [didPrepend, setDidPrepend] = useState(false);
  const [selectedTool, setSelectedTool] = useState<ToolType>(ToolType.Pickaxe);
  const [selectedBlock, setSelectedBlock] = useState<BlockType>(BlockType.Sky);
  const [volume, setVolume] = useState<number>(0.5);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);

  const audioContextRef = useRef<AudioContext | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const getAudioContext = () => {
    if (typeof window !== 'undefined' && !audioContextRef.current) {
      try {
        audioContextRef.current = new (window.AudioContext ||
          (window as any).webkitAudioContext)();
      } catch (e) {
        console.error('Web Audio API is not supported in this browser');
      }
    }
    return audioContextRef.current;
  };

  const playBreakSound = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx || volume === 0) return;
    if (ctx.state === 'suspended') ctx.resume();
    const bufferSize = ctx.sampleRate * 0.1;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.1 * volume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
    source.connect(gainNode);
    gainNode.connect(ctx.destination);
    source.start();
  }, [volume]);

  const playPlaceSound = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx || volume === 0) return;
    if (ctx.state === 'suspended') ctx.resume();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(200, ctx.currentTime);
    gainNode.gain.setValueAtTime(0.2 * volume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + 0.15
    );
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.15);
  }, [volume]);

  const generateChunk = useCallback(
    (startX: number, width: number): BlockType[][] => {
      const newChunk: BlockType[][] = Array(GRID_HEIGHT)
        .fill(0)
        .map(() => Array(width).fill(BlockType.Sky));

      for (let x = 0; x < width; x++) {
        const globalX = startX + x;
        const groundHeight =
          Math.floor(GRID_HEIGHT * 0.7) + Math.floor(Math.sin(globalX / 8) * 2);

        for (let y = groundHeight; y < GRID_HEIGHT; y++) {
          if (y === groundHeight) {
             if (Math.random() < 0.1) { // 10% chance of sand patch
                newChunk[y][x] = BlockType.Sand;
                if (y + 1 < GRID_HEIGHT) newChunk[y+1][x] = BlockType.Sand;
                if (y + 2 < GRID_HEIGHT) newChunk[y+2][x] = BlockType.Sand;
             } else {
                newChunk[y][x] = BlockType.Grass;
             }
          }
          else if (y < groundHeight + 4) {
             if (newChunk[y][x] === BlockType.Sky) newChunk[y][x] = BlockType.Dirt;
          }
          else {
             if (newChunk[y][x] === BlockType.Sky) newChunk[y][x] = BlockType.Stone;
          }
        }
      }
      
      // Generate ores and lava
      for (let y = 0; y < GRID_HEIGHT; y++) {
          for (let x = 0; x < width; x++) {
              if (newChunk[y][x] === BlockType.Stone) {
                  // Lava (deepest)
                  if (y > GRID_HEIGHT - 8 && Math.random() < 0.01) {
                      newChunk[y][x] = BlockType.Lava;
                  }
                  // Obsidian (near lava level)
                  else if (y > GRID_HEIGHT - 8 && Math.random() < 0.02) {
                    newChunk[y][x] = BlockType.Obsidian;
                  }
                  // Emerald (very rare, deep)
                  else if (y > GRID_HEIGHT - 15 && Math.random() < 0.003) {
                    newChunk[y][x] = BlockType.EmeraldOre;
                  }
                  // Diamond (deep)
                  else if (y > GRID_HEIGHT - 12 && Math.random() < 0.005) {
                      newChunk[y][x] = BlockType.DiamondOre;
                  }
                  // Gold (deep)
                  else if (y > GRID_HEIGHT - 18 && Math.random() < 0.008) {
                    newChunk[y][x] = BlockType.GoldOre;
                  }
                  // Redstone (deep)
                  else if (y > GRID_HEIGHT - 16 && Math.random() < 0.01) {
                    newChunk[y][x] = BlockType.RedstoneOre;
                  }
                  // Lapis (mid-depth)
                  else if (y > Math.floor(GRID_HEIGHT * 0.7) + 8 && Math.random() < 0.012) {
                    newChunk[y][x] = BlockType.LapisLazuliOre;
                  }
                  // Iron (mid-depth)
                  else if (y > Math.floor(GRID_HEIGHT * 0.7) + 10 && Math.random() < 0.015) {
                      newChunk[y][x] = BlockType.IronOre;
                  }
                  // Coal (any stone)
                  else if (Math.random() < 0.025) {
                      newChunk[y][x] = BlockType.CoalOre;
                  }
              }
          }
      }

      // Generate surface features like flowers and cacti
      for (let x = 0; x < width; x++) {
        for (let y = 1; y < GRID_HEIGHT; y++) {
          const blockBelow = newChunk[y][x];
          const currentBlock = newChunk[y - 1][x];

          if (currentBlock === BlockType.Sky) {
            if (blockBelow === BlockType.Grass) {
              if (Math.random() < 0.08) newChunk[y - 1][x] = BlockType.Flower;
              else if (Math.random() < 0.02) newChunk[y - 1][x] = BlockType.Pumpkin;
              else if (Math.random() < 0.02) newChunk[y - 1][x] = BlockType.Melon;
              else if (Math.random() < 0.03) newChunk[y - 1][x] = BlockType.Mushroom;
            }
            if (blockBelow === BlockType.Sand && Math.random() < 0.04) {
              const hasNeighborCactus = (newChunk[y - 1][x - 1] === BlockType.Cactus || newChunk[y - 1][x + 1] === BlockType.Cactus);
              if (!hasNeighborCactus) {
                const cactusHeight = Math.random() > 0.6 ? 3 : 2;
                for (let i = 1; i <= cactusHeight; i++) {
                  if (y - i >= 0) newChunk[y - i][x] = BlockType.Cactus;
                }
              }
            }
          }
        }
      }

      // Generate trees based on probability
      for (let x = 2; x < width - 2; x++) {
        let groundY = -1;
        for (let y = 0; y < GRID_HEIGHT; y++) {
          if (newChunk[y][x] === BlockType.Grass) {
            groundY = y;
            break;
          }
        }
        if (groundY !== -1 && groundY > 5 && Math.random() < TREE_PROBABILITY) {
          const treeX = x;
          const treeHeight = Math.floor(Math.random() * 3) + 4;
          // Place trunk, ensuring not to overwrite existing blocks
          for (let y = groundY - 1; y >= groundY - treeHeight; y--) {
            if (newChunk[y] && newChunk[y][treeX] === BlockType.Sky) {
                newChunk[y][treeX] = BlockType.Wood;
            }
          }
          // Place canopy, ensuring not to overwrite wood or other blocks
          const canopyY = groundY - treeHeight;
          for (let dy = -2; dy <= 0; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              if (Math.abs(dx) === 2 && dy === -2) continue;
              const leafX = treeX + dx;
              const leafY = canopyY + dy;
              if (newChunk[leafY] && newChunk[leafY][leafX] === BlockType.Sky) {
                newChunk[leafY][leafX] = BlockType.Leaves;
              }
            }
          }
        }
      }

      // Generate water-based and hanging features (must run after main generation)
      for (let x = 0; x < width; x++) {
          for (let y = 1; y < GRID_HEIGHT; y++) {
              const blockAbove = newChunk[y-1] ? newChunk[y-1][x] : BlockType.Sky;
              const currentBlock = newChunk[y][x];

              // Generate Vines
              if ((blockAbove === BlockType.Leaves || blockAbove === BlockType.Dirt) && currentBlock === BlockType.Sky && Math.random() < 0.1) {
                  const vineLength = Math.floor(Math.random() * 4) + 2;
                  for (let i = 0; i < vineLength; i++) {
                      if (y + i < GRID_HEIGHT && newChunk[y+i][x] === BlockType.Sky) {
                          newChunk[y+i][x] = BlockType.Vines;
                      } else {
                          break;
                      }
                  }
              }

              // Generate Sugarcane
              const hasWaterNeighbor = (
                  (newChunk[y][x-1] === BlockType.Water) ||
                  (newChunk[y][x+1] === BlockType.Water)
              );
              if (currentBlock === BlockType.Sky && (newChunk[y+1] && (newChunk[y+1][x] === BlockType.Grass || newChunk[y+1][x] === BlockType.Sand)) && hasWaterNeighbor && Math.random() < 0.1) {
                  const caneHeight = Math.random() > 0.5 ? 3 : 2;
                  for (let i = 0; i < caneHeight; i++) {
                      if (y - i >= 0) {
                          newChunk[y-i][x] = BlockType.Sugarcane;
                      }
                  }
              }
          }
      }

      const cloudsToGenerate = Math.floor((width / GRID_WIDTH) * 3);
      for (let i = 0; i < cloudsToGenerate; i++) {
        const cloudY = Math.floor(Math.random() * 5) + 2;
        const cloudX = Math.floor(Math.random() * width);
        const cloudWidth = Math.floor(Math.random() * 8) + 5;
        for (let dx = 0; dx < cloudWidth; dx++) {
          if (cloudX + dx < width) {
            if (newChunk[cloudY])
              newChunk[cloudY][cloudX + dx] = BlockType.Cloud;
            if (
              Math.random() > 0.5 &&
              cloudX + dx + 1 < width &&
              newChunk[cloudY + 1]
            ) {
              newChunk[cloudY + 1][cloudX + dx + 1] = BlockType.Cloud;
            }
          }
        }
      }
      return newChunk;
    },
    []
  );

  useEffect(() => {
    const initialWidth = GRID_WIDTH * 3;
    setWorld(generateChunk(0, initialWidth));
    setWorldOriginX(0);
  }, [generateChunk]);
  
  useLayoutEffect(() => {
    if (world.length > 0 && scrollContainerRef.current && gridRef.current) {
      const container = scrollContainerRef.current;
      const gridWidth = gridRef.current.offsetWidth;
      const containerWidth = container.offsetWidth;
      container.scrollLeft = (gridWidth - containerWidth) / 2;
    }
  }, [world.length > 0]);


  useEffect(() => {
    if (!isGenerating) return;
    const timeout = setTimeout(() => setIsGenerating(false), 200);
    return () => clearTimeout(timeout);
  }, [isGenerating]);

  useLayoutEffect(() => {
    if (didPrepend && scrollContainerRef.current && gridRef.current) {
      const container = scrollContainerRef.current;
      const firstCell = gridRef.current.children[0] as HTMLElement;
      if (firstCell) {
        const cellWidth = firstCell.offsetWidth;
        container.scrollLeft += CHUNK_WIDTH * cellWidth;
      }
      setDidPrepend(false);
    }
  }, [didPrepend]);

  const expandWorld = useCallback(
    (direction: 'left' | 'right') => {
      if (isGenerating) return;
      setIsGenerating(true);

      if (direction === 'right') {
        const newChunk = generateChunk(worldOriginX + world[0].length, CHUNK_WIDTH);
        setWorld((prevWorld) =>
          prevWorld.map((row, i) => [...row, ...newChunk[i]])
        );
      } else {
        const newChunk = generateChunk(worldOriginX - CHUNK_WIDTH, CHUNK_WIDTH);
        setWorldOriginX((prev) => prev - CHUNK_WIDTH);
        setWorld((prevWorld) =>
          prevWorld.map((row, i) => [...newChunk[i], ...row])
        );
        setDidPrepend(true);
      }
    },
    [isGenerating, world, worldOriginX, generateChunk]
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === '1') setSelectedTool(ToolType.Pickaxe);
      else if (event.key === '2') setSelectedTool(ToolType.Place);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleCellClick = useCallback(
    (x: number, y: number) => {
      if (!world.length || !world[y] || world[y][x] === undefined) return;

      const currentBlock = world[y][x];

      if (currentBlock !== BlockType.Sky && BLOCK_LIVING_STATUS[currentBlock] !== undefined) {
        const status = BLOCK_LIVING_STATUS[currentBlock];
        const newText: FloatingText = {
          id: Date.now(),
          text: status === LivingStatus.Living ? 'Living Thing' : 'Non-Living Thing',
          x,
          y,
        };
        setFloatingTexts((prev) => [...prev, newText]);
        setTimeout(() => {
          setFloatingTexts((prev) => prev.filter((t) => t.id !== newText.id));
        }, 1900);
      }
      
      if (selectedTool === ToolType.Pickaxe && currentBlock !== BlockType.Sky) {
        playBreakSound();
        setWorld((prevWorld) => {
          const newWorld = prevWorld.map((row) => [...row]);
          newWorld[y][x] = BlockType.Sky;
          return newWorld;
        });
      } else if (selectedTool === ToolType.Place) {
        if (selectedBlock === BlockType.Sky) {
          if (currentBlock !== BlockType.Sky) {
            playBreakSound();
            setWorld((prevWorld) => {
              const newWorld = prevWorld.map((row) => [...row]);
              newWorld[y][x] = BlockType.Sky;
              return newWorld;
            });
          }
        } else {
          if (currentBlock === BlockType.Sky) {
            playPlaceSound();
            setWorld((prevWorld) => {
              const newWorld = prevWorld.map((row) => [...row]);
              newWorld[y][x] = selectedBlock;
              return newWorld;
            });
          }
        }
      }
    },
    [world, selectedTool, selectedBlock, playBreakSound, playPlaceSound]
  );

  const cursorClass =
    selectedTool === ToolType.Pickaxe ? 'cursor-crosshair' : 'cursor-grab';

  return (
    <div className="flex flex-col h-dvh font-sans">
      <header className="bg-gray-800 text-white p-2 text-center shadow-md z-10">
        <h1 className="text-xl md:text-2xl font-bold">React Minecraft World</h1>
        <p className="text-xs text-gray-400 italic mt-1">
          created by kwang chien Team 1
        </p>
        <p className="text-sm text-gray-300 mt-2 hidden sm:block">
          Scroll left or right to explore the infinite world!
        </p>
      </header>
      <main
        className={`flex-grow overflow-hidden p-1 sm:p-2 md:p-4 bg-gray-900 flex flex-col ${cursorClass}`}
      >
        {world.length > 0 ? (
          <GameBoard
            world={world}
            floatingTexts={floatingTexts}
            onCellClick={handleCellClick}
            onExpandWorld={expandWorld}
            scrollContainerRef={scrollContainerRef}
            gridRef={gridRef}
          />
        ) : (
          <p className="text-white text-center">Generating world...</p>
        )}
      </main>
      <Toolbar
        inventoryBlocks={INVENTORY_BLOCKS}
        selectedBlock={selectedBlock}
        onBlockChange={setSelectedBlock}
        selectedTool={selectedTool}
        onToolChange={setSelectedTool}
        volume={volume}
        onVolumeChange={setVolume}
      />
    </div>
  );
};

export default App;