import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Search, X, Grid, List, Trash, AlertCircle, RefreshCw, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import PokemonCard from '../components/PokemonCard';
import * as apiService from '../services/api';

const Favorites = ({ favorites, setFavorites }) => {
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [searchTerm, setSearchTerm] = useState('');
  const [showConfirmRemove, setShowConfirmRemove] = useState(null);
  const [deletingId, setDeletingId] = useState(null); // Track which item is being deleted
  const [errorMessage, setErrorMessage] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [isConnected, setIsConnected] = useState(true); // JSON Server connection status
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Auto-hide success message after 3 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [successMessage]);
  
  // Check JSON server connection on mount
  useEffect(() => {
    const checkConnection = async () => {
      const connected = await apiService.checkConnection();
      setIsConnected(connected);
    };
    
    checkConnection();
  }, []);

  // Sync with localStorage/DB
  const refreshFavorites = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const refreshedFavorites = await apiService.getFavorites();
      setFavorites(refreshedFavorites);
      setSuccessMessage('Favorites refreshed successfully');
      setIsConnected(true);
    } catch (error) {
      console.error('Error refreshing favorites:', error);
      setErrorMessage('Failed to refresh. Using local data.');
      setIsConnected(false);
    } finally {
      setIsRefreshing(false);
    }
  }, [setFavorites]);
  
  // Filter favorites based on search term
  const filteredFavorites = favorites.filter(pokemon =>
    pokemon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (pokemon.id && pokemon.id.toString().includes(searchTerm))
  );
  
  // Sort favorites by id
  const sortedFavorites = [...filteredFavorites].sort((a, b) => {
    const idA = a.id || 0;
    const idB = b.id || 0;
    return idA - idB;
  });
  
  // Group favorites by type for analysis
  const typeCount = favorites.reduce((acc, pokemon) => {
    if (!pokemon.types) return acc;
    
    pokemon.types.forEach(typeInfo => {
      const typeName = typeof typeInfo === 'string' ? typeInfo : typeInfo.type?.name;
      if (typeName) {
        acc[typeName] = (acc[typeName] || 0) + 1;
      }
    });
    return acc;
  }, {});
  
  // Get the top types
  const topTypes = Object.entries(typeCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  // Check if a Pokémon is in favorites
  const isFavorite = (pokemonId) => {
    return favorites.some(fav => fav.id === pokemonId);
  };


// Handle removing a Pokémon from favorites - with confirmation
const handleRemoveFavorite = async (pokemon) => {
  try {
    // Convert ID to number to ensure consistency
    const numericId = Number(pokemon.id);
    
    // Validate pokemon data
    if (isNaN(numericId)) {
      throw new Error('Invalid pokemon ID');
    }

    // Set deleting state to show loading
    setDeletingId(numericId);
    
    // First update the state optimistically for better UX
    setFavorites(prevFavorites => prevFavorites.filter(fav => Number(fav.id) !== numericId));
    
    // Then make the API call
    await apiService.removeFavorite(numericId);
    
    // Show success message
    setSuccessMessage(`${pokemon.name} has been removed from your favorites`);
    
    // Clear the confirm dialog and deleting state
    setShowConfirmRemove(null);
    setDeletingId(null);
  } catch (error) {
    console.error('Error removing favorite:', error);
    setErrorMessage('Failed to remove from backend, but removed locally');
    setDeletingId(null);
    setShowConfirmRemove(null);
  }
};

// Handle direct removal without confirmation
const handleDirectRemove = async (pokemon) => {
  try {
    // Convert ID to number to ensure consistency
    const numericId = Number(pokemon.id);
    
    // Validate pokemon data
    if (isNaN(numericId)) {
      throw new Error('Invalid pokemon ID');
    }

    // Set deleting state to show loading
    setDeletingId(numericId);
    
    // First update the state optimistically for better UX
    setFavorites(prevFavorites => prevFavorites.filter(fav => Number(fav.id) !== numericId));
    
    // Then make the API call
    await apiService.removeFavorite(numericId);
    
    // Show success message
    setSuccessMessage(`${pokemon.name} has been removed from your favorites`);
    setDeletingId(null);
  } catch (error) {
    console.error('Error removing favorite:', error);
    setErrorMessage('Failed to remove favorite. Please try again.');
    setDeletingId(null);
  }
};
  // Clear all favorites
  const handleClearFavorites = async () => {
    if (!window.confirm('Are you sure you want to remove all favorites? This cannot be undone.')) {
      return;
    }

    try {
      // Clear state immediately for better UX
      setFavorites([]);
      
      // Show success message
      setSuccessMessage('All favorites have been removed');
      
      // Clear from API/localStorage
      await apiService.clearAllFavorites();
    } catch (error) {
      console.error('Error clearing favorites:', error);
      setErrorMessage('Failed to clear all favorites from backend');
      // Don't revert state - the user has already confirmed they want them removed
    }
  };

  // Helper function to get the color based on Pokémon type
  const getTypeColor = (type) => {
    const typeColors = {
      normal: '#A8A77A',
      fire: '#EE8130',
      water: '#6390F0',
      electric: '#F7D02C',
      grass: '#7AC74C',
      ice: '#96D9D6',
      fighting: '#C22E28',
      poison: '#A33EA1',
      ground: '#E2BF65',
      flying: '#A98FF3',
      psychic: '#F95587',
      bug: '#A6B91A',
      rock: '#B6A136',
      ghost: '#735797',
      dragon: '#6F35FC',
      dark: '#705746',
      steel: '#B7B7CE',
      fairy: '#D685AD',
    };
    
    return typeColors[type] || '#777777';
  };

  return (
    <div className="favorites-page">
      <h1 className="text-3xl font-bold mb-6 text-center text-pink-500">
        <Heart className="inline-block mr-2" fill="#ff85a2" size={32} /> 
        My Favorites
      </h1>
      
      {/* Connection Status */}
      {!isConnected && (
        <div className="mb-4 p-3 bg-yellow-100 text-yellow-700 rounded-lg flex items-center">
          <Info size={18} className="mr-2" />
          <span>Using local data. JSON server connection unavailable.</span>
          <button 
            onClick={refreshFavorites}
            disabled={isRefreshing}
            className="ml-auto text-yellow-700 hover:text-yellow-900 flex items-center disabled:opacity-50"
            aria-label="Refresh connection"
          >
            <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />
            <span className="ml-1 text-sm">{isRefreshing ? "Refreshing..." : "Retry"}</span>
          </button>
        </div>
      )}
      
      {/* Error and Success Messages */}
      <AnimatePresence>
        {errorMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg flex items-center"
          >
            <AlertCircle size={18} className="mr-2" />
            {errorMessage}
            <button 
              className="ml-auto text-red-700 hover:text-red-900"
              onClick={() => setErrorMessage(null)}
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      
      <AnimatePresence>
        {successMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-4 p-3 bg-green-100 text-green-700 rounded-lg flex items-center"
          >
            <div className="mr-2">✓</div>
            {successMessage}
            <button 
              className="ml-auto text-green-700 hover:text-green-900"
              onClick={() => setSuccessMessage(null)}
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      
      {favorites.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl shadow-md border-2 border-pink-200">
          <img 
            src="/empty-favorites.png" 
            alt="No favorites"
            className="w-32 h-32 mx-auto mb-4 pixelated opacity-70"
            onError={e => e.target.src = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png"}
          />
          <h2 className="text-xl font-bold mb-2 text-gray-700">No Favorite Pokémon Yet</h2>
          <p className="text-gray-500 mb-6">Add Pokémon to your favorites from the Pokédex!</p>
          <Link to="/pokedex" className="btn-cute">
            Browse Pokédex
          </Link>
        </div>
      ) : (
        <>
          {/* Favorites Info */}
          <div className="mb-6 bg-white rounded-xl shadow-md border-2 border-pink-200 p-4 md:p-5">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="stats w-full md:w-auto text-center md:text-left">
                <p className="font-medium">
                  You have <span className="font-bold text-pink-600">{favorites.length}</span> favorite Pokémon
                </p>
                {topTypes.length > 0 && (
                  <p className="text-sm text-gray-600 mt-1">
                    Your top types: {' '}
                    {topTypes.map(([type, count], index) => (
                      <span 
                        key={type}
                        className="inline-flex items-center px-2 py-1 rounded-full text-white text-xs mr-1"
                        style={{ backgroundColor: getTypeColor(type) }}
                      >
                        {type} ({count})
                      </span>
                    ))}
                  </p>
                )}
              </div>
              
              {/* Search & View Toggle */}
              <div className="flex flex-wrap items-center justify-center gap-3 w-full md:w-auto">
                {/* Search Input */}
                <div className="relative flex-grow max-w-xs">
                  <input
                    type="text"
                    placeholder="Search favorites..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-4 py-2 pl-10 rounded-full border-2 border-pink-300 focus:border-pink-500 focus:outline-none"
                  />
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
                
                {/* View Mode Toggle */}
                <div className="flex border border-gray-200 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 ${viewMode === 'grid' ? 'bg-pink-100 text-pink-600' : 'bg-white text-gray-600'}`}
                    aria-label="Grid view"
                  >
                    <Grid size={20} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 ${viewMode === 'list' ? 'bg-pink-100 text-pink-600' : 'bg-white text-gray-600'}`}
                    aria-label="List view"
                  >
                    <List size={20} />
                  </button>
                </div>

                {/* Refresh Button */}
                <button
                  onClick={refreshFavorites}
                  disabled={isRefreshing}
                  className="p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  aria-label="Refresh favorites"
                >
                  <RefreshCw size={20} className={isRefreshing ? "animate-spin" : ""} />
                </button>

                {/* Clear All Button */}
                <button
                  onClick={handleClearFavorites}
                  className="px-3 py-2 rounded-full border-2 border-red-300 flex items-center justify-center hover:bg-red-100 transition-colors text-sm text-red-600"
                >
                  <Trash size={16} className="mr-1.5" />
                  <span className="hidden sm:inline">Clear All</span>
                </button>
              </div>
            </div>
          </div>
          
          {/* Favorites List */}
          {sortedFavorites.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-xl shadow-md border-2 border-pink-200">
              <h2 className="text-xl font-bold mb-2 text-gray-700">No Matches Found</h2>
              <p className="text-gray-500 mb-4">Try a different search term.</p>
              <button
                onClick={() => setSearchTerm('')}
                className="btn-cute"
              >
                Clear Search
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4 lg:gap-6">
              {sortedFavorites.map(pokemon => (
                <div key={pokemon.id} className="relative">
                  <div className="relative">
                    <PokemonCard
                      pokemon={pokemon}
                      isFavorite={true}
                      onFavoriteToggle={() => handleDirectRemove(pokemon)}
                      viewMode="grid"
                    />
                    
                    {/* Direct delete button - alternative approach */}
                    <button
                      onClick={() => setShowConfirmRemove(pokemon.id)}
                      className="absolute top-2 right-2 z-20 p-2 rounded-full bg-white/80 hover:bg-red-100 transition-colors text-red-500"
                      aria-label="Remove from favorites"
                    >
                      <Trash size={18} />
                    </button>
                  </div>
                  
                  {/* Confirm Remove Modal */}
                  <AnimatePresence>
                    {showConfirmRemove === pokemon.id && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center p-4 rounded-lg z-30 border-2 border-pink-200"
                      >
                        <p className="text-center mb-4">Remove {pokemon.name} from favorites?</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleRemoveFavorite(pokemon)}
                            disabled={deletingId === pokemon.id}
                            className="px-3 py-1 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 flex items-center disabled:opacity-50"
                          >
                            {deletingId === pokemon.id ? (
                              <span>Removing...</span>
                            ) : (
                              <>
                                <X size={16} className="mr-1" />
                                Remove
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => setShowConfirmRemove(null)}
                            className="px-3 py-1 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
                          >
                            Cancel
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {sortedFavorites.map(pokemon => (
                <div key={pokemon.id} className="relative">
                  <div className="flex flex-wrap sm:flex-nowrap justify-between items-center bg-white p-4 rounded-lg shadow-sm border border-pink-100">
                    <div className="flex items-center w-full sm:w-auto mb-2 sm:mb-0">
                      <img 
                        src={pokemon.sprites?.front_default} 
                        alt={pokemon.name}
                        className="w-16 h-16 object-contain pixelated"
                        onError={e => e.target.src = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png"}
                      />
                      <div className="ml-3">
                        <Link to={`/pokemon/${pokemon.id}`} className="font-bold capitalize hover:text-pink-600">
                          {pokemon.name}
                        </Link>
                        <div className="text-xs text-gray-500">#{(pokemon.id || 0).toString().padStart(3, '0')}</div>
                        <div className="flex flex-wrap mt-1 gap-1">
                          {pokemon.types && pokemon.types.map(typeInfo => {
                            const typeName = typeof typeInfo === 'string' ? typeInfo : typeInfo.type?.name;
                            return typeName ? (
                              <span
                                key={typeName}
                                className="px-2 py-0.5 rounded-full text-white text-xs"
                                style={{ backgroundColor: getTypeColor(typeName) }}
                              >
                                {typeName}
                              </span>
                            ) : null;
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto justify-end">
                      <Link 
                        to={`/pokemon/${pokemon.id}`}
                        className="px-3 py-1 bg-pink-100 text-pink-600 rounded-lg hover:bg-pink-200 text-sm"
                      >
                        Details
                      </Link>
                      <button
                        onClick={() => handleDirectRemove(pokemon)}
                        disabled={deletingId === pokemon.id}
                        className="p-2 rounded-full bg-red-50 hover:bg-red-100 text-red-500 disabled:opacity-50"
                        aria-label="Remove from favorites"
                      >
                        {deletingId === pokemon.id ? (
                          <span className="px-2 text-xs">...</span>
                        ) : (
                          <Trash size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Quick Actions */}
          <div className="mt-8 text-center">
            <h3 className="text-xl font-bold mb-4 text-purple-600">Quick Actions</h3>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/pokedex" className="btn-cute">
                Browse Pokédex
              </Link>
              <Link to="/teams" className="btn-cute bg-purple-500 hover:bg-purple-600">
                Create Team from Favorites
              </Link>
              <Link to="/battle" className="btn-cute bg-purple-500 hover:bg-purple-600">
                Battle
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Favorites;