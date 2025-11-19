/**
 * Main Mines Game Component - Clean implementation
 */

import React, { useState, useEffect, useCallback } from 'react';
import { MinesGame as MinesGameLogic } from '../utils/mines-logic';
import useRGS from '../hooks/useRGS';
import useResponsive from '../hooks/useResponsive';
import MinesCanvas from './MinesCanvas';
import MinesToolbar from './MinesToolbar';

const MinesGame = () => {
  // RGS state
  const {
    isAuthenticated,
    balance,
    currency,
    isSocialCasino,
    betLevels,
    isLoading: rgsLoading,
    error: rgsError,
    currentRound,
    placeBet,
    endRound,
    formatBalance,
  } = useRGS();

  // Responsive state
  const { gameDimensions, gap } = useResponsive();

  // Game state
  const [minesGame, setMinesGame] = useState(() => new MinesGameLogic());
  const [gameState, setGameState] = useState(minesGame.getGameState());
  const [betAmount, setBetAmount] = useState(1.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [canCashout, setCanCashout] = useState(false);
  const [gameError, setGameError] = useState(null);

  // Initialize game
  useEffect(() => {
    minesGame.initializeGrid();
    setGameState(minesGame.getGameState());
  }, [minesGame]);

  // Handle tile click
  const handleTileClick = useCallback(async (row, col) => {
    if (!isPlaying || gameState.gameOver || gameState.gameWon) return;
    if (gameState.revealed[row][col]) return;

    try {
      const revealed = minesGame.revealTile(row, col);
      setGameState(minesGame.getGameState());

      if (!revealed) {
        // Hit a mine - game over
        setIsPlaying(false);
        setCanCashout(false);

        // End the round with loss
        if (currentRound) {
          await endRound();
        }
      } else {
        // Successfully revealed a tile
        setCanCashout(true);

        // Check if game is won
        if (minesGame.gameWon) {
          setIsPlaying(false);
          setCanCashout(false);

          // End the round with win
          if (currentRound) {
            await endRound();
          }
        }
      }
    } catch (error) {
      setGameError(error.message);
    }
  }, [minesGame, gameState, isPlaying, endRound]);

  // Handle right click for flagging
  const handleTileRightClick = useCallback((row, col) => {
    if (!isPlaying || gameState.gameOver || gameState.gameWon) return;
    if (gameState.revealed[row][col]) return;

    minesGame.toggleFlag(row, col);
    setGameState(minesGame.getGameState());
  }, [minesGame, gameState, isPlaying]);

  // Start new game
  const handlePlay = useCallback(async () => {
    try {
      setGameError(null);

      // Check if player has enough balance
      if (balance < betAmount * 1000000) {
        setGameError('Insufficient balance');
        return;
      }

      // Place bet via RGS
      await placeBet(betAmount, 'base');

      // Initialize new game
      minesGame.initializeGrid();
      setGameState(minesGame.getGameState());
      setIsPlaying(true);
      setCanCashout(false);
    } catch (error) {
      setGameError(error.message);
    }
  }, [balance, betAmount, placeBet, minesGame]);

  // Cash out
  const handleCashout = useCallback(async () => {
    try {
      setGameError(null);

      // End the round to finalize the win
      await endRound();

      setIsPlaying(false);
      setCanCashout(false);
    } catch (error) {
      setGameError(error.message);
    }
  }, [endRound]);

  // Handle bet change
  const handleBetChange = useCallback((newBet) => {
    setBetAmount(newBet);
  }, []);

  // Check if can play
  const canPlay = isAuthenticated && !isPlaying && !rgsLoading && balance >= betAmount * 1000000;

  // Loading state
  if (rgsLoading) {
    return (
      <div className="w-screen h-screen bg-black flex items-center justify-center">
        <div className="text-white text-xl">Loading game...</div>
      </div>
    );
  }

  // Error state
  if (rgsError) {
    return (
      <div className="w-screen h-screen bg-black flex items-center justify-center">
        <div className="text-red-500 text-xl text-center">
          <div>Error: {rgsError}</div>
          <div className="text-sm mt-2">Please refresh the page and try again.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen bg-black flex flex-col">
      {/* Game Area */}
      <div className="flex-1 flex items-center justify-center">
        <MinesCanvas
          gameState={gameState}
          onTileClick={handleTileClick}
          onTileRightClick={handleTileRightClick}
          gameDimensions={gameDimensions}
          gap={gap}
        />
      </div>

      {/* Toolbar */}
      <MinesToolbar
        balance={balance}
        currency={currency}
        betAmount={betAmount}
        onBetChange={handleBetChange}
        onPlay={handlePlay}
        onCashout={handleCashout}
        canPlay={canPlay}
        canCashout={canCashout}
        gameState={gameState}
        isLoading={rgsLoading}
        isSocialCasino={isSocialCasino}
        formatBalance={formatBalance}
        gameDimensions={gameDimensions}
      />

      {/* Game Error Display */}
      {gameError && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-500/90 text-white px-4 py-2 rounded-lg">
          {gameError}
        </div>
      )}

      {/* Debug Info (remove in production) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="absolute top-2 left-2 bg-white/10 backdrop-blur-sm rounded px-2 py-1 text-white text-xs z-50">
          <div>{gameDimensions.breakpointName} {gameDimensions.isPortrait ? '📱' : '🖥️'}</div>
          <div>{window.innerWidth}×{window.innerHeight}</div>
          <div>Balance: {formatBalance(balance)}</div>
          <div>Authenticated: {isAuthenticated ? '✅' : '❌'}</div>
          <div>Playing: {isPlaying ? '✅' : '❌'}</div>
        </div>
      )}
    </div>
  );
};

export default MinesGame;