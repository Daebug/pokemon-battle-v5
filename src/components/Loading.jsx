import { motion } from 'framer-motion';

/**
 * Loading component with customizable size and message
 * @param {Object} props - Component props
 * @param {string} props.message - Optional loading message
 * @param {string} props.size - Size of the loader ('small', 'medium', 'large')
 * @param {string} props.className - Additional CSS classes
 */
const Loading = ({ message = 'Loading...', size = 'medium', className = '' }) => {
  // Determine size
  let dimensions = '60px';
  let fontSize = 'text-sm';
  
  switch (size) {
    case 'small':
      dimensions = '30px';
      fontSize = 'text-xs';
      break;
    case 'large':
      dimensions = '80px';
      fontSize = 'text-base';
      break;
    default: // medium
      dimensions = '60px';
      fontSize = 'text-sm';
  }
  
  return (
    <div className={`loading-container flex flex-col items-center justify-center ${className}`}>
      <div className="pokeball-loading relative" style={{ width: dimensions, height: dimensions }}>
        {/* Add rotating animation */}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'linear-gradient(to bottom, #ff0000 0%, #ff0000 50%, #ffffff 50%, #ffffff 100%)',
            border: '3px solid #333'
          }}
          animate={{ rotate: 360 }}
          transition={{ 
            duration: 2, 
            repeat: Infinity, 
            ease: "linear"
          }}
        >
          {/* Center button */}
          <div 
            className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              width: `${parseInt(dimensions) / 4}px`,
              height: `${parseInt(dimensions) / 4}px`,
              backgroundColor: 'white',
              border: '3px solid #333',
              zIndex: 2
            }}
          ></div>
          
          {/* Horizontal line */}
          <div 
            className="absolute top-1/2 left-0 right-0 transform -translate-y-1/2"
            style={{
              height: '3px',
              backgroundColor: '#333',
              zIndex: 1
            }}
          ></div>
        </motion.div>
      </div>
      
      {message && (
        <motion.p 
          className={`mt-3 text-gray-600 ${fontSize}`}
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ 
            duration: 1.5, 
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          {message}
        </motion.p>
      )}
    </div>
  );
};

/**
 * Full page loading spinner with backdrop
 */
export const FullPageLoading = ({ message = 'Loading...' }) => {
  return (
    <div className="fixed inset-0 bg-white/80 z-50 flex items-center justify-center">
      <Loading message={message} size="large" />
    </div>
  );
};

/**
 * Section loading spinner for content areas
 */
export const SectionLoading = ({ message = 'Loading...', height = '200px' }) => {
  return (
    <div className="w-full flex items-center justify-center" style={{ height }}>
      <Loading message={message} size="medium" />
    </div>
  );
};

/**
 * Inline small loading spinner
 */
export const InlineLoading = ({ message = '', className = '' }) => {
  return (
    <div className={`inline-flex items-center ${className}`}>
      <Loading message={message} size="small" />
    </div>
  );
};

export default Loading;