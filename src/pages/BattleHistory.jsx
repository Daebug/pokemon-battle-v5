import { useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Trophy, Award, Calendar, Filter, ChevronDown, ChevronUp, X, AlertCircle, ExternalLink, Trash } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import * as apiService from '../services/api';

const BattleHistory = ({ battleHistory, setBattleHistory }) => {
  const [filterType, setFilterType] = useState('all'); // 'all', '1v1', 'team'
  const [filterResult, setFilterResult] = useState('all'); // 'all', 'victory', 'defeat'
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState('date'); // 'date', 'difficulty'
  const [sortDirection, setSortDirection] = useState('desc'); // 'asc', 'desc'
  const [deletingId, setDeletingId] = useState(null); // Track which battle is being deleted
  const [deleteError, setDeleteError] = useState(null); // Track deletion errors
  
  // Apply filters and sorting
  const getFilteredHistory = () => {
    // Filter by type
    let filtered = [...battleHistory];
    if (filterType !== 'all') {
      filtered = filtered.filter(battle => battle.type === filterType);
    }
    
    // Filter by result
    if (filterResult !== 'all') {
      filtered = filtered.filter(battle => 
        (filterResult === 'victory' && battle.result === 'player') ||
        (filterResult === 'defeat' && battle.result === 'opponent')
      );
    }
    
    // Sort
    filtered.sort((a, b) => {
      if (sortBy === 'date') {
        return sortDirection === 'asc' 
          ? new Date(a.date) - new Date(b.date)
          : new Date(b.date) - new Date(a.date);
      } else if (sortBy === 'difficulty') {
        const difficultyOrder = { easy: 1, normal: 2, hard: 3, expert: 4 };
        return sortDirection === 'asc'
          ? difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty]
          : difficultyOrder[b.difficulty] - difficultyOrder[a.difficulty];
      }
      return 0;
    });
    
    return filtered;
  };
  
  const filteredHistory = getFilteredHistory();
  
  // Get battle count stats
  const getTotalBattles = () => battleHistory.length;
  const getVictories = () => battleHistory.filter(battle => battle.result === 'player').length;
  const getOneVsOneBattles = () => battleHistory.filter(battle => battle.type === '1v1').length;
  const getTeamBattles = () => battleHistory.filter(battle => battle.type === 'team').length;
  
  // Handle sort change
  const handleSortChange = (newSortBy) => {
    if (sortBy === newSortBy) {
      // Toggle direction if clicking same sort option
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new sort and default to descending
      setSortBy(newSortBy);
      setSortDirection('desc');
    }
  };
  
  // Reset filters
  const resetFilters = () => {
    setFilterType('all');
    setFilterResult('all');
  };

// Delete a battle from history
const handleDeleteBattle = async (battleId) => {
  // Clear any previous error
  setDeleteError(null);
  
  try {
    // Convert ID to number to ensure consistency
    const numericId = Number(battleId);
    
    // Validate battle ID
    if (isNaN(numericId)) {
      throw new Error('Invalid battle ID');
    }

    // Set deleting state
    setDeletingId(numericId);
    
    // Update state first for immediate UI feedback
    setBattleHistory(prevHistory => 
      prevHistory.filter(battle => Number(battle.id) !== numericId)
    );
    
    // Then make the API call
    await apiService.deleteBattleFromHistory(numericId);
    
    // Clear deleting state on success
    setDeletingId(null);
  } catch (error) {
    console.error('Error deleting battle:', error);
    
    // Show error message
    setDeleteError('Failed to delete battle. Please try again.');
    
    // Refresh battle history to ensure UI consistency
    refreshBattleHistory();
    
    // Clear deleting state
    setDeletingId(null);
  }
};

// Helper function to refresh battle history
const refreshBattleHistory = async () => {
  try {
    const battles = await apiService.getBattleHistory();
    setBattleHistory(battles);
  } catch (error) {
    console.error('Error refreshing battle history:', error);
  }
};

  // Clear all battle history
  const handleClearHistory = async () => {
    if (!window.confirm('Are you sure you want to clear all battle history? This cannot be undone.')) {
      return;
    }

    try {
      // Set deleting state for all battles
      setDeletingId('all');
      
      // Delete all battles from the API
      const deletePromises = battleHistory.map(battle => {
        // Ensure we're using the correct ID format
        const battleId = typeof battle.id === 'string' ? battle.id : battle.id.toString();
        return apiService.deleteBattleFromHistory(battleId);
      });
      
      // Wait for all deletions to complete
      await Promise.all(deletePromises);
      
      // Clear the state
      setBattleHistory([]);
      
      // Clear deleting state
      setDeletingId(null);
    } catch (error) {
      console.error('Error clearing battle history:', error);
      alert('Failed to clear battle history. Please try again.');
      setDeletingId(null);
    }
  };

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

  // Format date for mobile (shorter)
  const formatDateMobile = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // BattleHistoryCard component (embedded for simplicity)
  const BattleHistoryCard = ({ battle, onDelete }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    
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
        className="battle-card bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
      >
        <div className="p-3 sm:p-4">
          {/* Mobile View */}
          <div className="md:hidden">
            <div className="flex justify-between items-start mb-3">
              {/* Result Badge */}
              <div className={`result-badge px-2 py-1 rounded-full text-sm font-medium ${resultInfo.color}`}>
                {resultInfo.text}
              </div>
              
              {/* Battle Type & Date */}
              <div className="text-right">
                <div className="battle-type text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                  {battle.type === '1v1' ? '1v1' : 'Team'}
                </div>
                <div className="date flex items-center text-xs text-gray-500 mt-1 justify-end">
                  <Calendar size={10} className="mr-1" />
                  {formatDateMobile(battle.date)}
                </div>
              </div>
            </div>
            
            {/* Opponents - Mobile View */}
            <div className="flex items-center justify-between mb-3">
              {/* Player Pokemon */}
              <div className="player text-center">
                <div className="relative">
                  <div className="w-14 h-14 bg-pink-100 rounded-full flex items-center justify-center">
                    <img
                      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${battle.player.id}.png`}
                      alt={battle.player.pokemon}
                      className="w-10 h-10 pixelated"
                      loading="lazy"
                    />
                  </div>
                  {battle.type === 'team' && (
                    <div className="absolute -bottom-1 -right-1 bg-pink-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {battle.player.teamSize}
                    </div>
                  )}
                </div>
                <div className="text-xs mt-1 capitalize max-w-[70px] truncate">{battle.player.pokemon}</div>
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
                      loading="lazy"
                    />
                  </div>
                  {battle.type === 'team' && (
                    <div className="absolute -bottom-1 -right-1 bg-purple-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {battle.opponent.teamSize}
                    </div>
                  )}
                </div>
                <div className="text-xs mt-1 capitalize max-w-[70px] truncate">{battle.opponent.pokemon}</div>
              </div>
            </div>
            
            {/* Actions - Mobile */}
            <div className="flex items-center justify-between border-t border-gray-100 pt-2">
              <div className="text-xs text-gray-500 flex items-center">
                <span className="capitalize">{battle.difficulty}</span>
              </div>
              
              <div className="flex gap-1">
                {showDeleteConfirm ? (
                  <>
                    <button
                      onClick={handleDelete}
                      disabled={deletingId === battle.id}
                      className="p-1.5 rounded bg-red-100 text-red-600 disabled:opacity-50 text-xs font-medium"
                    >
                      {deletingId === battle.id ? 'Deleting...' : 'Confirm'}
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="p-1.5 rounded bg-gray-100 text-gray-600 text-xs font-medium"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleDelete}
                      className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-500 text-xs font-medium"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setIsExpanded(!isExpanded)}
                      className="p-1.5 rounded hover:bg-purple-50 text-gray-500 hover:text-purple-500 text-xs font-medium flex items-center"
                    >
                      {isExpanded ? 'Less' : 'More'}
                      {isExpanded ? (
                        <ChevronUp size={14} className="ml-1" />
                      ) : (
                        <ChevronDown size={14} className="ml-1" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
          
          {/* Desktop View */}
          <div className="hidden md:block">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Battle Info */}
              <div className="flex-1">
                <div className="flex gap-3 items-center flex-wrap">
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
                        loading="lazy"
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
                        loading="lazy"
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
                      disabled={deletingId === battle.id}
                      className="p-2 rounded-full bg-red-100 hover:bg-red-200 text-red-600 disabled:opacity-50"
                      aria-label="Confirm Delete"
                    >
                      {deletingId === battle.id ? (
                        <span className="px-1 text-xs">Deleting...</span>
                      ) : (
                        <X size={18} />
                      )}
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
                      <X size={18} />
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
          </div>
          
          {/* Expanded Details - Both Mobile and Desktop */}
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
                    <div className="flex flex-col xs:flex-row gap-2">
                      <Link 
                        to={`/pokemon/${battle.player.id}`}
                        className="px-3 py-2 bg-pink-100 text-pink-700 rounded-lg hover:bg-pink-200 transition-colors text-sm text-center flex items-center justify-center flex-1"
                      >
                        View Your Pokémon
                        <ExternalLink size={12} className="ml-1" />
                      </Link>
                      <Link 
                        to={`/pokemon/${battle.opponent.id}`}
                        className="px-3 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors text-sm text-center flex items-center justify-center flex-1"
                      >
                        View Opponent
                        <ExternalLink size={12} className="ml-1" />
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
                    <div className="grid grid-cols-1 xs:grid-cols-2 gap-4">
                      <div>
                        <h5 className="text-sm font-medium text-gray-700 mb-1">Your Team</h5>
                        <div className="bg-gray-50 p-2 rounded-lg">
                          <div className="text-sm">{battle.teamDetails.playerTeam.name}</div>
                          <div className="flex flex-wrap mt-1">
                            {battle.teamDetails.playerTeam.pokemon.map((pokemon, index) => (
                              <div key={index} className="w-8 h-8 -ml-1 first:ml-0">
                                <img 
                                  src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`}
                                  alt={pokemon.name}
                                  className="pixelated"
                                  loading="lazy"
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
                          <div className="flex flex-wrap mt-1">
                            {battle.teamDetails.opponentTeam.pokemon.map((pokemon, index) => (
                              <div key={index} className="w-8 h-8 -ml-1 first:ml-0">
                                <img 
                                  src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`}
                                  alt={pokemon.name}
                                  className="pixelated"
                                  loading="lazy"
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

  return (
    <div className="battle-history-page">
      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center mb-4 sm:mb-6 gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-pink-500 flex items-center">
          <History className="inline-block mr-2" size={24} sm:size={28} />
          Battle History
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-full border-2 border-pink-300 flex items-center justify-center hover:bg-pink-100 transition-colors text-sm"
          >
            <Filter size={16} className="mr-1.5 text-pink-500" />
            Filters
            {(filterType !== 'all' || filterResult !== 'all') && (
              <span className="ml-1.5 bg-pink-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs">
                !
              </span>
            )}
          </button>
          {battleHistory.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-full border-2 border-red-300 flex items-center justify-center hover:bg-red-100 transition-colors text-sm text-red-600"
            >
              <Trash size={16} className="mr-1.5" />
              Clear History
            </button>
          )}
        </div>
      </div>
      
      {/* Error message if deletion fails */}
      <AnimatePresence>
        {deleteError && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }} 
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 flex items-center"
          >
            <AlertCircle size={18} className="mr-2" />
            {deleteError}
            <button 
              onClick={() => setDeleteError(null)}
              className="ml-auto text-red-500 hover:text-red-700"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Stats Cards */}
      <div className="stats-cards grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 mb-6">
        <div className="stat-card bg-white rounded-xl p-3 sm:p-4 border border-gray-200 text-center">
          <div className="text-pink-500 mb-1 sm:mb-2">
            <Trophy size={20} className="mx-auto" />
          </div>
          <div className="text-xl sm:text-2xl font-bold">{getTotalBattles()}</div>
          <div className="text-xs sm:text-sm text-gray-500">Total Battles</div>
        </div>
        
        <div className="stat-card bg-white rounded-xl p-3 sm:p-4 border border-gray-200 text-center">
          <div className="text-green-500 mb-1 sm:mb-2">
            <Award size={20} className="mx-auto" />
          </div>
          <div className="text-xl sm:text-2xl font-bold">{getVictories()}</div>
          <div className="text-xs sm:text-sm text-gray-500">Victories</div>
        </div>
        
        <div className="stat-card bg-white rounded-xl p-3 sm:p-4 border border-gray-200 text-center">
          <div className="text-purple-500 mb-1 sm:mb-2">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mx-auto"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v8" />
              <path d="M8 12h8" />
            </svg>
          </div>
          <div className="text-xl sm:text-2xl font-bold">{getOneVsOneBattles()}</div>
          <div className="text-xs sm:text-sm text-gray-500">1v1 Battles</div>
        </div>
        
        <div className="stat-card bg-white rounded-xl p-3 sm:p-4 border border-gray-200 text-center">
          <div className="text-blue-500 mb-1 sm:mb-2">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mx-auto"
            >
              <circle cx="8" cy="8" r="6" />
              <circle cx="16" cy="16" r="6" />
            </svg>
          </div>
          <div className="text-xl sm:text-2xl font-bold">{getTeamBattles()}</div>
          <div className="text-xs sm:text-sm text-gray-500">Team Battles</div>
        </div>
      </div>
      
      {/* Filters */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="filters mb-6 overflow-hidden"
          >
            <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg text-purple-600">Filter & Sort</h3>
                {(filterType !== 'all' || filterResult !== 'all') && (
                  <button
                    onClick={resetFilters}
                    className="text-sm text-pink-600 hover:text-pink-800 flex items-center"
                  >
                    <X size={14} className="mr-1" />
                    Reset Filters
                  </button>
                )}
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Battle Type Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Battle Type
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setFilterType('all')}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        filterType === 'all'
                          ? 'bg-pink-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setFilterType('1v1')}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        filterType === '1v1'
                          ? 'bg-pink-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      1v1
                    </button>
                    <button
                      onClick={() => setFilterType('team')}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        filterType === 'team'
                          ? 'bg-pink-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      Team
                    </button>
                  </div>
                </div>
                
                {/* Result Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Battle Result
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setFilterResult('all')}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        filterResult === 'all'
                          ? 'bg-pink-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setFilterResult('victory')}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        filterResult === 'victory'
                          ? 'bg-green-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      Victories
                    </button>
                    <button
                      onClick={() => setFilterResult('defeat')}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        filterResult === 'defeat'
                          ? 'bg-red-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      Defeats
                    </button>
                  </div>
                </div>
                
                {/* Sort Options */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sort By
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleSortChange('date')}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors flex items-center ${
                        sortBy === 'date'
                          ? 'bg-purple-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      Date
                      {sortBy === 'date' && (
                        sortDirection === 'asc' 
                          ? <ChevronUp size={16} className="ml-1" />
                          : <ChevronDown size={16} className="ml-1" />
                      )}
                    </button>
                    <button
                      onClick={() => handleSortChange('difficulty')}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors flex items-center ${
                        sortBy === 'difficulty'
                          ? 'bg-purple-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      Difficulty
                      {sortBy === 'difficulty' && (
                        sortDirection === 'asc' 
                          ? <ChevronUp size={16} className="ml-1" />
                          : <ChevronDown size={16} className="ml-1" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Battle History List */}
      {battleHistory.length === 0 ? (
        <div className="text-center py-8 sm:py-12 bg-white rounded-xl shadow-sm border border-gray-200">
          <img 
            src="/empty-history.png" 
            alt="No battle history"
            className="w-24 h-24 sm:w-32 sm:h-32 mx-auto mb-4 pixelated opacity-70"
            onError={e => e.target.src = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png"}
          />
          <h2 className="text-lg sm:text-xl font-bold mb-2 text-gray-700">No Battle History</h2>
          <p className="text-gray-500 mb-4 sm:mb-6 px-4">Complete your first battle to see it here!</p>
          <Link to="/battle" className="btn-cute">
            Start a Battle
          </Link>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="text-center py-6 sm:py-8 bg-white rounded-xl shadow-sm border border-gray-200">
          <h2 className="text-lg sm:text-xl font-bold mb-2 text-gray-700">No Matches Found</h2>
          <p className="text-gray-500 mb-4">Try adjusting your filters.</p>
          <button
            onClick={resetFilters}
            className="btn-cute"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="battle-history-list space-y-3 sm:space-y-4">
          {filteredHistory.map(battle => (
            <BattleHistoryCard 
              key={battle.id} 
              battle={battle} 
              onDelete={handleDeleteBattle}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BattleHistory;