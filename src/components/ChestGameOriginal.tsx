/**
 * Canvas Chest Game - Your Original Code Structure
 * We'll add the chest game logic to this responsive base
 */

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
  { name: "desktop",   width: 1200, height: 675,  gap: 20, toolbarHeight: 130 },
  { name: "laptop",    width: 1024, height: 576,  gap: 18, toolbarHeight: 120 },
  { name: "popL",      width: 800,  height: 450,  gap: 15, toolbarHeight: 100 },
  { name: "popS",      width: 400,  height: 225,  gap: 8,  toolbarHeight: 80  },
  { name: "mobileL",   width: 425,  height: 812,  gap: 12, toolbarHeight: 100 },
  { name: "mobileM",   width: 375,  height: 667,  gap: 10, toolbarHeight: 90  },
  { name: "mobileS",   width: 320,  height: 568,  gap: 8,  toolbarHeight: 80  }
];

/* -------------------------------------------------------
   GAME CONSTANTS
-------------------------------------------------------- */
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
  "#ffb3c1", "#ffd6a5", "#caffbf", "#9bf6ff", "#bdb2ff",
  "#f8c6ff", "#ffadad", "#ffd6a5", "#c7f9cc", "#bde0fe",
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

type ResponsiveState = {
  bp: Breakpoint;
  isPortrait: boolean;
  gameWidth: number;
  gameHeight: number;
  containerHeight: number;
};

export default function ChestGameOriginal() {
  /* -------------------------------------------------------
     REFS
  -------------------------------------------------------- */
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const tilesRef = useRef<Tile[]>([]);
  const animationRef = useRef<number>();

  // Game state refs
  const heroesArrayRef = useRef<string[]>([]);
  const outcomeHeroRef = useRef<string | null>(null);
  const revealedCountRef = useRef(0);
  const gameActiveRef = useRef(false);
  const overlayRef = useRef<any>(null);
  const currentRoundRef = useRef<any>(null);

  /* -------------------------------------------------------
     RGS INITIALIZATION (Run once on component mount)
  -------------------------------------------------------- */
  useEffect(() => {
    const initializeRGS = async () => {
      // Get URL parameters from current page
      const params = new URLSearchParams(window.location.search);

      // Extract parameters from Stake Engine launcher format
      const currency = params.get("currency") || "USD";
      const social = params.get("social") === "true";
      const balance = params.get("balance") || "1000000000";
      const redirectUrl = params.get("redirect");

      console.log("Stake Engine URL Parameters:", {
        currency,
        social,
        balance,
        redirectUrl,
        fullURL: window.location.search
      });

      // Copy exact approach from working reference
    const sessionIdParam = params.get("sessionID");
    const rgsUrlRaw = params.get("rgs_url");
    const isDemo = params.get("demo") === "true";

    let sessionId: string | null = sessionIdParam;
    let rgsUrl: string | null = rgsUrlRaw ? `https://${rgsUrlRaw}` : "https://stake-engine.com";

    console.log("URL parameters found:", {
      sessionId: sessionIdParam,
      rgsUrl: rgsUrlRaw,
      demo: isDemo
    });

    if (isDemo || !sessionId) {
      // Handle demo mode - skip authentication
      setBalance(parseInt(balance));
      setMessage(isDemo ? "Demo Mode - Ready to play!" : "Demo Mode - No sessionID provided");
      return;
    }

      setSessionID(sessionId);
      setRgsUrl(rgsUrl);
      setMessage(`Connecting to RGS...`);

      // Authenticate immediately
      try {
        console.log("Initial authentication...");
        console.log("Request details:", {
          url: `${rgsUrl}/wallet/authenticate`,
          sessionID: sessionId,
          social: social
        });

        const requestBody: any = {
          sessionID: sessionId,
          currency: currency,
          device: "desktop"
        };
        if (social === "true") {
          requestBody.socialCasino = true;
        }

        console.log("Request body:", JSON.stringify(requestBody, null, 2));

        const authResponse = await fetch(`${rgsUrl}/wallet/authenticate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody)
        });

        if (authResponse.ok) {
          const authData = await authResponse.json();
          console.log("Auth response:", authData);

          if (authData.balance) {
            setBalance(authData.balance.amount);
          }
          if (authData.config) {
            setGameConfig(authData.config);
            // Set bet to minimum instead of default
            if (authData.config?.minBet) {
              setBetAmount(authData.config.minBet);
            }
          }

          // Check for active round
          if (authData.round?.active === true) {
            console.log("Found active round - ending it in 3 seconds");
            currentRoundRef.current = authData.round;

            // Store the sessionID for the end round call
            const sessionForEndRound = sessionId;
            const rgsUrlForEndRound = rgsUrl;

            // End the round after 3 seconds and add final win to balance
            setTimeout(async () => {
              try {
                console.log("Ending active round...");
                console.log("End round request:", {
                  sessionID: sessionForEndRound,
                  url: `${rgsUrlForEndRound}/wallet/end-round`
                });

                const endResponse = await fetch(`${rgsUrlForEndRound}/wallet/end-round`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ sessionID: sessionForEndRound })
                });

                if (endResponse.ok) {
                  const endData = await endResponse.json();
                  console.log("End round response:", endData);

                  // Update balance with final win
                  if (endData.balance) {
                    setBalance(endData.balance.amount);
                    console.log("Updated balance after round end:", endData.balance.amount);
                  }
                } else {
                  console.error("Failed to end round:", await endResponse.json());
                }
              } catch (error) {
                console.error("Error ending round:", error);
              }
            }, 3000);
          }

          setMessage("RGS Connected - Ready to play!");
        } else {
          const errorData = await authResponse.json();
          console.error("Initial authentication failed:", errorData);
          setMessage(`Auth Error: ${errorData.error || "Unknown error"}`);
        }
      } catch (error) {
        console.error("Authentication error:", error);
        setMessage("Failed to connect to RGS");
      }
    };

    initializeRGS();
  }, []);

  /* -------------------------------------------------------
     STATE
  -------------------------------------------------------- */
  const [message, setMessage] = useState("Click PLAY to start");
  const [currentMultiplier, setCurrentMultiplier] = useState<number | null>(null);
  const [balance, setBalance] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionID, setSessionID] = useState<string | null>(null);
  const [rgsUrl, setRgsUrl] = useState<string | null>(null);
  const [betAmount, setBetAmount] = useState<number>(1000000); // Default $1.00
  const [gameConfig, setGameConfig] = useState<any>(null);
  const [isBetMenuOpen, setIsBetMenuOpen] = useState(false);

  /* -------------------------------------------------------
     RESPONSIVE SCREEN STATE
  -------------------------------------------------------- */
  const [responsiveState, setResponsiveState] = useState<ResponsiveState>(() => {
    if (typeof window === "undefined") {
      return {
        bp: BREAKPOINTS[0],
        isPortrait: false,
        gameWidth: LOGICAL_WIDTH,
        gameHeight: LOGICAL_HEIGHT,
        containerHeight: 800
      };
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const isPortrait = h > w;
    const bp =
      BREAKPOINTS.find((b) =>
        isPortrait ? h >= b.height : w >= b.width
      ) || BREAKPOINTS[BREAKPOINTS.length - 1];

    return {
      bp,
      isPortrait,
      gameWidth: isPortrait ? bp.height : bp.width,
      gameHeight: isPortrait ? bp.width : bp.height,
      containerHeight: h
    };
  });

  /* -------------------------------------------------------
     RESIZE HANDLER
  -------------------------------------------------------- */
  useEffect(() => {
    function updateResponsive() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isPortrait = h > w;
      const bp =
        BREAKPOINTS.find((b) =>
          isPortrait ? h >= b.height : w >= b.width
        ) || BREAKPOINTS[BREAKPOINTS.length - 1];

      setResponsiveState({
        bp,
        isPortrait,
        gameWidth: isPortrait ? bp.height : bp.width,
        gameHeight: isPortrait ? bp.width : bp.height,
        containerHeight: h
      });
    }

    updateResponsive();
    window.addEventListener("resize", updateResponsive);
    return () => window.removeEventListener("resize", updateResponsive);
  }, []);

  /* -------------------------------------------------------
     UTILITIES
  -------------------------------------------------------- */
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();

  /* -------------------------------------------------------
     BUILD TILES (Responsive)
  -------------------------------------------------------- */
  const buildTiles = useMemo(() => {
    return (bp: Breakpoint, gw: number, gh: number) => {
      const tiles: Tile[] = [];
      const gap = bp.gap;

      const totalGapX = gap * (TILE_COLS + 1);
      const tileW = (gw - totalGapX) / TILE_COLS;
      const totalGapY = gap * (TILE_ROWS + 1);
      const tileH = (gh - totalGapY) / TILE_ROWS;

      let idx = 0;
      for (let r = 0; r < TILE_ROWS; r++) {
        for (let c = 0; c < TILE_COLS; c++) {
          const x = gap + c * (tileW + gap);
          const y = gap + r * (tileH + gap);
          tiles.push({
            i: idx,
            x, y, w: tileW, h: tileH,
            state: "closed",
            hero: null,
            animStart: 0,
            animType: null
          });
          idx++;
        }
      }

      return tiles;
    };
  }, []);

  /* -------------------------------------------------------
     GAME LOGIC
  -------------------------------------------------------- */
  const generateBoardV2 = () => {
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
  };

  const assignBoardToTiles = (board: string[]) => {
    heroesArrayRef.current = board.slice();
    tilesRef.current.forEach((t) => (t.hero = heroesArrayRef.current[t.i]));
  };

  // This function is now handled in useEffect on component mount

const startRound = async () => {
    console.log("=== START ROUND DEBUG ===");
    console.log("sessionID:", sessionID);
    console.log("rgsUrl:", rgsUrl);
    console.log("betAmount:", betAmount);
    console.log("balance:", balance);

    if (!sessionID || !rgsUrl) {
      setMessage("RGS not connected - check sessionID and rgs_url parameters");
      return;
    }

    if (balance < betAmount) {
      setMessage("Insufficient balance for this bet");
      return;
    }

    setIsLoading(true);

    try {
      console.log("Making play request...");
      console.log("Request payload:", {
        amount: betAmount,
        sessionID: sessionID,
        mode: "CLASSIC"
      });

      // Make the play request
      const playResponse = await fetch(`${rgsUrl}/wallet/play`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: betAmount, // Use selected bet amount
          sessionID: sessionID,
          mode: "CLASSIC"
        })
      });

      if (!playResponse.ok) {
        const errorData = await playResponse.json();
        throw new Error(`Play failed: ${errorData.error || "Unknown error"}`);
      }

      const playData = await playResponse.json();
      console.log("Play Response:", playData);

      // Update balance and round info
      if (playData.balance) {
        setBalance(playData.balance.amount);
      }
      if (playData.round) {
        currentRoundRef.current = playData.round;
      }

      // Now start the game
      gameActiveRef.current = true;
      revealedCountRef.current = 0;
      overlayRef.current = null;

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
      console.error("Start round error:", error);
      setMessage(`Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const revealTile = (tile: Tile) => {
    if (!gameActiveRef.current) return;
    if (tile.state !== "closed") return;

    tile.state = "animating";
    tile.animStart = now();
    tile.animType = "flip";

    setTimeout(() => {
      tile.state = "revealed";
      if (tile.hero === outcomeHeroRef.current) {
        revealedCountRef.current++;
        if (revealedCountRef.current === 3) {
          setTimeout(() => endGame(true), WIN_POP_MS);
        }
      }
    }, ANIM_TIME);
  };

  const endGame = async (won: boolean) => {
    gameActiveRef.current = false;

    // End the round if we have an active round
    if (currentRoundRef.current && sessionID && rgsUrl) {
      try {
        const endResponse = await fetch(`${rgsUrl}/wallet/end-round`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sessionID: sessionID
          })
        });

        if (endResponse.ok) {
          const endData = await endResponse.json();
          console.log("End Round Response:", endData);

          // Update balance after round ends
          if (endData.balance) {
            setBalance(endData.balance.amount);
          }
        }
      } catch (error) {
        console.error("End round error:", error);
      }
    }

    if (won && outcomeHeroRef.current) {
      const multiplier = parseInt(outcomeHeroRef.current.split("_")[1]);
      setCurrentMultiplier(multiplier);
      overlayRef.current = {
        type: "win",
        text: `YOU WON ${multiplier}x`,
        alpha: 0,
        t0: now()
      };
      setMessage(`Result: ${multiplier}x`);
    } else {
      overlayRef.current = { type: "lost", text: "ROUND OVER", alpha: 0, t0: now() };
    }

    currentRoundRef.current = null;
  };

  /* -------------------------------------------------------
     INPUT HANDLING
  -------------------------------------------------------- */
  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || !gameActiveRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const { gameWidth, gameHeight } = responsiveState;
    const scaleX = gameWidth / rect.width;
    const scaleY = gameHeight / rect.height;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    for (const t of tilesRef.current) {
      if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
        revealTile(t);
        return;
      }
    }
  };

  /* -------------------------------------------------------
     RENDER FUNCTIONS
  -------------------------------------------------------- */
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

  const drawScene = (time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { gameWidth, gameHeight } = responsiveState;

    // Set transform: map logical to canvas px
    const scaleX = canvas.width / gameWidth;
    const scaleY = canvas.height / gameHeight;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

    // Clear logical area
    ctx.fillStyle = "#07101a";
    ctx.fillRect(0, 0, gameWidth, gameHeight);

    // Title area
    ctx.fillStyle = "#0f1724";
    ctx.fillRect(12, 12, gameWidth - 24, 70);
    ctx.fillStyle = "#fff";
    ctx.font = "28px Inter, Arial";
    ctx.textBaseline = "middle";
    ctx.fillText("Canvas Chest Game", 30, 12 + 35);
    ctx.fillStyle = "#9aa6b2";
    ctx.font = "14px Inter, Arial";
    ctx.fillText("Predetermined 3-match, responsive canvas demo", 280, 12 + 36);

    // Draw grid tiles
    tilesRef.current.forEach((t) => {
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
      ctx.fillRect(0, 0, gameWidth, gameHeight);

      const pw = 640, ph = 220;
      const px = (gameWidth - pw) / 2, py = (gameHeight - ph) / 2;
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
      ctx.fillText(overlayRef.current.text, gameWidth / 2, py + ph / 2 - 6);

      ctx.font = "16px Inter, Arial";
      ctx.fillStyle = "#9fb0c1";
      ctx.fillText("Tap PLAY to start a new round", gameWidth / 2, py + ph - 28);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };

  const animate = (timestamp: number) => {
    drawScene(timestamp);
    animationRef.current = requestAnimationFrame(animate);
  };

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

    // Initialize game
    startRound();
    animate(0);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [responsiveState, buildTiles]);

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
      displayHeight
    };
  }, [responsiveState]);

  /* -------------------------------------------------------
     RENDER
  -------------------------------------------------------- */
  return (
    <div className="w-screen h-screen bg-black flex flex-col">
      {/* GAME AREA */}
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <canvas
            ref={canvasRef}
            className="rounded-xl border border-white/10 cursor-pointer"
            style={{
              width: dims.displayWidth,
              height: dims.displayHeight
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

      {/* TOOLBAR */}
      <div
        className="flex items-center justify-center bg-amber-900/70 backdrop-blur-md"
        style={{ height: responsiveState.bp.toolbarHeight }}
      >
        <div className="flex gap-4 items-center">
          {/* Balance Display */}
          <div className="bg-black/40 px-4 py-2 rounded-lg">
            <div className="text-white/60 text-xs uppercase tracking-wide">Balance</div>
            <div className="text-white font-bold text-lg">
              ${(balance / 1000000).toFixed(2)}
            </div>
          </div>

          {/* Bet Amount Selector */}
          <div className="bg-black/40 px-4 py-2 rounded-lg">
            <div className="text-white/60 text-xs uppercase tracking-wide">Bet</div>
            <div className="flex items-center gap-2">
              {/* Decrease Bet Button */}
              <button
                onClick={() => {
                  if (gameConfig && gameConfig.betLevels) {
                    const currentIndex = gameConfig.betLevels.indexOf(betAmount);
                    if (currentIndex > 0) {
                      const newBet = gameConfig.betLevels[currentIndex - 1];
                      setBetAmount(newBet);
                    }
                  }
                }}
                disabled={gameActiveRef.current || !gameConfig || gameConfig?.betLevels?.indexOf(betAmount) <= 0}
                className="w-8 h-8 bg-white/20 hover:bg-white/30 disabled:bg-white/10 disabled:opacity-50 rounded flex items-center justify-center text-white font-bold transition-colors"
              >
                -
              </button>

              {/* Bet Amount Display */}
              <div className="text-white font-bold text-lg min-w-[80px] text-center">
                ${(betAmount / 1000000).toFixed(2)}
              </div>

              {/* Increase Bet Button */}
              <button
                onClick={() => {
                  if (gameConfig && gameConfig.betLevels) {
                    const currentIndex = gameConfig.betLevels.indexOf(betAmount);
                    const nextIndex = currentIndex + 1;
                    if (nextIndex < gameConfig.betLevels.length && gameConfig.betLevels[nextIndex] <= balance) {
                      const newBet = gameConfig.betLevels[nextIndex];
                      setBetAmount(newBet);
                    }
                  }
                }}
                disabled={gameActiveRef.current || !gameConfig || !gameConfig?.betLevels || gameConfig.betLevels.indexOf(betAmount) >= gameConfig.betLevels.length - 1 || (gameConfig.betLevels[gameConfig.betLevels.indexOf(betAmount) + 1] || Infinity) > balance}
                className="w-8 h-8 bg-white/20 hover:bg-white/30 disabled:bg-white/10 disabled:opacity-50 rounded flex items-center justify-center text-white font-bold transition-colors"
              >
                +
              </button>
            </div>
          </div>

          {/* Play Button */}
          <button
            onClick={startRound}
            disabled={isLoading || !sessionID || !rgsUrl || balance < betAmount}
            className="px-6 py-3 bg-yellow-400 text-black rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "PLAYING..." : "PLAY"}
          </button>

          <button className="px-6 py-3 bg-white/20 text-white rounded-lg font-semibold">
            AUTO
          </button>

          {/* Connection Status */}
          <div className="bg-black/40 px-4 py-2 rounded-lg">
            <div className="text-white/60 text-xs uppercase tracking-wide">Status</div>
            <div className={`text-sm font-bold ${sessionID && rgsUrl ? 'text-green-400' : 'text-red-400'}`}>
              {sessionID && rgsUrl ? 'Connected' : 'Not Connected'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}