/**
 * API service for interacting with JSON Server
 * With robust fallbacks to local storage
 */

// Base URL for the JSON server
const API_URL = 'http://localhost:3001';

// Local storage keys
const FAVORITES_STORAGE_KEY = 'pokeBattles_favorites';
const TEAMS_STORAGE_KEY = 'pokeBattles_teams';
const BATTLES_STORAGE_KEY = 'pokeBattles_battles';

// Connection status tracking
let isServerConnected = null; // null = not checked yet, true/false after checking

/**
 * Make a simple request to check if JSON Server is accessible
 */
const testServerConnection = async () => {
  if (isServerConnected !== null) {
    return isServerConnected; // Return cached result if we've already checked
  }
  
  try {
    console.log('Testing JSON Server connection...');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000); // 2 second timeout
    
    const response = await fetch(`${API_URL}/favorites`, {
      signal: controller.signal,
      headers: { 'Accept': 'application/json' }
    });
    
    clearTimeout(timeoutId);
    isServerConnected = response.ok;
    console.log(`JSON Server connection test: ${isServerConnected ? 'SUCCESS' : 'FAILED'}`);
    return isServerConnected;
  } catch (error) {
    console.warn('JSON Server connection test failed:', error.message);
    isServerConnected = false;
    return false;
  }
};

/**
 * Make API request with better error handling and timeout
 */
const apiRequest = async (endpoint, options = {}) => {
  // Check connection first to avoid lengthy timeouts
  const connected = await testServerConnection();
  if (!connected) {
    throw new Error('JSON Server unavailable');
  }
  
  try {
    // Add timeout to prevent hanging requests
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
    
    // Prepare request with signal
    const requestOptions = {
      ...options,
      signal: controller.signal
    };
    
    // Make the request
    console.log(`Making request to: ${API_URL}${endpoint}`, options.method || 'GET');
    const response = await fetch(`${API_URL}${endpoint}`, requestOptions);
    
    // Clear the timeout
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }
    
    // For DELETE requests, we might not get JSON back
    if (options.method === 'DELETE') {
      return { success: true };
    }
    
    return await response.json();
  } catch (error) {
    console.error(`API request failed: ${endpoint}`, error);
    throw error;
  }
};

// Local storage utility functions
const getFromLocalStorage = (key, defaultValue = []) => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
  } catch (error) {
    console.error(`Error getting data from localStorage (${key}):`, error);
    return defaultValue;
  }
};

const saveToLocalStorage = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error(`Error saving data to localStorage (${key}):`, error);
    return false;
  }
};

/**
 * Standardize the Pokemon object to include only essential data
 * This reduces storage size and prevents potential issues
 */
const standardizePokemon = (pokemon) => {
  if (!pokemon) return null;
  
  // Extract only the necessary fields
  return {
    id: pokemon.id,
    name: pokemon.name,
    sprites: {
      front_default: pokemon.sprites?.front_default || pokemon.sprite || ''
    },
    types: Array.isArray(pokemon.types) 
      ? pokemon.types.map(t => typeof t === 'string' ? { type: { name: t } } : t) 
      : []
  };
};

// Fetch favorites data
export const getFavorites = async () => {
  try {
    // Try API first - only if server is connected
    if (await testServerConnection()) {
      const response = await apiRequest('/favorites');
      // Also update local storage
      saveToLocalStorage(FAVORITES_STORAGE_KEY, response);
      return response;
    } else {
      throw new Error('JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Using local storage fallback for getFavorites:', error.message);
    // Fall back to local storage
    return getFromLocalStorage(FAVORITES_STORAGE_KEY, []);
  }
};

// Add a Pokemon to favorites
export const addFavorite = async (pokemon) => {
  // Standardize the Pokemon data to reduce size
  const standardizedPokemon = standardizePokemon(pokemon);
  
  try {
    // Try API first - only if server is connected
    if (await testServerConnection()) {
      const savedPokemon = await apiRequest('/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(standardizedPokemon),
      });
      
      // Update local storage as well
      const currentFavorites = getFromLocalStorage(FAVORITES_STORAGE_KEY, []);
      currentFavorites.push(savedPokemon);
      saveToLocalStorage(FAVORITES_STORAGE_KEY, currentFavorites);
      
      return savedPokemon;
    } else {
      throw new Error('JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Using local storage fallback for addFavorite:', error.message);
    
    // Fall back to local storage
    const currentFavorites = getFromLocalStorage(FAVORITES_STORAGE_KEY, []);
    currentFavorites.push(standardizedPokemon);
    saveToLocalStorage(FAVORITES_STORAGE_KEY, currentFavorites);
    
    return standardizedPokemon;
  }
};

// Remove a Pokemon from favorites
export const removeFavorite = async (id) => {
  console.log('Removing favorite with ID:', id, 'Type:', typeof id);
  
  // Update local storage first for immediate UI feedback
  const currentFavorites = getFromLocalStorage(FAVORITES_STORAGE_KEY, []);
  console.log('Current favorites before removal:', currentFavorites.map(f => ({ id: f.id, type: typeof f.id })));
  
  // Remove the favorite with matching ID - convert to string for consistent comparison
  const updatedFavorites = currentFavorites.filter(pokemon => String(pokemon.id) !== String(id));
  console.log('Favorites after removal:', updatedFavorites.length);
  
  // Save updated favorites to local storage
  saveToLocalStorage(FAVORITES_STORAGE_KEY, updatedFavorites);
  
  try {
    // Try API - only if server is connected
    if (await testServerConnection()) {
      await apiRequest(`/favorites/${id}`, { method: 'DELETE' });
    } else {
      console.warn('Skipping server update - JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Server-side removal failed, but local storage is updated:', error.message);
  }
  
  return { success: true };
};

// Fetch teams data
export const getTeams = async () => {
  try {
    // Try API first - only if server is connected
    if (await testServerConnection()) {
      const response = await apiRequest('/teams');
      // Also update local storage
      saveToLocalStorage(TEAMS_STORAGE_KEY, response);
      return response;
    } else {
      throw new Error('JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Using local storage fallback for getTeams:', error.message);
    // Fall back to local storage
    return getFromLocalStorage(TEAMS_STORAGE_KEY, []);
  }
};

// Add a new team
export const addTeam = async (team) => {
  // Ensure the team has required fields and a unique ID
  const teamToSave = {
    ...team,
    id: team.id || String(Date.now())
  };
  
  try {
    // Try API first - only if server is connected
    if (await testServerConnection()) {
      const savedTeam = await apiRequest('/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(teamToSave),
      });
      
      // Update local storage as well
      const currentTeams = getFromLocalStorage(TEAMS_STORAGE_KEY, []);
      currentTeams.push(savedTeam);
      saveToLocalStorage(TEAMS_STORAGE_KEY, currentTeams);
      
      return savedTeam;
    } else {
      throw new Error('JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Using local storage fallback for addTeam:', error.message);
    
    // Fall back to local storage
    const currentTeams = getFromLocalStorage(TEAMS_STORAGE_KEY, []);
    currentTeams.push(teamToSave);
    saveToLocalStorage(TEAMS_STORAGE_KEY, currentTeams);
    
    return teamToSave;
  }
};

// Update an existing team
export const updateTeam = async (id, team) => {
  console.log('Updating team with ID:', id, 'Type:', typeof id);
  
  // Update local storage first for immediate UI feedback
  const currentTeams = getFromLocalStorage(TEAMS_STORAGE_KEY, []);
  console.log('Current teams before update:', currentTeams.map(t => ({ id: t.id, type: typeof t.id })));
  
  // Update the team - convert to string for consistent comparison
  const updatedTeams = currentTeams.map(t => String(t.id) === String(id) ? team : t);
  console.log('Teams after update:', updatedTeams.length);
  
  // Save updated teams to local storage
  saveToLocalStorage(TEAMS_STORAGE_KEY, updatedTeams);
  
  try {
    // Try API - only if server is connected
    if (await testServerConnection()) {
      await apiRequest(`/teams/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(team),
      });
    } else {
      console.warn('Skipping server update - JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Server-side update failed, but local storage is updated:', error.message);
  }
  
  return team;
};

// Delete a team
export const deleteTeam = async (id) => {
  console.log('Deleting team with ID:', id, 'Type:', typeof id);
  
  // Update local storage first for immediate UI feedback
  const currentTeams = getFromLocalStorage(TEAMS_STORAGE_KEY, []);
  console.log('Current teams before deletion:', currentTeams.map(t => ({ id: t.id, type: typeof t.id })));
  
  // Remove the team with matching ID - convert to string for consistent comparison
  const updatedTeams = currentTeams.filter(team => String(team.id) !== String(id));
  console.log('Teams after deletion:', updatedTeams.length);
  
  // Save updated teams to local storage
  saveToLocalStorage(TEAMS_STORAGE_KEY, updatedTeams);
  
  try {
    // Try API - only if server is connected
    if (await testServerConnection()) {
      await apiRequest(`/teams/${id}`, { method: 'DELETE' });
    } else {
      console.warn('Skipping server update - JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Server-side deletion failed, but local storage is updated:', error.message);
  }
  
  return { success: true };
};

// Fetch battle history data
export const getBattleHistory = async () => {
  try {
    // Try API first - only if server is connected
    if (await testServerConnection()) {
      const response = await apiRequest('/battles');
      // Also update local storage
      saveToLocalStorage(BATTLES_STORAGE_KEY, response);
      return response;
    } else {
      throw new Error('JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Using local storage fallback for getBattleHistory:', error.message);
    // Fall back to local storage
    return getFromLocalStorage(BATTLES_STORAGE_KEY, []);
  }
};

// Add a battle to history
export const addBattleToHistory = async (battle) => {
  // Ensure the battle has required fields
  const battleToSave = {
    ...battle,
    id: battle.id || Date.now(),
    date: battle.date || new Date().toISOString()
  };
  
  try {
    // Try API first - only if server is connected
    if (await testServerConnection()) {
      const savedBattle = await apiRequest('/battles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(battleToSave),
      });
      
      // Update local storage as well (add to beginning of the array)
      const currentBattles = getFromLocalStorage(BATTLES_STORAGE_KEY, []);
      currentBattles.unshift(savedBattle);
      saveToLocalStorage(BATTLES_STORAGE_KEY, currentBattles);
      
      return savedBattle;
    } else {
      throw new Error('JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Using local storage fallback for addBattleToHistory:', error.message);
    
    // Fall back to local storage (add to beginning of the array)
    const currentBattles = getFromLocalStorage(BATTLES_STORAGE_KEY, []);
    currentBattles.unshift(battleToSave);
    saveToLocalStorage(BATTLES_STORAGE_KEY, currentBattles);
    
    return battleToSave;
  }
};

// Delete a battle from history
export const deleteBattleFromHistory = async (id) => {
  console.log('Deleting battle with ID:', id, 'Type:', typeof id);
  
  // Update local storage first for immediate UI feedback
  const currentBattles = getFromLocalStorage(BATTLES_STORAGE_KEY, []);
  console.log('Current battles before deletion:', currentBattles.map(b => ({ id: b.id, type: typeof b.id })));
  
  // Remove the battle with matching ID - convert to string for consistent comparison
  const updatedBattles = currentBattles.filter(battle => String(battle.id) !== String(id));
  console.log('Battles after deletion:', updatedBattles.length);
  
  // Save updated battles to local storage
  saveToLocalStorage(BATTLES_STORAGE_KEY, updatedBattles);
  
  try {
    // Try API - only if server is connected
    if (await testServerConnection()) {
      await apiRequest(`/battles/${id}`, { method: 'DELETE' });
    } else {
      console.warn('Skipping server update - JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Server-side deletion failed, but local storage is updated:', error.message);
  }
  
  return { success: true };
};

// Clear all favorites
export const clearAllFavorites = async () => {
  // Clear localStorage first for immediate UI feedback
  saveToLocalStorage(FAVORITES_STORAGE_KEY, []);
  
  try {
    // Try API - only if server is connected
    if (await testServerConnection()) {
      // Get all favorites from API
      const favorites = await apiRequest('/favorites');
      
      // Delete each favorite
      const deletePromises = favorites.map(favorite => 
        apiRequest(`/favorites/${favorite.id}`, { method: 'DELETE' })
      );
      
      await Promise.all(deletePromises);
    } else {
      console.warn('Skipping server update - JSON Server unavailable');
    }
  } catch (error) {
    console.warn('Server-side clearing failed, but local storage is cleared:', error.message);
  }
  
  return { success: true };
};

// Check JSON server connection (public method)
export const checkConnection = async () => {
  return await testServerConnection();
};

// Initialize the server connection check immediately
testServerConnection().then(connected => {
  console.log(`Initial JSON Server connection status: ${connected ? 'CONNECTED' : 'DISCONNECTED'}`);
});

export default {
  getFavorites,
  addFavorite,
  removeFavorite,
  clearAllFavorites,
  getTeams,
  addTeam,
  updateTeam,
  deleteTeam,
  getBattleHistory,
  addBattleToHistory,
  deleteBattleFromHistory,
  checkConnection
};