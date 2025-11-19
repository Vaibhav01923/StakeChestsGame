# Mines Game - Clean RGS Integration

## 🎯 **Overview**
Complete refactor of the Mines game with proper RGS integration following the reference code patterns from `TakeInspirationFromHere/`.

## 📁 **File Structure**
```
src/
├── lib/
│   ├── rgs-config.js      # RGS configuration and utilities
│   └── rgs-api.js         # RGS API wrapper class
├── hooks/
│   ├── useRGS.js          # RGS state management hook
│   └── useResponsive.js   # Responsive breakpoint hook
├── components/
│   ├── MinesGame.jsx      # Main game component
│   ├── MinesCanvas.jsx    # Canvas rendering component
│   └── MinesToolbar.jsx   # Game controls toolbar
├── utils/
│   └── mines-logic.js     # Game logic and mechanics
└── App.tsx                # Entry point
```

## 🔧 **Key Features**

### **RGS Integration**
- ✅ **Proper authentication flow** with session ID handling
- ✅ **Balance management** with real-time updates
- ✅ **Social casino support** with proper UI compliance
- ✅ **Error handling** and retry logic
- ✅ **Event-driven architecture** for state synchronization

### **Game Mechanics**
- ✅ **5x5 grid** with configurable mine count
- ✅ **Progressive multiplier** system
- ✅ **First-click protection** (no mine on first click)
- ✅ **Flag system** for marking suspected mines
- ✅ **Cashout functionality** at any point
- ✅ **Win/loss detection** and round management

### **Responsive Design**
- ✅ **7 breakpoints**: Desktop, Laptop, Popout L/S, Mobile L/M/S
- ✅ **Auto-detection** of screen size and orientation
- ✅ **Mobile-first approach** with touch controls
- ✅ **Dynamic canvas scaling** maintaining aspect ratio

## 🎮 **How to Play**

1. **Select Bet Amount** - Choose from predefined bet levels
2. **Click PLAY** - Starts a new round and deducts bet from balance
3. **Click Tiles** - Reveal tiles to find gems and avoid mines
4. **Cash Out Anytime** - Secure your winnings with current multiplier
5. **Game Over** - If you hit a mine, you lose the bet amount

## 🏗️ **Architecture**

### **RGS Flow**
```javascript
1. Initialize RGS (sessionID + rgs_url)
2. Authenticate player
3. Get balance and game config
4. Place bet via RGS API
5. Handle game logic locally
6. End round via RGS API
7. Update balance and state
```

### **State Management**
```javascript
// Global RGS State
{
  isAuthenticated: boolean,
  balance: number,
  currency: string,
  currentRound: object,
  isSocialCasino: boolean,
}

// Game State
{
  grid: number[][],
  revealed: boolean[][],
  flagged: boolean[][],
  gameOver: boolean,
  currentMultiplier: number,
}
```

### **Component Data Flow**
```
MinesGame (main)
├── useRGS (auth + balance)
├── useResponsive (layout)
├── MinesCanvas (game rendering)
└── MinesToolbar (controls + bet)
```

## 🔌 **API Integration**

### **Required URL Parameters**
```
?sessionID=12345&rgs_url=https://api.example.com&social=true
```

### **RGS API Endpoints**
- `POST /wallet/authenticate` - Authenticate player
- `POST /wallet/balance` - Get current balance
- `POST /wallet/play` - Place bet/start round
- `POST /wallet/end-round` - End current round

### **Response Format**
```javascript
// Authentication Response
{
  balance: { amount: 1000000, currency: "USD" },
  config: { betLevels: [100000, 200000, ...], jurisdiction: {...} },
  round: { active: false, id: null }
}

// Play Response
{
  round: { id: "round_123", active: true },
  balance: { amount: 900000, currency: "USD" }
}
```

## 📱 **Responsive Breakpoints**

| Breakpoint | Width | Height | Gap | Toolbar |
|------------|-------|--------|-----|---------|
| Desktop    | 1200  | 675    | 20  | 130px   |
| Laptop     | 1024  | 576    | 18  | 120px   |
| Popout L   | 800   | 450    | 15  | 100px   |
| Popout S   | 400   | 225    | 8   | 80px    |
| Mobile L   | 425   | 812    | 12  | 100px   |
| Mobile M   | 375   | 667    | 10  | 90px    |
| Mobile S   | 320   | 568    | 8   | 80px    |

## 🎨 **UI Components**

### **MinesCanvas**
- Renders 5x5 game grid
- Handles click/tile interactions
- Shows mine/gem symbols
- Displays multiplier and game status

### **MinesToolbar**
- Balance display with currency
- Bet amount selector with dropdown
- Play/Cashout button
- Current multiplier display
- Potential win calculation

### **Debug Info** (development only)
- Current breakpoint
- Screen dimensions
- RGS authentication status
- Balance and game state

## 🚀 **Getting Started**

1. **Development Server**
   ```bash
   npm run dev
   # Available at: http://localhost:5174/
   ```

2. **URL Parameters for Testing**
   ```
   http://localhost:5174/?sessionID=test123&rgs_url=https://your-api.com&social=false
   ```

3. **Build for Production**
   ```bash
   npm run build
   ```

## 🐛 **Debug Features**

Development mode includes:
- Debug overlay showing current state
- Console logging for RGS operations
- Error boundary with detailed messages
- Responsive breakpoint indicator

## 🔄 **State Updates**

### **RGS Events**
- `rgsAuthenticated` - When player is authenticated
- `balanceUpdated` - When balance changes

### **Game Events**
- Tile reveals and mine hits
- Multiplier calculations
- Game over and win conditions
- Cashout actions

## 🎯 **Key Improvements from Original**

1. **Clean separation of concerns** - RGS, game logic, and UI are separate
2. **Proper error handling** - Graceful failures and user feedback
3. **TypeScript compatibility** - Better type safety and IDE support
4. **Responsive design** - Works on all screen sizes properly
5. **Social casino compliance** - Proper labeling and UI updates
6. **Performance optimizations** - Efficient re-renders and state updates

## 📋 **Next Steps**

1. **Add animations** for tile reveals and transitions
2. **Implement sound effects** for game actions
3. **Add auto-play functionality** with configurable settings
4. **Create game history** and statistics tracking
5. **Add achievement system** and progress tracking
6. **Implement multiplayer features** (if needed)

---

This clean implementation provides a solid foundation for a production-ready Mines game with proper RGS integration and responsive design!