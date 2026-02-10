import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, Package, Search, Plus, Trash2, Clock, AlertCircle, FileText } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { Button, Card } from '../components/UIComponents';

export default function CreateSession({ onBack, initialData }) {
  // State Form
  const [formData, setFormData] = useState({ 
    title: '', 
    date: '', 
    startTime: '', 
    endTime: '', 
    products: [] 
  });

  // State UI
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Data dari Database
  const [dbProducts, setDbProducts] = useState([]); 

  // 1. Fetch Produk Master
  useEffect(() => {
    const fetchProducts = async () => {
      const { data, error } = await supabase.from('products').select('*');
      if (error) console.error("Gagal ambil produk:", error);
      else setDbProducts(data || []);
    };
    fetchProducts();
  }, []);

  // 2. Populate Data jika Edit Mode
  useEffect(() => {
    if (initialData) {
      const cleanStartTime = initialData.start_time ? initialData.start_time.slice(0, 19) : ''; 
      const cleanEndTime = initialData.end_time ? initialData.end_time.slice(0, 19) : '';
      
      if (cleanStartTime && cleanEndTime) {
        setFormData({
            title: initialData.title,
            date: cleanStartTime.split('T')[0],
            startTime: cleanStartTime.split('T')[1].slice(0, 5),
            endTime: cleanEndTime.split('T')[1].slice(0, 5),
            products: [] // Skip fetch detail items
        });
      }
    }
  }, [initialData]);

  // Helper Notifikasi
  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleAddProduct = (product) => {
    if (formData.products.find(p => p.id === product.id)) {
      showNotification('Produk sudah ada di list!', 'error');
      return;
    }
    const newProductRow = {
      ...product,
      discountPercent: 0,
      flashPrice: product.price,
      allocation: 1,
      error: null
    };
    setFormData(prev => ({ ...prev, products: [...prev.products, newProductRow] }));
    setShowModal(false);
    showNotification('Produk berhasil ditambahkan');
  };

  const updateProductRow = (id, field, value) => {
    setFormData(prev => ({
      ...prev,
      products: prev.products.map(p => {
        if (p.id !== id) return p;
        let updates = { [field]: value };
        let error = null;

        if (field === 'discountPercent') {
          const discount = parseFloat(value) || 0;
          updates.flashPrice = p.price - (p.price * (discount / 100));
          if (discount < 0 || discount > 99) error = "Diskon tidak valid";
        }
        if (field === 'flashPrice') {
            const fPrice = parseFloat(value) || 0;
            updates.discountPercent = ((p.price - fPrice) / p.price) * 100;
             if (fPrice > p.price) error = "Harga diskon > harga asli!";
        }
        if (field === 'allocation') {
          const alloc = parseInt(value) || 0;
          if (alloc > p.stock) error = `Stok gudang hanya ${p.stock}!`;
          if (alloc <= 0) error = "Alokasi minimal 1";
        }
        return { ...p, ...updates, error };
      })
    }));
  };

  const removeProduct = (id) => {
    setFormData(prev => ({ ...prev, products: prev.products.filter(p => p.id !== id) }));
  };

  // --- LOGIC PENYIMPANAN DENGAN STATUS DINAMIS ---
  // Menerima parameter targetStatus ('Draft' atau 'Scheduled')
  const handleSave = async (targetStatus = 'Scheduled') => {
    // A. Validasi Input Dasar
    if (!formData.title || !formData.date || !formData.startTime || !formData.endTime) {
        return alert("Mohon lengkapi Detail Jadwal");
    }
    
    // Jika simpan draft, boleh tanpa produk. Tapi jika publish, wajib ada produk.
    if (targetStatus === 'Scheduled' && formData.products.length === 0) {
        return alert("Pilih minimal 1 produk untuk Publish");
    }

    setIsSubmitting(true);

    const startIso = `${formData.date}T${formData.startTime}:00`;
    const endIso = `${formData.date}T${formData.endTime}:00`;

    // B. Validasi Waktu Logis
    if (new Date(startIso) >= new Date(endIso)) {
        setIsSubmitting(false);
        return alert("Jam Selesai harus lebih besar dari Jam Mulai");
    }

    try {
        // C. VALIDASI DATABASE: Cek Nama Duplikat
        const { data: dupName, error: dupError } = await supabase
            .from('flash_sale_sessions')
            .select('id')
            .ilike('title', formData.title.trim()) 
            .neq('id', initialData?.id || -1) 
            .maybeSingle();

        if (dupError) throw dupError;
        if (dupName) {
            throw new Error(`Nama Sesi "${formData.title}" sudah digunakan. Harap ganti nama lain.`);
        }

        // D. VALIDASI DATABASE: Cek Waktu Bentrok (Hanya jika Publish/Scheduled)
        if (targetStatus === 'Scheduled') {
            const { data: overlap, error: overlapError } = await supabase
                .from('flash_sale_sessions')
                .select('title')
                .lt('start_time', endIso)
                .gt('end_time', startIso)
                .neq('id', initialData?.id || -1)
                // Abaikan sesi Draft saat cek bentrok (opsional, tergantung aturan bisnis)
                .neq('status', 'Draft') 
                .limit(1); 

            if (overlapError) throw overlapError;
            if (overlap && overlap.length > 0) {
                throw new Error(`Waktu bentrok dengan sesi: "${overlap[0].title}"`);
            }
        }

        // E. Simpan / Update Sesi
        let sessionId = initialData?.id;

        if (sessionId) {
            // MODE EDIT
            const { error: updateError } = await supabase
                .from('flash_sale_sessions')
                .update({ 
                    title: formData.title, 
                    start_time: startIso, 
                    end_time: endIso,
                    status: targetStatus // Update status sesuai tombol yang diklik
                })
                .eq('id', sessionId);
            
            if (updateError) throw updateError;
            // Hapus item lama
            await supabase.from('flash_sale_items').delete().eq('session_id', sessionId);

        } else {
            // MODE CREATE
            const { data: sessionData, error: sessionError } = await supabase
                .from('flash_sale_sessions')
                .insert([{ 
                    title: formData.title, 
                    start_time: startIso, 
                    end_time: endIso, 
                    status: targetStatus // Simpan status sesuai tombol yang diklik
                }])
                .select();
            
            if (sessionError) throw sessionError;
            sessionId = sessionData[0].id;
        }

        // F. Simpan Item Produk
        if (formData.products.length > 0) {
            const itemsToInsert = formData.products.map(p => ({
                session_id: sessionId,
                product_id: p.id,
                product_name: p.name,
                product_image: p.image_url,
                discount_percent: p.discountPercent,
                flash_price: p.flashPrice,
                allocation: p.allocation
            }));

            const { error: itemsError } = await supabase.from('flash_sale_items').insert(itemsToInsert);
            if (itemsError) throw itemsError;
        }

        const actionText = targetStatus === 'Draft' ? 'Draft Disimpan!' : 'Flash Sale Berhasil Dipublish!';
        alert(actionText);
        onBack();

    } catch (err) {
        alert("GAGAL SIMPAN: " + err.message);
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      {notification && (
          <div className={`fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 text-white ${notification.type === 'error' ? 'bg-red-500' : 'bg-green-500'}`}>
              {notification.message}
          </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
            <Button variant="secondary" onClick={onBack} icon={ArrowLeft}>Kembali</Button>
            <h1 className="text-2xl font-bold text-gray-800">
                {initialData ? 'Edit Flash Sale' : 'Buat Flash Sale Baru'}
            </h1>
        </div>
        
        {/* BUTTON GROUP */}
        <div className="flex items-center space-x-3">
            {/* Tombol Simpan Draft */}
            <Button 
                variant="secondary" 
                onClick={() => handleSave('Draft')} 
                disabled={isSubmitting}
                icon={FileText}
            >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Draft'}
            </Button>

            {/* Tombol Publish */}
            <Button 
                onClick={() => handleSave('Scheduled')} 
                icon={Save} 
                disabled={isSubmitting}
            >
                {isSubmitting ? 'Menyimpan...' : 'Publish ke Database'}
            </Button>
        </div>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center">
            <Clock size={18} className="mr-2 text-orange-500"/> Detail Jadwal
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Sesi</label>
            <input
              type="text"
              placeholder="Contoh: Flash Sale 10.10 Pagi"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
            <input
              type="date"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              value={formData.date}
              onChange={(e) => setFormData({...formData, date: e.target.value})}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Jam Mulai</label>
                <input
                  type="time"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  value={formData.startTime}
                  onChange={(e) => setFormData({...formData, startTime: e.target.value})}
                />
             </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Jam Selesai</label>
                <input
                  type="time"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
                  value={formData.endTime}
                  onChange={(e) => setFormData({...formData, endTime: e.target.value})}
                />
             </div>
          </div>
        </div>
      </Card>

      <Card className="p-6 min-h-[400px]">
        <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold flex items-center">
                <Package size={18} className="mr-2 text-orange-500"/> Produk Terpilih
                <span className="ml-2 bg-orange-100 text-orange-800 text-xs font-bold px-2 py-0.5 rounded-full">
                    {formData.products.length}
                </span>
            </h3>
            <Button onClick={() => setShowModal(true)} icon={Plus}>Tambah Produk</Button>
        </div>

        {formData.products.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg bg-gray-50">
                <Package className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">Belum ada produk</h3>
                <p className="mt-1 text-sm text-gray-500">Mulai dengan menambahkan produk.</p>
            </div>
        ) : (
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                        <tr className="bg-gray-50 text-xs uppercase text-gray-500">
                            <th className="p-3">Produk Info</th>
                            <th className="p-3">Harga Asli</th>
                            <th className="p-3 w-32">Diskon (%)</th>
                            <th className="p-3 w-40">Harga Final</th>
                            <th className="p-3 w-32">Alokasi Stok</th>
                            <th className="p-3 text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {formData.products.map((item) => (
                            <tr key={item.id} className={item.error ? "bg-red-50" : ""}>
                                <td className="p-3">
                                    <div className="flex items-center space-x-3">
                                        <div className="h-10 w-10 rounded bg-gray-200 bg-cover flex-shrink-0" 
                                             style={{backgroundImage: `url(${item.image_url || 'https://placehold.co/100?text=No+Img'})`}}>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">{item.name}</p>
                                            <p className="text-xs text-gray-500">{item.sku} • Stock: {item.stock}</p>
                                        </div>
                                    </div>
                                    {item.error && <p className="text-xs text-red-600 mt-1 flex items-center"><AlertCircle size={10} className="mr-1"/>{item.error}</p>}
                                </td>
                                <td className="p-3 text-sm text-gray-500">
                                    Rp {item.price.toLocaleString()}
                                </td>
                                <td className="p-3">
                                    <input
                                        type="number"
                                        className="w-full p-2 border border-gray-300 rounded text-center focus:ring-orange-500 focus:border-orange-500"
                                        value={item.discountPercent}
                                        onChange={(e) => updateProductRow(item.id, 'discountPercent', e.target.value)}
                                    />
                                </td>
                                <td className="p-3">
                                    <div className="relative">
                                        <span className="absolute left-3 top-2 text-gray-400 text-xs">Rp</span>
                                        <input
                                            type="number"
                                            className="w-full pl-8 p-2 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500"
                                            value={item.flashPrice}
                                            onChange={(e) => updateProductRow(item.id, 'flashPrice', e.target.value)}
                                        />
                                    </div>
                                </td>
                                <td className="p-3">
                                    <input
                                        type="number"
                                        className="w-full p-2 border border-gray-300 rounded text-center focus:ring-orange-500 focus:border-orange-500"
                                        value={item.allocation}
                                        onChange={(e) => updateProductRow(item.id, 'allocation', e.target.value)}
                                    />
                                    <p className="text-[10px] text-gray-400 mt-1 text-center">Max: {item.stock}</p>
                                </td>
                                <td className="p-3 text-center">
                                    <button onClick={() => removeProduct(item.id)} className="text-red-500 hover:text-red-700 bg-red-50 p-2 rounded-full">
                                        <Trash2 size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        )}
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-lg font-bold">Pilih Produk (Database)</h3>
                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">&times;</button>
            </div>
            
            <div className="p-4 border-b border-gray-100 bg-gray-50">
                <div className="relative">
                    <Search className="absolute left-3 top-3 text-gray-400" size={18}/>
                    <input 
                        type="text" 
                        placeholder="Cari nama produk atau SKU..." 
                        className="w-full pl-10 p-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            <div className="overflow-y-auto flex-1 p-2">
                {dbProducts
                  .filter(p => 
                    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                    p.sku.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map(product => (
                    <div key={product.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg border-b border-gray-50 last:border-0">
                        <div className="flex items-center space-x-3">
                             <div className="h-12 w-12 bg-gray-200 rounded bg-cover flex-shrink-0" 
                                  style={{backgroundImage: `url(${product.image_url || 'https://placehold.co/100'})`}}>
                             </div>
                             <div>
                                 <p className="font-medium text-gray-800">{product.name}</p>
                                 <p className="text-sm text-gray-500">{product.sku} • Stok Gudang: {product.stock}</p>
                             </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <span className="text-sm font-medium text-gray-600">Rp {product.price.toLocaleString()}</span>
                            <Button 
                                size="sm" 
                                variant="secondary" 
                                onClick={() => handleAddProduct(product)}
                                disabled={formData.products.some(p => p.id === product.id)}
                            >
                                {formData.products.some(p => p.id === product.id) ? 'Terpilih' : 'Pilih'}
                            </Button>
                        </div>
                    </div>
                ))}

                {dbProducts.length === 0 && (
                    <div className="p-10 text-center text-gray-500">
                        Belum ada data produk di Supabase. <br/>
                        Pastikan Anda sudah menjalankan SQL 'INSERT INTO products...' di Supabase SQL Editor.
                    </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}