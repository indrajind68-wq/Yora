import React from 'react';
import { Link } from 'react-router-dom';
import logo from './mycarepe.jpeg';

const BrandLogo = ({ to = '/', showText = true, textSize = 'text-xl' }) => (
  <Link to={to} className="flex items-center gap-2.5 group select-none" aria-label="MyCarepe home">
    <div
      className="group-hover:scale-105 transition-transform duration-200 flex items-center justify-center overflow-hidden flex-shrink-0"
      style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'var(--gold-pale)', border: '1px solid var(--border-gold-sm)' }}
    >
      <img src={logo} alt="MyCarepe" style={{ width: '26px', height: '26px', objectFit: 'contain' }} />
    </div>
    {showText && (
      <span
        className={`${textSize} font-extrabold`}
        style={{
          background: 'linear-gradient(135deg, #E6C65C 0%, #D4AF37 60%, #B8860B 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          fontFamily: 'Manrope, sans-serif',
          letterSpacing: '-0.02em',
        }}
      >
        MyCarepe
      </span>
    )}
  </Link>
);

export default BrandLogo;












