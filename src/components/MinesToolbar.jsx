/**
 * Mines Game Toolbar Component - Clean implementation
 */

import React, { useState } from 'react';
import { BET_LEVELS_RAW } from '../utils/mines-logic';

const MinesToolbar = ({
  balance,
  currency,
  betAmount,
  onBetChange,
  onPlay,
  onCashout,
  canPlay,
  canCashout,
  gameState,
  isLoading,
  isSocialCasino,
  formatBalance,
  gameDimensions,
}) => {
  const [isBetMenuOpen, setIsBetMenuOpen] = useState(false);
  const [tempBet, setTempBet] = useState(betAmount);

  const betLevels = BET_LEVELS_RAW.map(level => level / 1000000);

  const handleBetSelect = (amount) => {
    setTempBet(amount);
    setIsBetMenuOpen(false);
    onBetChange(amount);
  };

  const handlePlay = () => {
    if (canPlay) {
      onPlay();
    }
  };

  const handleCashout = () => {
    if (canCashout) {
      onCashout();
    }
  };

  const isGameActive = !gameState.firstClick && !gameState.gameOver && !gameState.gameWon;

  return (
    <div
      className="flex items-center justify-center bg-amber-900/70 backdrop-blur-md transition-all duration-300"
      style={{
        height: `${gameDimensions.toolbarHeight}px`,
        width: `${gameDimensions.displayWidth}px`,
      }}
    >
      <div className="flex gap-4 items-center">
        {/* Balance Display */}
        <div className="bg-black/40 px-4 py-2 rounded-lg">
          <div className="text-white/60 text-xs uppercase tracking-wide">
            {isSocialCasino ? 'Tokens' : 'Balance'}
          </div>
          <div className="text-white font-bold text-lg">
            {formatBalance(balance)}
          </div>
        </div>

        {/* Bet Amount */}
        <div className="relative">
          <button
            onClick={() => setIsBetMenuOpen(!isBetMenuOpen)}
            className="bg-black/40 px-4 py-2 rounded-lg text-white hover:bg-black/60 transition-colors"
            disabled={isGameActive}
          >
            <div className="text-white/60 text-xs uppercase tracking-wide">
              {isSocialCasino ? 'Play Amount' : 'Bet'}
            </div>
            <div className="text-white font-bold text-lg">
              {formatBalance(tempBet * 1000000)}
            </div>
          </button>

          {/* Bet Selection Dropdown */}
          {isBetMenuOpen && !isGameActive && (
            <div className="absolute bottom-full mb-2 bg-black/90 backdrop-blur-md rounded-lg p-2 z-50 max-h-40 overflow-y-auto">
              <div className="grid grid-cols-3 gap-2">
                {betLevels.map((level) => (
                  <button
                    key={level}
                    onClick={() => handleBetSelect(level)}
                    className={`px-3 py-1 rounded text-sm transition-colors ${
                      tempBet === level
                        ? 'bg-yellow-400 text-black font-bold'
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                  >
                    {formatBalance(level * 1000000)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Multiplier Display */}
        {isGameActive && (
          <div className="bg-black/40 px-4 py-2 rounded-lg">
            <div className="text-white/60 text-xs uppercase tracking-wide">
              Multiplier
            </div>
            <div className="text-yellow-400 font-bold text-lg">
              {gameState.currentMultiplier}x
            </div>
          </div>
        )}

        {/* Potential Win */}
        {isGameActive && (
          <div className="bg-black/40 px-4 py-2 rounded-lg">
            <div className="text-white/60 text-xs uppercase tracking-wide">
              Potential Win
            </div>
            <div className="text-green-400 font-bold text-lg">
              {formatBalance(tempBet * gameState.currentMultiplier * 1000000)}
            </div>
          </div>
        )}

        {/* Play/Cashout Button */}
        <button
          onClick={isGameActive ? handleCashout : handlePlay}
          disabled={isLoading || (isGameActive ? !canCashout : !canPlay)}
          className={`px-6 py-3 rounded-lg font-bold transition-all duration-200 ${
            isGameActive
              ? 'bg-green-500 hover:bg-green-600 text-white'
              : 'bg-yellow-400 hover:bg-yellow-300 text-black'
          } ${
            isLoading || (isGameActive ? !canCashout : !canPlay)
              ? 'opacity-50 cursor-not-allowed'
              : 'cursor-pointer'
          }`}
        >
          {isLoading ? (
            'Loading...'
          ) : isGameActive ? (
            'CASH OUT'
          ) : (
            'PLAY'
          )}
        </button>

        {/* Mines Display */}
        <div className="bg-black/40 px-4 py-2 rounded-lg">
          <div className="text-white/60 text-xs uppercase tracking-wide">
            Mines
          </div>
          <div className="text-white font-bold text-lg">
            {gameState.mineCount || 3}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MinesToolbar;