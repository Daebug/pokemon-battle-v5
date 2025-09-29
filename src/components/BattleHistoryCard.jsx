import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * BattleHistoryCard component - displays a battle history entry
 * 
 * @param {Object} props
 * @param {Object} props.battle - The battle data
 * @param {Function} props.onDelete - Function to call when deleting the battle
 */
const BattleHistoryCard = ({ battle, onDelete }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  // Format date for display
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  // Determine result color and text
  const getResultInfo = () => {
    if (battle.result === 'player') {
      return {
        color: 'bg-green-100 text-green-700 border-green-300',
        text: 'Victory'
      };
    } else {
      return {
        color: 'bg-red-100 text-red-700 border-red-300',
        text: 'Defeat'
      };
    }
  };
  
  const resultInfo = getResultInfo();

  // Handle delete with confirmation
  const handleDelete = () => {
    if (showDeleteConfirm) {
      onDelete(battle.id);
      setShowDeleteConfirm(false);
    } else {
      setShowDeleteConfirm(true);
    }
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="battle-card bg-white rounded-xl shadow-md border-2 border-pink-200 overflow-hidden"
    >
      <div className="p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Battle Info */}
          <div className="flex-1">
            <div className="flex gap-3 items-center">
              <div className={`result-badge px-3 py-1 rounded-full text-sm font-medium ${resultInfo.color}`}>
                {resultInfo.text}
              </div>
              <div className="battle-type text-sm bg-purple-100 text-purple-700 px-3 py-1 rounded-full">
                {battle.type === '1v1' ? '1v1 Battle' : 'Team Battle'}
              </div>
              <div className="difficulty text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full capitalize">
                {battle.difficulty}
              </div>
            </div>
            
            <div className="date flex items-center text-sm text-gray-500 mt-2">
              <Calendar size={14} className="mr-1" />
              {formatDate(battle.date)}
            </div>
          </div>
          
          {/* Battle Opponents */}
          <div className="battle-opponents flex items-center gap-4">
            {/* Player Pokemon */}
            <div className="player text-center">
              <div className="relative">
                <div className="w-14 h-14 bg-pink-100 rounded-full flex items-center justify-center">
                  <img
                    src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${battle.player.id}.png`}
                    alt={battle.player.pokemon}
                    className="w-10 h-10 pixelated"
                  />
                </div>
                {battle.type === 'team' && (
                  <div className="absolute -bottom-1 -right-1 bg-pink-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {battle.player.teamSize}
                  </div>
                )}
              </div>
              <div className="text-xs mt-1 capitalize">{battle.player.pokemon}</div>
            </div>
            
            {/* VS */}
            <div className="vs text-sm font-bold text-gray-400">VS</div>
            
            {/* Opponent Pokemon */}
            <div className="opponent text-center">
              <div className="relative">
                <div className="w-14 h-14 bg-purple-100 rounded-full flex items-center justify-center">
                  <img
                    src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${battle.opponent.id}.png`}
                    alt={battle.opponent.pokemon}
                    className="w-10 h-10 pixelated"
                  />
                </div>
                {battle.type === 'team' && (
                  <div className="absolute -bottom-1 -right-1 bg-purple-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {battle.opponent.teamSize}
                  </div>
                )}
              </div>
              <div className="text-xs mt-1 capitalize">{battle.opponent.pokemon}</div>
            </div>
          </div>
          
          {/* Controls */}
          <div className="flex items-center gap-2">
            {showDeleteConfirm ? (
              <>
                <motion.button
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  onClick={handleDelete}
                  className="p-2 rounded-full bg-red-100 hover:bg-red-200 text-red-600"
                  aria-label="Confirm Delete"
                >
                  <Trash2 size={18} />
                </motion.button>
                <motion.button
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  onClick={() => setShowDeleteConfirm(false)}
                  className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600"
                  aria-label="Cancel Delete"
                >
                  <ChevronDown size={18} />
                </motion.button>
              </>
            ) : (
              <>
                <button
                  onClick={handleDelete}
                  className="p-2 rounded-full hover:bg-red-50 transition-colors text-gray-500 hover:text-red-600"
                  aria-label="Delete"
                >
                  <Trash2 size={18} />
                </button>
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="p-2 rounded-full hover:bg-pink-50 transition-colors"
                  aria-label={isExpanded ? "Collapse" : "Expand"}
                >
                  {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              </>
            )}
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
              className="battle-details mt-4 pt-4 border-t border-gray-200"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Battle Stats */}
                <div>
                  <h4 className="font-medium mb-2 text-pink-600">Battle Stats</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gray-50 p-2 rounded-lg">
                      <div className="text-xs text-gray-500">Your HP</div>
                      <div className="font-medium">{battle.player.hp}</div>
                    </div>
                    <div className="bg-gray-50 p-2 rounded-lg">
                      <div className="text-xs text-gray-500">Opponent HP</div>
                      <div className="font-medium">{battle.opponent.hp}</div>
                    </div>
                    <div className="bg-gray-50 p-2 rounded-lg">
                      <div className="text-xs text-gray-500">Difficulty</div>
                      <div className="font-medium capitalize">{battle.difficulty}</div>
                    </div>
                    <div className="bg-gray-50 p-2 rounded-lg">
                      <div className="text-xs text-gray-500">Battle Type</div>
                      <div className="font-medium">{battle.type === '1v1' ? '1v1' : 'Team'}</div>
                    </div>
                  </div>
                </div>
                
                {/* Quick Actions */}
                <div>
                  <h4 className="font-medium mb-2 text-pink-600">Quick Actions</h4>
                  <div className="flex gap-2">
                    <Link 
                      to={`/pokemon/${battle.player.id}`}
                      className="px-3 py-2 bg-pink-100 text-pink-700 rounded-lg hover:bg-pink-200 transition-colors text-sm flex-1 text-center"
                    >
                      View Your Pokémon
                    </Link>
                    <Link 
                      to={`/pokemon/${battle.opponent.id}`}
                      className="px-3 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors text-sm flex-1 text-center"
                    >
                      View Opponent
                    </Link>
                  </div>
                  <div className="mt-2">
                    <Link 
                      to={battle.type === '1v1' ? '/battle' : '/team-battle'}
                      className="px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors text-sm w-full block text-center"
                    >
                      Start Similar Battle
                    </Link>
                  </div>
                </div>
              </div>
              
              {/* Additional Info for Team Battles */}
              {battle.type === 'team' && battle.teamDetails && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <h4 className="font-medium mb-2 text-pink-600">Team Details</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h5 className="text-sm font-medium text-gray-700 mb-1">Your Team</h5>
                      <div className="bg-gray-50 p-2 rounded-lg">
                        <div className="text-sm">{battle.teamDetails.playerTeam.name}</div>
                        <div className="flex mt-1">
                          {battle.teamDetails.playerTeam.pokemon.map((pokemon, index) => (
                            <div key={index} className="w-8 h-8 -ml-1 first:ml-0">
                              <img 
                                src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`}
                                alt={pokemon.name}
                                className="pixelated"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div>
                      <h5 className="text-sm font-medium text-gray-700 mb-1">Opponent Team</h5>
                      <div className="bg-gray-50 p-2 rounded-lg">
                        <div className="text-sm">{battle.teamDetails.opponentTeam.name}</div>
                        <div className="flex mt-1">
                          {battle.teamDetails.opponentTeam.pokemon.map((pokemon, index) => (
                            <div key={index} className="w-8 h-8 -ml-1 first:ml-0">
                              <img 
                                src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`}
                                alt={pokemon.name}
                                className="pixelated"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default BattleHistoryCard;