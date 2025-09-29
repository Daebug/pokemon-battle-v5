/**
 * Pokemon Type Color Mapping
 * Used for UI display of Pokemon types
 */
export const typeColors = {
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
  
  /**
   * Pokemon Type Light Colors (for backgrounds)
   */
  export const typeColorsLight = {
    normal: '#f5f5f0',
    fire: '#fdeadd',
    water: '#ebf3fc',
    electric: '#fefbd8',
    grass: '#f0f9e6',
    ice: '#f0f9f9',
    fighting: '#f9e4e3',
    poison: '#f4e5f4',
    ground: '#fcf6e6',
    flying: '#f3effc',
    psychic: '#feebf2',
    bug: '#f4f6e2',
    rock: '#f6f3e4',
    ghost: '#eeecf3',
    dragon: '#ece9fe',
    dark: '#eceae8',
    steel: '#f4f4f8',
    fairy: '#faeef4',
  };
  
  /**
   * Get color based on Pokemon type
   * @param {string} type - The Pokemon type
   * @returns {string} The hex color code
   */
  export const getTypeColor = (type) => {
    return typeColors[type] || '#777777';
  };
  
  /**
   * Get light color based on Pokemon type (for backgrounds)
   * @param {string} type - The Pokemon type
   * @returns {string} The hex color code
   */
  export const getTypeColorLight = (type) => {
    return typeColorsLight[type] || '#f9f9f9';
  };
  
  /**
   * Get health bar color based on percentage
   * @param {number} percentage - Health percentage (0-1)
   * @returns {string} The hex color code
   */
  export const getHealthColor = (percentage) => {
    if (percentage > 0.5) return '#77dd77'; // Green
    if (percentage > 0.2) return '#fdfd96'; // Yellow
    return '#ff6961'; // Red
  };
  
  /**
   * Type effectiveness chart for battle calculations
   */
  export const typeChart = {
    normal: { weak: ['fighting'], resist: [], immune: ['ghost'] },
    fire: { weak: ['water', 'ground', 'rock'], resist: ['fire', 'grass', 'ice', 'bug', 'steel', 'fairy'], immune: [] },
    water: { weak: ['electric', 'grass'], resist: ['fire', 'water', 'ice', 'steel'], immune: [] },
    electric: { weak: ['ground'], resist: ['electric', 'flying', 'steel'], immune: [] },
    grass: { weak: ['fire', 'ice', 'poison', 'flying', 'bug'], resist: ['water', 'electric', 'grass', 'ground'], immune: [] },
    ice: { weak: ['fire', 'fighting', 'rock', 'steel'], resist: ['ice'], immune: [] },
    fighting: { weak: ['flying', 'psychic', 'fairy'], resist: ['bug', 'rock', 'dark'], immune: [] },
    poison: { weak: ['ground', 'psychic'], resist: ['grass', 'fighting', 'poison', 'bug', 'fairy'], immune: [] },
    ground: { weak: ['water', 'grass', 'ice'], resist: ['poison', 'rock'], immune: ['electric'] },
    flying: { weak: ['electric', 'ice', 'rock'], resist: ['grass', 'fighting', 'bug'], immune: ['ground'] },
    psychic: { weak: ['bug', 'ghost', 'dark'], resist: ['fighting', 'psychic'], immune: [] },
    bug: { weak: ['fire', 'flying', 'rock'], resist: ['grass', 'fighting', 'ground'], immune: [] },
    rock: { weak: ['water', 'grass', 'fighting', 'ground', 'steel'], resist: ['normal', 'fire', 'poison', 'flying'], immune: [] },
    ghost: { weak: ['ghost', 'dark'], resist: ['poison', 'bug'], immune: ['normal', 'fighting'] },
    dragon: { weak: ['ice', 'dragon', 'fairy'], resist: ['fire', 'water', 'electric', 'grass'], immune: [] },
    dark: { weak: ['fighting', 'bug', 'fairy'], resist: ['ghost', 'dark'], immune: ['psychic'] },
    steel: { weak: ['fire', 'fighting', 'ground'], resist: ['normal', 'grass', 'ice', 'flying', 'psychic', 'bug', 'rock', 'dragon', 'steel', 'fairy'], immune: ['poison'] },
    fairy: { weak: ['poison', 'steel'], resist: ['fighting', 'bug', 'dark'], immune: ['dragon'] }
  };
  
  /**
   * Calculate type effectiveness multiplier
   * @param {string} moveType - Type of the move
   * @param {Array} defenderTypes - Array of defender's types
   * @returns {number} Effectiveness multiplier (0, 0.5, 1, 2, 4)
   */
  export const calculateTypeEffectiveness = (moveType, defenderTypes) => {
    // Handle array of type objects or array of type strings
    const types = defenderTypes.map(type => 
      typeof type === 'string' ? type : type.type?.name
    );
    
    // Calculate effectiveness
    let effectiveness = 1;
    
    types.forEach(type => {
      // Skip if type isn't in our chart
      if (!typeChart[type]) return;
      
      // Check for immunity
      if (typeChart[type].immune.includes(moveType)) {
        effectiveness = 0;
      }
      // Check for resistance
      else if (typeChart[type].resist.includes(moveType)) {
        effectiveness *= 0.5;
      }
      // Check for weakness
      else if (typeChart[type].weak.includes(moveType)) {
        effectiveness *= 2;
      }
    });
    
    return effectiveness;
  };
  
  /**
   * Calculate damage for an attack
   * @param {Object} move - Move data
   * @param {Object} attacker - Attacker Pokemon data
   * @param {Object} defender - Defender Pokemon data
   * @returns {number} Damage amount
   */
  export const calculateDamage = (move, attacker, defender) => {
    if (!move.power) return 0;
    
    // Get relevant stats
    const attackStat = move.damage_class?.name === 'special' 
      ? getStat(attacker, 'special-attack') 
      : getStat(attacker, 'attack');
    
    const defenseStat = move.damage_class?.name === 'special' 
      ? getStat(defender, 'special-defense') 
      : getStat(defender, 'defense');
    
    // Calculate type effectiveness
    const typeEffectiveness = calculateTypeEffectiveness(move.type.name, defender.types);
    
    // Get STAB (Same Type Attack Bonus)
    const stab = attacker.types.some(type => {
      const typeName = typeof type === 'string' ? type : type.type?.name;
      return typeName === move.type.name;
    }) ? 1.5 : 1;
    
    // Pokemon damage formula: ((2 * Level / 5 + 2) * Power * (Attack / Defense) / 50 + 2) * STAB * Type Effectiveness
    const level = attacker.level || 50; // Use Pokemon level or default to 50
    
    let damage = ((2 * level / 5 + 2) * move.power * (attackStat / defenseStat) / 50 + 2) * stab * typeEffectiveness;
    damage = Math.floor(damage * (0.85 + Math.random() * 0.15)); // Random factor (85-100%)
    
    return Math.max(1, Math.floor(damage)); // Minimum 1 damage
  };
  
  /**
   * Get a specific stat value from a Pokemon
   * @param {Object} pokemon - Pokemon data
   * @param {string} statName - Name of the stat to retrieve
   * @returns {number} The stat value
   */
  export const getStat = (pokemon, statName) => {
    if (!pokemon || !pokemon.stats) return 50; // Default if not found
    
    const stat = pokemon.stats.find(s => s.stat.name === statName);
    return stat ? stat.battle_stat || stat.base_stat : 50; // Default to 50 if not found
  };
  
  /**
   * Calculate HP value based on base stat
   * @param {Object} pokemon - Pokemon data
   * @returns {number} Calculated HP
   */
  export const calculateHP = (pokemon) => {
    const baseHP = getStat(pokemon, 'hp');
    // Pokemon HP formula: (2 * Base + IV + (EV/4)) * Level / 100 + Level + 10
    // Simplified for this game
    return Math.floor(baseHP * 2);
  };
  
  /**
   * Format date for display
   * @param {string} dateString - ISO date string
   * @returns {string} Formatted date string
   */
  export const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  /**
   * Extract Pokemon ID from a species URL
   * @param {string} url - The species URL
   * @returns {number|null} The Pokemon ID or null if not found
   */
  export const getIdFromSpeciesUrl = (url) => {
    const matches = url.match(/\/(\d+)\//);
    return matches ? parseInt(matches[1], 10) : null;
  };
  
  /**
   * Format stat name for display
   * @param {string} statName - The API stat name
   * @returns {string} Formatted stat name
   */
  export const formatStatName = (statName) => {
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
  
  /**
   * Get a random Pokemon type
   * @returns {string} A random Pokemon type
   */
  export const getRandomType = () => {
    const types = Object.keys(typeColors);
    return types[Math.floor(Math.random() * types.length)];
  };
  
  /**
   * Generate a random team name
   * @returns {string} A randomly generated team name
   */
  export const getRandomTeamName = () => {
    const adjectives = ['Mighty', 'Fierce', 'Epic', 'Shadow', 'Mystic', 'Electrifying', 'Blazing', 'Frozen', 'Savage', 'Stellar'];
    const nouns = ['Warriors', 'Champions', 'Legends', 'Titans', 'Dragons', 'Guardians', 'Sentinels', 'Spectres', 'Phoenixes', 'Overlords'];
    
    const randomAdjective = adjectives[Math.floor(Math.random() * adjectives.length)];
    const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
    
    return `${randomAdjective} ${randomNoun}`;
  };