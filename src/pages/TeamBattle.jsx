import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Shuffle, Star, X, ChevronDown, ChevronUp, Users, Trophy, ShieldAlert } from 'lucide-react';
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
  getRandomTeamName,
  formatAttackMessage
} from '../utils/battleUtils';

const TeamBattle = ({ teams, addBattleToHistory }) => {
  // Battle states
  const [playerTeam, setPlayerTeam] = useState(null);
  const [opponentTeam, setOpponentTeam] = useState(null);
  const [battleState, setBattleState] = useState('selection'); // selection, ready, battle, result
  const [battleLog, setBattleLog] = useState([]);
  const [currentPlayerPokemon, setCurrentPlayerPokemon] = useState(null);
  const [currentOpponentPokemon, setCurrentOpponentPokemon] = useState(null);
  const [playerPokemonList, setPlayerPokemonList] = useState([]);
  const [opponentPokemonList, setOpponentPokemonList] = useState([]);
  const [playerHP, setPlayerHP] = useState(100);
  const [opponentHP, setOpponentHP] = useState(100);
  const [currentTurn, setCurrentTurn] = useState(null); // 'player', 'opponent', or 'switch'
  const [winnerMessage, setWinnerMessage] = useState('');
  const [availableMoves, setAvailableMoves] = useState([]);
  const [difficultyLevel, setDifficultyLevel] = useState('normal');
  const [showDifficultySelector, setShowDifficultySelector] = useState(false);
  const [randomOpponent, setRandomOpponent] = useState(false);
  
  // Selection states
  const [showTeamSelection, setShowTeamSelection] = useState(true);
  const [showOpponentSelection, setShowOpponentSelection] = useState(false);
  
  // Battle statistics
  const [playerRemainingPokemon, setPlayerRemainingPokemon] = useState(0);
  const [opponentRemainingPokemon, setOpponentRemainingPokemon] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  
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
        opponentTurn();
      }, 1500);
      
      // Cleanup the timer if component unmounts or dependencies change
      return () => clearTimeout(opponentTurnTimer);
    }
  }, [battleState, currentTurn]);
  
  // Select a team for player
  const selectPlayerTeam = (team) => {
    // Create a deep copy of the team to avoid modifying the original
    const teamCopy = JSON.parse(JSON.stringify(team));
    
    // Prepare each Pokémon for battle (adding battle-specific properties)
    const preparedPokemon = teamCopy.pokemon.map(pokemon => ({
      ...pokemon,
      // Convert HP to maxHP and currentHP
      maxHP: pokemon.hp * 2, // Double HP for longer battles
      currentHP: pokemon.hp * 2,
      // Flag to track if the Pokémon has fainted
      fainted: false,
      // Add any other battle-specific properties
      stats: [
        { stat: { name: 'hp' }, battle_stat: pokemon.hp },
        { stat: { name: 'attack' }, battle_stat: pokemon.attack },
        { stat: { name: 'defense' }, battle_stat: pokemon.defense },
        { stat: { name: 'special-attack' }, battle_stat: pokemon.spAttack },
        { stat: { name: 'special-defense' }, battle_stat: pokemon.spDefense },
        { stat: { name: 'speed' }, battle_stat: pokemon.speed }
      ]
    }));
    
    // Set the prepared team
    setPlayerTeam({
      ...teamCopy,
      pokemon: preparedPokemon
    });
    
    // If opponent is already selected, go to ready state, otherwise show opponent selection
    if (opponentTeam) {
      setBattleState('ready');
    } else {
      setShowTeamSelection(false);
      setShowOpponentSelection(true);
    }
  };
  
  // Handle random opponent team selection
  const selectRandomOpponent = async () => {
    try {
      // If no player team is selected, do nothing
      if (!playerTeam) return;
      
      // Create a random team 
      const randomTeamSize = Math.min(playerTeam.pokemon.length, 6); // Match player team size or max 6
      const teamName = getRandomTeamName();
      
      // Fetch random Pokémon
      const pokemonIds = new Set();
      while (pokemonIds.size < randomTeamSize) {
        pokemonIds.add(Math.floor(Math.random() * 151) + 1); // Gen 1 Pokémon
      }
      
      // Fetch details for each Pokémon
      const randomPokemon = await Promise.all(
        Array.from(pokemonIds).map(async (id) => {
          const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
          const data = await response.json();
          
          // Create a battle-ready Pokémon object
          return {
            id: data.id,
            name: data.name,
            sprite: data.sprites.front_default,
            types: data.types.map(type => type.type.name),
            level: Math.floor(Math.random() * 50) + 50, // Random level between 50-99
            hp: data.stats.find(stat => stat.stat.name === 'hp').base_stat,
            attack: data.stats.find(stat => stat.stat.name === 'attack').base_stat,
            defense: data.stats.find(stat => stat.stat.name === 'defense').base_stat,
            spAttack: data.stats.find(stat => stat.stat.name === 'special-attack').base_stat,
            spDefense: data.stats.find(stat => stat.stat.name === 'special-defense').base_stat,
            speed: data.stats.find(stat => stat.stat.name === 'speed').base_stat,
            // Get 4 random moves
            moves: data.moves
              .filter(move => 
                move.version_group_details.some(detail => 
                  detail.move_learn_method.name === "level-up"
                )
              )
              .sort(() => 0.5 - Math.random())
              .slice(0, 4)
              .map(moveData => ({ name: moveData.move.name, url: moveData.move.url }))
          };
        })
      );
      
      // Apply difficulty adjustments
      const adjustedPokemon = randomPokemon.map(pokemon => {
        let statMultiplier = 1;
        switch (difficultyLevel) {
          case 'easy': statMultiplier = 0.8; break;
          case 'normal': statMultiplier = 1; break;
          case 'hard': statMultiplier = 1.2; break;
          case 'expert': statMultiplier = 1.5; break;
          default: statMultiplier = 1;
        }
        
        // Adjust stats based on difficulty
        return {
          ...pokemon,
          maxHP: Math.floor(pokemon.hp * 2 * statMultiplier),
          currentHP: Math.floor(pokemon.hp * 2 * statMultiplier),
          hp: Math.floor(pokemon.hp * statMultiplier),
          attack: Math.floor(pokemon.attack * statMultiplier),
          defense: Math.floor(pokemon.defense * statMultiplier),
          spAttack: Math.floor(pokemon.spAttack * statMultiplier),
          spDefense: Math.floor(pokemon.spDefense * statMultiplier),
          speed: Math.floor(pokemon.speed * statMultiplier),
          fainted: false,
          stats: [
            { stat: { name: 'hp' }, battle_stat: Math.floor(pokemon.hp * statMultiplier) },
            { stat: { name: 'attack' }, battle_stat: Math.floor(pokemon.attack * statMultiplier) },
            { stat: { name: 'defense' }, battle_stat: Math.floor(pokemon.defense * statMultiplier) },
            { stat: { name: 'special-attack' }, battle_stat: Math.floor(pokemon.spAttack * statMultiplier) },
            { stat: { name: 'special-defense' }, battle_stat: Math.floor(pokemon.spDefense * statMultiplier) },
            { stat: { name: 'speed' }, battle_stat: Math.floor(pokemon.speed * statMultiplier) }
          ]
        };
      });
      
      // Create the random team
      const randomTeam = {
        id: 'random-' + Date.now(),
        name: teamName,
        pokemon: adjustedPokemon
      };
      
      // Set as opponent team
      setOpponentTeam(randomTeam);
      setRandomOpponent(true);
      setBattleState('ready');
    } catch (error) {
      console.error('Error creating random opponent team:', error);
    }
  };
  
  // Start the team battle
  const startBattle = () => {
    if (!playerTeam || !opponentTeam) return;
    
    setBattleState('battle');
    
    // Initialize battle stats
    setPlayerRemainingPokemon(playerTeam.pokemon.length);
    setOpponentRemainingPokemon(opponentTeam.pokemon.length);
    setCurrentRound(1);
    
    // Select the first Pokémon from each team
    const firstPlayerPokemon = playerTeam.pokemon[0];
    const firstOpponentPokemon = opponentTeam.pokemon[0];
    
    setCurrentPlayerPokemon(firstPlayerPokemon);
    setCurrentOpponentPokemon(firstOpponentPokemon);
    
    // Set HP bars
    setPlayerHP(firstPlayerPokemon.currentHP);
    setOpponentHP(firstOpponentPokemon.currentHP);
    
    // Set battle log
    setBattleLog([
      `Team Battle: ${playerTeam.name} vs ${opponentTeam.name}!`,
      `${playerTeam.name} sends out ${firstPlayerPokemon.name.toUpperCase()}!`,
      `${opponentTeam.name} sends out ${firstOpponentPokemon.name.toUpperCase()}!`
    ]);
    
    // Set available moves for player
    setAvailableMoves(getMoveDetails(firstPlayerPokemon.moves));
    
    // Determine who goes first based on Speed stat
    const playerSpeed = getStat(firstPlayerPokemon, 'speed');
    const opponentSpeed = getStat(firstOpponentPokemon, 'speed');
    
    if (playerSpeed >= opponentSpeed) {
      setCurrentTurn('player');
      setBattleLog(prev => [...prev, `Your ${firstPlayerPokemon.name.toUpperCase()} will move first!`]);
    } else {
      setCurrentTurn('opponent');
      setBattleLog(prev => [...prev, `The opponent's ${firstOpponentPokemon.name.toUpperCase()} will move first!`]);
      // Note: The opponent's turn will be automatically executed by the useEffect
    }
  };
  
// Function to get move details (power, type, etc.)
const getMoveDetails = (moves) => {
  // Check if moves already have the required properties
  if (moves.length > 0 && moves[0].power !== undefined) {
    return moves; // Moves already have the necessary details
  }
  
  // Process moves that don't have complete details
  return moves.map(move => {
    // If move is already an object with name property, preserve it
    const moveName = typeof move === 'string' ? move : move.name;
    
    return {
      name: moveName,
      power: move.power || Math.floor(Math.random() * 50) + 30, // Random power between 30-80
      accuracy: move.accuracy || 95,
      pp: move.pp || 15,
      type: move.type || { name: getRandomType() },
      damage_class: move.damage_class || { name: Math.random() > 0.5 ? 'physical' : 'special' }
    };
  });
};
  // Get a random Pokémon type
  const getRandomType = () => {
    const types = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];
    return types[Math.floor(Math.random() * types.length)];
  };
  
  // Reset battle
  const resetBattle = () => {
    setBattleState('selection');
    setPlayerTeam(null);
    setOpponentTeam(null);
    setCurrentPlayerPokemon(null);
    setCurrentOpponentPokemon(null);
    setPlayerPokemonList([]);
    setOpponentPokemonList([]);
    setBattleLog([]);
    setPlayerHP(100);
    setOpponentHP(100);
    setCurrentTurn(null);
    setWinnerMessage('');
    setRandomOpponent(false);
    setShowTeamSelection(true);
    setShowOpponentSelection(false);
    setPlayerRemainingPokemon(0);
    setOpponentRemainingPokemon(0);
    setCurrentRound(1);
  };
  
  // Player uses a move
  const useMove = (move) => {
    if (currentTurn !== 'player' || battleState !== 'battle') return;
    
    // Calculate damage
    const damage = calculateDamage(move, currentPlayerPokemon, currentOpponentPokemon);
    const criticalHit = Math.random() < 0.1; // 10% chance of critical hit
    const effectiveMultiplier = calculateTypeEffectiveness(move.type.name, currentOpponentPokemon.types);
    
    let finalDamage = damage;
    if (criticalHit) finalDamage = Math.floor(damage * 1.5);
    
    // Apply damage
    const newOpponentHP = Math.max(0, currentOpponentPokemon.currentHP - finalDamage);
    setOpponentHP(newOpponentHP);
    
    // Update the opponent's Pokémon HP in the team
    const updatedOpponentTeam = { ...opponentTeam };
    const opponentPokemonIndex = updatedOpponentTeam.pokemon.findIndex(p => p.id === currentOpponentPokemon.id);
    updatedOpponentTeam.pokemon[opponentPokemonIndex].currentHP = newOpponentHP;
    
    // Generate and add attack messages to battle log
    const messages = formatAttackMessage(
      currentPlayerPokemon, 
      move, 
      criticalHit, 
      effectiveMultiplier, 
      effectiveMultiplier === 0 ? 0 : finalDamage,
      true
    );
    setBattleLog(prev => [...prev, ...messages]);
    
    // Check if opponent Pokémon fainted
    if (newOpponentHP <= 0) {
      handleOpponentPokemonFainted(updatedOpponentTeam, opponentPokemonIndex);
    } else {
      // Opponent Pokémon didn't faint, switch turn
      setOpponentTeam(updatedOpponentTeam);
      setCurrentTurn('opponent');
      // Opponent's turn will be automatically triggered by the useEffect
    }
  };
  
  // Handle opponent's Pokémon fainting
  const handleOpponentPokemonFainted = (updatedTeam, faintedIndex) => {
    // Mark the Pokémon as fainted
    updatedTeam.pokemon[faintedIndex].fainted = true;
    updatedTeam.pokemon[faintedIndex].currentHP = 0;
    
    // Add to battle log
    setBattleLog(prev => [...prev, `The opponent's ${updatedTeam.pokemon[faintedIndex].name.toUpperCase()} fainted!`]);
    
    // Update remaining Pokémon count
    const newRemainingPokemon = opponentRemainingPokemon - 1;
    setOpponentRemainingPokemon(newRemainingPokemon);
    
    // Check if all opponent Pokémon have fainted
    if (newRemainingPokemon <= 0) {
      endBattle('player');
      return;
    }
    
    // Find the next available Pokémon
    const nextPokemonIndex = updatedTeam.pokemon.findIndex(p => !p.fainted);
    if (nextPokemonIndex >= 0) {
      const nextPokemon = updatedTeam.pokemon[nextPokemonIndex];
      
      // Set the new current opponent Pokémon
      setCurrentOpponentPokemon(nextPokemon);
      setOpponentHP(nextPokemon.currentHP);
      
      // Add to battle log
      setBattleLog(prev => [...prev, `The opponent sends out ${nextPokemon.name.toUpperCase()}!`]);
      
      // Update team
      setOpponentTeam(updatedTeam);
      
      // Player's turn continues
      setCurrentTurn('player');
    } else {
      // This shouldn't happen if we check properly, but just in case
      endBattle('player');
    }
  };
  
  // Opponent's turn
  const opponentTurn = () => {
    if (battleState !== 'battle' || currentTurn !== 'opponent') return;
    
    // AI selects a move (random for now)
    const availableMoves = getMoveDetails(currentOpponentPokemon.moves);
    const selectedMove = availableMoves.length > 0
      ? availableMoves[Math.floor(Math.random() * availableMoves.length)]
      : { name: 'struggle', power: 30, type: { name: 'normal' }, damage_class: { name: 'physical' } }; // Fallback
    
    // Calculate damage
    const damage = calculateDamage(selectedMove, currentOpponentPokemon, currentPlayerPokemon);
    const criticalHit = Math.random() < 0.1; // 10% chance of critical hit
    const effectiveMultiplier = calculateTypeEffectiveness(selectedMove.type.name, currentPlayerPokemon.types);
    
    let finalDamage = damage;
    if (criticalHit) finalDamage = Math.floor(damage * 1.5);
    
    // Apply damage
    const newPlayerHP = Math.max(0, currentPlayerPokemon.currentHP - finalDamage);
    setPlayerHP(newPlayerHP);
    
    // Update the player's Pokémon HP in the team
    const updatedPlayerTeam = { ...playerTeam };
    const playerPokemonIndex = updatedPlayerTeam.pokemon.findIndex(p => p.id === currentPlayerPokemon.id);
    updatedPlayerTeam.pokemon[playerPokemonIndex].currentHP = newPlayerHP;
    
    // Generate and add attack messages to battle log
    const messages = formatAttackMessage(
      currentOpponentPokemon, 
      selectedMove, 
      criticalHit, 
      effectiveMultiplier, 
      effectiveMultiplier === 0 ? 0 : finalDamage,
      false
    );
    setBattleLog(prev => [...prev, ...messages]);
    
    // Check if player Pokémon fainted
    if (newPlayerHP <= 0) {
      handlePlayerPokemonFainted(updatedPlayerTeam, playerPokemonIndex);
    } else {
      // Player Pokémon didn't faint, switch turn
      setPlayerTeam(updatedPlayerTeam);
      setCurrentTurn('player');
    }
  };
  
  // Handle player's Pokémon fainting
  const handlePlayerPokemonFainted = (updatedTeam, faintedIndex) => {
    // Mark the Pokémon as fainted
    updatedTeam.pokemon[faintedIndex].fainted = true;
    updatedTeam.pokemon[faintedIndex].currentHP = 0;
    
    // Add to battle log
    setBattleLog(prev => [...prev, `Your ${updatedTeam.pokemon[faintedIndex].name.toUpperCase()} fainted!`]);
    
    // Update remaining Pokémon count
    const newRemainingPokemon = playerRemainingPokemon - 1;
    setPlayerRemainingPokemon(newRemainingPokemon);
    
    // Check if all player Pokémon have fainted
    if (newRemainingPokemon <= 0) {
      endBattle('opponent');
      return;
    }
    
    // Show Pokémon selection for player
    setBattleLog(prev => [...prev, `Choose your next Pokémon!`]);
    
    // Store the available Pokémon for selection
    const availablePokemon = updatedTeam.pokemon.filter(p => !p.fainted);
    setPlayerPokemonList(availablePokemon);
    
    // Update team
    setPlayerTeam(updatedTeam);
    
    // Wait for player to select next Pokémon
    setCurrentTurn('switch');
  };
  
  // Player selects next Pokémon after fainting
  const selectNextPokemon = (pokemon) => {
    if (currentTurn !== 'switch') return;
    
    // Set the new current player Pokémon
    setCurrentPlayerPokemon(pokemon);
    setPlayerHP(pokemon.currentHP);
    setPlayerPokemonList([]);
    
    // Add to battle log
    setBattleLog(prev => [...prev, `You send out ${pokemon.name.toUpperCase()}!`]);
    
    // Opponent's turn
    setCurrentTurn('opponent');
    // Opponent's turn will be automatically triggered by the useEffect
  };
  
  // End battle and determine winner
  const endBattle = (winner) => {
    setBattleState('result');
    
    if (winner === 'player') {
      setWinnerMessage(`${playerTeam.name} Won!`);
      setBattleLog(prev => [...prev, `All of the opponent's Pokémon have fainted!`, `${playerTeam.name} won the battle!`]);
    } else {
      setWinnerMessage(`${opponentTeam.name} Won!`);
      setBattleLog(prev => [...prev, `All of your Pokémon have fainted!`, `${opponentTeam.name} won the battle!`]);
    }
    
    // Add battle to history
    addBattleToHistory({
      type: 'team',
      player: {
        pokemon: playerTeam.pokemon[0].name, // First Pokémon as representative
        id: playerTeam.pokemon[0].id,
        hp: playerRemainingPokemon,
        teamSize: playerTeam.pokemon.length
      },
      opponent: {
        pokemon: opponentTeam.pokemon[0].name, // First Pokémon as representative
        id: opponentTeam.pokemon[0].id,
        hp: opponentRemainingPokemon,
        teamSize: opponentTeam.pokemon.length
      },
      result: winner,
      difficulty: difficultyLevel,
      teamDetails: {
        playerTeam: {
          name: playerTeam.name,
          pokemon: playerTeam.pokemon.map(p => ({ id: p.id, name: p.name }))
        },
        opponentTeam: {
          name: opponentTeam.name,
          pokemon: opponentTeam.pokemon.map(p => ({ id: p.id, name: p.name }))
        }
      }
    });
  };

  return (
    <div className="team-battle-page pb-8">
      <h1 className="text-3xl font-bold mb-6 text-center text-pink-500">
        <Users className="inline-block mr-2" size={32} />
        Team Battle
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
              <h2 className="text-2xl font-bold mb-4 text-purple-600">Choose Your Teams</h2>
              
              {/* Player Team Selection */}
              <div className="bg-pink-50 rounded-lg p-4 mb-6">
                <button 
                  onClick={() => setShowTeamSelection(!showTeamSelection)} 
                  className="w-full flex justify-between items-center font-bold text-lg text-pink-700 mb-2"
                >
                  <span>Your Team</span>
                  {showTeamSelection ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                
                <AnimatePresence>
                  {showTeamSelection && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      {teams.length === 0 ? (
                        <div className="text-center py-4">
                          <p className="text-gray-500 mb-3">You don't have any teams yet.</p>
                          <Link to="/teams" className="btn-cute">Create a Team</Link>
                        </div>
                      ) : (
                        <div>
                          <p className="text-sm text-gray-600 mb-3">
                            Select one of your teams to battle with:
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {teams.map(team => (
                              <button
                                key={team.id}
                                onClick={() => selectPlayerTeam(team)}
                                className={`team-card bg-white p-4 rounded-lg border-2 hover:bg-pink-50 transition-colors ${
                                  playerTeam && playerTeam.id === team.id
                                    ? 'border-pink-500'
                                    : 'border-pink-200'
                                }`}
                              >
                                <h3 className="font-bold text-lg mb-2">{team.name}</h3>
                                <div className="flex flex-wrap gap-1 mb-2">
                                  {team.pokemon.map(pokemon => (
                                    <div key={pokemon.id} className="pokemon-icon relative">
                                      <img 
                                        src={pokemon.sprite} 
                                        alt={pokemon.name}
                                        className="w-10 h-10 pixelated"
                                        title={pokemon.name}
                                      />
                                      <div className="absolute bottom-0 right-0 bg-pink-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                                        {pokemon.level}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {team.pokemon.length} Pokémon
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Selected Team Preview */}
                      {playerTeam && (
                        <div className="mt-4 bg-white p-3 rounded-lg border-2 border-pink-300">
                          <h4 className="font-medium mb-2 text-pink-700">{playerTeam.name}</h4>
                          <div className="flex flex-wrap gap-2">
                            {playerTeam.pokemon.map(pokemon => (
                              <div key={pokemon.id} className="flex flex-col items-center">
                                <img 
                                  src={pokemon.sprite} 
                                  alt={pokemon.name}
                                  className="w-16 h-16 pixelated"
                                />
                                <div className="text-xs capitalize mt-1">{pokemon.name}</div>
                                <div className="text-xs">Lv. {pokemon.level}</div>
                              </div>
                            ))}
                          </div>
                          <button 
                            onClick={() => setPlayerTeam(null)}
                            className="mt-2 text-xs text-pink-600 hover:text-pink-800"
                          >
                            Change Team
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              {/* Opponent Selection */}
              <div className="bg-purple-50 rounded-lg p-4 mb-6">
                <button 
                  onClick={() => setShowOpponentSelection(!showOpponentSelection)} 
                  className="w-full flex justify-between items-center font-bold text-lg text-purple-700 mb-2"
                >
                  <span>Opponent Team</span>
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
                      
                      <p className="text-sm text-gray-600 mb-3">
                        Create a random opponent team:
                      </p>
                      <button
                        onClick={selectRandomOpponent}
                        className={`w-full p-4 rounded-lg border-2 flex items-center justify-center transition-colors ${
                          randomOpponent
                            ? 'bg-purple-100 border-purple-400'
                            : 'bg-white border-purple-200 hover:bg-purple-50'
                        }`}
                        disabled={!playerTeam}
                      >
                        <Shuffle size={18} className="mr-2" />
                        Random Opponent Team
                      </button>
                      
                      {!playerTeam && (
                        <div className="text-center mt-3 text-sm text-purple-600">
                          Please select your team first
                        </div>
                      )}
                      
                      {/* Selected Opponent Preview */}
                      {opponentTeam && (
                        <div className="mt-4 bg-white p-3 rounded-lg border-2 border-purple-300">
                          <div className="flex justify-between items-start">
                            <h4 className="font-medium mb-2 text-purple-700">{opponentTeam.name}</h4>
                            <div className="text-xs text-purple-600">
                              Difficulty: <span className="font-medium capitalize">{difficultyLevel}</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {opponentTeam.pokemon.map(pokemon => (
                              <div key={pokemon.id} className="flex flex-col items-center">
                                <img 
                                  src={pokemon.sprite} 
                                  alt={pokemon.name}
                                  className="w-16 h-16 pixelated"
                                />
                                <div className="text-xs capitalize mt-1">{pokemon.name}</div>
                                <div className="text-xs">Lv. {pokemon.level}</div>
                              </div>
                            ))}
                          </div>
                          <button 
                            onClick={() => {
                              setOpponentTeam(null);
                              setRandomOpponent(false);
                            }}
                            className="mt-2 text-xs text-purple-600 hover:text-purple-800"
                          >
                            Change Team
                          </button>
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
                  disabled={!playerTeam || !opponentTeam}
                  className={`btn-cute text-lg px-8 py-3 ${
                    !playerTeam || !opponentTeam
                      ? 'opacity-50 cursor-not-allowed'
                      : 'animate-pulse'
                  }`}
                >
                  <Trophy className="inline-block mr-2" size={20} />
                  Start Team Battle!
                </button>
              </div>
            </div>
          </motion.div>
          
          {/* No Teams Message */}
          {teams.length === 0 && (
            <div className="text-center py-8 bg-white rounded-xl shadow-md border-2 border-pink-200">
              <h3 className="text-xl font-bold mb-2 text-gray-700">Create Your Team First</h3>
              <p className="text-gray-500 mb-4">You need to create at least one team to start a team battle.</p>
              <Link to="/teams" className="btn-cute">
                Create a Team
              </Link>
            </div>
          )}
        </div>
      )}
      
      {/* Battle Ready State */}
      {battleState === 'ready' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="battle-ready text-center py-8"
        >
          <h2 className="text-2xl font-bold mb-6">Teams Ready for Battle!</h2>
          
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 mb-8">
            {/* Player Team */}
            <div className="player-team">
              <h3 className="text-xl font-bold mb-3 text-pink-600">{playerTeam.name}</h3>
              <div className="bg-pink-50 p-4 rounded-xl">
                <div className="flex flex-wrap justify-center gap-2 mb-3">
                  {playerTeam.pokemon.map(pokemon => (
                    <div key={pokemon.id} className="pokemon-icon text-center">
                      <img 
                        src={pokemon.sprite} 
                        alt={pokemon.name}
                        className="w-16 h-16 pixelated"
                      />
                      <div className="text-xs capitalize mt-1">{pokemon.name}</div>
                      <div className="text-xs">Lv. {pokemon.level}</div>
                    </div>
                  ))}
                </div>
                <div className="text-sm text-gray-600">
                  {playerTeam.pokemon.length} Pokémon
                </div>
              </div>
            </div>
            
            {/* VS */}
            <div className="vs-badge">
              <div className="bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold text-xl py-2 px-6 rounded-full">
                VS
              </div>
            </div>
            
            {/* Opponent Team */}
            <div className="opponent-team">
              <h3 className="text-xl font-bold mb-3 text-purple-600">{opponentTeam.name}</h3>
              <div className="bg-purple-50 p-4 rounded-xl">
                <div className="flex flex-wrap justify-center gap-2 mb-3">
                  {opponentTeam.pokemon.map(pokemon => (
                    <div key={pokemon.id} className="pokemon-icon text-center">
                      <img 
                        src={pokemon.sprite} 
                        alt={pokemon.name}
                        className="w-16 h-16 pixelated"
                      />
                      <div className="text-xs capitalize mt-1">{pokemon.name}</div>
                      <div className="text-xs">Lv. {pokemon.level}</div>
                    </div>
                  ))}
                </div>
                <div className="text-sm text-gray-600">
                  {opponentTeam.pokemon.length} Pokémon • Difficulty: {difficultyLevel}
                </div>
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
              <Trophy className="inline-block mr-2" size={20} />
              Start Team Battle!
            </button>
            <button
              onClick={resetBattle}
              className="ml-4 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Change Teams
            </button>
          </motion.div>
        </motion.div>
      )}
      
      {/* Battle Arena */}
      {battleState === 'battle' && (
        <div className="battle-arena">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Battle Log and Team Info */}
            <div className="md:order-1 md:col-span-1">
              {/* Team Stats */}
              <div className="team-stats bg-white rounded-xl shadow-md border-2 border-pink-200 mb-4 p-4">
                <div className="flex justify-between mb-2">
                  <div className="text-sm font-medium">{playerTeam.name}</div>
                  <div className="text-sm font-medium">{opponentTeam.name}</div>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex">
                    {playerTeam.pokemon.map((pokemon, index) => (
                      <div 
                        key={index} 
                        className={`w-8 h-8 -ml-1 first:ml-0 rounded-full ${
                          pokemon.fainted ? 'opacity-30 grayscale' : ''
                        }`}
                      >
                        <img 
                          src={pokemon.sprite} 
                          alt={pokemon.name}
                          className="pixelated"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="text-sm font-bold">VS</div>
                  <div className="flex">
                    {opponentTeam.pokemon.map((pokemon, index) => (
                      <div 
                        key={index} 
                        className={`w-8 h-8 -ml-1 first:ml-0 rounded-full ${
                          pokemon.fainted ? 'opacity-30 grayscale' : ''
                        }`}
                      >
                        <img 
                          src={pokemon.sprite} 
                          alt={pokemon.name}
                          className="pixelated"
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="text-center text-xs mt-2">
                  <span className={`font-medium ${battleState === 'battle' ? 'text-pink-600' : ''}`}>
                    Round {currentRound}
                  </span>
                </div>
              </div>
              
              {/* Battle Log */}
              <div className="bg-white rounded-xl shadow-md border-2 border-pink-200 overflow-hidden">
                <div className="bg-gradient-to-r from-pink-500 to-purple-500 py-2 px-4">
                  <h3 className="text-white font-bold">Battle Log</h3>
                </div>
                <div 
                  className="battle-log p-4 h-96 overflow-y-auto"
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
                      src={currentOpponentPokemon.sprite} 
                      alt={currentOpponentPokemon.name} 
                      className="w-24 h-24 pixelated"
                    />
                    <div className="ml-3">
                      <h3 className="font-bold capitalize">{currentOpponentPokemon.name}</h3>
                      <div className="text-xs">Lv. {currentOpponentPokemon.level}</div>
                      <div className="health-bar-container w-40 h-4 bg-gray-200 rounded-full overflow-hidden mt-1">
                        <div 
                          className="health-bar h-full transition-all duration-500"
                          style={{ 
                            width: `${(opponentHP / currentOpponentPokemon.maxHP) * 100}%`,
                            backgroundColor: getHealthColor(opponentHP / currentOpponentPokemon.maxHP)
                          }}
                        ></div>
                      </div>
                      <div className="text-xs mt-1">
                        HP: {opponentHP} / {currentOpponentPokemon.maxHP}
                      </div>
                    </div>
                  </div>
                  
                  {/* Player Info */}
                  <div className="player-info flex items-center">
                    <div className="mr-3 text-right">
                      <h3 className="font-bold capitalize">{currentPlayerPokemon.name}</h3>
                      <div className="text-xs">Lv. {currentPlayerPokemon.level}</div>
                      <div className="health-bar-container w-40 h-4 bg-gray-200 rounded-full overflow-hidden mt-1">
                        <div 
                          className="health-bar h-full transition-all duration-500"
                          style={{ 
                            width: `${(playerHP / currentPlayerPokemon.maxHP) * 100}%`,
                            backgroundColor: getHealthColor(playerHP / currentPlayerPokemon.maxHP)
                          }}
                        ></div>
                      </div>
                      <div className="text-xs mt-1">
                        HP: {playerHP} / {currentPlayerPokemon.maxHP}
                      </div>
                    </div>
                    <img 
                      src={currentPlayerPokemon.sprite} 
                      alt={currentPlayerPokemon.name} 
                      className="w-24 h-24 pixelated"
                    />
                  </div>
                </div>
                
                {/* Battle Controls */}
                {currentTurn === 'switch' ? (
                  <div className="bg-white rounded-lg p-4">
                    <h4 className="font-bold mb-3">
                      Your Pokémon fainted! Choose your next Pokémon:
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {playerPokemonList.map(pokemon => (
                        <button
                          key={pokemon.id}
                          onClick={() => selectNextPokemon(pokemon)}
                          className="p-3 rounded-lg border-2 border-pink-200 hover:bg-pink-50 transition-colors"
                        >
                          <div className="flex items-center">
                            <img 
                              src={pokemon.sprite} 
                              alt={pokemon.name} 
                              className="w-12 h-12 pixelated"
                            />
                            <div className="ml-2">
                              <div className="font-medium capitalize">{pokemon.name}</div>
                              <div className="text-xs">Lv. {pokemon.level}</div>
                              <div className="text-xs">HP: {pokemon.currentHP} / {pokemon.maxHP}</div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="battle-controls bg-white rounded-lg p-4">
                    <h4 className="font-bold mb-3">
                      {currentTurn === 'player' 
                        ? "Your turn! Choose a move:" 
                        : "Opponent's turn..."}
                    </h4>
                    
                    <div className="grid grid-cols-2 gap-3">
                      {availableMoves.map((move, index) => (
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
                      ))}
                    </div>
                  </div>
                )}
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
            {/* Player Team */}
            <div className="player-team">
              <h3 className="text-xl font-bold mb-3">{playerTeam.name}</h3>
              <div className={`bg-white p-4 rounded-xl border-4 ${winnerMessage.includes(playerTeam.name) ? 'border-green-300' : 'border-red-300'}`}>
                <div className="flex flex-wrap justify-center gap-2 mb-3">
                  {playerTeam.pokemon.map(pokemon => (
                    <div 
                      key={pokemon.id} 
                      className={`pokemon-icon text-center ${pokemon.fainted ? 'opacity-30 grayscale' : ''}`}
                    >
                      <img 
                        src={pokemon.sprite} 
                        alt={pokemon.name}
                        className="w-16 h-16 pixelated"
                      />
                      <div className="text-xs capitalize mt-1">{pokemon.name}</div>
                      <div className="text-xs">
                        HP: {pokemon.currentHP} / {pokemon.maxHP}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-sm font-medium">
                  Remaining: {playerRemainingPokemon} / {playerTeam.pokemon.length}
                </div>
              </div>
            </div>
            
            {/* VS Result */}
            <div className="vs-badge">
              <div className={`font-bold text-xl py-2 px-6 rounded-full text-white ${
                winnerMessage.includes(playerTeam.name)
                  ? 'bg-gradient-to-r from-green-500 to-teal-500'
                  : 'bg-gradient-to-r from-red-500 to-orange-500'
              }`}>
                {winnerMessage.includes(playerTeam.name) ? 'WIN' : 'LOSE'}
              </div>
            </div>
            
            {/* Opponent Team */}
            <div className="opponent-team">
              <h3 className="text-xl font-bold mb-3">{opponentTeam.name}</h3>
              <div className={`bg-white p-4 rounded-xl border-4 ${winnerMessage.includes(opponentTeam.name) ? 'border-green-300' : 'border-red-300'}`}>
                <div className="flex flex-wrap justify-center gap-2 mb-3">
                  {opponentTeam.pokemon.map(pokemon => (
                    <div 
                      key={pokemon.id} 
                      className={`pokemon-icon text-center ${pokemon.fainted ? 'opacity-30 grayscale' : ''}`}
                    >
                      <img 
                        src={pokemon.sprite} 
                        alt={pokemon.name}
                        className="w-16 h-16 pixelated"
                      />
                      <div className="text-xs capitalize mt-1">{pokemon.name}</div>
                      <div className="text-xs">
                        HP: {pokemon.currentHP} / {pokemon.maxHP}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-sm font-medium">
                  Remaining: {opponentRemainingPokemon} / {opponentTeam.pokemon.length}
                </div>
              </div>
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
                <p className="font-medium">Team Battle</p>
              </div>
              <div>
                <p className="text-gray-600 mb-1">Your Team:</p>
                <p className="font-medium">{playerTeam.name} ({playerTeam.pokemon.length} Pokémon)</p>
              </div>
              <div>
                <p className="text-gray-600 mb-1">Opponent Team:</p>
                <p className="font-medium">{opponentTeam.name} ({opponentTeam.pokemon.length} Pokémon)</p>
              </div>
              <div>
                <p className="text-gray-600 mb-1">Result:</p>
                <p className={`font-medium ${winnerMessage.includes(playerTeam.name) ? 'text-green-600' : 'text-red-600'}`}>
                  {winnerMessage}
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

export default TeamBattle;