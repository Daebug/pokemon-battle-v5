# Poké Battles

A modern, responsive Pokémon battle simulator built with React. Create teams, battle AI opponents, explore the Pokédex, and track your battle history.

## Features

### Core Functionality
- **Pokédex Browser** - Browse and search through Generation 1 Pokémon (151 total)
- **1v1 Battles** - Battle individual Pokémon against AI opponents with multiple difficulty levels
- **Team Battles** - Create teams of up to 6 Pokémon and battle against AI teams
- **Favorites System** - Save your favorite Pokémon for quick access
- **Team Management** - Build and manage multiple teams with custom names
- **Battle History** - Track all your battles with detailed results

### Battle System
- Turn-based combat with strategic move selection
- Type effectiveness calculations (super effective, not very effective, no effect)
- AI opponents with three difficulty levels:
  - Easy: 0.7x damage multiplier
  - Normal: 1.0x damage multiplier
  - Hard: 1.3x damage multiplier
- Real-time HP tracking and visual health bars
- Detailed battle log with move descriptions and damage calculations
- Random opponent generation for variety

### Data Persistence
- JSON Server backend for data storage
- LocalStorage fallback for offline functionality
- Automatic syncing between server and local storage
- Connection status monitoring

## Tech Stack

- **Framework**: React 19 with Vite
- **Routing**: React Router DOM 7
- **Styling**: TailwindCSS 4 with custom pixelated theme
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Fonts**: Quicksand (Google Fonts via Fontsource)
- **API**: PokéAPI for Pokémon data
- **Backend**: JSON Server for local data persistence

## Project Structure

```
src/
├── components/
│   ├── BattleHistoryCard.jsx    # Battle history display component
│   ├── ErrorBoundary.jsx        # Error boundary for React errors
│   ├── Loading.jsx              # Loading spinner component
│   ├── PokemonCard.jsx          # Pokémon display card
│   ├── TeamCard.jsx             # Team display card
│   └── TeamForm.jsx             # Team creation/editing form
├── pages/
│   ├── Battle.jsx               # 1v1 battle page
│   ├── BattleHistory.jsx        # Battle history page
│   ├── Favorites.jsx            # Favorites management page
│   ├── HomePage.jsx             # Landing page
│   ├── NotFound.jsx             # 404 page
│   ├── Pokedex.jsx              # Pokédex browser
│   ├── PokemonDetails.jsx       # Individual Pokémon details
│   ├── TeamBattle.jsx           # Team vs team battle page
│   └── Teams.jsx                # Team management page
├── services/
│   └── api.js                   # API service with localStorage fallback
├── utils/
│   ├── battleUtils.js           # Battle calculation utilities
│   └── pokemonUtils.js          # Pokémon data utilities
├── hooks/
│   └── usePokemon.js            # Custom hook for Pokémon data fetching
├── App.jsx                      # Main app component with routing
├── main.jsx                     # App entry point
└── index.css                    # Global styles and animations
```

## Installation

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

## Running the Application

### Development Mode (with JSON Server)
Start both the JSON Server and Vite dev server:
```bash
npm start
```

This runs:
- Vite dev server on `http://localhost:5173`
- JSON Server on `http://localhost:3001`

### Individual Commands
```bash
# Start Vite dev server only
npm run dev

# Start JSON Server only
npm run server

# Build for production
npm run build

# Preview production build
npm run preview

# Run ESLint
npm run lint
```

## Data Storage

The application uses a dual-storage approach:

1. **JSON Server** (`db.json`): Primary storage with three collections:
   - `favorites`: Saved Pokémon
   - `teams`: User-created teams
   - `battles`: Battle history records

2. **LocalStorage**: Automatic fallback when JSON Server is unavailable
   - `pokeBattles_favorites`
   - `pokeBattles_teams`
   - `pokeBattles_battles`

## Battle Mechanics

### Damage Calculation
Damage is calculated using a simplified formula based on:
- Attacker's Attack or Special Attack stat
- Defender's Defense or Special Defense stat
- Type effectiveness multiplier
- Random variation (0.85 - 1.0)
- Difficulty multiplier for AI opponents

### Type Effectiveness
- Super Effective: 2x damage
- Not Very Effective: 0.5x damage
- No Effect: 0x damage

The system implements Generation 1 type matchups for all 15 types.

## Dependencies

### Production
- `@fontsource/quicksand`: ^5.2.6
- `@tailwindcss/vite`: ^4.1.4
- `concurrently`: ^9.1.2
- `framer-motion`: ^12.8.0
- `lucide-react`: ^0.503.0
- `react`: ^19.0.0
- `react-dom`: ^19.0.0
- `react-router-dom`: ^7.5.1
- `tailwindcss`: ^4.1.4

### Development
- `@eslint/js`: ^9.22.0
- `@vitejs/plugin-react`: ^4.3.4
- `eslint`: ^9.22.0
- `json-server`: ^1.0.0-beta.3
- `vite`: ^6.3.1

## Browser Support

Modern browsers with ES6+ support. The application uses:
- CSS Grid and Flexbox
- CSS Custom Properties
- Fetch API
- LocalStorage API

## API Usage

The application fetches Pokémon data from [PokéAPI](https://pokeapi.co/):
- Pokémon list and details
- Sprite images
- Type information
- Move data
- Stats

## License

This is a fan project and is not affiliated with Nintendo, The Pokémon Company, or Game Freak.

## Acknowledgments

- Pokémon data and sprites provided by [PokéAPI](https://pokeapi.co/)
- Pokémon is a trademark of Nintendo, The Pokémon Company, and Game Freak