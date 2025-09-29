import { Link } from 'react-router-dom';
import { Home, Search, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

const NotFound = () => {
  return (
    <div className="not-found-page py-12 text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-md mx-auto"
      >
        <div className="mb-6">
          <motion.img 
            src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/129.png"
            alt="Magikarp"
            className="w-48 h-48 mx-auto pixelated"
            initial={{ y: 0 }}
            animate={{ y: [0, -10, 0] }}
            transition={{ 
              repeat: Infinity, 
              duration: 2,
              ease: "easeInOut" 
            }}
          />
        </div>
        
        <h1 className="text-4xl font-bold mb-2 text-pink-500">404</h1>
        <h2 className="text-2xl font-bold mb-4 text-gray-700">Page Not Found</h2>
        
        <p className="text-gray-600 mb-8">
          Oops! It seems you've splashed into unknown waters. 
          The page you're looking for doesn't exist or has been moved.
        </p>
        
        <div className="flex flex-wrap justify-center gap-4">
          <Link 
            to="/" 
            className="btn-cute flex items-center"
          >
            <Home size={18} className="mr-2" />
            Go Home
          </Link>
          
          <Link 
            to="/pokedex" 
            className="btn-cute bg-purple-500 hover:bg-purple-600 flex items-center"
          >
            <Search size={18} className="mr-2" />
            Explore Pokédex
          </Link>
          
          <button 
            onClick={() => window.history.back()}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors flex items-center"
          >
            <ArrowLeft size={18} className="mr-2" />
            Go Back
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default NotFound;