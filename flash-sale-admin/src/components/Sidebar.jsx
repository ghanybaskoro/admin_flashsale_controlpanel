import React from 'react';

export default function Sidebar({ activeMenu, setActiveMenu }) {
  const menus = ['Dashboard', 'Products', 'Flash Sales', 'Orders', 'Users'];

  return (
    <div className="w-64 bg-white border-r border-gray-200 hidden lg:block flex-shrink-0 h-screen sticky top-0">
      <div className="p-6 border-b border-gray-100 flex items-center space-x-3">
        {/* Ganti src dengan path logo Anda */}
        <img src="/logo.png" alt="Logo" className="h-8 w-auto" onError={(e) => e.target.src='[https://placehold.co/40x40/EA580C/white?text=FS](https://placehold.co/40x40/EA580C/white?text=FS)'} />
        <span className="text-xl font-bold text-gray-800">Admin Panel</span>
      </div>
      <nav className="p-4 space-y-1">
        {menus.map((menu) => (
          <div
            key={menu}
            onClick={() => setActiveMenu(menu)}
            className={`px-4 py-2 rounded-lg cursor-pointer font-medium ${
              activeMenu === menu 
                ? 'bg-orange-50 text-orange-700' 
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            {menu}
          </div>
        ))}
      </nav>
    </div>
  );
}
