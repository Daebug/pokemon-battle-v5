import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Heart, Swords, Users, Database } from 'lucide-react';
import { motion } from 'framer-motion';

const HomePage = () => {
  const [featuredPokemon, setFeaturedPokemon] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchFeaturedPokemon = async () => {
      try {
        // Get a random Pokémon ID (between 1 and 151 for Gen 1)
        const randomId = Math.floor(Math.random() * 151) + 1;
        
        const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${randomId}`);
        const data = await response.json();
        
        setFeaturedPokemon(data);
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching featured Pokémon:', error);
        setIsLoading(false);
      }
    };
    
    fetchFeaturedPokemon();
  }, []);
  
  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: 0.3,
        staggerChildren: 0.2
      }
    }
  };
  
  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
  };

  return (
    <div className="home-page">
      {/* Hero Section */}
      <motion.section 
        className="hero mb-12 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className="text-4xl md:text-5xl font-bold mb-4 text-pink-500">
          Welcome to Poké Battles!
        </h1>
        <p className="text-xl mb-8 max-w-2xl mx-auto">
          Explore the world of Pokémon, build your dream team, and battle against AI opponents in this pixelated adventure!
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/pokedex" className="btn-cute text-lg px-6 py-3 flex items-center">
            <Database className="mr-2" size={20} />
            Explore Pokédex
          </Link>
          <Link to="/battle" className="btn-cute text-lg px-6 py-3 flex items-center bg-purple-500 hover:bg-purple-600">
            <Swords className="mr-2" size={20} />
            Start Battle
          </Link>
        </div>
      </motion.section>
      
      {/* Featured Pokémon Section */}
      <section className="featured-pokemon mb-12">
        <div className="max-w-md mx-auto bg-white rounded-lg overflow-hidden shadow-lg border-2 border-pink-300">
          <h2 className="text-2xl font-bold text-center py-3 bg-gradient-to-r from-pink-400 to-purple-500 text-white">
            <Sparkles className="inline mr-2" size={20} />
            Featured Pokémon
          </h2>
          
          {isLoading ? (
            <div className="loading-container p-8">
              <div className="pokeball-loading"></div>
            </div>
          ) : featuredPokemon && (
            <motion.div 
              className="p-6 text-center"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
            >
              <img 
                src={featuredPokemon.sprites.other["official-artwork"].front_default || featuredPokemon.sprites.front_default} 
                alt={featuredPokemon.name}
                className="w-48 h-48 mx-auto pixelated"
              />
              <h3 className="text-2xl font-bold mt-4 capitalize">{featuredPokemon.name}</h3>
              <div className="flex justify-center gap-2 mt-2">
                {featuredPokemon.types.map(typeInfo => (
                  <span 
                    key={typeInfo.type.name}
                    className={`px-3 py-1 rounded-full text-white text-sm font-semibold bg-${typeInfo.type.name}`}
                    style={{backgroundColor: getTypeColor(typeInfo.type.name)}}
                  >
                    {typeInfo.type.name}
                  </span>
                ))}
              </div>
              <Link to={`/pokemon/${featuredPokemon.id}`} className="btn-cute mt-4 inline-block">
                View Details
              </Link>
            </motion.div>
          )}
        </div>
      </section>
      
      {/* Features Section */}
      <motion.section 
        className="features mb-12"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <h2 className="text-3xl font-bold text-center mb-8 text-pink-500">Game Features</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Feature 1 */}
          <motion.div 
            className="feature-card bg-white p-6 rounded-lg shadow-md border-2 border-pink-200 text-center"
            variants={itemVariants}
          >
            <Database className="mx-auto text-pink-500 mb-4" size={40} />
            <h3 className="text-xl font-bold mb-2">Complete Pokédex</h3>
            <p>Browse all Pokémon with detailed information, stats, and evolutions.</p>
          </motion.div>
          
          {/* Feature 2 */}
          <motion.div 
            className="feature-card bg-white p-6 rounded-lg shadow-md border-2 border-pink-200 text-center"
            variants={itemVariants}
          >
            <Heart className="mx-auto text-pink-500 mb-4" size={40} />
            <h3 className="text-xl font-bold mb-2">Favorites Collection</h3>
            <p>Save your favorite Pokémon for quick access and team building.</p>
          </motion.div>
          
          {/* Feature 3 */}
          <motion.div 
            className="feature-card bg-white p-6 rounded-lg shadow-md border-2 border-pink-200 text-center"
            variants={itemVariants}
          >
            <Users className="mx-auto text-pink-500 mb-4" size={40} />
            <h3 className="text-xl font-bold mb-2">Team Building</h3>
            <p>Create and customize multiple teams with up to 6 Pokémon each.</p>
          </motion.div>
          
          {/* Feature 4 */}
          <motion.div 
            className="feature-card bg-white p-6 rounded-lg shadow-md border-2 border-pink-200 text-center"
            variants={itemVariants}
          >
            <Swords className="mx-auto text-pink-500 mb-4" size={40} />
            <h3 className="text-xl font-bold mb-2">Battle System</h3>
            <p>Engage in 1v1 or team battles with AI opponents of varying difficulty.</p>
          </motion.div>
        </div>
      </motion.section>
      
      {/* Call to Action */}
      <motion.section 
        className="cta text-center py-8 px-4 bg-gradient-to-r from-pink-100 to-purple-100 rounded-2xl"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.8 }}
      >
        <h2 className="text-2xl md:text-3xl font-bold mb-4">Ready to start your Pokémon journey?</h2>
        <p className="mb-6 max-w-2xl mx-auto">Explore the Pokédex, build your dream team, and challenge yourself in exciting battles!</p>
        <Link to="/pokedex" className="btn-cute text-lg px-8 py-4 bg-purple-500 hover:bg-purple-600">
          Start Now!
        </Link>
      </motion.section>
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

export default HomePage;