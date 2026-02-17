
import React from 'react';

interface LogoProps {
  className?: string;
  style?: React.CSSProperties;
}

export const Logo: React.FC<LogoProps> = ({ className, style }) => {
  // We separate zIndex and position to apply them to the container, 
  // ensuring the logo stays layered correctly while the inner image handles sizing.
  const { zIndex, position, ...imgStyle } = style || {};
  
  const wrapperStyle: React.CSSProperties = {
    zIndex: zIndex !== undefined ? zIndex : 9999,
    position: position || 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  return (
    <div style={wrapperStyle} className={className}>
      <img 
        src="https://i.ibb.co/3mqW33Yb/1771222434677-removebg-preview.png" 
        alt="ExceClass Logo"
        className="w-full h-full object-contain" 
        style={{
          height: '180px',
          width: 'auto',
          ...imgStyle
        }}
      />
    </div>
  );
};
