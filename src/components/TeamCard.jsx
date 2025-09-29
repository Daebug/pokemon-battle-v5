import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * TeamCard component - displays a Pokémon team with expand/collapse functionality
 * 
 * @param {Object} props
 * @param {Object} props.team - The team data object
 * @param {Function} props.onEdit - Function to call when editing the team
 * @param {Function} props.onDelete - Function to call when deleting the team
 */
const TeamCard = ({ team, onEdit, onDelete }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  // Helper function to get type colors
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

  // Handle delete with confirmation
  const handleDelete = () => {
    if (showDeleteConfirm) {
      onDelete(team.id);
      setShowDeleteConfirm(false);
    } else {
      setShowDeleteConfirm(true);
    }
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="team-card bg-white rounded-xl shadow-md border-2 border-pink-200 overflow-hidden"
    >
      {/* Team Header */}
      <div className="flex justify-between items-center p-4 bg-gradient-to-r from-pink-100 to-purple-100">
        <div>
          <h3 className="font-bold text-lg">{team.name}</h3>
          <div className="text-sm text-gray-600">
            {team.pokemon.length} Pokémon
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onEdit(team.id)}
            className="p-2 rounded-full bg-white hover:bg-pink-50 transition-colors"
            aria-label="Edit team"
          >
            <Edit size={18} className="text-purple-600" />
          </button>
          
          {showDeleteConfirm ? (
            <div className="flex items-center">
              <span className="text-xs text-red-600 mr-2">Confirm?</span>
              <button
                onClick={handleDelete}
                className="p-2 rounded-full bg-red-100 hover:bg-red-200 text-red-600"
              >
                <Trash2 size={18} />
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 ml-1"
              >
                <ChevronDown size={18} />
              </button>
            </div>
          ) : (
            <button
              onClick={handleDelete}
              className="p-2 rounded-full bg-white hover:bg-pink-50 transition-colors"
              aria-label="Delete team"
            >
              <Trash2 size={18} className="text-red-500" />
            </button>
          )}
          
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-full bg-white hover:bg-pink-50 transition-colors"
            aria-label={isExpanded ? "Collapse" : "Expand"}
          >
            {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>
      </div>
      
      {/* Pokemon Preview */}
      <div className="p-4">
        <div className="flex justify-center gap-1">
          {team.pokemon.slice(0, 6).map(pokemon => (
            <div key={pokemon.id} className="pokemon-icon relative">
              <img 
                src={pokemon.sprite} 
                alt={pokemon.name}
                className="w-12 h-12 pixelated"
                title={pokemon.name}
              />
              <div className="absolute bottom-0 right-0 bg-pink-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {pokemon.level}
              </div>
            </div>
          ))}
          {/* Empty slots */}
          {Array.from({ length: Math.max(0, 6 - team.pokemon.length) }).map((_, index) => (
            <div 
              key={`empty-${index}`} 
              className="w-12 h-12 bg-gray-100 border border-gray-200 rounded-full"
              title="Empty slot"
            ></div>
          ))}
        </div>
      </div>
      
      {/* Expanded Details */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="team-details border-t border-gray-200"
          >
            <div className="p-4">
              <h4 className="font-medium mb-3 text-purple-600">Team Details</h4>
              <div className="space-y-4">
                {team.pokemon.map(pokemon => (
                  <div key={pokemon.id} className="pokemon-detail-card flex bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <img 
                      src={pokemon.sprite} 
                      alt={pokemon.name}
                      className="w-16 h-16 pixelated"
                    />
                    <div className="ml-3 flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <h5 className="font-medium capitalize">{pokemon.name}</h5>
                          <div className="flex mt-1 gap-1">
                            {pokemon.types.map(type => (
                              <span
                                key={type}
                                className="px-2 py-0.5 rounded-full text-white text-xs"
                                style={{ backgroundColor: getTypeColor(type) }}
                              >
                                {type}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="bg-pink-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                            {pokemon.level}
                          </div>
                        </div>
                      </div>
                      
                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-x-2 gap-y-1 mt-2 text-xs">
                        <div>HP: <span className="font-medium">{pokemon.hp}</span></div>
                        <div>ATK: <span className="font-medium">{pokemon.attack}</span></div>
                        <div>DEF: <span className="font-medium">{pokemon.defense}</span></div>
                        <div>SP.ATK: <span className="font-medium">{pokemon.spAttack}</span></div>
                        <div>SP.DEF: <span className="font-medium">{pokemon.spDefense}</span></div>
                        <div>SPD: <span className="font-medium">{pokemon.speed}</span></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Team Stats */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <h4 className="font-medium mb-2 text-purple-600">Team Stats</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="bg-white rounded-lg p-3 border border-pink-200">
                    <div className="text-xs text-gray-500">Avg. Level</div>
                    <div className="font-bold text-lg">
                      {Math.round(team.pokemon.reduce((sum, p) => sum + p.level, 0) / team.pokemon.length)}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-pink-200">
                    <div className="text-xs text-gray-500">Total HP</div>
                    <div className="font-bold text-lg">
                      {team.pokemon.reduce((sum, p) => sum + p.hp, 0)}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-pink-200">
                    <div className="text-xs text-gray-500">Avg. Speed</div>
                    <div className="font-bold text-lg">
                      {Math.round(team.pokemon.reduce((sum, p) => sum + p.speed, 0) / team.pokemon.length)}
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Battle Links */}
              <div className="mt-4 flex justify-center gap-3">
                <Link to="/team-battle" className="btn-cute">
                  Battle with Team
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default TeamCard;