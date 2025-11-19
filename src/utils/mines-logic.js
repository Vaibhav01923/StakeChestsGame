/**
 * Mines Game Logic - Clean implementation
 */

export const TILE_ROWS = 5;
export const TILE_COLS = 5;
export const MINES_DEFAULT = 3;

// Bet levels (in micro-units, so 100000 = $0.10)
export const BET_LEVELS_RAW = [
  100000,
  200000,
  400000,
  600000,
  800000,
  1000000,
  1200000,
  1400000,
  1600000,
  1800000,
  2000000,
  3000000,
  4000000,
  5000000,
  6000000,
  7000000,
  8000000,
  9000000,
  10000000,
  12000000,
  14000000,
  16000000,
  18000000,
  20000000,
  30000000,
  40000000,
  50000000,
  75000000,
  90000000,
  100000000,
  150000000,
  200000000,
  250000000,
  300000000,
  350000000,
  400000000,
  450000000,
  500000000,
  750000000,
  1000000000,
];

export class MinesGame {
  constructor(mineCount = MINES_DEFAULT) {
    this.mineCount = mineCount;
    this.grid = [];
    this.revealed = [];
    this.flagged = [];
    this.gameOver = false;
    this.gameWon = false;
    this.firstClick = true;
    this.currentMultiplier = 1;
  }

  // Initialize game grid
  initializeGrid() {
    this.grid = Array(TILE_ROWS).fill(null).map(() => Array(TILE_COLS).fill(0));
    this.revealed = Array(TILE_ROWS).fill(false).map(() => Array(TILE_COLS).fill(false));
    this.flagged = Array(TILE_ROWS).fill(false).map(() => Array(TILE_COLS).fill(false));
    this.gameOver = false;
    this.gameWon = false;
    this.firstClick = true;
    this.currentMultiplier = 1;
  }

  // Place mines on grid (avoiding first click position)
  placeMines(avoidRow, avoidCol) {
    const minePositions = new Set();

    while (minePositions.size < this.mineCount) {
      const row = Math.floor(Math.random() * TILE_ROWS);
      const col = Math.floor(Math.random() * TILE_COLS);
      const key = `${row},${col}`;

      // Avoid placing mine on first click position
      if (row === avoidRow && col === avoidCol) continue;
      if (minePositions.has(key)) continue;

      minePositions.add(key);
      this.grid[row][col] = 1; // 1 represents a mine
    }
  }

  // Reveal a tile
  revealTile(row, col) {
    if (this.gameOver || this.gameWon) return false;
    if (row < 0 || row >= TILE_ROWS || col < 0 || col >= TILE_COLS) return false;
    if (this.revealed[row][col] || this.flagged[row][col]) return false;

    // First click - place mines avoiding this position
    if (this.firstClick) {
      this.placeMines(row, col);
      this.firstClick = false;
    }

    this.revealed[row][col] = true;

    // Check if hit a mine
    if (this.grid[row][col] === 1) {
      this.gameOver = true;
      this.currentMultiplier = 0;
      return false; // Game over
    }

    // Calculate new multiplier
    this.calculateMultiplier();

    // Check if game is won
    const safeTiles = TILE_ROWS * TILE_COLS - this.mineCount;
    const revealedSafeTiles = this.revealed.flat().filter((isRevealed, index) => {
      const row = Math.floor(index / TILE_COLS);
      const col = index % TILE_COLS;
      return isRevealed && this.grid[row][col] === 0;
    }).length;

    if (revealedSafeTiles === safeTiles) {
      this.gameWon = true;
    }

    return true; // Successfully revealed
  }

  // Calculate current multiplier based on revealed tiles
  calculateMultiplier() {
    const revealedCount = this.revealed.flat().filter(isRevealed => isRevealed).length;
    const remainingMines = this.mineCount;
    const remainingTiles = TILE_ROWS * TILE_COLS - revealedCount;

    // Simple multiplier calculation (can be made more sophisticated)
    if (remainingMines === 0) {
      this.currentMultiplier = 1;
    } else {
      // Calculate odds and convert to multiplier
      const odds = remainingTiles / remainingMines;
      this.currentMultiplier = Math.round(odds * 100) / 100;
    }
  }

  // Get current game state
  getGameState() {
    return {
      grid: this.grid,
      revealed: this.revealed,
      flagged: this.flagged,
      gameOver: this.gameOver,
      gameWon: this.gameWon,
      mineCount: this.mineCount,
      currentMultiplier: this.currentMultiplier,
      firstClick: this.firstClick,
    };
  }

  // Toggle flag on a tile
  toggleFlag(row, col) {
    if (this.gameOver || this.gameWon) return false;
    if (row < 0 || row >= TILE_ROWS || col < 0 || col >= TILE_COLS) return false;
    if (this.revealed[row][col]) return false;

    this.flagged[row][col] = !this.flagged[row][col];
    return true;
  }

  // Calculate potential win amount
  calculatePotentialWin(betAmount) {
    return betAmount * this.currentMultiplier;
  }
}

export default MinesGame;