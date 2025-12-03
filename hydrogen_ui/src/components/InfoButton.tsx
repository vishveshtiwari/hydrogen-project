import React, { useState, useRef, useEffect } from 'react';

// Global state for managing which InfoButton is open
let globalOpenButton: string | null = null;
const listeners: Set<(openButton: string | null) => void> = new Set();

const setGlobalOpenButton = (buttonId: string | null) => {
  globalOpenButton = buttonId;
  for (const listener of listeners) {
    listener(buttonId);
  }
};

interface InfoButtonProps {
  content: string;
  title?: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  buttonId?: string;
}

const InfoButton: React.FC<InfoButtonProps> = ({ 
  content, 
  title = "Information", 
  position = 'top',
  buttonId = Math.random().toString(36).substring(2, 11) // Generate unique ID if not provided
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const getPositionClasses = () => {
    switch (position) {
      case 'top':
        return 'bottom-full left-1/2 transform -translate-x-1/2 mb-2';
      case 'bottom':
        return 'top-full left-1/2 transform -translate-x-1/2 mt-2';
      case 'left':
        return 'right-full top-1/2 transform -translate-y-1/2 mr-2';
      case 'right':
        return 'left-full top-1/2 transform -translate-y-1/2 ml-2';
      default:
        return 'bottom-full left-1/2 transform -translate-x-1/2 mb-2';
    }
  };

  const getArrowClasses = () => {
    switch (position) {
      case 'top':
        return 'top-full left-1/2 transform -translate-x-1/2 border-t-gray-800';
      case 'bottom':
        return 'bottom-full left-1/2 transform -translate-x-1/2 border-b-gray-800';
      case 'left':
        return 'left-full top-1/2 transform -translate-y-1/2 border-l-gray-800';
      case 'right':
        return 'right-full top-1/2 transform -translate-y-1/2 border-r-gray-800';
      default:
        return 'top-full left-1/2 transform -translate-x-1/2 border-t-gray-800';
    }
  };

  // Handle global state changes
  useEffect(() => {
    const handleGlobalChange = (openButton: string | null) => {
      if (openButton !== buttonId) {
        setIsVisible(false);
      }
    };

    listeners.add(handleGlobalChange);
    
    return () => {
      listeners.delete(handleGlobalChange);
    };
  }, [buttonId]);

  // Handle click outside to close tooltip
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (tooltipRef.current && !tooltipRef.current.contains(event.target as Node) && 
          buttonRef.current && !buttonRef.current.contains(event.target as Node)) {
        setIsVisible(false);
        setGlobalOpenButton(null);
      }
    };

    if (isVisible) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isVisible]);

  return (
    <div className="relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        className={`w-5 h-5 rounded-full text-white text-xs font-bold flex items-center justify-center transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
          isVisible ? 'bg-blue-600' : 'bg-blue-500 hover:bg-blue-600'
        }`}
        onClick={() => {
          if (isVisible) {
            setIsVisible(false);
            setGlobalOpenButton(null);
          } else {
            setIsVisible(true);
            setGlobalOpenButton(buttonId);
          }
        }}
        aria-label="Toggle information"
      >
        i
      </button>
      
      {isVisible && (
        <div 
          ref={tooltipRef}
          className={`absolute z-[9999] w-64 p-3 bg-gray-800 text-white text-sm rounded-lg shadow-lg ${getPositionClasses()}`}
        >
          <div className="font-semibold mb-1">{title}</div>
          <div className="text-gray-200">{content}</div>
          <div className={`absolute w-0 h-0 border-4 border-transparent ${getArrowClasses()}`}></div>
        </div>
      )}
    </div>
  );
};

export default InfoButton;
