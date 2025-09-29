import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search, Shuffle, Star, Zap, X, ChevronDown, ChevronUp, ShieldAlert, Swords } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Import shared battle utilities
import { 
  getTypeColor, 
  getTypeColorLight, 
  getHealthColor, 
  calculateTypeEffectiveness,
  calculateDamage,
  calculateHP,
  getStat,
  formatAttackMessage
} from '../utils/battleUtils';

const Battle = ({ favorites, teams, addBattleToHistory }) => {
  // Battle states
  const [playerPokemon, setPlayerPokemon] = useState(null);
  const [opponentPokemon, setOpponentPokemon] = useState(null);
  const [battleState, setBattleState] = useState('selection'); // selection, ready, battle, result
  const [battleLog, setBattleLog] = useState([]);
  const [playerHP, setPlayerHP] = useState(100);
  const [opponentHP, setOpponentHP] = useState(100);
  const [currentTurn, setCurrentTurn] = useState(null); // 'player' or 'opponent'
  const [winnerMessage, setWinnerMessage] = useState('');
  const [availableMoves, setAvailableMoves] = useState([]);
  const [difficultyLevel, setDifficultyLevel] = useState('normal');
  const [showDifficultySelector, setShowDifficultySelector] = useState(false);
  const [randomOpponent, setRandomOpponent] = useState(false);
  
  // Selection states
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showPlayerSelection, setShowPlayerSelection] = useState(true);
  const [showOpponentSelection, setShowOpponentSelection] = useState(false);
  const [useTeam, setUseTeam] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [selectedTeamMember, setSelectedTeamMember] = useState(null);
  
  // Refs
  const battleLogRef = useRef(null);
  
  // Scroll battle log to bottom when updated
  useEffect(() => {
    if (battleLogRef.current) {
      battleLogRef.current.scrollTop = battleLogRef.current.scrollHeight;
    }
  }, [battleLog]);
  
  // Effect to handle opponent turn automatically when it's their turn
  useEffect(() => {
    // Only execute if we're in battle state and it's the opponent's turn
    if (battleState === 'battle' && currentTurn === 'opponent') {
      const opponentTurnTimer = setTimeout(() => {
        executeOpponentTurn();
      }, 1500);
      
      // Cleanup the timer if component unmounts or dependencies change
      return () => clearTimeout(opponentTurnTimer);
    }
  }, [battleState, currentTurn]);
  
  // Search for Pokémon
  useEffect(() => {
    const searchPokemon = async () => {
      if (!searchTerm || searchTerm.length < 2) {
        setSearchResults([]);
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
        
        setSearchResults(detailedResults);
        setIsSearching(false);
      } catch (error) {
        console.error('Error searching for Pokémon:', error);
        setIsSearching(false);
      }
    };
    
    const debounceTimeout = setTimeout(searchPokemon, 500);
    
    return () => clearTimeout(debounceTimeout);
  }, [searchTerm]);
  
  // Handle random opponent selection
  const selectRandomOpponent = async () => {
    try {
      // Get a random Pokémon ID (between 1 and 151 for Gen 1)
      const randomId = Math.floor(Math.random() * 151) + 1;
      
      // Fetch the random Pokémon data
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${randomId}`);
      const data = await response.json();
      
      // Fetch the moves details
      const movesData = await fetchPokemonMoves(data);
      
      // Apply difficulty level to opponent
      const adjustedPokemon = applyDifficulty(data, movesData);
      
      // Set as opponent
      setOpponentPokemon(adjustedPokemon);
      setRandomOpponent(true);
      
      // Move to next selection or ready state
      if (playerPokemon) {
        setBattleState('ready');
      } else {
        setShowPlayerSelection(true);
        setShowOpponentSelection(false);
      }
    } catch (error) {
      console.error('Error selecting random opponent:', error);
    }
  };
  
  // Apply difficulty adjustments to opponent Pokémon
  const applyDifficulty = (pokemon, movesData) => {
    const adjustedPokemon = { ...pokemon, moves: movesData };
    
    // Apply stat modifiers based on difficulty
    let statMultiplier = 1;
    switch (difficultyLevel) {
      case 'easy':
        statMultiplier = 0.8;
        break;
      case 'normal':
        statMultiplier = 1;
        break;
      case 'hard':
        statMultiplier = 1.2;
        break;
      case 'expert':
        statMultiplier = 1.5;
        break;
      default:
        statMultiplier = 1;
    }
    
    // Adjust stats
    adjustedPokemon.stats = adjustedPokemon.stats.map(stat => ({
      ...stat,
      battle_stat: Math.floor(stat.base_stat * statMultiplier),
      base_stat: stat.base_stat
    }));
    
    return adjustedPokemon;
  };
  
  // Fetch moves data for a Pokémon
  const fetchPokemonMoves = async (pokemon) => {
    // Filter to only include level-up moves
    const levelUpMoves = pokemon.moves.filter(move => 
      move.version_group_details.some(detail => 
        detail.move_learn_method.name === "level-up"
      )
    );
    
    // Take 4 random moves (or fewer if not enough available)
    const selectedMoves = levelUpMoves
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.min(4, levelUpMoves.length));
    
    // Fetch details for each selected move
    const moveDetails = await Promise.all(
      selectedMoves.map(async (moveData) => {
        try {
          const response = await fetch(moveData.move.url);
          const data = await response.json();
          return data;
        } catch (error) {
          console.error(`Error fetching move data for ${moveData.move.name}:`, error);
          // Return a basic move if fetch fails
          return {
            name: moveData.move.name,
            power: 50,
            pp: 10,
            type: { name: 'normal' },
            damage_class: { name: 'physical' },
            accuracy: 100
          };
        }
      })
    );
    
    return moveDetails;
  };
  
  // Select a Pokémon for player or opponent
  const selectPokemon = async (pokemon, isPlayer) => {
    try {
      // Fetch the moves details
      const movesData = await fetchPokemonMoves(pokemon);
      
      // Create a battle-ready Pokémon object with moves
      const battlePokemon = {
        ...pokemon,
        moves: movesData,
        stats: pokemon.stats.map(stat => ({
          ...stat,
          battle_stat: stat.base_stat, // Copy base stat as current battle stat
        }))
      };
      
      if (isPlayer) {
        setPlayerPokemon(battlePokemon);
        setSearchTerm('');
        setSearchResults([]);
        
        // If opponent is already selected, go to ready state, otherwise show opponent selection
        if (opponentPokemon) {
          setBattleState('ready');
        } else {
          setShowPlayerSelection(false);
          setShowOpponentSelection(true);
        }
      } else {
        // Apply difficulty level to opponent
        const adjustedPokemon = applyDifficulty(battlePokemon, movesData);
        setOpponentPokemon(adjustedPokemon);
        
        setSearchTerm('');
        setSearchResults([]);
        setBattleState('ready');
      }
    } catch (error) {
      console.error('Error preparing Pokémon for battle:', error);
    }
  };
  
  // Select a team member for battle
  const selectTeamMember = async (pokemon) => {
    setSelectedTeamMember(pokemon);
    
    try {
      // Process the moves to ensure they're in the correct format
      let processedMoves;
      
      // Check if moves need to be processed
      if (pokemon.moves && pokemon.moves.length > 0 && pokemon.moves[0].power === undefined) {
        // Moves don't have required properties, need to generate them
        processedMoves = pokemon.moves.map(move => ({
          name: move.name || move,
          power: Math.floor(Math.random() * 50) + 30, // Random power between 30-80
          pp: 15,
          type: { name: pokemon.types[0] || 'normal' }, // Use Pokemon's first type or default to normal
          damage_class: { name: Math.random() > 0.5 ? 'physical' : 'special' },
          accuracy: 95
        }));
      } else if (!pokemon.moves || pokemon.moves.length === 0) {
        // No moves at all, generate some default ones
        processedMoves = Array.from({ length: 4 }, (_, i) => ({
          name: `Move ${i+1}`,
          power: Math.floor(Math.random() * 50) + 30,
          pp: 15,
          type: { name: pokemon.types[0] || 'normal' },
          damage_class: { name: Math.random() > 0.5 ? 'physical' : 'special' },
          accuracy: 95
        }));
      } else {
        // Moves already have required properties
        processedMoves = pokemon.moves;
      }
      
      // Create a battle-ready Pokémon object
      const battlePokemon = {
        ...pokemon,
        stats: [
          { stat: { name: 'hp' }, base_stat: pokemon.hp, battle_stat: pokemon.hp },
          { stat: { name: 'attack' }, base_stat: pokemon.attack, battle_stat: pokemon.attack },
          { stat: { name: 'defense' }, base_stat: pokemon.defense, battle_stat: pokemon.defense },
          { stat: { name: 'special-attack' }, base_stat: pokemon.spAttack, battle_stat: pokemon.spAttack },
          { stat: { name: 'special-defense' }, base_stat: pokemon.spDefense, battle_stat: pokemon.spDefense },
          { stat: { name: 'speed' }, base_stat: pokemon.speed, battle_stat: pokemon.speed }
        ],
        moves: processedMoves,
        types: pokemon.types.map(type => ({ type: { name: type } }))
      };
      
      setPlayerPokemon(battlePokemon);
      
      // If opponent is already selected, go to ready state, otherwise show opponent selection
      if (opponentPokemon) {
        setBattleState('ready');
      } else {
        setShowPlayerSelection(false);
        setShowOpponentSelection(true);
      }
    } catch (error) {
      console.error('Error preparing team Pokémon for battle:', error);
    }
  };
  
// Start battle
const startBattle = () => {
  if (!playerPokemon || !opponentPokemon) return;
  
  // Set battle state
  setBattleState('battle');
  setBattleLog([
    `A wild ${opponentPokemon.name.toUpperCase()} appeared!`,
    `Go, ${playerPokemon.name.toUpperCase()}!`
  ]);
  
  // Calculate max HP based on HP stat
  const playerMaxHP = calculateHP(playerPokemon);
  const opponentMaxHP = calculateHP(opponentPokemon);
  
  setPlayerHP(playerMaxHP);
  setOpponentHP(opponentMaxHP);
  
  // Process and set available moves for player
  let processedMoves = playerPokemon.moves;
  
  // Ensure moves have all required properties
  if (playerPokemon.moves.length > 0) {
    // Check if moves need processing
    if (playerPokemon.moves[0].power === undefined) {
      console.log("Processing moves for battle");
      processedMoves = playerPokemon.moves.map(move => {
        // Extract name depending on move format
        const moveName = typeof move === 'string' ? move : move.name;
        
        return {
          name: moveName,
          power: Math.floor(Math.random() * 50) + 30, // Random power between 30-80
          accuracy: 95,
          pp: 15,
          type: { 
            name: playerPokemon.types && playerPokemon.types.length > 0 ? 
              (typeof playerPokemon.types[0] === 'string' ? 
                playerPokemon.types[0] : 
                playerPokemon.types[0].type?.name || 'normal')
              : 'normal' 
          },
          damage_class: { name: Math.random() > 0.5 ? 'physical' : 'special' }
        };
      });
    }
  } else {
    // Generate default moves if none exist
    processedMoves = Array.from({ length: 4 }, (_, i) => ({
      name: `Move ${i+1}`,
      power: Math.floor(Math.random() * 50) + 30,
      accuracy: 95,
      pp: 15,
      type: { 
        name: playerPokemon.types && playerPokemon.types.length > 0 ? 
          (typeof playerPokemon.types[0] === 'string' ? 
            playerPokemon.types[0] : 
            playerPokemon.types[0].type?.name || 'normal')
          : 'normal' 
      },
      damage_class: { name: Math.random() > 0.5 ? 'physical' : 'special' }
    }));
  }
  
  setAvailableMoves(processedMoves);
  
  // Determine who goes first based on Speed stat
  const playerSpeed = getStat(playerPokemon, 'speed');
  const opponentSpeed = getStat(opponentPokemon, 'speed');
  
  if (playerSpeed >= opponentSpeed) {
    setCurrentTurn('player');
    setBattleLog(prev => [...prev, `Your ${playerPokemon.name.toUpperCase()} will move first!`]);
  } else {
    setCurrentTurn('opponent');
    setBattleLog(prev => [...prev, `The opponent's ${opponentPokemon.name.toUpperCase()} will move first!`]);
    // Note: The opponent's turn will be automatically executed by the useEffect
  }
};
  
  // Reset battle
  const resetBattle = () => {
    setBattleState('selection');
    setPlayerPokemon(null);
    setOpponentPokemon(null);
    setBattleLog([]);
    setPlayerHP(100);
    setOpponentHP(100);
    setCurrentTurn(null);
    setWinnerMessage('');
    setRandomOpponent(false);
    setShowPlayerSelection(true);
    setShowOpponentSelection(false);
    setUseTeam(false);
    setSelectedTeam(null);
    setSelectedTeamMember(null);
  };
  
  // Player uses a move
  const useMove = (move) => {
    if (currentTurn !== 'player' || battleState !== 'battle') return;
    
    // Calculate damage
    const damage = calculateDamage(move, playerPokemon, opponentPokemon);
    const criticalHit = Math.random() < 0.1;
    const effectiveMultiplier = calculateTypeEffectiveness(move.type.name, opponentPokemon.types);
    
    let finalDamage = damage;
    if (criticalHit) finalDamage = Math.floor(damage * 1.5);
    
    // Apply damage (capped at 0 minimum)
    const newOpponentHP = Math.max(0, opponentHP - finalDamage);
    setOpponentHP(newOpponentHP);
    
    // Generate and add attack messages to battle log
    const messages = formatAttackMessage(
      playerPokemon, 
      move, 
      criticalHit, 
      effectiveMultiplier, 
      effectiveMultiplier === 0 ? 0 : finalDamage,
      true
    );
    setBattleLog(prev => [...prev, ...messages]);
    
    // Check if opponent fainted
    if (newOpponentHP <= 0) {
      endBattle('player');
      return;
    }
    
    // Switch turn to opponent
    setCurrentTurn('opponent');
    // Opponent's turn will be automatically triggered by the useEffect
  };
  
  // Execute opponent's turn
  const executeOpponentTurn = () => {
    if (battleState !== 'battle' || currentTurn !== 'opponent') return;
    
    // AI selects a random move
    const availableMoves = opponentPokemon.moves.filter(move => move.power);
    const selectedMove = availableMoves.length > 0
      ? availableMoves[Math.floor(Math.random() * availableMoves.length)]
      : { name: 'struggle', power: 30, type: { name: 'normal' }, damage_class: { name: 'physical' } };
    
    // Calculate damage
    const damage = calculateDamage(selectedMove, opponentPokemon, playerPokemon);
    const criticalHit = Math.random() < 0.1; // 10% chance of critical hit
    const effectiveMultiplier = calculateTypeEffectiveness(selectedMove.type.name, playerPokemon.types);
    
    let finalDamage = damage;
    if (criticalHit) finalDamage = Math.floor(damage * 1.5);
    
    // Apply damage
    const newPlayerHP = Math.max(0, playerHP - finalDamage);
    setPlayerHP(newPlayerHP);
    
    // Generate and add attack messages to battle log
    const messages = formatAttackMessage(
      opponentPokemon, 
      selectedMove, 
      criticalHit, 
      effectiveMultiplier, 
      effectiveMultiplier === 0 ? 0 : finalDamage,
      false
    );
    setBattleLog(prev => [...prev, ...messages]);
    
    // Check if player fainted
    if (newPlayerHP <= 0) {
      endBattle('opponent');
      return;
    }
    
    // Switch turn to player
    setCurrentTurn('player');
  };
  
  // End battle and determine winner
  const endBattle = (winner) => {
    setBattleState('result');
    
    if (winner === 'player') {
      setWinnerMessage(`You won! ${opponentPokemon.name.toUpperCase()} fainted.`);
      setBattleLog(prev => [...prev, `The wild ${opponentPokemon.name.toUpperCase()} fainted!`, 'You won the battle!']);
    } else {
      setWinnerMessage(`You lost! ${playerPokemon.name.toUpperCase()} fainted.`);
      setBattleLog(prev => [...prev, `Your ${playerPokemon.name.toUpperCase()} fainted!`, 'You lost the battle!']);
    }
    
    // Add battle to history
    addBattleToHistory({
      type: '1v1',
      player: {
        pokemon: playerPokemon.name,
        id: playerPokemon.id,
        hp: playerHP
      },
      opponent: {
        pokemon: opponentPokemon.name,
        id: opponentPokemon.id,
        hp: opponentHP
      },
      result: winner,
      difficulty: difficultyLevel
    });
  };

  return (
    <div className="battle-page pb-8">
      <h1 className="text-3xl font-bold mb-6 text-center text-pink-500">
        <Zap className="inline-block mr-2" size={32} />
        Pokémon Battle
      </h1>
      
      {/* Battle Selection Phase */}
      {battleState === 'selection' && (
        <div className="battle-selection">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-lg border-2 border-pink-200 overflow-hidden mb-8"
          >
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-4 text-purple-600">Choose Your Fighters</h2>
              
              {/* Player Selection Tab */}
              <div className="bg-pink-50 rounded-lg p-4 mb-6">
                <button 
                  onClick={() => setShowPlayerSelection(!showPlayerSelection)} 
                  className="w-full flex justify-between items-center font-bold text-lg text-pink-700 mb-2"
                >
                  <span>Your Pokémon</span>
                  {showPlayerSelection ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                
                <AnimatePresence>
                  {showPlayerSelection && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      {/* Selection Methods */}
                      <div className="flex flex-wrap gap-3 mb-4">
                        <button 
                          onClick={() => setUseTeam(false)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                            !useTeam 
                              ? 'bg-pink-500 text-white' 
                              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                        >
                          Choose from Pokédex
                        </button>
                        <button 
                          onClick={() => setUseTeam(true)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                            useTeam 
                              ? 'bg-pink-500 text-white' 
                              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                          disabled={teams.length === 0}
                        >
                          Use Team Pokémon
                        </button>
                      </div>
                      
                      {/* Search Pokédex */}
                      {!useTeam ? (
                        <div>
                          <div className="relative mb-4">
                            <input
                              type="text"
                              placeholder="Search for a Pokémon..."
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              className="w-full px-4 py-2 pl-10 rounded-lg border-2 border-pink-300 focus:border-pink-500 focus:outline-none"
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
                          
                          {/* Favorites Quick Select */}
                          {favorites.length > 0 && (
                            <div className="mb-4">
                              <h3 className="text-sm font-medium text-gray-500 mb-2">Your Favorites:</h3>
                              <div className="flex flex-wrap gap-2">
                                {favorites.slice(0, 5).map(favorite => (
                                  <button
                                    key={favorite.id}
                                    onClick={() => selectPokemon(favorite, true)}
                                    className="flex items-center bg-white px-3 py-1 rounded-full border border-pink-200 hover:bg-pink-50 transition-colors"
                                  >
                                    <img 
                                      src={favorite.sprites.front_default} 
                                      alt={favorite.name} 
                                      className="w-6 h-6 mr-1 pixelated"
                                    />
                                    <span className="capitalize text-sm">{favorite.name}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {/* Search Results */}
                          <div className="search-results">
                            {isSearching ? (
                              <div className="text-center py-4">
                                <div className="pokeball-loading mx-auto" style={{ width: '30px', height: '30px' }}></div>
                              </div>
                            ) : searchResults.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {searchResults.map(pokemon => (
                                  <button
                                    key={pokemon.id}
                                    onClick={() => selectPokemon(pokemon, true)}
                                    className="pokemon-select-card bg-white p-3 rounded-lg border-2 border-pink-100 hover:border-pink-300 transition-colors flex items-center"
                                  >
                                    <img 
                                      src={pokemon.sprites.front_default} 
                                      alt={pokemon.name} 
                                      className="w-16 h-16 pixelated"
                                    />
                                    <div className="ml-2">
                                      <div className="font-medium capitalize">{pokemon.name}</div>
                                      <div className="text-xs text-gray-500">#{pokemon.id}</div>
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
                            ) : (
                              <div className="text-center py-4 text-gray-500">
                                Type at least 2 characters to search
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        // Team Selection
                        <div className="team-selection">
                          {teams.length === 0 ? (
                            <div className="text-center py-4">
                              <p className="text-gray-500 mb-3">You don't have any teams yet.</p>
                              <Link to="/teams" className="btn-cute">Create a Team</Link>
                            </div>
                          ) : (
                            <div>
                              {/* Team Dropdown */}
                              <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-500 mb-1">Select Team:</label>
                                <select
                                  value={selectedTeam ? selectedTeam.id : ''}
                                  onChange={(e) => {
                                    const teamId = e.target.value;
                                    const team = teams.find(t => t.id.toString() === teamId);
                                    setSelectedTeam(team);
                                    setSelectedTeamMember(null);
                                  }}
                                  className="w-full px-3 py-2 rounded-lg border-2 border-pink-300 focus:border-pink-500 focus:outline-none"
                                >
                                  <option value="">-- Select a Team --</option>
                                  {teams.map(team => (
                                    <option key={team.id} value={team.id}>{team.name}</option>
                                  ))}
                                </select>
                              </div>
                              
                              {/* Team Members */}
                              {selectedTeam && (
                                <div>
                                  <h4 className="text-sm font-medium text-gray-500 mb-2">Select a Pokémon:</h4>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                    {selectedTeam.pokemon.map(pokemon => (
                                      <button
                                        key={pokemon.id}
                                        onClick={() => selectTeamMember(pokemon)}
                                        className={`pokemon-select-card bg-white p-3 rounded-lg border-2 transition-colors flex items-center ${
                                          selectedTeamMember === pokemon
                                            ? 'border-pink-500'
                                            : 'border-pink-100 hover:border-pink-300'
                                        }`}
                                      >
                                        <img 
                                          src={pokemon.sprite} 
                                          alt={pokemon.name} 
                                          className="w-16 h-16 pixelated"
                                        />
                                        <div className="ml-2">
                                          <div className="font-medium capitalize">{pokemon.name}</div>
                                          <div className="text-xs text-gray-500">Lv. {pokemon.level}</div>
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
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Selected Pokémon Preview */}
                      {playerPokemon && (
                        <div className="mt-4 bg-white p-3 rounded-lg border-2 border-pink-300">
                          <div className="flex items-center">
                            <img 
                              src={playerPokemon.sprites ? playerPokemon.sprites.front_default : playerPokemon.sprite} 
                              alt={playerPokemon.name} 
                              className="w-20 h-20 pixelated"
                            />
                            <div className="ml-2">
                              <div className="font-medium capitalize">{playerPokemon.name}</div>
                              <div className="flex mt-1 gap-1">
                                {(playerPokemon.types || []).map(typeInfo => {
                                  const typeName = typeof typeInfo === 'string' ? typeInfo : typeInfo.type.name;
                                  return (
                                    <span
                                      key={typeName}
                                      className="px-2 py-0.5 rounded-full text-white text-xs"
                                      style={{ backgroundColor: getTypeColor(typeName) }}
                                    >
                                      {typeName}
                                    </span>
                                  );
                                })}
                              </div>
                              <button 
                                onClick={() => {
                                  setPlayerPokemon(null);
                                  setSelectedTeamMember(null);
                                }}
                                className="mt-2 text-xs text-pink-600 hover:text-pink-800"
                              >
                                Change Selection
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              {/* Opponent Selection Tab */}
              <div className="bg-purple-50 rounded-lg p-4 mb-6">
                <button 
                  onClick={() => setShowOpponentSelection(!showOpponentSelection)} 
                  className="w-full flex justify-between items-center font-bold text-lg text-purple-700 mb-2"
                >
                  <span>Opponent Pokémon</span>
                  {showOpponentSelection ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                
                <AnimatePresence>
                  {showOpponentSelection && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      {/* Difficulty Selection */}
                      <div className="mb-4">
                        <button 
                          onClick={() => setShowDifficultySelector(!showDifficultySelector)}
                          className="flex items-center text-purple-700 font-medium mb-2"
                        >
                          <span>Difficulty: </span>
                          <span className="font-bold ml-1 capitalize">{difficultyLevel}</span>
                          {showDifficultySelector ? <ChevronUp size={16} className="ml-1" /> : <ChevronDown size={16} className="ml-1" />}
                        </button>
                        
                        {showDifficultySelector && (
                          <div className="flex flex-wrap gap-2 mb-4">
                            {['easy', 'normal', 'hard', 'expert'].map(level => (
                              <button
                                key={level}
                                onClick={() => {
                                  setDifficultyLevel(level);
                                  setShowDifficultySelector(false);
                                }}
                                className={`px-3 py-1 rounded-full text-sm font-medium capitalize transition-colors ${
                                  difficultyLevel === level
                                    ? 'bg-purple-500 text-white'
                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                }`}
                              >
                                {level}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      
                      {/* Selection Methods */}
                      <div className="flex flex-wrap gap-3 mb-4">
                        <button 
                          onClick={() => setRandomOpponent(false)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                            !randomOpponent 
                              ? 'bg-purple-500 text-white' 
                              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                        >
                          Choose from Pokédex
                        </button>
                        <button 
                          onClick={selectRandomOpponent}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center ${
                            randomOpponent 
                              ? 'bg-purple-500 text-white' 
                              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                        >
                          <Shuffle size={16} className="mr-1" />
                          Random Opponent
                        </button>
                      </div>
                      
                      {/* Opponent Search */}
                      {!randomOpponent && !opponentPokemon && (
                        <div>
                          <div className="relative mb-4">
                            <input
                              type="text"
                              placeholder="Search for an opponent..."
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              className="w-full px-4 py-2 pl-10 rounded-lg border-2 border-purple-300 focus:border-purple-500 focus:outline-none"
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
                          
                          {/* Search Results */}
                          <div className="search-results">
                            {isSearching ? (
                              <div className="text-center py-4">
                                <div className="pokeball-loading mx-auto" style={{ width: '30px', height: '30px' }}></div>
                              </div>
                            ) : searchResults.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {searchResults.map(pokemon => (
                                  <button
                                    key={pokemon.id}
                                    onClick={() => selectPokemon(pokemon, false)}
                                    className="pokemon-select-card bg-white p-3 rounded-lg border-2 border-purple-100 hover:border-purple-300 transition-colors flex items-center"
                                  >
                                    <img 
                                      src={pokemon.sprites.front_default} 
                                      alt={pokemon.name} 
                                      className="w-16 h-16 pixelated"
                                    />
                                    <div className="ml-2">
                                      <div className="font-medium capitalize">{pokemon.name}</div>
                                      <div className="text-xs text-gray-500">#{pokemon.id}</div>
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
                            ) : (
                              <div className="text-center py-4 text-gray-500">
                                Type at least 2 characters to search or select random
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      
                      {/* Selected Opponent Preview */}
                      {opponentPokemon && (
                        <div className="mt-4 bg-white p-3 rounded-lg border-2 border-purple-300">
                          <div className="flex items-center">
                            <img 
                              src={opponentPokemon.sprites.front_default} 
                              alt={opponentPokemon.name} 
                              className="w-20 h-20 pixelated"
                            />
                            <div className="ml-2">
                              <div className="font-medium capitalize">{opponentPokemon.name}</div>
                              <div className="flex mt-1 gap-1">
                                {opponentPokemon.types.map(typeInfo => (
                                  <span
                                    key={typeInfo.type.name}
                                    className="px-2 py-0.5 rounded-full text-white text-xs"
                                    style={{ backgroundColor: getTypeColor(typeInfo.type.name) }}
                                  >
                                    {typeInfo.type.name}
                                  </span>
                                ))}
                              </div>
                              <div className="text-xs text-purple-600 mt-1">
                                Difficulty: <span className="font-medium capitalize">{difficultyLevel}</span>
                              </div>
                              <button 
                                onClick={() => {
                                  setOpponentPokemon(null);
                                  setRandomOpponent(false);
                                }}
                                className="mt-2 text-xs text-purple-600 hover:text-purple-800"
                              >
                                Change Selection
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              {/* Start Battle Button */}
              <div className="text-center mt-6">
                <button
                  onClick={startBattle}
                  disabled={!playerPokemon || !opponentPokemon}
                  className={`btn-cute text-lg px-8 py-3 ${
                    !playerPokemon || !opponentPokemon
                      ? 'opacity-50 cursor-not-allowed'
                      : 'animate-pulse'
                  }`}
                >
                  <Swords className="inline-block mr-2" size={20} />
                  Start Battle!
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
      
      {/* Battle Ready State */}
      {battleState === 'ready' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="battle-ready text-center py-8"
        >
          <h2 className="text-2xl font-bold mb-6">Battle Ready!</h2>
          
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 mb-8">
            {/* Player Pokémon */}
            <div className="player-pokemon">
              <div className="bg-pink-100 rounded-full p-6 mb-3">
                <img 
                  src={playerPokemon.sprites ? playerPokemon.sprites.front_default : playerPokemon.sprite} 
                  alt={playerPokemon.name} 
                  className="w-32 h-32 pixelated"
                />
              </div>
              <h3 className="text-xl font-bold capitalize mb-1">{playerPokemon.name}</h3>
              <div className="flex justify-center mt-1 gap-1">
                {(playerPokemon.types || []).map(typeInfo => {
                  const typeName = typeof typeInfo === 'string' ? typeInfo : typeInfo.type.name;
                  return (
                    <span
                      key={typeName}
                      className="px-2 py-0.5 rounded-full text-white text-xs"
                      style={{ backgroundColor: getTypeColor(typeName) }}
                    >
                      {typeName}
                    </span>
                  );
                })}
              </div>
            </div>
            
            {/* VS */}
            <div className="vs-badge">
              <div className="bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold text-xl py-2 px-6 rounded-full">
                VS
              </div>
            </div>
            
            {/* Opponent Pokémon */}
            <div className="opponent-pokemon">
              <div className="bg-purple-100 rounded-full p-6 mb-3">
                <img 
                  src={opponentPokemon.sprites.front_default} 
                  alt={opponentPokemon.name} 
                  className="w-32 h-32 pixelated"
                />
              </div>
              <h3 className="text-xl font-bold capitalize mb-1">{opponentPokemon.name}</h3>
              <div className="flex justify-center mt-1 gap-1">
                {opponentPokemon.types.map(typeInfo => (
                  <span
                    key={typeInfo.type.name}
                    className="px-2 py-0.5 rounded-full text-white text-xs"
                    style={{ backgroundColor: getTypeColor(typeInfo.type.name) }}
                  >
                    {typeInfo.type.name}
                  </span>
                ))}
              </div>
              <div className="text-sm text-purple-600 mt-1">
                Difficulty: <span className="font-medium capitalize">{difficultyLevel}</span>
              </div>
            </div>
          </div>
          
          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <button
              onClick={startBattle}
              className="btn-cute text-lg px-8 py-3 animate-pulse"
            >
              <Swords className="inline-block mr-2" size={20} />
              Let's Battle!
            </button>
            <button
              onClick={resetBattle}
              className="ml-4 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Change Pokémon
            </button>
          </motion.div>
        </motion.div>
      )}
      
      {/* Battle Arena */}
      {battleState === 'battle' && (
        <div className="battle-arena">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Battle Log */}
            <div className="md:order-1 md:col-span-1">
              <div className="bg-white rounded-xl shadow-md border-2 border-pink-200 overflow-hidden h-full">
                <div className="bg-gradient-to-r from-pink-500 to-purple-500 py-2 px-4">
                  <h3 className="text-white font-bold">Battle Log</h3>
                </div>
                <div 
                  className="battle-log p-4 h-64 md:h-96 overflow-y-auto"
                  ref={battleLogRef}
                >
                  {battleLog.map((entry, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="mb-2"
                    >
                      {entry}
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Battle Arena */}
            <div className="md:order-2 md:col-span-2">
              <div className="bg-gradient-to-b from-pink-100 to-purple-100 rounded-xl shadow-md border-2 border-pink-200 p-6">
                <div className="flex flex-col md:flex-row justify-between items-center mb-6">
                  {/* Opponent Info */}
                  <div className="opponent-info flex items-center mb-4 md:mb-0">
                    <img 
                      src={opponentPokemon.sprites.front_default} 
                      alt={opponentPokemon.name} 
                      className="w-24 h-24 pixelated"
                    />
                    <div className="ml-3">
                      <h3 className="font-bold capitalize">{opponentPokemon.name}</h3>
                      <div className="health-bar-container w-40 h-4 bg-gray-200 rounded-full overflow-hidden mt-1">
                        <div 
                          className="health-bar h-full transition-all duration-500"
                          style={{ 
                            width: `${(opponentHP / calculateHP(opponentPokemon)) * 100}%`,
                            backgroundColor: getHealthColor(opponentHP / calculateHP(opponentPokemon))
                          }}
                        ></div>
                      </div>
                      <div className="text-xs mt-1">
                        HP: {opponentHP} / {calculateHP(opponentPokemon)}
                      </div>
                    </div>
                  </div>
                  
                  {/* Player Info */}
                  <div className="player-info flex items-center">
                    <div className="mr-3 text-right">
                      <h3 className="font-bold capitalize">{playerPokemon.name}</h3>
                      <div className="health-bar-container w-40 h-4 bg-gray-200 rounded-full overflow-hidden mt-1">
                        <div 
                          className="health-bar h-full transition-all duration-500"
                          style={{ 
                            width: `${(playerHP / calculateHP(playerPokemon)) * 100}%`,
                            backgroundColor: getHealthColor(playerHP / calculateHP(playerPokemon))
                          }}
                        ></div>
                      </div>
                      <div className="text-xs mt-1">
                        HP: {playerHP} / {calculateHP(playerPokemon)}
                      </div>
                    </div>
                    <img 
                      src={playerPokemon.sprites ? playerPokemon.sprites.back_default : playerPokemon.sprite} 
                      alt={playerPokemon.name} 
                      className="w-24 h-24 pixelated"
                    />
                  </div>
                </div>
                
                {/* Battle Controls */}
                <div className="battle-controls bg-white rounded-lg p-4">
                  <h4 className="font-bold mb-3">
                    {currentTurn === 'player' 
                      ? "Your turn! Choose a move:" 
                      : "Opponent's turn..."}
                  </h4>
                  
                  <div className="grid grid-cols-2 gap-3">
                    {availableMoves.map((move, index) => {
                      // Skip moves without power (status moves) for simplicity
                      if (!move.power) return null;
                      
                      return (
                        <button
                          key={move.name || index}
                          onClick={() => useMove(move)}
                          disabled={currentTurn !== 'player'}
                          className={`p-3 rounded-lg border-2 text-left transition-colors ${
                            currentTurn === 'player'
                              ? 'hover:bg-pink-50 border-pink-200'
                              : 'opacity-70 cursor-not-allowed border-gray-200'
                          }`}
                          style={{ 
                            backgroundColor: currentTurn === 'player' ? getTypeColorLight(move.type.name) : 'white' 
                          }}
                        >
                          <div className="font-medium capitalize">{move.name.replace('-', ' ')}</div>
                          <div className="flex justify-between text-xs mt-1">
                            <span className="capitalize px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: getTypeColor(move.type.name) }}>
                              {move.type.name}
                            </span>
                            <span>Power: {move.power || '-'}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Battle Results */}
      {battleState === 'result' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="battle-result text-center py-8"
        >
          <h2 className="text-3xl font-bold mb-6">{winnerMessage}</h2>
          
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 mb-8">
            {/* Player Pokémon */}
            <div className="player-pokemon">
              <div className={`rounded-full p-6 mb-3 ${winnerMessage.includes('won') ? 'bg-green-100' : 'bg-red-100'}`}>
                <img 
                  src={playerPokemon.sprites ? playerPokemon.sprites.front_default : playerPokemon.sprite} 
                  alt={playerPokemon.name} 
                  className={`w-32 h-32 pixelated ${winnerMessage.includes('lost') ? 'opacity-50' : ''}`}
                />
              </div>
              <h3 className="text-xl font-bold capitalize mb-1">{playerPokemon.name}</h3>
              <div className="text-sm">HP: {playerHP} / {calculateHP(playerPokemon)}</div>
            </div>
            
            {/* VS */}
            <div className="vs-badge">
              <div className={`font-bold text-xl py-2 px-6 rounded-full text-white ${
                winnerMessage.includes('won')
                  ? 'bg-gradient-to-r from-green-500 to-teal-500'
                  : 'bg-gradient-to-r from-red-500 to-orange-500'
              }`}>
                {winnerMessage.includes('won') ? 'WIN' : 'LOSE'}
              </div>
            </div>
            
            {/* Opponent Pokémon */}
            <div className="opponent-pokemon">
              <div className={`rounded-full p-6 mb-3 ${winnerMessage.includes('lost') ? 'bg-green-100' : 'bg-red-100'}`}>
                <img 
                  src={opponentPokemon.sprites.front_default} 
                  alt={opponentPokemon.name} 
                  className={`w-32 h-32 pixelated ${winnerMessage.includes('won') ? 'opacity-50' : ''}`}
                />
              </div>
              <h3 className="text-xl font-bold capitalize mb-1">{opponentPokemon.name}</h3>
              <div className="text-sm">HP: {opponentHP} / {calculateHP(opponentPokemon)}</div>
            </div>
          </div>
          
          {/* Battle Summary */}
          <div className="battle-summary bg-white rounded-xl shadow-md border-2 border-pink-200 p-6 mb-8 max-w-2xl mx-auto">
            <h3 className="font-bold text-xl mb-4 text-pink-600">Battle Summary</h3>
            <div className="grid grid-cols-2 gap-4 text-left">
              <div>
                <p className="text-gray-600 mb-1">Difficulty:</p>
                <p className="font-medium capitalize">{difficultyLevel}</p>
              </div>
              <div>
                <p className="text-gray-600 mb-1">Battle Type:</p>
                <p className="font-medium">1v1 Battle</p>
              </div>
              <div>
                <p className="text-gray-600 mb-1">Your Pokémon:</p>
                <p className="font-medium capitalize">{playerPokemon.name}</p>
              </div>
              <div>
                <p className="text-gray-600 mb-1">Opponent:</p>
                <p className="font-medium capitalize">{opponentPokemon.name}</p>
              </div>
              <div>
                <p className="text-gray-600 mb-1">Result:</p>
                <p className={`font-medium ${winnerMessage.includes('won') ? 'text-green-600' : 'text-red-600'}`}>
                  {winnerMessage.includes('won') ? 'Victory' : 'Defeat'}
                </p>
              </div>
              <div>
                <p className="text-gray-600 mb-1">Added to History:</p>
                <p className="font-medium text-green-600">✓</p>
              </div>
            </div>
          </div>
          
          <div className="buttons">
            <button
              onClick={resetBattle}
              className="btn-cute mr-4"
            >
              New Battle
            </button>
            <Link to="/history" className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors">
              View Battle History
            </Link>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Battle;