
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface ContextMenuOption {
  label: string;
  icon?: React.ReactNode;
  action: () => void;
  variant?: 'default' | 'danger';
}

interface ContextMenuProps {
  x: number;
  y: number;
  options: ContextMenuOption[];
  onClose: () => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, options, onClose }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x, y });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    
    // Adjust position to stay in viewport
    if (menuRef.current) {
        const rect = menuRef.current.getBoundingClientRect();
        let newX = x;
        let newY = y;
        
        if (x + rect.width > window.innerWidth) {
            newX = window.innerWidth - rect.width - 10;
        }
        if (y + rect.height > window.innerHeight) {
            newY = window.innerHeight - rect.height - 10;
        }
        setPosition({ x: newX, y: newY });
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('scroll', onClose, true); // Close on scroll
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('scroll', onClose, true);
    };
  }, [x, y, onClose]);

  return createPortal(
    <div 
      ref={menuRef}
      style={{ top: position.y, left: position.x }}
      className="fixed z-[100] bg-nexus-800 border border-nexus-700 shadow-2xl rounded-lg py-1 min-w-[180px] animate-in fade-in zoom-in-95 duration-100 backdrop-blur-sm"
      onContextMenu={(e) => e.preventDefault()} // Prevent native context menu on the custom one
    >
      {options.map((opt, i) => (
        <button
          key={i}
          onClick={(e) => { 
            e.stopPropagation(); 
            opt.action(); 
            onClose(); 
          }}
          className={`w-full text-left px-4 py-2.5 text-xs font-mono flex items-center gap-3 hover:bg-nexus-700/80 transition-colors ${opt.variant === 'danger' ? 'text-nexus-alert hover:bg-red-900/20' : 'text-gray-300 hover:text-white'}`}
        >
          {opt.icon && <span className="opacity-70">{opt.icon}</span>}
          {opt.label}
        </button>
      ))}
    </div>,
    document.body
  );
};

export default ContextMenu;
