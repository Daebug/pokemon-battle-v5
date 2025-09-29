import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { motion } from 'framer-motion';

/**
 * PokemonCard component - displays a Pokémon with its details
 * 
 * @param {Object} props
 * @param {Object} props.pokemon - The Pokémon data object
 * @param {boolean} props.isFavorite - Whether this Pokémon is a favorite
 * @param {Function} props.onFavoriteToggle - Function to call when toggling favorite status
 * @param {Function} props.onRemove - Function to call when removing (optional)
 * @param {string} props.viewMode - Display mode ('grid' or 'list')
 */
const PokemonCard = ({ 
  pokemon, 
  isFavorite, 
  onFavoriteToggle,
  onRemove,
  viewMode = 'grid' 
}) => {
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

  // Render grid view
  if (viewMode === 'grid') {
    return (
      <motion.div
        className="pokemon-card relative"
        whileHover={{ y: -5 }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Favorite Toggle Button */}
        <button
          onClick={() => onFavoriteToggle(pokemon)}
          className="absolute top-2 right-2 z-10 p-2 rounded-full bg-white/80 hover:bg-white transition-colors"
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
        >
          <Heart
            size={20}
            fill={isFavorite ? "#ff6b6b" : "none"}
            color={isFavorite ? "#ff6b6b" : "#555"}
          />
        </button>
        
        <Link to={`/pokemon/${pokemon.id}`} className="block">
          {/* Pokémon Number */}
          <div className="absolute top-2 left-2 bg-pink-100 text-pink-800 text-xs font-semibold px-2 py-1 rounded-md">
            #{pokemon.id.toString().padStart(3, '0')}
          </div>
          
          {/* Pokémon Image */}
          <div className="p-6 bg-gradient-to-b from-pink-50 to-purple-50 flex justify-center">
            <img
              src={pokemon.sprites?.other?.["official-artwork"]?.front_default || pokemon.sprites?.front_default}
              alt={pokemon.name}
              className="w-32 h-32 object-contain pixelated"
            />
          </div>
          
          {/* Pokémon Info */}
          <div className="p-4">
            <h3 className="text-lg font-bold capitalize text-center mb-2">{pokemon.name}</h3>
            
            {/* Pokémon Types */}
            <div className="flex justify-center gap-2">
              {pokemon.types.map(typeInfo => {
                const typeName = typeof typeInfo === 'string' ? typeInfo : typeInfo.type.name;
                return (
                  <span
                    key={typeName}
                    className="px-2 py-1 rounded-full text-white text-xs font-semibold"
                    style={{ backgroundColor: getTypeColor(typeName) }}
                  >
                    {typeName}
                  </span>
                );
              })}
            </div>
          </div>
        </Link>
      </motion.div>
    );
  }
  
  // Render list view
  return (
    <motion.div
      className="bg-white rounded-lg shadow-md border-2 border-pink-100 overflow-hidden"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="p-4 flex items-center">
        <div className="mr-4 relative">
          <img
            src={pokemon.sprites?.front_default}
            alt={pokemon.name}
            className="w-16 h-16 object-contain pixelated"
          />
          <div className="absolute -top-1 -right-1 bg-pink-100 text-pink-800 text-xs font-semibold px-2 py-0.5 rounded-full">
            #{pokemon.id}
          </div>
        </div>
        
        <div className="flex-1">
          <h3 className="text-lg font-bold capitalize">{pokemon.name}</h3>
          <div className="flex mt-1 gap-1">
            {pokemon.types.map(typeInfo => {
              const typeName = typeof typeInfo === 'string' ? typeInfo : typeInfo.type.name;
              return (
                <span
                  key={typeName}
                  className="px-2 py-0.5 rounded-full text-white text-xs font-semibold"
                  style={{ backgroundColor: getTypeColor(typeName) }}
                >
                  {typeName}
                </span>
              );
            })}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Link 
            to={`/pokemon/${pokemon.id}`}
            className="px-3 py-1 bg-pink-100 text-pink-600 rounded-lg hover:bg-pink-200 text-sm"
          >
            Details
          </Link>
          <button
            onClick={() => onFavoriteToggle(pokemon)}
            className="p-2 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-600"
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          >
            <Heart size={18} fill={isFavorite ? "#ff6b6b" : "none"} color={isFavorite ? "#ff6b6b" : "#555"} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default PokemonCard;