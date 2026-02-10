import React from 'react';

export const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false, icon: Icon, size = 'md' }) => {
  const baseStyle = "flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1";
  const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-4 py-2" };
  const variants = {
    primary: "bg-orange-600 text-white hover:bg-orange-700 focus:ring-orange-500 disabled:bg-orange-300",
    secondary: "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-gray-200",
    danger: "bg-red-50 text-red-600 hover:bg-red-100 focus:ring-red-200",
  };

  return (
    <button onClick={onClick} disabled={disabled} className={`${baseStyle} ${sizes[size]} ${variants[variant]} ${className}`}>
      {Icon && <Icon size={size === 'sm' ? 14 : 18} className="mr-2" />}
      {children}
    </button>
  );
};

export const Card = ({ children, className = '' }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 ${className}`}>
    {children}
  </div>
);

export const Badge = ({ status }) => {
  const styles = {
    Scheduled: "bg-orange-100 text-orange-700",
    Draft: "bg-gray-100 text-gray-700",
    Live: "bg-green-100 text-green-700 animate-pulse border border-green-200",
    Ended: "bg-red-100 text-red-700"
  };
  const isLive = status === 'Live';
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center w-fit gap-1 ${styles[status] || styles.Draft}`}>
      {isLive && <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-ping"/>}
      {status}
    </span>
  );
};
