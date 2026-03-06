
import React, { useState } from 'react';

interface EmergencyButtonProps {
  onTrigger: () => void;
}

const EmergencyButton: React.FC<EmergencyButtonProps> = ({ onTrigger }) => {
  const [isPressing, setIsPressing] = useState(false);

  return (
    <div className="relative">
      {/* Background Glow */}
      <div className="absolute inset-0 bg-red-600 blur-3xl opacity-20 rounded-full animate-pulse"></div>
      
      <button
        onMouseDown={() => setIsPressing(true)}
        onMouseUp={() => setIsPressing(false)}
        onTouchStart={() => setIsPressing(true)}
        onTouchEnd={() => setIsPressing(false)}
        onClick={onTrigger}
        className={`
          relative h-48 w-48 rounded-full flex flex-col items-center justify-center 
          transition-all duration-300 transform
          ${isPressing ? 'scale-90 shadow-none' : 'scale-100 shadow-[0_0_50px_rgba(220,38,38,0.3)]'}
          bg-gradient-to-br from-red-500 to-red-800
          border-8 border-red-900/50 active:border-red-600
          emergency-btn-pulse
        `}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-white mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <span className="text-white font-black text-xl tracking-tighter uppercase italic">PANIC</span>
      </button>
      
      <p className="text-center mt-6 text-zinc-500 text-sm font-medium animate-bounce">
        Tap to Alert Emergency Contacts
      </p>
    </div>
  );
};

export default EmergencyButton;
