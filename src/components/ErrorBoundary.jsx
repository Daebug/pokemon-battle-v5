import { Component } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Home } from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { 
      hasError: true,
      error
    };
  }

  componentDidCatch(error, errorInfo) {
    // You can log the error to an error reporting service
    console.error('Error caught by ErrorBoundary:', error, errorInfo);
    this.setState({ errorInfo });
  }
  
  handleReset = () => {
    this.setState({ 
      hasError: false,
      error: null,
      errorInfo: null
    });
  }

  render() {
    if (this.state.hasError) {
      // Fallback UI when an error occurs
      return (
        <div className="error-boundary p-6 bg-white rounded-xl shadow-md border-2 border-pink-200 text-center">
          <img 
            src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/54.png"
            alt="Psyduck"
            className="w-32 h-32 mx-auto mb-4 pixelated"
          />
          
          <h2 className="text-2xl font-bold mb-2 text-pink-500">Oops! Something went wrong</h2>
          <p className="text-gray-600 mb-4">
            Our Psyduck is confused by this error. Don't worry, we're on it!
          </p>
          
          {this.props.showError && this.state.error && (
            <div className="bg-pink-50 p-4 rounded-lg mb-4 text-left overflow-auto max-h-40 text-sm">
              <p className="font-medium text-pink-700 mb-1">Error details:</p>
              <pre className="text-gray-700">{this.state.error.toString()}</pre>
            </div>
          )}
          
          <div className="flex flex-wrap justify-center gap-3 mt-4">
            <button 
              onClick={this.handleReset} 
              className="btn-cute flex items-center"
            >
              <RefreshCw size={16} className="mr-1" />
              Try Again
            </button>
            
            <Link 
              to="/" 
              className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors flex items-center"
            >
              <Home size={16} className="mr-1" />
              Return Home
            </Link>
          </div>
        </div>
      );
    }

    // If there's no error, render children normally
    return this.props.children;
  }
}

export default ErrorBoundary;