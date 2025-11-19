import { useEffect, useRef, useState, useMemo } from "react";

/* -------------------------------------------------------
   BREAKPOINT DEFINITIONS (Final Correct Version)
-------------------------------------------------------- */
type Breakpoint = {
  name: string;
  width: number;
  height: number;
  gap: number;
  toolbarHeight: number;
};

const BREAKPOINTS: Breakpoint[] = [
  { name: "desktop", width: 1200, height: 675, gap: 20, toolbarHeight: 130 },
  { name: "laptop", width: 1024, height: 576, gap: 18, toolbarHeight: 120 },
  { name: "popL", width: 800, height: 450, gap: 15, toolbarHeight: 100 },
  { name: "popS", width: 400, height: 225, gap: 8, toolbarHeight: 80 },
  { name: "mobileL", width: 425, height: 812, gap: 12, toolbarHeight: 100 },
  { name: "mobileM", width: 375, height: 667, gap: 10, toolbarHeight: 90 },
  { name: "mobileS", width: 320, height: 568, gap: 8, toolbarHeight: 80 },
];

/* -------------------------------------------------------
   GAME CONSTANTS
-------------------------------------------------------- */
const TILE_ROWS = 3;
const TILE_COLS = 3;

type Tile = { x: number; y: number; w: number; h: number };

type ResponsiveState = {
  bp: Breakpoint;
  isPortrait: boolean;
  gameWidth: number;
  gameHeight: number;
  containerHeight: number;
};

function getNormalizedRgsParams() {
  const params = new URLSearchParams(window.location.search);

  const sessionID = params.get("sessionID") || undefined;

  // User provides rgs_url → we convert it to rgsUrl
  const rgsUrlRaw = params.get("rgs_url") || params.get("rgsUrl");
  const rgsUrl = rgsUrlRaw
    ? rgsUrlRaw.startsWith("http")
      ? rgsUrlRaw
      : `https://${rgsUrlRaw}`
    : undefined;

  const currency = params.get("currency") || "USD";
  const lang = params.get("lang") || "en";

  return { sessionID, rgsUrl, currency, lang };
}

export default function MinesCanvas() {
  /* -------------------------------------------------------
     REFS
  -------------------------------------------------------- */
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const tilesRef = useRef<Tile[]>([]);

  /* -------------------------------------------------------
     RGS / AUTH STATE (new)
  -------------------------------------------------------- */
  const [balance, setBalance] = useState<number | null>(null);

  /* -------------------------------------------------------
     RESPONSIVE SCREEN STATE
  -------------------------------------------------------- */
  const [responsiveState, setResponsiveState] = useState<ResponsiveState>(
    () => {
      if (typeof window === "undefined") {
        return {
          bp: BREAKPOINTS[0],
          isPortrait: false,
          gameWidth: 1200,
          gameHeight: 675,
          containerHeight: 800,
        };
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      const isPortrait = h > w;
      const bp =
        BREAKPOINTS.find((b) => (isPortrait ? h >= b.height : w >= b.width)) ||
        BREAKPOINTS[BREAKPOINTS.length - 1];

      return {
        bp,
        isPortrait,
        gameWidth: isPortrait ? bp.height : bp.width,
        gameHeight: isPortrait ? bp.width : bp.height,
        containerHeight: h,
      };
    }
  );

  /* -------------------------------------------------------
     RESIZE HANDLER
  -------------------------------------------------------- */
  useEffect(() => {
    function updateResponsive() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isPortrait = h > w;
      const bp =
        BREAKPOINTS.find((b) => (isPortrait ? h >= b.height : w >= b.width)) ||
        BREAKPOINTS[BREAKPOINTS.length - 1];

      setResponsiveState({
        bp,
        isPortrait,
        gameWidth: isPortrait ? bp.height : bp.width,
        gameHeight: isPortrait ? bp.width : bp.height,
        containerHeight: h,
      });
    }

    updateResponsive();
    window.addEventListener("resize", updateResponsive);
    return () => window.removeEventListener("resize", updateResponsive);
  }, []);

  /* -------------------------------------------------------
     BUILD TILES (Responsive)
  -------------------------------------------------------- */
  const buildTiles = useMemo(() => {
    return (bp: Breakpoint, gw: number, gh: number) => {
      const tiles: Tile[] = [];
      const gap = bp.gap;

      const totalGapX = gap * (TILE_COLS + 1);
      const totalGapY = gap * (TILE_ROWS + 1);

      const tileW = (gw - totalGapX) / TILE_COLS;
      const tileH = (gh - totalGapY) / TILE_ROWS;

      for (let r = 0; r < TILE_ROWS; r++) {
        for (let c = 0; c < TILE_COLS; c++) {
          const x = gap + c * (tileW + gap);
          const y = gap + r * (tileH + gap);
          tiles.push({ x, y, w: tileW, h: tileH });
        }
      }

      return tiles;
    };
  }, []);

  /* -------------------------------------------------------
     COMPUTED DIMENSIONS
  -------------------------------------------------------- */
  const dims = useMemo(() => {
    const { bp, gameWidth, gameHeight, containerHeight, isPortrait } =
      responsiveState;

    const availableW = window.innerWidth - 20;
    const availableH = containerHeight - bp.toolbarHeight - 20;

    const scaleX = availableW / gameWidth;
    const scaleY = availableH / gameHeight;

    const scale = Math.min(scaleX, scaleY, 1);

    const displayWidth = gameWidth * scale;
    const displayHeight = gameHeight * scale;

    return {
      displayWidth,
      displayHeight,
    };
  }, [responsiveState]);

  /* -------------------------------------------------------
     MAIN SETUP + DRAW LOOP
  -------------------------------------------------------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctxRef.current = ctx;

    const { bp, gameWidth, gameHeight } = responsiveState;
    tilesRef.current = buildTiles(bp, gameWidth, gameHeight);

    canvas.width = gameWidth;
    canvas.height = gameHeight;

    function draw() {
      const ctx = ctxRef.current;
      if (!ctx) return;

      ctx.fillStyle = "#07101a";
      ctx.fillRect(0, 0, gameWidth, gameHeight);

      ctx.strokeStyle = "rgba(255,255,255,0.15)";
      ctx.lineWidth = Math.max(2, bp.gap / 4);

      tilesRef.current.forEach((t) => {
        ctx.beginPath();
        ctx.roundRect(t.x, t.y, t.w, t.h, 14);
        ctx.stroke();
      });
    }

    let frameId: number;
    const loop = () => {
      draw();
      frameId = requestAnimationFrame(loop);
    };
    loop();

    return () => cancelAnimationFrame(frameId);
  }, [responsiveState, buildTiles]);

  /* -------------------------------------------------------
     PLAY FUNCTION (FIXED): ends active round if exists, then places bet
     - logs the full bet response for you to paste here
  -------------------------------------------------------- */
  const playFunction = async () => {
    const { sessionID, rgsUrl, currency } = getRgsParams();

    try {
      const bet = await requestBet({
        sessionID,
        rgsUrl,
        currency,
        amount: 1.0, // $1
        mode: "base",
      });

      console.log("BET RESPONSE:", bet);
    } catch (err) {
      console.error("Bet error:", err);
    }
  };

  const finishRound = async () => {
    try {
      const endRes = await requestEndRound();
      console.log("END ROUND:", endRes);

      setActiveRound(null);

      const bal = await requestBalance();
      setBalance(bal.balance?.amount ?? null);
    } catch (err) {
      console.error("End round error:", err);
    }
  };

  /* -------------------------------------------------------
     RENDER
  -------------------------------------------------------- */
  return (
    <div className="w-screen h-screen bg-black flex flex-col">
      {/* GAME AREA */}
      <div className="flex-1 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          className="rounded-xl border border-white/10"
          style={{
            width: dims.displayWidth,
            height: dims.displayHeight,
          }}
        />
      </div>

      {/* TOOLBAR */}
      <div
        className="flex items-center justify-center bg-amber-900/70 backdrop-blur-md"
        style={{ height: responsiveState.bp.toolbarHeight }}
      >
        <div className="flex gap-4">
          <button
            className="px-6 py-3 bg-yellow-400 text-black rounded-lg font-bold disabled:opacity-50"
            onClick={playFunction}
            disabled={loading}
          >
            {loading ? "Please wait..." : "PLAY"}
          </button>
          <button className="px-6 py-3 bg-white/20 text-white rounded-lg font-semibold">
            BET
          </button>
          <button className="px-6 py-3 bg-white/20 text-white rounded-lg font-semibold">
            AUTO
          </button>
          <div className="text-white font-bold mr-4">
            Balance: {balance ? (balance / 1000000).toFixed(2) : "—"} USD
          </div>
        </div>
      </div>
    </div>
  );
}
