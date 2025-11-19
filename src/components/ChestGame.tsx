/**
 * Canvas Chest Game - Your Original Game with Proper RGS Integration
 * Responsive, predetermined outcome, animated, win detection.
 */

import { useEffect, useRef, useState, useCallback } from "react";

// Use proper RGS integration
import { useRGS } from "../hooks/useRGS";
import { useResponsive } from "../hooks/useResponsive";

/* ========== CONFIG ========== */
const LOGICAL_WIDTH = 1200; // base drawing resolution (landscape)
const LOGICAL_HEIGHT = 675;
const TILE_GAP = 20; // gap between tiles in logical px
const TILE_ROWS = 3;
const TILE_COLS = 3;
const ANIM_TIME = 350; // ms for flip/reveal
const WIN_POP_MS = 700; // delay before showing win overlay

/* Pool of 30 heroes */
const ALL_HEROES = Array.from({ length: 30 }, (_, i) => `hero_${i + 1}`);

/* Simple palette for hero cards (will be reused by modulo for 30 heroes) */
const heroPal = [
  "#ffb3c1",
  "#ffd6a5",
  "#caffbf",
  "#9bf6ff",
  "#bdb2ff",
  "#f8c6ff",
  "#ffadad",
  "#ffd6a5",
  "#c7f9cc",
  "#bde0fe",
];

type Tile = {
  i: number;
  x: number;
  y: number;
  w: number;
  h: number;
  state: "closed" | "animating" | "revealed";
  hero: string | null;
  animStart: number;
  animType: string | null;
};

type Overlay = {
  type: "win" | "lost";
  text: string;
  alpha: number;
  t0: number;
};

export default function ChestGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number>();
  const tilesRef = useRef<Tile[]>([]);
  const heroesArrayRef = useRef<string[]>([]);
  const outcomeHeroRef = useRef<string | null>(null);
  const revealedCountRef = useRef(0);
  const gameActiveRef = useRef(false);
  const animationsRef = useRef<any[]>([]);
  const overlayRef = useRef<Overlay | null>(null);

  // RGS Integration
  const { isAuthenticated, balance, currency, placeBet, endRound, formatBalance, isLoading } = useRGS();
  const { gameDimensions } = useResponsive();

  // Game state
  const [message, setMessage] = useState("Click PLAY to start");
  const [currentMultiplier, setCurrentMultiplier] = useState<number | null>(null);

  /* ========== UTIL ========== */
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();

  /* ========== NEW BOARD LOGIC (30 heroes -> pick 9 unique -> 3-of-a-kind outcome) ========== */
  const generateBoardV2 = useCallback(() => {
    // Step 1: pick 9 unique heroes out of 30
    const chosen9 = ALL_HEROES.slice()
      .sort(() => Math.random() - 0.5)
      .slice(0, 9);

    // Step 2: outcome hero chosen from the 9
    const outcome = chosen9[Math.floor(Math.random() * 9)];

    // Step 3: board starts with EXACTLY 3 outcome heroes
    const board = [outcome, outcome, outcome];

    // Step 4: fill remaining 6 slots
    const others = chosen9.filter((h) => h !== outcome);
    const counts: Record<string, number> = {};
    counts[outcome] = 3;

    for (const h of others) counts[h] = 0;

    function pickValidHero() {
      while (true) {
        const hero = others[Math.floor(Math.random() * others.length)];
        if (counts[hero] < 2) {
          counts[hero]++;
          return hero;
        }
      }
    }

    for (let i = 0; i < 6; i++) {
      board.push(pickValidHero());
    }

    board.sort(() => Math.random() - 0.5);

    return { chosen9, outcomeHero: outcome, board };
  }, []);

  /* build tiles in logical coordinates */
  const buildTiles = useCallback(() => {
    const tiles: Tile[] = [];
    const totalGapX = TILE_GAP * (TILE_COLS + 1);
    const tileW = Math.round((LOGICAL_WIDTH - totalGapX) / TILE_COLS);
    const totalGapY = TILE_GAP * (TILE_ROWS + 1);
    const tileH = Math.round((LOGICAL_HEIGHT - totalGapY) / TILE_ROWS);

    let idx = 0;
    for (let r = 0; r < TILE_ROWS; r++) {
      for (let c = 0; c < TILE_COLS; c++) {
        const x = TILE_GAP + c * (tileW + TILE_GAP);
        const y = TILE_GAP + r * (tileH + TILE_GAP);
        tiles.push({
          i: idx,
          x,
          y,
          w: tileW,
          h: tileH,
          state: "closed",
          hero: null,
          animStart: 0,
          animType: null,
        });
        idx++;
      }
    }
    tilesRef.current = tiles;
  }, []);

  /* Assigns board array to tiles */
  const assignBoardToTiles = useCallback((board: string[]) => {
    heroesArrayRef.current = board.slice();
    tilesRef.current.forEach((t) => (t.hero = heroesArrayRef.current[t.i]));
  }, []);

  /* ========== GAME LOGIC ========== */
  const startRound = useCallback(async () => {
    if (!isAuthenticated || isLoading) return;

    try {
      // Place bet through RGS
      await placeBet(1.0, "base");

      gameActiveRef.current = true;
      revealedCountRef.current = 0;
      overlayRef.current = null;
      animationsRef.current = [];

      tilesRef.current.forEach((t) => {
        t.state = "closed";
        t.animStart = 0;
        t.animType = null;
      });

      // generate new board using 30-hero logic
      const { chosen9, outcomeHero: outH, board } = generateBoardV2();
      outcomeHeroRef.current = outH;
      assignBoardToTiles(board);

      console.log("Chosen 9 heroes:", chosen9);
      console.log("Predetermined outcome:", outcomeHeroRef.current);
      console.log("Board layout:", heroesArrayRef.current);

      setMessage("Open any chests. Goal: reveal 3 matching heroes");
      setCurrentMultiplier(null);
    } catch (error) {
      console.error("Failed to start round:", error);
      setMessage("Failed to start round. Please try again.");
    }
  }, [isAuthenticated, isLoading, placeBet, generateBoardV2, assignBoardToTiles]);

  const revealTile = useCallback((tile: Tile) => {
    if (!gameActiveRef.current) return;
    if (tile.state !== "closed") return;

    tile.state = "animating";
    tile.animStart = now();
    tile.animType = "flip";

    animationsRef.current.push({ type: "reveal", tile, start: tile.animStart });

    setTimeout(() => {
      tile.state = "revealed";
      if (tile.hero === outcomeHeroRef.current) {
        revealedCountRef.current++;
        if (revealedCountRef.current === 3) {
          setTimeout(() => endGame(true), WIN_POP_MS);
        }
      }
    }, ANIM_TIME);
  }, []);

  const endGame = useCallback(async (won: boolean) => {
    gameActiveRef.current = false;

    if (won && outcomeHeroRef.current) {
      const multiplier = parseInt(outcomeHeroRef.current.split("_")[1]);
      setCurrentMultiplier(multiplier);

      overlayRef.current = {
        type: "win",
        text: `YOU WON ${multiplier}x`,
        alpha: 0,
        t0: now(),
      };
      setMessage(`Result: ${multiplier}x`);

      // End the round through RGS
      try {
        await endRound();
      } catch (error) {
        console.error("Failed to end round:", error);
      }
    } else {
      overlayRef.current = { type: "lost", text: "ROUND OVER", alpha: 0, t0: now() };
      try {
        await endRound();
      } catch (error) {
        console.error("Failed to end round:", error);
      }
    }
  }, [endRound]);

  /* ========== INPUT HANDLING ========== */
  const handleCanvasClick = useCallback((event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || !gameActiveRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / rect.width;
    const scaleY = LOGICAL_HEIGHT / rect.height;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    for (const t of tilesRef.current) {
      if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
        revealTile(t);
        return;
      }
    }
  }, [revealTile]);

  /* ========== RENDER ========== */
  const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    const minr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + minr, y);
    ctx.arcTo(x + w, y, x + w, y + h, minr);
    ctx.arcTo(x + w, y + h, x, y + h, minr);
    ctx.arcTo(x, y + h, x, y, minr);
    ctx.arcTo(x, y, x + w, y, minr);
    ctx.closePath();
  };

  const drawScene = useCallback((time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { displayWidth, displayHeight } = gameDimensions;
    const scaleX = displayWidth / LOGICAL_WIDTH;
    const scaleY = displayHeight / LOGICAL_HEIGHT;

    // Set transform: map logical to canvas px
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

    // Clear logical area
    ctx.fillStyle = "#07101a";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Title area
    ctx.fillStyle = "#0f1724";
    ctx.fillRect(12, 12, LOGICAL_WIDTH - 24, 70);
    ctx.fillStyle = "#fff";
    ctx.font = "28px Inter, Arial";
    ctx.textBaseline = "middle";
    ctx.fillText("Canvas Chest Game", 30, 12 + 35);

    ctx.fillStyle = "#9aa6b2";
    ctx.font = "14px Inter, Arial";
    ctx.fillText("Predetermined 3-match, responsive canvas demo", 280, 12 + 36);

    // Draw grid tiles
    tilesRef.current.forEach((t) => {
      const pad = 6;
      const rx = 14;

      roundRect(ctx, t.x, t.y, t.w, t.h, rx);
      ctx.fillStyle = "#071426";
      ctx.fill();

      if (t.state === "closed" || t.state === "animating") {
        let flip = 1;
        if (t.state === "animating") {
          const elapsed = now() - t.animStart;
          const p = clamp(elapsed / ANIM_TIME, 0, 1);
          const fold = Math.sin(p * Math.PI);
          flip = 1 - fold;
        }

        const cx = t.x + t.w / 2;
        const cy = t.y + t.h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(flip, 1);
        ctx.translate(-cx, -cy);

        const cw = t.w * 0.8;
        const ch = t.h * 0.55;
        const cx0 = t.x + (t.w - cw) / 2;
        const cy0 = t.y + (t.h - ch) / 2 + 10;
        roundRect(ctx, cx0, cy0, cw, ch, 8);
        ctx.fillStyle = "#6c4f2d";
        ctx.fill();

        roundRect(ctx, cx0, cy0 - 12, cw, 22, 8);
        ctx.fillStyle = "#7d5a36";
        ctx.fill();

        ctx.restore();
      }

      if (t.state === "revealed") {
        roundRect(ctx, t.x + 6, t.y + 6, t.w - 12, t.h - 12, 12);
        const heroIndex = Number(t.hero!.split("_")[1]) - 1;
        const color = heroPal[heroIndex % heroPal.length];
        ctx.fillStyle = color;
        ctx.fill();

        ctx.fillStyle = "#06121a";
        ctx.font = "bold 30px Inter, Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(t.hero!.replace("_", " "), t.x + t.w / 2, t.y + t.h / 2);
      }

      if (t.state === "revealed") {
        ctx.lineWidth = 4;
        ctx.strokeStyle = t.hero === outcomeHeroRef.current ? "#ffd166" : "#ffffff22";
        roundRect(ctx, t.x + 4, t.y + 4, t.w - 8, t.h - 8, 10);
        ctx.stroke();
      } else {
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffffff10";
        roundRect(ctx, t.x + 4, t.y + 4, t.w - 8, t.h - 8, 8);
        ctx.stroke();
      }
    });

    // Overlay
    if (overlayRef.current) {
      const t = now() - overlayRef.current.t0;
      overlayRef.current.alpha = clamp(t / 300, 0, 1);

      ctx.fillStyle = `rgba(4,8,16,${0.6 * overlayRef.current.alpha})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      const pw = 640, ph = 220;
      const px = (LOGICAL_WIDTH - pw) / 2, py = (LOGICAL_HEIGHT - ph) / 2;
      roundRect(ctx, px, py, pw, ph, 18);
      ctx.fillStyle = "#071a28";
      ctx.fill();

      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.strokeStyle = `rgba(255,209,102,${overlayRef.current.alpha})`;
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = "#fff";
      ctx.font = "bold 40px Inter, Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(overlayRef.current.text, LOGICAL_WIDTH / 2, py + ph / 2 - 6);

      ctx.font = "16px Inter, Arial";
      ctx.fillStyle = "#9fb0c1";
      ctx.fillText("Tap PLAY to start a new round", LOGICAL_WIDTH / 2, py + ph - 28);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }, [gameDimensions]);

  const animate = useCallback((timestamp: number) => {
    drawScene(timestamp);
    animationRef.current = requestAnimationFrame(animate);
  }, [drawScene]);

  /* ========== INIT ========== */
  useEffect(() => {
    buildTiles();
    animate(0);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [buildTiles, animate]);

  return (
    <div className="w-screen h-screen bg-black flex flex-col">
      {/* Game Area */}
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <canvas
            ref={canvasRef}
            width={LOGICAL_WIDTH}
            height={LOGICAL_HEIGHT}
            className="rounded-xl border border-white/10 cursor-pointer"
            style={{
              width: `${gameDimensions.displayWidth}px`,
              height: `${gameDimensions.displayHeight}px`,
            }}
            onClick={handleCanvasClick}
          />
          <div className="text-white mt-4 text-lg">{message}</div>
          {currentMultiplier && (
            <div className="text-yellow-400 text-2xl font-bold mt-2">
              {currentMultiplier}x WIN!
            </div>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div
        className="flex items-center justify-center bg-amber-900/70 backdrop-blur-md"
        style={{ height: `${gameDimensions.toolbarHeight}px` }}
      >
        <div className="flex gap-4 items-center">
          {/* Balance Display */}
          <div className="bg-black/40 px-4 py-2 rounded-lg">
            <div className="text-white/60 text-xs uppercase tracking-wide">Balance</div>
            <div className="text-white font-bold text-lg">
              {formatBalance(balance)}
            </div>
          </div>

          {/* Play Button */}
          <button
            onClick={startRound}
            disabled={!isAuthenticated || isLoading}
            className="px-6 py-3 bg-yellow-400 text-black rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Loading...' : 'PLAY'}
          </button>

          {/* Debug Info */}
          {process.env.NODE_ENV === 'development' && (
            <div className="bg-black/40 px-4 py-2 rounded-lg text-white text-sm">
              Auth: {isAuthenticated ? '✅' : '❌'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}