import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Link, NavLink, useLocation } from 'react-router-dom';
import { Heart, Menu, X, Home, Database, Star, Users, Swords, History, ChevronRight, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// API Services
import * as apiService from './services/api';

// Import Pages
import Pokedex from './pages/Pokedex';
import PokemonDetails from './pages/PokemonDetails';
import Favorites from './pages/Favorites';
import Teams from './pages/Teams';
import Battle from './pages/Battle'; // Updated Battle component
import TeamBattle from './pages/TeamBattle'; // Updated TeamBattle component
import BattleHistory from './pages/BattleHistory';
import HomePage from './pages/HomePage';
import NotFound from './pages/NotFound';

// Toast notification component
const Toast = ({ message, type = 'success', onDismiss }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -50 }}
      className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-md flex items-center ${
        type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
      }`}
    >
      {type === 'error' && <AlertCircle size={20} className="mr-2" />}
      {type === 'success' && <div className="mr-2">✓</div>}
      <span>{message}</span>
      <button 
        onClick={onDismiss} 
        className="ml-4 text-gray-500 hover:text-gray-700"
      >
        <X size={16} />
      </button>
    </motion.div>
  );
};

// Layout components
const Sidebar = ({ isOpen, toggleSidebar, navItems, favoritesCount }) => {
  const location = useLocation();
  
  return (
    <>
      {/* Overlay for mobile only */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-30 lg:hidden" 
          onClick={toggleSidebar}
        ></div>
      )}
      
      {/* Sidebar - fixed on large screens, slidable on mobile */}
      <aside 
        className={`fixed left-0 top-0 bottom-0 w-[85vw] max-w-[300px] bg-gradient-to-br from-purple-900 to-pink-800 text-white z-40 p-5 
          transform transition-transform duration-300 overflow-y-auto shadow-xl
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Logo and close button */}
        <div className="flex items-center justify-between mb-8">
          <Link to="/" className="flex items-center gap-2" onClick={() => toggleSidebar()}>
            <img 
              src="/pokeball.png" 
              alt="Pokéball" 
              className="h-8 w-8 pixelated" 
              onError={e => e.target.src = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png"}
            />
            <h1 className="text-xl font-bold">Poké Battles</h1>
          </Link>
          <button 
            className="lg:hidden text-white hover:text-pink-200 p-1 rounded-full hover:bg-white/10"
            onClick={toggleSidebar}
            aria-label="Close menu"
          >
            <X size={24} />
          </button>
        </div>
        
        {/* Navigation links */}
        <nav className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => toggleSidebar()}
              className={({ isActive }) => `
                flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive 
                    ? 'bg-white/20 text-white font-medium' 
                    : 'hover:bg-white/10 text-white/80'
                }
              `}
            >
              {item.icon}
              <span>{item.name}</span>
              
              {/* Badge for favorites count */}
              {item.name === 'Favorites' && favoritesCount > 0 && (
                <div className="ml-auto bg-pink-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {favoritesCount <= 99 ? favoritesCount : '99+'}
                </div>
              )}
              
              {/* Indicator for active link */}
              {location.pathname === item.path && (
                <motion.div 
                  layoutId="active-nav"
                  className="w-1.5 h-1.5 ml-auto bg-pink-300 rounded-full"
                  transition={{ type: "spring", duration: 0.5 }}
                />
              )}
            </NavLink>
          ))}
        </nav>
        
        {/* Footer info */}
        <div className="mt-auto pt-6 text-xs text-white/60">
          <p className="flex items-center">
            <Heart size={10} className="inline mr-1 text-pink-300" />
            Made with PokéAPI
          </p>
          <p className="mt-1">Fan Project - Not affiliated with Nintendo</p>
        </div>
      </aside>
    </>
  );
};

const TopBar = ({ toggleSidebar, favoritesCount }) => {
  const location = useLocation();
  
  // Get current page name from location
  const getCurrentPageName = () => {
    const path = location.pathname;
    
    if (path === '/') return 'Home';
    if (path === '/pokedex') return 'Pokédex';
    if (path.startsWith('/pokemon/')) return 'Pokémon Details';
    if (path === '/favorites') return 'Favorites';
    if (path === '/teams') return 'Teams';
    if (path === '/battle') return 'Battle';
    if (path === '/team-battle') return 'Team Battle';
    if (path === '/history') return 'Battle History';
    
    return 'Page';
  };
  
  return (
    <header className="sticky top-0 z-20 bg-white shadow-sm">
      <div className="flex items-center justify-between h-16 px-4">
        <div className="flex items-center gap-3">
          {/* Mobile menu button - hidden on large screens */}
          <button 
            className="lg:hidden p-2 rounded-full hover:bg-gray-100"
            onClick={toggleSidebar}
            aria-label="Open menu"
          >
            <Menu size={24} />
          </button>
          
          {/* Current page indicator for better navigation */}
          <div className="flex items-center gap-1 text-gray-700">
            <span className="hidden sm:inline text-sm text-gray-500">
              <Home size={12} className="inline mb-0.5 mr-1" />Home
            </span>
            <span className="hidden sm:inline text-gray-400 mx-1">
              <ChevronRight size={14} className="inline mb-0.5" />
            </span>
            <h2 className="font-medium truncate max-w-[150px] sm:max-w-none">
              {getCurrentPageName()}
            </h2>
          </div>
        </div>
        
        {/* Logo for mobile */}
        <Link to="/" className="lg:hidden absolute left-1/2 transform -translate-x-1/2 flex items-center gap-2">
          <img 
            src="/pokeball.png" 
            alt="Pokéball" 
            className="h-8 w-8 pixelated" 
            onError={e => e.target.src = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png"}
          />
        </Link>
        
        {/* Quick links */}
        <div className="flex items-center gap-1">
          <Link 
            to="/favorites" 
            className="p-2 text-gray-600 hover:text-pink-500 transition-colors relative"
            aria-label="Favorites"
          >
            <Heart size={20} />
            {favoritesCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                {favoritesCount <= 99 ? favoritesCount : '99+'}
              </span>
            )}
          </Link>
          <Link 
            to="/teams" 
            className="p-2 text-gray-600 hover:text-pink-500 transition-colors"
            aria-label="Teams"
          >
            <Users size={20} />
          </Link>
          <Link 
            to="/battle" 
            className="p-2 text-gray-600 hover:text-pink-500 transition-colors"
            aria-label="Battle"
          >
            <Swords size={20} />
          </Link>
        </div>
      </div>
      
      {/* Mobile breadcrumb - shows on all pages except home */}
      {location.pathname !== '/' && (
        <div className="lg:hidden px-4 py-2 text-xs flex items-center gap-1 bg-gray-50 border-t border-b border-gray-100">
          <Link to="/" className="text-gray-500 hover:text-pink-500">Home</Link>
          <ChevronRight size={12} className="text-gray-400" />
          <span className="font-medium truncate">{getCurrentPageName()}</span>
        </div>
      )}
    </header>
  );
};

// Animated layout wrapper
const AnimatedPageLayout = ({ children }) => {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <motion.div 
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.2 }}
        className="min-h-[calc(100vh-9rem)]" // Ensure content takes full height minus header/footer
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

// Main App component
const App = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [teams, setTeams] = useState([]);
  const [battleHistory, setBattleHistory] = useState([]);
  const [toast, setToast] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState({
    connected: true,
    message: null
  });
  const location = useLocation();
  
  // Close sidebar on route change (mobile only)
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);
  
  // Add body class to prevent scrolling when sidebar is open on mobile
  useEffect(() => {
    if (isSidebarOpen) {
      document.body.classList.add('overflow-hidden', 'lg:overflow-auto');
    } else {
      document.body.classList.remove('overflow-hidden', 'lg:overflow-auto');
    }
    
    return () => {
      document.body.classList.remove('overflow-hidden', 'lg:overflow-auto');
    };
  }, [isSidebarOpen]);
  
  // Auto-hide toast after 5 seconds
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [toast]);
  
  // Load saved data from JSON server and handle any connectivity issues
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      // Check connection first
      const isConnected = await apiService.checkConnection();
      setConnectionStatus({
        connected: isConnected,
        message: isConnected ? null : "Using local data. JSON Server connection unavailable."
      });
      
      // Attempt to load data from API or fallback to localStorage
      const [favoritesData, teamsData, historyData] = await Promise.all([
        apiService.getFavorites(),
        apiService.getTeams(),
        apiService.getBattleHistory()
      ]);
      
      setFavorites(favoritesData);
      setTeams(teamsData);
      setBattleHistory(historyData);
    } catch (error) {
      console.error('Error loading data:', error);
      setConnectionStatus({
        connected: false,
        message: "Failed to load data. Using local storage backup."
      });
      
      // Try to load from localStorage directly
      const localFavorites = JSON.parse(localStorage.getItem('pokeBattles_favorites') || '[]');
      const localTeams = JSON.parse(localStorage.getItem('pokeBattles_teams') || '[]');
      const localHistory = JSON.parse(localStorage.getItem('pokeBattles_battles') || '[]');
      
      setFavorites(localFavorites);
      setTeams(localTeams);
      setBattleHistory(localHistory);
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  // Initial data load
  useEffect(() => {
    loadData();
  }, [loadData]);
  
// Toggle favorite Pokémon
const toggleFavorite = async (pokemon) => {
  try {
    const isPokemonFavorite = favorites.some(fav => Number(fav.id) === Number(pokemon.id));
    
    if (isPokemonFavorite) {
      // First update state for immediate UI feedback
      setFavorites(prevFavorites => prevFavorites.filter(fav => Number(fav.id) !== Number(pokemon.id)));
      
      // Remove from favorites
      await apiService.removeFavorite(pokemon.id);
      
      // Show success message
      setToast({
        message: `${pokemon.name} removed from favorites`,
        type: 'success'
      });
    } else {
      // First update state for immediate UI feedback with standardized pokemon
      const standardizedPokemon = {
        id: Number(pokemon.id),
        name: pokemon.name,
        sprites: {
          front_default: pokemon.sprites?.front_default || pokemon.sprite || ''
        },
        types: Array.isArray(pokemon.types) 
          ? pokemon.types.map(t => typeof t === 'string' ? { type: { name: t } } : t) 
          : []
      };
      
      setFavorites(prevFavorites => [...prevFavorites, standardizedPokemon]);
      
      // Add to favorites
      await apiService.addFavorite(pokemon);
      
      // Show success message
      setToast({
        message: `${pokemon.name} added to favorites`,
        type: 'success'
      });
    }
  } catch (error) {
    console.error('Error toggling favorite:', error);
    
    // If there was an error, handle optimistically based on the action
    const isPokemonFavorite = favorites.some(fav => Number(fav.id) === Number(pokemon.id));
    
    // Show error message
    setToast({
      message: isPokemonFavorite 
        ? `Error removing ${pokemon.name} from favorites` 
        : `Error adding ${pokemon.name} to favorites`,
      type: 'error'
    });
  }
};
  
  // Direct remove without toggle (for bulk operations)
  const removeFavorite = async (pokemon) => {
    try {
      // First update state for immediate UI feedback
      setFavorites(prevFavorites => prevFavorites.filter(fav => fav.id !== pokemon.id));
      
      // Then remove from API
      await apiService.removeFavorite(pokemon.id);
      
      // Show success message
      setToast({
        message: `${pokemon.name} removed from favorites`,
        type: 'success'
      });
    } catch (error) {
      console.error('Error removing favorite:', error);
      
      // Show error message
      setToast({
        message: `Error removing ${pokemon.name} from favorites`,
        type: 'error'
      });
    }
  };
  
  // Add battle to history
  const addBattleToHistory = async (battleResult) => {
    const battleEntry = {
      id: Date.now(),
      date: new Date().toISOString(),
      ...battleResult
    };
    
    try {
      const savedBattle = await apiService.addBattleToHistory(battleEntry);
      setBattleHistory(prevHistory => [savedBattle, ...prevHistory]);
      
      // Show success message
      setToast({
        message: 'Battle added to history',
        type: 'success'
      });
    } catch (error) {
      console.error('Error adding battle to history:', error);
      
      // Fallback to local state updates if server fails
      setBattleHistory(prevHistory => [battleEntry, ...prevHistory]);
      
      // Show warning
      setToast({
        message: 'Battle saved locally, but server update failed',
        type: 'error'
      });
    }
  };
  
  // Navigation items for sidebar
  const navItems = [
    { name: 'Home', path: '/', icon: <Home size={20} /> },
    { name: 'Pokédex', path: '/pokedex', icon: <Database size={20} /> },
    { name: 'Favorites', path: '/favorites', icon: <Heart size={20} /> },
    { name: 'Teams', path: '/teams', icon: <Users size={20} /> },
    { name: 'Battle', path: '/battle', icon: <Swords size={20} /> },
    { name: 'Team Battle', path: '/team-battle', icon: <Star size={20} /> },
    { name: 'Battle History', path: '/history', icon: <History size={20} /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <Toast 
            message={toast.message} 
            type={toast.type} 
            onDismiss={() => setToast(null)} 
          />
        )}
      </AnimatePresence>
      
      {/* Connection Status Message */}
      <AnimatePresence>
        {!connectionStatus.connected && connectionStatus.message && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 px-4 py-2 bg-yellow-100 text-yellow-800 rounded-lg shadow-md flex items-center lg:ml-[150px]"
          >
            <AlertCircle size={16} className="mr-2" />
            <span className="text-sm">{connectionStatus.message}</span>
            <button 
              onClick={() => setConnectionStatus(prev => ({ ...prev, message: null }))} 
              className="ml-4 text-yellow-700 hover:text-yellow-900"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Sidebar Navigation */}
      <Sidebar 
        isOpen={isSidebarOpen} 
        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} 
        navItems={navItems}
        favoritesCount={favorites.length}
      />
      
      {/* Main Content */}
      <div className="flex-1 lg:ml-[300px] flex flex-col min-h-screen w-full transition-all duration-300">
        <TopBar 
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} 
          favoritesCount={favorites.length}
        />
        
        {/* Loading Indicator */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-white/80 flex items-center justify-center z-30"
            >
              <div className="pokeball-loading"></div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Page Content with Animation */}
        <main className="flex-grow px-3 py-4 sm:px-4 md:px-6 md:py-6">
          <AnimatedPageLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route 
                path="/pokedex" 
                element={
                  <Pokedex 
                    favorites={favorites} 
                    toggleFavorite={toggleFavorite} 
                  />
                } 
              />
              <Route 
                path="/pokemon/:id" 
                element={
                  <PokemonDetails 
                    favorites={favorites} 
                    toggleFavorite={toggleFavorite} 
                  />
                } 
              />
              <Route 
                path="/favorites" 
                element={
                  <Favorites 
                    favorites={favorites} 
                    setFavorites={setFavorites}
                  />
                } 
              />
              <Route 
                path="/teams" 
                element={
                  <Teams 
                    teams={teams} 
                    setTeams={setTeams}
                  />
                } 
              />
              <Route 
                path="/battle" 
                element={
                  <Battle 
                    favorites={favorites} 
                    teams={teams} 
                    addBattleToHistory={addBattleToHistory} 
                  />
                } 
              />
              <Route 
                path="/team-battle" 
                element={
                  <TeamBattle 
                    teams={teams} 
                    addBattleToHistory={addBattleToHistory} 
                  />
                } 
              />
              <Route 
                path="/history" 
                element={
                  <BattleHistory 
                    battleHistory={battleHistory}
                    setBattleHistory={setBattleHistory}
                  />
                } 
              />
              {/* 404 route - this must be last */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AnimatedPageLayout>
        </main>
        
        {/* Footer */}
        <footer className="bg-white py-4 px-4 md:px-6 text-center text-gray-500 text-sm border-t mt-auto">
          <p>Poké Battles - Made with <Heart size={14} className="inline text-pink-500" /> | Using PokéAPI</p>
          <p className="mt-1 text-xs hidden sm:block">This is a fan project and is not affiliated with Nintendo or The Pokémon Company.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;