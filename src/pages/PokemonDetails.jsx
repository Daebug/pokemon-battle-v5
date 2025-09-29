import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Heart, ArrowLeft, Sparkles, ChevronRight, PlusCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const PokemonDetails = ({ favorites, toggleFavorite }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pokemon, setPokemon] = useState(null);
  const [species, setSpecies] = useState(null);
  const [evolutionChain, setEvolutionChain] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stats');
  const [showShiny, setShowShiny] = useState(false);
  
  useEffect(() => {
    const fetchPokemonDetails = async () => {
      try {
        setIsLoading(true);
        
        // Fetch basic Pokémon data
        const pokemonResponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
        const pokemonData = await pokemonResponse.json();
        setPokemon(pokemonData);
        
        // Fetch species data
        const speciesResponse = await fetch(pokemonData.species.url);
        const speciesData = await speciesResponse.json();
        setSpecies(speciesData);
        
        // Fetch evolution chain data
        const evolutionResponse = await fetch(speciesData.evolution_chain.url);
        const evolutionData = await evolutionResponse.json();
        setEvolutionChain(evolutionData);
        
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching Pokémon details:', error);
        setIsLoading(false);
      }
    };
    
    fetchPokemonDetails();
  }, [id]);
  
  // Check if this Pokémon is in favorites
  const isFavorite = () => {
    return favorites.some(fav => fav.id === Number(id));
  };
  
  // Handle favorite toggle
  const handleFavoriteToggle = () => {
    if (pokemon) {
      toggleFavorite(pokemon);
    }
  };
  
  // Get the English flavor text
  const getEnglishFlavorText = () => {
    if (!species) return '';
    
    const englishEntry = species.flavor_text_entries.find(
      entry => entry.language.name === 'en'
    );
    
    return englishEntry ? englishEntry.flavor_text.replace(/\\f/g, ' ') : '';
  };
  
  // Get the English genus
  const getEnglishGenus = () => {
    if (!species) return '';
    
    const englishGenus = species.genera.find(
      entry => entry.language.name === 'en'
    );
    
    return englishGenus ? englishGenus.genus : '';
  };
  
  // Process evolution chain data into a usable format
  const processEvolutionChain = () => {
    if (!evolutionChain) return [];
    
    const evoChain = [];
    let currentEvolution = evolutionChain.chain;
    
    while (currentEvolution) {
      const speciesName = currentEvolution.species.name;
      const speciesUrl = currentEvolution.species.url;
      const pokemonId = getIdFromSpeciesUrl(speciesUrl);
      
      // Evolution details (level, item, etc.) - only if this isn't the first form
      const evolutionDetails = currentEvolution.evolution_details.length 
        ? currentEvolution.evolution_details[0] 
        : null;
      
      evoChain.push({
        name: speciesName,
        id: pokemonId,
        evolutionDetails
      });
      
      // Move to the next evolution if it exists
      currentEvolution = currentEvolution.evolves_to.length 
        ? currentEvolution.evolves_to[0] 
        : null;
    }
    
    return evoChain;
  };
  
  // Extract Pokémon ID from species URL
  const getIdFromSpeciesUrl = (url) => {
    const matches = url.match(/\/(\d+)\//);
    return matches ? parseInt(matches[1], 10) : null;
  };
  
  // Format stat name for display
  const formatStatName = (statName) => {
    switch (statName) {
      case 'hp': return 'HP';
      case 'attack': return 'Attack';
      case 'defense': return 'Defense';
      case 'special-attack': return 'Sp. Atk';
      case 'special-defense': return 'Sp. Def';
      case 'speed': return 'Speed';
      default: return statName;
    }
  };
  
  // Get color for stat bar based on value
  const getStatColor = (value) => {
    if (value < 50) return '#ff6b6b';
    if (value < 80) return '#ffcc5c';
    if (value < 100) return '#88d8b0';
    return '#ff85a2';
  };
  
  // Format evolution trigger for display
  const formatEvolutionTrigger = (details) => {
    if (!details) return 'Base Form';
    
    if (details.min_level) {
      return `Level ${details.min_level}`;
    } else if (details.item) {
      return `Use ${details.item.name.replace('-', ' ')}`;
    } else if (details.trigger.name === 'trade') {
      return 'Trade';
    } else if (details.happiness) {
      return 'High Friendship';
    } else if (details.held_item) {
      return `Hold ${details.held_item.name.replace('-', ' ')}`;
    } else if (details.location) {
      return `At ${details.location.name.replace('-', ' ')}`;
    } else if (details.known_move) {
      return `Learn ${details.known_move.name.replace('-', ' ')}`;
    } else {
      return 'Evolution Trigger Unknown';
    }
  };

  return (
    <div className="pokemon-details pb-12">
      {/* Back Button */}
      <button 
        onClick={() => navigate(-1)} 
        className="mb-6 flex items-center text-pink-600 hover:text-pink-800 transition-colors"
      >
        <ArrowLeft size={20} className="mr-1" />
        Back to Pokédex
      </button>
      
      {isLoading ? (
        <div className="loading-container">
          <div className="pokeball-loading"></div>
        </div>
      ) : pokemon && species ? (
        <div>
          {/* Pokemon Header */}
          <motion.div 
            className="pokemon-header mb-8 relative overflow-hidden rounded-xl"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div 
              className="absolute inset-0 opacity-20" 
              style={{ 
                backgroundColor: pokemon.types.length > 0 ? getTypeColor(pokemon.types[0].type.name) : '#888',
                backgroundImage: 'url("/pokeball-bg.png")',
                backgroundSize: '300px',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right -50px center',
                filter: 'brightness(1.5)'
              }}
            ></div>
            
            <div className="relative flex flex-col md:flex-row items-center p-6 z-10">
              {/* Pokemon Image */}
              <div className="pokemon-image relative mb-4 md:mb-0 mr-0 md:mr-8">
                <img 
                  src={showShiny 
                    ? (pokemon.sprites.other["official-artwork"].front_shiny || pokemon.sprites.front_shiny)
                    : (pokemon.sprites.other["official-artwork"].front_default || pokemon.sprites.front_default)
                  } 
                  alt={pokemon.name}
                  className="w-40 h-40 md:w-56 md:h-56 pixelated object-contain"
                />
                
                <button
                  onClick={() => setShowShiny(!showShiny)}
                  className="absolute bottom-0 right-0 bg-white rounded-full p-2 shadow-md hover:bg-pink-100 transition-colors"
                  aria-label={showShiny ? "Show normal form" : "Show shiny form"}
                >
                  <Sparkles size={20} className={showShiny ? "text-yellow-500" : "text-gray-400"} />
                </button>
              </div>
              
              {/* Pokemon Info */}
              <div className="pokemon-info text-center md:text-left flex-1">
                <div className="flex flex-col md:flex-row items-center md:items-start">
                  <div className="flex-1">
                    <div className="text-sm text-gray-500 mb-1">#{pokemon.id.toString().padStart(3, '0')}</div>
                    <h1 className="text-3xl md:text-4xl font-bold capitalize mb-2">{pokemon.name}</h1>
                    <div className="text-sm text-gray-600 italic mb-3">{getEnglishGenus()}</div>
                    
                    <div className="flex flex-wrap justify-center md:justify-start gap-2 mb-4">
                      {pokemon.types.map(typeInfo => (
                        <span
                          key={typeInfo.type.name}
                          className="px-3 py-1 rounded-full text-white text-sm font-semibold"
                          style={{ backgroundColor: getTypeColor(typeInfo.type.name) }}
                        >
                          {typeInfo.type.name}
                        </span>
                      ))}
                    </div>
                    
                    <p className="text-gray-700 mb-4">{getEnglishFlavorText()}</p>
                  </div>
                  
                  <button
                    onClick={handleFavoriteToggle}
                    className="p-3 rounded-full bg-white shadow-md hover:bg-pink-50 transition-colors ml-0 md:ml-4 mb-4 md:mb-0"
                    aria-label={isFavorite() ? "Remove from favorites" : "Add to favorites"}
                  >
                    <Heart
                      size={24}
                      fill={isFavorite() ? "#ff6b6b" : "none"}
                      color={isFavorite() ? "#ff6b6b" : "#555"}
                    />
                  </button>
                </div>
                
                {/* Physical Attributes */}
                <div className="flex justify-center md:justify-start gap-6 text-sm text-gray-600">
                  <div>
                    <span className="font-semibold">Height:</span> {pokemon.height / 10}m
                  </div>
                  <div>
                    <span className="font-semibold">Weight:</span> {pokemon.weight / 10}kg
                  </div>
                  <div>
                    <span className="font-semibold">Base Exp:</span> {pokemon.base_experience}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
          
          {/* Content Tabs */}
          <div className="tabs mb-6">
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab('stats')}
                className={`px-4 py-2 font-medium text-sm ${
                  activeTab === 'stats'
                    ? 'text-pink-600 border-b-2 border-pink-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Stats & Abilities
              </button>
              <button
                onClick={() => setActiveTab('moves')}
                className={`px-4 py-2 font-medium text-sm ${
                  activeTab === 'moves'
                    ? 'text-pink-600 border-b-2 border-pink-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Moves
              </button>
              <button
                onClick={() => setActiveTab('evolution')}
                className={`px-4 py-2 font-medium text-sm ${
                  activeTab === 'evolution'
                    ? 'text-pink-600 border-b-2 border-pink-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Evolution
              </button>
            </div>
          </div>
          
          {/* Tab Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              {/* Stats Tab */}
              {activeTab === 'stats' && (
                <div className="stats-tab">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Base Stats */}
                    <div className="bg-white p-6 rounded-xl shadow-md border-2 border-pink-100">
                      <h3 className="text-xl font-bold mb-4 text-pink-600">Base Stats</h3>
                      <div className="space-y-4">
                        {pokemon.stats.map(stat => (
                          <div key={stat.stat.name} className="stat-item">
                            <div className="flex justify-between mb-1">
                              <span className="text-sm font-medium text-gray-700">
                                {formatStatName(stat.stat.name)}
                              </span>
                              <span className="text-sm font-medium text-gray-700">
                                {stat.base_stat}
                              </span>
                            </div>
                            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className="h-full rounded-full transition-all duration-500"
                                style={{ 
                                  width: `${Math.min(100, (stat.base_stat / 255) * 100)}%`,
                                  backgroundColor: getStatColor(stat.base_stat)
                                }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Abilities & Other Info */}
                    <div className="space-y-8">
                      {/* Abilities */}
                      <div className="bg-white p-6 rounded-xl shadow-md border-2 border-pink-100">
                        <h3 className="text-xl font-bold mb-4 text-pink-600">Abilities</h3>
                        <ul className="space-y-3">
                          {pokemon.abilities.map(ability => (
                            <li key={ability.ability.name} className="flex items-start">
                              <div className="mr-2 mt-1">
                                {ability.is_hidden ? (
                                  <span className="inline-block w-2 h-2 rounded-full bg-purple-500"></span>
                                ) : (
                                  <span className="inline-block w-2 h-2 rounded-full bg-pink-500"></span>
                                )}
                              </div>
                              <div>
                                <div className="font-medium capitalize">
                                  {ability.ability.name.replace('-', ' ')}
                                  {ability.is_hidden && (
                                    <span className="ml-2 text-xs font-normal text-purple-600">
                                      (Hidden)
                                    </span>
                                  )}
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      {/* Other Info */}
                      <div className="bg-white p-6 rounded-xl shadow-md border-2 border-pink-100">
                        <h3 className="text-xl font-bold mb-4 text-pink-600">Other Information</h3>
                        <div className="space-y-3">
                          <div>
                            <span className="font-medium">Growth Rate:</span> {' '}
                            <span className="capitalize">{species.growth_rate.name.replace('-', ' ')}</span>
                          </div>
                          <div>
                            <span className="font-medium">Base Happiness:</span> {species.base_happiness}
                          </div>
                          <div>
                            <span className="font-medium">Capture Rate:</span> {species.capture_rate}
                          </div>
                          <div>
                            <span className="font-medium">Egg Groups:</span> {' '}
                            {species.egg_groups.map(group => 
                              <span key={group.name} className="capitalize">{group.name}</span>
                            ).join(', ')}
                          </div>
                          <div>
                            <span className="font-medium">Habitat:</span> {' '}
                            <span className="capitalize">{species.habitat ? species.habitat.name : 'Unknown'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Moves Tab */}
              {activeTab === 'moves' && (
                <div className="moves-tab bg-white p-6 rounded-xl shadow-md border-2 border-pink-100">
                  <h3 className="text-xl font-bold mb-4 text-pink-600">Learnable Moves</h3>
                  
                  {/* Moves table with sorting/filtering could be added here */}
                  <div className="overflow-x-auto">
                    <table className="min-w-full">
                      <thead>
                        <tr className="bg-pink-50 text-left">
                          <th className="px-4 py-2 text-pink-700">Move</th>
                          <th className="px-4 py-2 text-pink-700">Level</th>
                          <th className="px-4 py-2 text-pink-700">Learn Method</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pokemon.moves.slice(0, 20).map(moveData => {
                          // Get the version group details for the latest games
                          const versionDetails = moveData.version_group_details[0];
                          
                          return (
                            <tr key={moveData.move.name} className="border-b border-gray-100 hover:bg-pink-50">
                              <td className="px-4 py-2 capitalize">
                                {moveData.move.name.replace('-', ' ')}
                              </td>
                              <td className="px-4 py-2">
                                {versionDetails.level_learned_at > 0 
                                  ? versionDetails.level_learned_at 
                                  : '-'}
                              </td>
                              <td className="px-4 py-2 capitalize">
                                {versionDetails.move_learn_method.name.replace('-', ' ')}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 text-center text-gray-500 text-sm">
                    Showing first 20 moves. This Pokémon can learn {pokemon.moves.length} moves in total.
                  </div>
                </div>
              )}
              
              {/* Evolution Tab */}
              {activeTab === 'evolution' && (
                <div className="evolution-tab bg-white p-6 rounded-xl shadow-md border-2 border-pink-100">
                  <h3 className="text-xl font-bold mb-6 text-pink-600">Evolution Chain</h3>
                  
                  {/* Evolution Chain Display */}
                  <div className="flex flex-col md:flex-row items-center justify-center gap-2 md:gap-4">
                    {processEvolutionChain().map((evo, index, chain) => (
                      <div key={evo.id} className="flex flex-col items-center">
                        <Link 
                          to={`/pokemon/${evo.id}`}
                          className={`bg-pink-50 p-4 rounded-full ${evo.id == id ? 'ring-2 ring-pink-500' : ''}`}
                        >
                          <motion.img 
                            src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${evo.id}.png`}
                            alt={evo.name}
                            className="w-24 h-24 pixelated"
                            whileHover={{ scale: 1.1 }}
                          />
                        </Link>
                        
                        <div className="mt-2 text-center">
                          <div className="font-medium capitalize">
                            {evo.name.replace('-', ' ')}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {formatEvolutionTrigger(evo.evolutionDetails)}
                          </div>
                        </div>
                        
                        {/* Arrow to next evolution */}
                        {index < chain.length - 1 && (
                          <div className="my-2 md:my-0 md:mx-2 transform md:rotate-0 md:translate-y-0 rotate-90 translate-y-0">
                            <ChevronRight size={24} className="text-pink-400" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      ) : (
        <div className="text-center py-16">
          <h2 className="text-2xl font-bold mb-4">Pokémon Not Found</h2>
          <p className="mb-6">Sorry, we couldn't find information about this Pokémon.</p>
          <Link to="/pokedex" className="btn-cute">
            Return to Pokédex
          </Link>
        </div>
      )}
    </div>
  );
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

export default PokemonDetails;