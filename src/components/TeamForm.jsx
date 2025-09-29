import { useState, useEffect } from 'react';
import { Save, X, Search, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * TeamForm component - form for creating or editing teams
 * 
 * @param {Object} props
 * @param {string} props.mode - 'create' or 'edit'
 * @param {Object} props.initialData - Initial team data for edit mode
 * @param {Function} props.onSubmit - Function to call with form data on submission
 * @param {Function} props.onCancel - Function to call when canceling the form
 */
const TeamForm = ({ 
  mode = 'create', 
  initialData = null, 
  onSubmit, 
  onCancel 
}) => {
  // Form state
  const [teamName, setTeamName] = useState('');
  const [selectedPokemon, setSelectedPokemon] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [pokemonResults, setPokemonResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Set initial data if in edit mode
  useEffect(() => {
    if (mode === 'edit' && initialData) {
      setTeamName(initialData.name);
      setSelectedPokemon(initialData.pokemon);
    }
  }, [mode, initialData]);
  
  // Search for Pokémon
  useEffect(() => {
    const searchPokemon = async () => {
      if (!searchTerm || searchTerm.length < 2) {
        setPokemonResults([]);
        setIsSearching(false);
        return;
      }
      
      try {
        setIsSearching(true);
        
        // Fetch first 151 Pokémon (Gen 1) and filter by search term
        const response = await fetch('https://pokeapi.co/api/v2/pokemon?limit=151');
        const data = await response.json();
        
        // Filter results based on search term
        const filteredResults = data.results.filter(pokemon => 
          pokemon.name.includes(searchTerm.toLowerCase())
        );
        
        // Fetch detailed data for each filtered Pokémon
        const detailedResults = await Promise.all(
          filteredResults.slice(0, 5).map(async (pokemon) => {
            const detailResponse = await fetch(pokemon.url);
            return await detailResponse.json();
          })
        );
        
        setPokemonResults(detailedResults);
        setIsSearching(false);
      } catch (error) {
        console.error('Error searching for Pokémon:', error);
        setIsSearching(false);
      }
    };
    
    const debounceTimeout = setTimeout(searchPokemon, 500);
    
    return () => clearTimeout(debounceTimeout);
  }, [searchTerm]);
  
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
  
  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate team name
    if (!teamName.trim()) {
      setErrorMessage('Please enter a team name');
      return;
    }
    
    // Validate at least one Pokémon is selected
    if (selectedPokemon.length === 0) {
      setErrorMessage('Please add at least one Pokémon to your team');
      return;
    }
    
    // Clear error message
    setErrorMessage('');
    
    // Prepare team data for submission
    const teamData = {
      id: mode === 'edit' && initialData ? initialData.id : Date.now(),
      name: teamName.trim(),
      pokemon: selectedPokemon
    };
    
    // Submit the form
    onSubmit(teamData);
  };
  
  // Handle selecting a Pokémon from search results
  const handleSelectPokemon = async (pokemon) => {
    // Check if adding this Pokémon would exceed the limit
    if (selectedPokemon.length >= 6) {
      setErrorMessage('Teams can have a maximum of 6 Pokémon');
      return;
    }
    
    // Check if this Pokémon is already in the team
    if (selectedPokemon.some(p => p.id === pokemon.id)) {
      setErrorMessage('This Pokémon is already in your team');
      return;
    }
    
    // For new Pokémon from API, we need to format it for our team structure
    if (pokemon.sprites) {
      try {
        // Filter and select moves
        const levelUpMoves = pokemon.moves.filter(move => 
          move.version_group_details.some(detail => 
            detail.move_learn_method.name === "level-up"
          )
        );
        
        // Take 4 random moves (or fewer if not enough available)
        const selectedMoves = levelUpMoves
          .sort(() => 0.5 - Math.random())
          .slice(0, Math.min(4, levelUpMoves.length));
        
        // Fetch detailed data for each selected move to ensure we have power, type, etc.
        const detailedMoves = await Promise.all(
          selectedMoves.map(async (moveData) => {
            try {
              // Try to fetch move details
              const response = await fetch(moveData.move.url);
              const data = await response.json();
              return {
                name: moveData.move.name,
                url: moveData.move.url,
                power: data.power || Math.floor(Math.random() * 50) + 30,
                type: { name: data.type?.name || pokemon.types[0]?.type.name || 'normal' },
                damage_class: { name: data.damage_class?.name || (Math.random() > 0.5 ? 'physical' : 'special') },
                pp: data.pp || 15,
                accuracy: data.accuracy || 95
              };
            } catch (error) {
              console.error(`Error fetching move data for ${moveData.move.name}:`, error);
              // Provide fallback move data if fetch fails
              return {
                name: moveData.move.name,
                url: moveData.move.url,
                power: Math.floor(Math.random() * 50) + 30, // Random power between 30-80
                type: { name: pokemon.types[0]?.type.name || 'normal' },
                damage_class: { name: Math.random() > 0.5 ? 'physical' : 'special' },
                pp: 15,
                accuracy: 95
              };
            }
          })
        );
        
        const formattedPokemon = {
          id: pokemon.id,
          name: pokemon.name,
          sprite: pokemon.sprites.front_default,
          types: pokemon.types.map(type => type.type.name),
          level: Math.floor(Math.random() * 50) + 50, // Random level between 50-99
          hp: pokemon.stats.find(stat => stat.stat.name === 'hp').base_stat,
          attack: pokemon.stats.find(stat => stat.stat.name === 'attack').base_stat,
          defense: pokemon.stats.find(stat => stat.stat.name === 'defense').base_stat,
          spAttack: pokemon.stats.find(stat => stat.stat.name === 'special-attack').base_stat,
          spDefense: pokemon.stats.find(stat => stat.stat.name === 'special-defense').base_stat,
          speed: pokemon.stats.find(stat => stat.stat.name === 'speed').base_stat,
          moves: detailedMoves
        };
        
        // Add Pokémon to selected list
        setSelectedPokemon([...selectedPokemon, formattedPokemon]);
      } catch (error) {
        console.error('Error preparing Pokémon for team:', error);
        setErrorMessage('Failed to add Pokémon to team. Please try again.');
      }
    } else {
      // If already formatted (e.g. when editing), just add directly
      setSelectedPokemon([...selectedPokemon, pokemon]);
    }
    
    // Clear search
    setSearchTerm('');
    setPokemonResults([]);
    setErrorMessage('');
  };
  
  // Handle removing a Pokémon from selection
  const handleRemovePokemon = (pokemonId) => {
    setSelectedPokemon(selectedPokemon.filter(p => p.id !== pokemonId));
  };
  
  return (
    <div className={`bg-white rounded-xl shadow-md border-2 ${mode === 'create' ? 'border-pink-200' : 'border-purple-200'} p-6`}>
      <h2 className="text-xl font-bold mb-4 text-purple-600">
        {mode === 'create' ? 'Create New Team' : 'Edit Team'}
      </h2>
      
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700 font-medium mb-2" htmlFor="team-name">
            Team Name
          </label>
          <input
            type="text"
            id="team-name"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            placeholder="Enter a name for your team"
            className={`w-full px-4 py-2 rounded-lg border-2 ${mode === 'create' ? 'border-pink-300 focus:border-pink-500' : 'border-purple-300 focus:border-purple-500'} focus:outline-none`}
            maxLength={20}
          />
        </div>
        
        {/* Selected Pokémon Display */}
        <div className="mb-4">
          <label className="block text-gray-700 font-medium mb-2">
            Selected Pokémon ({selectedPokemon.length}/6)
          </label>
          {selectedPokemon.length === 0 ? (
            <div className="bg-gray-50 rounded-lg p-4 text-center text-gray-500">
              No Pokémon selected yet. Search below to add Pokémon to your team.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {selectedPokemon.map(pokemon => (
                <div 
                  key={pokemon.id} 
                  className={`bg-white rounded-lg border-2 ${mode === 'create' ? 'border-pink-200' : 'border-purple-200'} p-3 text-center relative`}
                >
                  <button
                    type="button"
                    onClick={() => handleRemovePokemon(pokemon.id)}
                    className="absolute top-1 right-1 p-1 rounded-full bg-red-100 hover:bg-red-200 text-red-600"
                    aria-label="Remove Pokémon"
                  >
                    <X size={14} />
                  </button>
                  <img 
                    src={pokemon.sprite} 
                    alt={pokemon.name}
                    className="w-16 h-16 mx-auto pixelated"
                  />
                  <div className="capitalize text-sm font-medium mt-1 truncate">
                    {pokemon.name}
                  </div>
                  <div className="flex justify-center gap-1 mt-1">
                    {pokemon.types.map(type => (
                      <span
                        key={type}
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: getTypeColor(type) }}
                        title={type}
                      ></span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* Pokémon Search */}
        <div className="mb-4">
          <label className="block text-gray-700 font-medium mb-2" htmlFor="pokemon-search">
            Add Pokémon to Team
          </label>
          <div className="relative">
            <input
              type="text"
              id="pokemon-search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for a Pokémon..."
              className={`w-full px-4 py-2 pl-10 rounded-lg border-2 ${mode === 'create' ? 'border-pink-300 focus:border-pink-500' : 'border-purple-300 focus:border-purple-500'} focus:outline-none`}
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            )}
          </div>
          
          {/* Search Results */}
          <div className="search-results mt-2">
            {isSearching ? (
              <div className="text-center py-4">
                <div className="pokeball-loading mx-auto" style={{ width: '30px', height: '30px' }}></div>
              </div>
            ) : pokemonResults.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {pokemonResults.map(pokemon => (
                  <button
                    type="button"
                    key={pokemon.id}
                    onClick={() => handleSelectPokemon(pokemon)}
                    className={`pokemon-select-card bg-white p-3 rounded-lg border-2 ${mode === 'create' ? 'border-pink-100 hover:border-pink-300' : 'border-purple-100 hover:border-purple-300'} transition-colors flex items-center`}
                  >
                    <img 
                      src={pokemon.sprites.front_default} 
                      alt={pokemon.name} 
                      className="w-12 h-12 pixelated"
                    />
                    <div className="ml-2">
                      <div className="font-medium capitalize">{pokemon.name}</div>
                      <div className="flex mt-1 gap-1">
                        {pokemon.types.map(type => (
                          <span
                            key={type.type.name}
                            className="px-2 py-0.5 rounded-full text-white text-xs"
                            style={{ backgroundColor: getTypeColor(type.type.name) }}
                          >
                            {type.type.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : searchTerm.length >= 2 ? (
              <div className="text-center py-4 text-gray-500">
                No Pokémon found matching "{searchTerm}"
              </div>
            ) : null}
          </div>
        </div>
        
        {/* Error Message */}
        <AnimatePresence>
          {errorMessage && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg"
            >
              {errorMessage}
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Form Actions */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="mr-3 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors flex items-center"
          >
            <X size={18} className="mr-1" />
            Cancel
          </button>
          <button
            type="submit"
            className="btn-cute flex items-center"
          >
            <Save size={18} className="mr-1" />
            {mode === 'create' ? 'Save Team' : 'Update Team'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TeamForm;