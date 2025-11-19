/**
 * Mines Game Canvas Component - Clean implementation
 */

import React, { useRef, useEffect, useCallback } from 'react';
import { TILE_ROWS, TILE_COLS } from '../utils/mines-logic';

const MinesCanvas = ({ gameState, onTileClick, onTileRightClick, gameDimensions, gap }) => {
  const canvasRef = useRef(null);
  const { gameWidth, gameHeight, displayWidth, displayHeight } = gameDimensions;

  // Calculate tile dimensions
  const calculateTiles = useCallback(() => {
    const tiles = [];
    const totalGapX = gap * (TILE_COLS + 1);
    const totalGapY = gap * (TILE_ROWS + 1);
    const tileW = (gameWidth - totalGapX) / TILE_COLS;
    const tileH = (gameHeight - totalGapY) / TILE_ROWS;

    for (let r = 0; r < TILE_ROWS; r++) {
      for (let c = 0; c < TILE_COLS; c++) {
        const x = gap + c * (tileW + gap);
        const y = gap + r * (tileH + gap);
        tiles.push({ x, y, w: tileW, h: tileH, row: r, col: c });
      }
    }
    return tiles;
  }, [gameWidth, gameHeight, gap]);

  // Draw game on canvas
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#07101a';
    ctx.fillRect(0, 0, gameWidth, gameHeight);

    const tiles = calculateTiles();

    // Draw tiles
    tiles.forEach((tile) => {
      const { row, col } = tile;
      const isRevealed = gameState.revealed?.[row]?.[col];
      const isFlagged = gameState.flagged?.[row]?.[col];
      const isMine = gameState.grid?.[row]?.[col] === 1;

      // Set tile colors based on state
      if (isRevealed) {
        if (isMine) {
          // Hit a mine - red tile
          ctx.fillStyle = '#dc2626';
        } else {
          // Safe tile - green
          ctx.fillStyle = '#16a34a';
        }
      } else if (isFlagged) {
        // Flagged tile - orange
        ctx.fillStyle = '#ea580c';
      } else {
        // Unrevealed tile - dark
        ctx.fillStyle = '#1e293b';
      }

      // Draw tile
      ctx.fillRect(tile.x, tile.y, tile.w, tile.h);

      // Draw border
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(tile.x, tile.y, tile.w, tile.h);

      // Draw content
      ctx.fillStyle = 'white';
      ctx.font = `${Math.min(tile.w, tile.h) * 0.4}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const centerX = tile.x + tile.w / 2;
      const centerY = tile.y + tile.h / 2;

      if (isRevealed) {
        if (isMine) {
          // Draw mine symbol (💣)
          ctx.fillText('💣', centerX, centerY);
        } else {
          // Draw gem symbol (💎)
          ctx.fillText('💎', centerX, centerY);
        }
      } else if (isFlagged) {
        // Draw flag symbol (🚩)
        ctx.fillText('🚩', centerX, centerY);
      }
    });

    // Draw multiplier if game is active
    if (gameState.currentMultiplier && !gameState.gameOver && !gameState.firstClick) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = `${gameWidth * 0.08}px Arial`;
      ctx.textAlign = 'center';
      ctx.fillText(`${gameState.currentMultiplier}x`, gameWidth / 2, gameHeight * 0.1);
    }

    // Draw game over or win message
    if (gameState.gameOver || gameState.gameWon) {
      ctx.fillStyle = gameState.gameWon ? '#10b981' : '#ef4444';
      ctx.font = `${gameWidth * 0.1}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const message = gameState.gameWon ? 'YOU WON!' : 'GAME OVER!';
      ctx.fillText(message, gameWidth / 2, gameHeight / 2);
    }
  }, [gameState, gameWidth, gameHeight, calculateTiles]);

  // Handle canvas click
  const handleCanvasClick = useCallback((event) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = gameWidth / displayWidth;
    const scaleY = gameHeight / displayHeight;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    const tiles = calculateTiles();
    const clickedTile = tiles.find(tile =>
      x >= tile.x && x <= tile.x + tile.w &&
      y >= tile.y && y <= tile.y + tile.h
    );

    if (clickedTile) {
      onTileClick(clickedTile.row, clickedTile.col);
    }
  }, [gameWidth, gameHeight, displayWidth, displayHeight, calculateTiles, onTileClick]);

  // Handle right click for flagging
  const handleContextMenu = useCallback((event) => {
    event.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = gameWidth / displayWidth;
    const scaleY = gameHeight / displayHeight;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    const tiles = calculateTiles();
    const clickedTile = tiles.find(tile =>
      x >= tile.x && x <= tile.x + tile.w &&
      y >= tile.y && y <= tile.y + tile.h
    );

    if (clickedTile) {
      onTileRightClick(clickedTile.row, clickedTile.col);
    }
  }, [gameWidth, gameHeight, displayWidth, displayHeight, calculateTiles, onTileRightClick]);

  // Set up canvas and draw loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Set canvas size
    canvas.width = gameWidth;
    canvas.height = gameHeight;

    // Add event listeners
    canvas.addEventListener('click', handleCanvasClick);
    canvas.addEventListener('contextmenu', handleContextMenu);

    return () => {
      canvas.removeEventListener('click', handleCanvasClick);
      canvas.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [gameWidth, gameHeight, handleCanvasClick, handleContextMenu]);

  // Redraw when game state changes
  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="rounded-xl border border-white/10 cursor-pointer"
      style={{
        width: `${displayWidth}px`,
        height: `${displayHeight}px`,
      }}
    />
  );
};

export default MinesCanvas;