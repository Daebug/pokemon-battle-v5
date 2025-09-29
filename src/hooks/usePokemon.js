import { useState, useEffect } from 'react';

/**
 * Custom hook for fetching a single Pokemon's data
 * @param {string|number} idOrName - Pokemon ID or name
 * @returns {Object} - { pokemon, species, evolutionChain, isLoading, error }
 */
export const usePokemon = (idOrName) => {
  const [pokemon, setPokemon] = useState(null);
  const [species, setSpecies] = useState(null);
  const [evolutionChain, setEvolutionChain] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const fetchPokemonDetails = async () => {
      if (!idOrName) {
        setIsLoading(false);
        return;
      }
      
      try {
        setIsLoading(true);
        setError(null);
        
        // Fetch basic Pokemon data
        const pokemonResponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${idOrName}`);
        if (!pokemonResponse.ok) {
          throw new Error(`Failed to fetch Pokemon: ${pokemonResponse.status}`);
        }
        const pokemonData = await pokemonResponse.json();
        setPokemon(pokemonData);
        
        // Fetch species data
        const speciesResponse = await fetch(pokemonData.species.url);
        if (!speciesResponse.ok) {
          throw new Error(`Failed to fetch species: ${speciesResponse.status}`);
        }
        const speciesData = await speciesResponse.json();
        setSpecies(speciesData);
        
        // Fetch evolution chain data
        const evolutionResponse = await fetch(speciesData.evolution_chain.url);
        if (!evolutionResponse.ok) {
          throw new Error(`Failed to fetch evolution chain: ${evolutionResponse.status}`);
        }
        const evolutionData = await evolutionResponse.json();
        setEvolutionChain(evolutionData);
        
        setIsLoading(false);
      } catch (err) {
        console.error('Error fetching Pokemon details:', err);
        setError(err.message);
        setIsLoading(false);
      }
    };
    
    fetchPokemonDetails();
  }, [idOrName]);
  
  return { pokemon, species, evolutionChain, isLoading, error };
};

/**
 * Custom hook for fetching a list of Pokemon with pagination
 * @param {Object} options - { limit, offset }
 * @returns {Object} - { pokemonList, isLoading, error, totalCount, setPage, page }
 */
export const usePokemonList = (options = { limit: 20, offset: 0 }) => {
  const [pokemonList, setPokemonList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(Math.floor(options.offset / options.limit) + 1);
  
  useEffect(() => {
    const fetchPokemonList = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Calculate offset from page
        const offset = (page - 1) * options.limit;
        
        // Fetch paginated list
        const response = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${options.limit}&offset=${offset}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch Pokemon list: ${response.status}`);
        }
        const data = await response.json();
        setTotalCount(data.count);
        
        // Fetch detailed data for each Pokemon
        const detailedData = await Promise.all(
          data.results.map(async (pokemon) => {
            const detailResponse = await fetch(pokemon.url);
            if (!detailResponse.ok) {
              throw new Error(`Failed to fetch Pokemon details: ${detailResponse.status}`);
            }
            return await detailResponse.json();
          })
        );
        
        setPokemonList(detailedData);
        setIsLoading(false);
      } catch (err) {
        console.error('Error fetching Pokemon list:', err);
        setError(err.message);
        setIsLoading(false);
      }
    };
    
    fetchPokemonList();
  }, [page, options.limit]);
  
  return { 
    pokemonList, 
    isLoading, 
    error, 
    totalCount, 
    totalPages: Math.ceil(totalCount / options.limit),
    setPage,
    page
  };
};

/**
 * Custom hook for searching Pokemon by name
 * @param {string} searchTerm - The search term
 * @returns {Object} - { searchResults, isSearching, error }
 */
export const useSearchPokemon = (searchTerm, options = { limit: 5 }) => {
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const searchPokemon = async () => {
      if (!searchTerm || searchTerm.length < 2) {
        setSearchResults([]);
        setIsSearching(false);
        return;
      }
      
      try {
        setIsSearching(true);
        setError(null);
        
        // Fetch all Pokemon names (limited to Gen 1)
        const response = await fetch('https://pokeapi.co/api/v2/pokemon?limit=151');
        if (!response.ok) {
          throw new Error(`Failed to fetch Pokemon list: ${response.status}`);
        }
        const data = await response.json();
        
        // Filter results based on search term
        const filteredResults = data.results.filter(pokemon => 
          pokemon.name.includes(searchTerm.toLowerCase())
        );
        
        // Fetch detailed data for each filtered Pokemon
        const detailedResults = await Promise.all(
          filteredResults.slice(0, options.limit).map(async (pokemon) => {
            const detailResponse = await fetch(pokemon.url);
            if (!detailResponse.ok) {
              throw new Error(`Failed to fetch Pokemon details: ${detailResponse.status}`);
            }
            return await detailResponse.json();
          })
        );
        
        setSearchResults(detailedResults);
        setIsSearching(false);
      } catch (err) {
        console.error('Error searching for Pokemon:', err);
        setError(err.message);
        setIsSearching(false);
      }
    };
    
    // Debounce search to avoid excessive API calls
    const debounceTimeout = setTimeout(searchPokemon, 500);
    
    return () => clearTimeout(debounceTimeout);
  }, [searchTerm, options.limit]);
  
  return { searchResults, isSearching, error };
};

export default {
  usePokemon,
  usePokemonList,
  useSearchPokemon
};