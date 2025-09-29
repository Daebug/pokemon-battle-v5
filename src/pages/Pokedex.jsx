import { useState, useEffect } from 'react';
import { Search, Filter, ChevronLeft, ChevronRight, X, ArrowUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import PokemonCard from '../components/PokemonCard';

const Pokedex = ({ favorites, toggleFavorite }) => {
  const [pokemonList, setPokemonList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [showTypeFilter, setShowTypeFilter] = useState(false);
  const [allTypes, setAllTypes] = useState([]);
  const [filteredPokemon, setFilteredPokemon] = useState([]);
  const [showScrollTop, setShowScrollTop] = useState(false);
  
  // Responsive grid - adjust items per page based on screen size
  const getItemsPerPage = () => {
    // Check window width - default to 20 if can't determine
    if (typeof window === 'undefined') return 20;
    
    const width = window.innerWidth;
    if (width < 640) return 10; // Mobile
    if (width < 1024) return 15; // Tablet
    return 20; // Desktop
  };
  
  const itemsPerPage = getItemsPerPage();
  
  // Listen for scroll to show "back to top" button
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 500);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  // Scroll to top function
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  // Fetch all Pokémon types
  useEffect(() => {
    const fetchTypes = async () => {
      try {
        const response = await fetch('https://pokeapi.co/api/v2/type');
        const data = await response.json();
        // Filter out 'unknown' and 'shadow' types as they're not typical Pokémon types
        const types = data.results
          .filter(type => !['unknown', 'shadow'].includes(type.name))
          .map(type => type.name);
        setAllTypes(types);
      } catch (error) {
        console.error('Error fetching Pokémon types:', error);
      }
    };
    
    fetchTypes();
  }, []);

  // Fetch Pokémon list
  useEffect(() => {
    const fetchPokemon = async () => {
      try {
        setIsLoading(true);
        
        // If there's a search term or type filter, we need to fetch all Pokémon
        if (searchTerm || selectedTypes.length > 0) {
          // Fetch the total count first (limit=1 just to get the count)
          const countResponse = await fetch('https://pokeapi.co/api/v2/pokemon?limit=1');
          const countData = await countResponse.json();
          const totalCount = countData.count;
          
          // Then fetch all Pokémon (limit to 151 for Gen 1 or adjust as needed)
          const limit = 151; // Gen 1 Pokémon
          const response = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${limit}`);
          const data = await response.json();
          
          // Fetch detailed data for each Pokémon
          const detailedData = await Promise.all(
            data.results.map(async (pokemon) => {
              const detailResponse = await fetch(pokemon.url);
              return await detailResponse.json();
            })
          );
          
          setPokemonList(detailedData);
          
          // Total pages based on filtered results will be calculated after filtering
        } else {
          // Paginated fetch for normal browsing
          const offset = (currentPage - 1) * itemsPerPage;
          const response = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${itemsPerPage}&offset=${offset}`);
          const data = await response.json();
          
          setTotalPages(Math.ceil(data.count / itemsPerPage));
          
          // Fetch detailed data for each Pokémon in the current page
          const detailedData = await Promise.all(
            data.results.map(async (pokemon) => {
              const detailResponse = await fetch(pokemon.url);
              return await detailResponse.json();
            })
          );
          
          setPokemonList(detailedData);
        }
        
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching Pokémon:', error);
        setIsLoading(false);
      }
    };
    
    fetchPokemon();
  }, [currentPage, searchTerm, selectedTypes, itemsPerPage]);
  
  // Filter Pokémon based on search term and selected types
  useEffect(() => {
    let filtered = pokemonList;
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(pokemon => 
        pokemon.name.toLowerCase().includes(term) || 
        pokemon.id.toString().includes(term)
      );
    }
    
    // Filter by selected types
    if (selectedTypes.length > 0) {
      filtered = filtered.filter(pokemon => 
        pokemon.types.some(typeInfo => 
          selectedTypes.includes(typeInfo.type.name)
        )
      );
    }
    
    setFilteredPokemon(filtered);
    
    // Update total pages based on filtered results
    if (searchTerm || selectedTypes.length > 0) {
      setTotalPages(Math.ceil(filtered.length / itemsPerPage));
    }
  }, [pokemonList, searchTerm, selectedTypes, itemsPerPage]);
  
  // Get current page items
  const getCurrentPageItems = () => {
    if (searchTerm || selectedTypes.length > 0) {
      const startIndex = (currentPage - 1) * itemsPerPage;
      return filteredPokemon.slice(startIndex, startIndex + itemsPerPage);
    }
    return pokemonList;
  };
  
  // Handle page change
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo(0, 0);
    }
  };
  
  // Handle search
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset to first page when searching
  };
  
  // Handle type filter
  const handleTypeToggle = (type) => {
    setSelectedTypes(prev => {
      if (prev.includes(type)) {
        return prev.filter(t => t !== type);
      } else {
        return [...prev, type];
      }
    });
    setCurrentPage(1); // Reset to first page when filtering
  };
  
  // Clear all filters
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedTypes([]);
    setCurrentPage(1);
  };
  
  // Check if a Pokémon is in favorites
  const isFavorite = (pokemonId) => {
    return favorites.some(fav => fav.id === pokemonId);
  };
  
  // Helper function to get type color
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

  // Generate pagination items
  const getPaginationItems = () => {
    const items = [];
    
    // Show first page
    if (currentPage > 3) {
      items.push(
        <button
          key="first"
          onClick={() => handlePageChange(1)}
          className="w-8 h-8 rounded-full hover:bg-pink-100 flex items-center justify-center text-sm"
          aria-label="First page"
        >
          1
        </button>
      );
      
      // Show ellipsis if needed
      if (currentPage > 4) {
        items.push(
          <span key="ellipsis1" className="text-gray-400">...</span>
        );
      }
    }
    
    // Pages around current
    for (let i = Math.max(1, currentPage - 2); i <= Math.min(totalPages, currentPage + 2); i++) {
      items.push(
        <button
          key={i}
          onClick={() => handlePageChange(i)}
          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
            i === currentPage
              ? 'bg-pink-500 text-white'
              : 'hover:bg-pink-100'
          }`}
          aria-label={`Page ${i}`}
          aria-current={i === currentPage ? 'page' : undefined}
        >
          {i}
        </button>
      );
    }
    
    // Show ellipsis if needed
    if (currentPage < totalPages - 3) {
      items.push(
        <span key="ellipsis2" className="text-gray-400">...</span>
      );
      
      // Show last page
      items.push(
        <button
          key="last"
          onClick={() => handlePageChange(totalPages)}
          className="w-8 h-8 rounded-full hover:bg-pink-100 flex items-center justify-center text-sm"
          aria-label="Last page"
        >
          {totalPages}
        </button>
      );
    }
    
    return items;
  };

  return (
    <div className="pokedex">
      <h1 className="text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 text-center text-pink-500">Pokédex</h1>
      
      {/* Search and Filter Bar */}
      <div className="search-filter-bar mb-4 sm:mb-6 sticky top-[4.5rem] lg:top-4 z-10 bg-gray-50 p-2 rounded-lg shadow-sm">
        <div className="flex flex-col md:flex-row gap-2 md:gap-4">
          {/* Search Input */}
          <div className="relative flex-grow">
            <input
              type="text"
              placeholder="Search by name or number..."
              value={searchTerm}
              onChange={handleSearch}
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
          
          {/* Type Filter Button */}
          <button
            onClick={() => setShowTypeFilter(!showTypeFilter)}
            className="px-4 py-2 rounded-full border-2 border-pink-300 flex items-center justify-center hover:bg-pink-100 transition-colors"
          >
            <Filter size={18} className="mr-2 text-pink-500" />
            Filter by Type
            {selectedTypes.length > 0 && (
              <span className="ml-2 bg-pink-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">
                {selectedTypes.length}
              </span>
            )}
          </button>
          
          {/* Clear Filters Button (only show if filters are active) */}
          {(searchTerm || selectedTypes.length > 0) && (
            <button
              onClick={clearFilters}
              className="px-4 py-2 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors"
            >
              <X size={18} className="mr-2" />
              Clear Filters
            </button>
          )}
        </div>
        
        {/* Type Filter Dropdown */}
        <AnimatePresence>
          {showTypeFilter && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-4 p-4 bg-white border-2 border-pink-200 rounded-lg shadow-md overflow-hidden"
            >
              <h3 className="font-semibold mb-2 text-pink-500">Pokémon Types:</h3>
              <div className="flex flex-wrap gap-2">
                {allTypes.map(type => (
                  <button
                    key={type}
                    onClick={() => handleTypeToggle(type)}
                    className={`px-3 py-1 rounded-full text-sm font-semibold transition-colors ${
                      selectedTypes.includes(type)
                        ? 'text-white'
                        : 'text-gray-700 bg-gray-200 hover:bg-gray-300'
                    }`}
                    style={selectedTypes.includes(type) ? { backgroundColor: getTypeColor(type) } : {}}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {/* Loading State */}
      {isLoading ? (
        <div className="loading-container">
          <div className="pokeball-loading"></div>
        </div>
      ) : (
        <>
          {/* No Results Message */}
          {getCurrentPageItems().length === 0 ? (
            <div className="text-center py-12">
              <h3 className="text-xl font-semibold mb-2">No Pokémon Found</h3>
              <p className="text-gray-600 mb-4">Try adjusting your search or filters.</p>
              <button
                onClick={clearFilters}
                className="btn-cute"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              {/* Pokémon Grid */}
              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-6">
                {getCurrentPageItems().map(pokemon => (
                  <PokemonCard
                    key={pokemon.id}
                    pokemon={pokemon}
                    isFavorite={isFavorite(pokemon.id)}
                    onFavoriteToggle={toggleFavorite}
                    viewMode="grid"
                  />
                ))}
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination flex justify-center mt-8 items-center gap-2 flex-wrap">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 rounded-full border-2 border-pink-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-pink-100"
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  
                  {/* Only show on larger screens */}
                  <div className="hidden md:flex gap-1 items-center">
                    {getPaginationItems()}
                  </div>
                  
                  {/* Simplified pagination for mobile */}
                  <div className="flex md:hidden items-center gap-1">
                    <span className="text-sm">
                      Page {currentPage} of {totalPages}
                    </span>
                  </div>
                  
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-full border-2 border-pink-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-pink-100"
                    aria-label="Next page"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
      
      {/* Back to top button */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed bottom-4 right-4 bg-pink-500 text-white p-3 rounded-full shadow-lg z-20"
            onClick={scrollToTop}
            aria-label="Back to top"
          >
            <ArrowUp size={24} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Pokedex;