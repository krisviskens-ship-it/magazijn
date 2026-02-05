import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Layout } from './components/Layout.tsx';
import { ProductCard } from './components/ProductCard.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { GeminiAssistant } from './components/GeminiAssistant.tsx';
import { Product, CartItem, OrderInfo } from './types.ts';
import { INITIAL_PRODUCTS, CATEGORIES as DEFAULT_CATEGORIES } from './constants.tsx';

const App: React.FC = () => {
  const sortAlpha = (list: string[]) => [...new Set(list)].sort((a, b) => a.localeCompare(b, 'nl-BE'));

  // Database States
  const [categories, setCategories] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('icm_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Object.keys(parsed).length > 0) return parsed;
      }
      return DEFAULT_CATEGORIES;
    } catch (e) {
      return DEFAULT_CATEGORIES;
    }
  });

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('icm_catalog');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return INITIAL_PRODUCTS;
    } catch (e) {
      return INITIAL_PRODUCTS;
    }
  });

  const [stations, setStations] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('icm_stations');
      return saved ? JSON.parse(saved) : ['Antwerpen-Kade', 'Gent-Centrum', 'Zeebrugge-Terminal'];
    } catch (e) {
      return ['Antwerpen-Kade', 'Gent-Centrum', 'Zeebrugge-Terminal'];
    }
  });

  const [requesters, setRequesters] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('icm_requesters');
      return saved ? JSON.parse(saved) : ['Kris Viskens', 'Admin ICM'];
    } catch (e) {
      return ['Kris Viskens', 'Admin ICM'];
    }
  });

  const [projectNumbers, setProjectNumbers] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('icm_projects');
      return saved ? JSON.parse(saved) : ['ALGEMENE VOORRAAD', 'PRJ-2024-001'];
    } catch (e) {
      return ['ALGEMENE VOORRAAD', 'PRJ-2024-001'];
    }
  });

  const [warehouseEmail, setWarehouseEmail] = useState(() => 
    localStorage.getItem('icm_email') || 'kris.viskens@fluxys.com'
  );

  // UI States
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentView, setCurrentView] = useState<'shop' | 'admin'>('shop');
  
  const [activeCategory, setActiveCategory] = useState<string>(() => {
    const keys = Object.keys(categories);
    return keys.length > 0 ? keys[0] : 'Dichtingen';
  });
  
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [adminPass, setAdminPass] = useState('');
  const [showLogin, setShowLogin] = useState(false);
  const [toast, setToast] = useState<{msg: string, type: 'success' | 'error'} | null>(null);

  const [orderInfo, setOrderInfo] = useState<OrderInfo>({
    requesterName: '', station: '', neededByDate: '', projectNumber: '', scrapingDescription: ''
  });

  const backupInputRef = useRef<HTMLInputElement>(null);

  const showMsg = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Centrale parsing logica voor Excel
  const parseExcelData = useCallback((data: any, type: 'projects' | 'stations' | 'requesters'): string[] => {
    const workbook = XLSX.read(data, { type: 'binary' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
    
    const newItems: string[] = [];
    const headerWords = ['naam', 'station', 'project', 'collega', 'code', 'omschrijving', 'nr', 'nummer', 'afdeling', 'locatie'];

    json.forEach((row, index) => {
      if (!row || row.length === 0) return;

      if (type === 'stations') {
        const valA = row[0] ? String(row[0]).trim() : '';
        const valB = row[1] ? String(row[1]).trim() : '';
        const isAHeader = index === 0 && headerWords.some(w => valA.toLowerCase().includes(w));
        
        if (valA && valA.toLowerCase() !== 'undefined' && valA.toLowerCase() !== 'null' && !isAHeader) {
          if (valB && valB.toLowerCase() !== 'undefined' && valB.toLowerCase() !== 'null') {
            newItems.push(`${valA} - ${valB}`);
          } else {
            newItems.push(valA);
          }
        } else if (valB && valB.toLowerCase() !== 'undefined' && valB.toLowerCase() !== 'null' && index !== 0) {
          newItems.push(valB);
        }
      } else {
        const val = row[0] ? String(row[0]).trim() : '';
        const isHeader = index === 0 && headerWords.some(w => val.toLowerCase().includes(w));
        
        if (val && val.toLowerCase() !== 'undefined' && val.toLowerCase() !== 'null' && !isHeader) {
          newItems.push(val);
        }
      }
    });

    return newItems;
  }, []);

  // Automatische import bij opstarten
  useEffect(() => {
    const autoFiles = [
      { name: 'stations.xlsx', type: 'stations' as const, setter: setStations, current: stations },
      { name: 'projecten.xlsx', type: 'projects' as const, setter: setProjectNumbers, current: projectNumbers },
      { name: 'collegas.xlsx', type: 'requesters' as const, setter: setRequesters, current: requesters }
    ];

    const tryAutoImport = async () => {
      let importedCount = 0;
      for (const file of autoFiles) {
        try {
          const response = await fetch(`./${file.name}`);
          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            const binary = new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '');
            const newItems = parseExcelData(binary, file.type);
            
            if (newItems.length > 0) {
              file.setter(prev => sortAlpha([...prev, ...newItems]));
              importedCount++;
            }
          }
        } catch (err) {
          console.debug(`Auto-import overgeslagen voor ${file.name}`);
        }
      }
      if (importedCount > 0) {
        showMsg(`${importedCount} Excel bestanden automatisch gesynchroniseerd.`);
      }
    };

    tryAutoImport();
  }, [parseExcelData, showMsg]);

  // Opslaan bij wijzigingen
  useEffect(() => {
    localStorage.setItem('icm_categories', JSON.stringify(categories));
    localStorage.setItem('icm_catalog', JSON.stringify(products));
    localStorage.setItem('icm_stations', JSON.stringify(stations));
    localStorage.setItem('icm_requesters', JSON.stringify(requesters));
    localStorage.setItem('icm_projects', JSON.stringify(projectNumbers));
    localStorage.setItem('icm_email', warehouseEmail);
  }, [categories, products, stations, requesters, projectNumbers, warehouseEmail]);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPass === 'ICM2024') {
      setIsAdmin(true); setShowLogin(false); setCurrentView('admin'); setAdminPass('');
      showMsg("Welkom, beheerder!");
    } else { showMsg("Wachtwoord onjuist", "error"); }
  };

  const handleDownloadBackup = () => {
    const fullState = {
      categories,
      products,
      stations,
      requesters,
      projectNumbers,
      warehouseEmail,
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(fullState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `icm_shop_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showMsg("Back-up gedownload!");
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target?.result as string);
        if (data.categories) setCategories(data.categories);
        if (data.products) setProducts(data.products);
        if (data.stations) setStations(data.stations);
        if (data.requesters) setRequesters(data.requesters);
        if (data.projectNumbers) setProjectNumbers(data.projectNumbers);
        if (data.warehouseEmail) setWarehouseEmail(data.warehouseEmail);
        showMsg("Database succesvol hersteld!");
      } catch (err) {
        showMsg("Fout bij het inlezen van back-up bestand", "error");
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddCategory = () => {
    const name = (document.getElementById('newMainCat') as HTMLInputElement).value;
    const sub = (document.getElementById('newFirstSub') as HTMLInputElement).value;
    if (name && sub) {
      setCategories({ ...categories, [name]: [sub] });
      (document.getElementById('newMainCat') as HTMLInputElement).value = '';
      (document.getElementById('newFirstSub') as HTMLInputElement).value = '';
      showMsg(`Categorie '${name}' toegevoegd`);
    } else {
      showMsg("Vul zowel categorie als eerste subcategorie in", "error");
    }
  };

  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>, type: 'projects' | 'stations' | 'requesters') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const newItems = parseExcelData(data, type);
        
        if (newItems.length > 0) {
          if (type === 'projects') setProjectNumbers(prev => sortAlpha([...prev, ...newItems]));
          if (type === 'stations') setStations(prev => sortAlpha([...prev, ...newItems]));
          if (type === 'requesters') setRequesters(prev => sortAlpha([...prev, ...newItems]));
          showMsg(`${newItems.length} items toegevoegd via Excel!`);
        } else {
          showMsg("Geen geldige data gevonden.", "error");
        }
      } catch (err) {
        showMsg("Fout bij lezen Excel-bestand.", "error");
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = ''; 
  };

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const q = searchQuery.toLowerCase();
      const matchSearch = p.name.toLowerCase().includes(q) || (p.productCode && p.productCode.toLowerCase().includes(q));
      const matchCat = p.category === activeCategory;
      const matchSub = !activeSubcategory || p.subcategory === activeSubcategory;
      return searchQuery ? matchSearch : (matchCat && matchSub);
    });
  }, [products, searchQuery, activeCategory, activeSubcategory]);

  const sidebar = (
    <div className="flex flex-col h-full bg-slate-900 text-white">
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-black">F</div>
        <h1 className="text-sm font-black tracking-widest uppercase">ICM Magazijn</h1>
      </div>
      <nav className="flex-1 p-4 space-y-6 overflow-y-auto custom-scrollbar">
        {Object.keys(categories).map(cat => (
          <div key={cat} className="space-y-1">
            <button 
              onClick={() => { setActiveCategory(cat); setActiveSubcategory(null); setCurrentView('shop'); }}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all ${activeCategory === cat && !activeSubcategory && currentView === 'shop' ? 'bg-blue-600' : 'text-slate-400 hover:bg-slate-800'}`}
            >
              {cat}
            </button>
            <div className="ml-4 border-l border-slate-800 space-y-1">
              {categories[cat].map(sub => (
                <button 
                  key={sub}
                  onClick={() => { setActiveCategory(cat); setActiveSubcategory(sub); setCurrentView('shop'); }}
                  className={`block w-full text-left px-3 py-1.5 text-[11px] transition-colors ${activeCategory === cat && activeSubcategory === sub && currentView === 'shop' ? 'text-blue-400 font-bold' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="p-4 border-t border-slate-800">
        {isAdmin ? (
          <button onClick={() => setCurrentView(currentView === 'admin' ? 'shop' : 'admin')} className="w-full py-3 bg-white text-slate-900 rounded-xl text-[10px] font-black uppercase shadow-lg hover:scale-105 transition-all">
            {currentView === 'admin' ? 'Terug naar Shop' : 'Beheer Panel'}
          </button>
        ) : (
          showLogin ? (
            <form onSubmit={handleAdminLogin} className="space-y-2">
              <input autoFocus type="password" value={adminPass} onChange={e => setAdminPass(e.target.value)} placeholder="Paswoord..." className="w-full bg-slate-800 p-2 text-xs rounded border border-slate-700 outline-none focus:border-blue-500" />
            </form>
          ) : (
            <button onClick={() => setShowLogin(true)} className="w-full text-[10px] text-slate-500 hover:text-white uppercase font-bold tracking-widest py-2">Login Beheer</button>
          )
        )}
      </div>
    </div>
  );

  return (
    <Layout 
      sidebar={sidebar}
      header={
        <div className="flex-1 flex items-center justify-between px-4 gap-4">
          <div className="relative max-w-sm w-full">
            <input 
              type="text" placeholder="Zoek op naam of magazijncode..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-100 px-10 py-2.5 rounded-xl text-sm outline-none focus:bg-white border border-transparent focus:border-blue-200 transition-all"
            />
            <svg className="h-4 w-4 absolute left-3 top-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <button onClick={() => setIsCartOpen(true)} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase flex items-center gap-2 shadow-lg hover:bg-blue-600 transition-all">
            Stuklijst 
            <span className="bg-blue-500 px-2 py-0.5 rounded-full text-[10px]">{cart.reduce((a,b) => a + b.quantity, 0)}</span>
          </button>
        </div>
      }
    >
      {currentView === 'shop' ? (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="flex justify-between items-end border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-3xl font-black uppercase tracking-tighter text-slate-900 leading-none">{activeCategory}</h2>
              <p className="text-blue-600 text-[10px] font-black uppercase tracking-[0.2em] mt-2">{activeSubcategory || 'Alle Artikelen'}</p>
            </div>
            {isAdmin && <button onClick={() => setShowAddModal(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-[10px] font-black uppercase shadow-lg">+ Artikel Toevoegen</button>}
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map(p => (
                <ProductCard 
                  key={p.id} product={p} isAdmin={isAdmin} displaySettings={{imageHeight: 180, gridCols: 4, objectFit: 'cover'}}
                  onAddToCart={(prod, qty) => {
                    setCart(prev => {
                      const ex = prev.find(i => i.id === prod.id);
                      if (ex) return prev.map(i => i.id === prod.id ? {...i, quantity: i.quantity + qty} : i);
                      return [...prev, {...prod, quantity: qty}];
                    });
                    showMsg(`${qty}x ${prod.name} toegevoegd`);
                  }}
                  onUpdateImage={(id, img) => setProducts(products.map(x => x.id === id ? {...x, image: img} : x))}
                  onUpdateDescription={(id, d) => setProducts(products.map(x => x.id === id ? {...x, description: d} : x))}
                  onUpdateName={(id, n) => setProducts(products.map(x => x.id === id ? {...x, name: n} : x))}
                  onUpdateProductCode={(id, c) => setProducts(products.map(x => x.id === id ? {...x, productCode: c} : x))}
                  onRemoveProduct={id => { if(confirm('Artikel definitief verwijderen?')) setProducts(products.filter(x => x.id !== id)); }}
                />
              ))}
            </div>
          ) : (
            <div className="py-20 text-center space-y-4">
              <div className="text-slate-200"><svg className="h-16 w-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg></div>
              <p className="text-slate-400 font-bold uppercase text-xs tracking-widest">Geen artikelen gevonden...</p>
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-4xl space-y-8 pb-20 animate-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
             <div>
               <h2 className="text-2xl font-black uppercase tracking-tighter text-slate-900 leading-none">Beheer & Instellingen</h2>
               <p className="text-blue-600 text-[10px] font-black uppercase mt-1 tracking-widest">Technisch Magazijn Fluxys</p>
             </div>
             <div className="flex gap-2">
                <button onClick={handleDownloadBackup} className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-[10px] font-black uppercase hover:bg-slate-200 transition-all flex items-center gap-2">
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0L8 8m4-4v12" /></svg>
                  Opslaan (JSON)
                </button>
                <button onClick={() => backupInputRef.current?.click()} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-blue-700 transition-all flex items-center gap-2">
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  Laden (JSON)
                </button>
                <input ref={backupInputRef} type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
             </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Projecten */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col">
              <div className="flex justify-between items-center">
                <h3 className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Project Referenties</h3>
                <label className="text-[9px] font-black uppercase text-slate-400 hover:text-blue-500 cursor-pointer flex items-center gap-1 transition-colors">
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  Excel Import
                  <input type="file" className="hidden" accept=".xlsx, .xls" onChange={(e) => handleExcelImport(e, 'projects')} />
                </label>
              </div>
              <div className="flex gap-2">
                <input id="newPrj" type="text" placeholder="Projectnummer..." className="flex-1 bg-slate-50 border border-slate-200 p-2.5 text-sm rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                <button onClick={() => {
                  const val = (document.getElementById('newPrj') as HTMLInputElement).value;
                  if(val) { setProjectNumbers(prev => sortAlpha([...prev, val])); (document.getElementById('newPrj') as HTMLInputElement).value = ''; }
                }} className="bg-slate-900 text-white px-4 rounded-lg font-black">+</button>
              </div>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                {projectNumbers.map(p => (
                  <div key={p} className="bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-2">
                    {p}
                    <button onClick={() => setProjectNumbers(prev => prev.filter(x => x !== p))} className="text-red-400 hover:text-red-600">×</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Stations */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col">
              <div className="flex justify-between items-center">
                <h3 className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Stations / Locaties</h3>
                <label className="text-[9px] font-black uppercase text-slate-400 hover:text-blue-500 cursor-pointer flex items-center gap-1 transition-colors">
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  Excel Import
                  <input type="file" className="hidden" accept=".xlsx, .xls" onChange={(e) => handleExcelImport(e, 'stations')} />
                </label>
              </div>
              <div className="flex gap-2">
                <input id="newStat" type="text" placeholder="Naam station..." className="flex-1 bg-slate-50 border border-slate-200 p-2.5 text-sm rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                <button onClick={() => {
                  const val = (document.getElementById('newStat') as HTMLInputElement).value;
                  if(val) { setStations(prev => sortAlpha([...prev, val])); (document.getElementById('newStat') as HTMLInputElement).value = ''; }
                }} className="bg-slate-900 text-white px-4 rounded-lg font-black">+</button>
              </div>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                {stations.map(s => (
                  <div key={s} className="bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-2">
                    {s}
                    <button onClick={() => setStations(prev => prev.filter(x => x !== s))} className="text-red-400 hover:text-red-600">×</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Aanvragers */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col">
              <div className="flex justify-between items-center">
                <h3 className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Collega's / Aanvragers</h3>
                <label className="text-[9px] font-black uppercase text-slate-400 hover:text-blue-500 cursor-pointer flex items-center gap-1 transition-colors">
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  Excel Import
                  <input type="file" className="hidden" accept=".xlsx, .xls" onChange={(e) => handleExcelImport(e, 'requesters')} />
                </label>
              </div>
              <div className="flex gap-2">
                <input id="newReq" type="text" placeholder="Naam collega..." className="flex-1 bg-slate-50 border border-slate-200 p-2.5 text-sm rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                <button onClick={() => {
                  const val = (document.getElementById('newReq') as HTMLInputElement).value;
                  if(val) { setRequesters(prev => sortAlpha([...prev, val])); (document.getElementById('newReq') as HTMLInputElement).value = ''; }
                }} className="bg-slate-900 text-white px-4 rounded-lg font-black">+</button>
              </div>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                {requesters.map(r => (
                  <div key={r} className="bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-2">
                    {r}
                    <button onClick={() => setRequesters(prev => prev.filter(x => x !== r))} className="text-red-400 hover:text-red-600">×</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Categorie Beheer */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Categorie Structuur</h3>
              <div className="space-y-2">
                 <input id="newMainCat" type="text" placeholder="Nieuwe hoofdcategorie..." className="w-full bg-slate-50 border border-slate-200 p-2.5 text-sm rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                 <div className="flex gap-2">
                   <input id="newFirstSub" type="text" placeholder="Eerste subcategorie..." className="flex-1 bg-slate-50 border border-slate-200 p-2.5 text-sm rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                   <button onClick={handleAddCategory} className="bg-blue-600 text-white px-4 rounded-lg font-black">+</button>
                 </div>
              </div>
              <div className="max-h-40 overflow-y-auto pr-2 custom-scrollbar space-y-2">
                {Object.keys(categories).map(cat => (
                  <div key={cat} className="p-2 bg-slate-50 border border-slate-100 rounded-lg">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] font-black uppercase text-slate-900">{cat}</span>
                      <button onClick={() => {
                        if(confirm(`Hele categorie '${cat}' verwijderen?`)) {
                          const newCats = {...categories}; delete newCats[cat]; setCategories(newCats);
                        }
                      }} className="text-red-400 hover:text-red-600 text-xs">×</button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {categories[cat].map(sub => (
                        <span key={sub} className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-[9px] text-slate-500">{sub}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Email Instellingen */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 md:col-span-2">
              <h3 className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Magazijn Email Ontvanger</h3>
              <div className="flex gap-4">
                <input type="email" value={warehouseEmail} onChange={e => setWarehouseEmail(e.target.value)} className="flex-1 bg-slate-50 border border-slate-200 p-3 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                <button onClick={() => showMsg("Instelling opgeslagen!")} className="bg-slate-900 text-white px-6 rounded-lg font-black uppercase text-[10px]">Opslaan</button>
              </div>
              <p className="text-[10px] text-slate-400 italic">Dit adres ontvangt de stuklijsten via de 'Versturen' knop.</p>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-10 right-10 px-8 py-4 rounded-xl shadow-2xl text-white font-black uppercase text-xs z-[200] animate-in slide-in-from-right duration-300 ${toast.type === 'success' ? 'bg-blue-600' : 'bg-red-600'}`}>
          {toast.msg}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm">
          <div className="bg-white w-full max-w-lg rounded-2xl p-8 space-y-6 shadow-2xl">
            <h3 className="text-xl font-black uppercase tracking-tighter text-slate-900">Nieuw Artikel</h3>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Naam Artikel</label>
                <input id="pName" type="text" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Categorie</label>
                  <select id="pCat" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none" onChange={(e) => {
                    const subSelect = document.getElementById('pSub') as HTMLSelectElement;
                    subSelect.innerHTML = categories[e.target.value]?.map(s => `<option value="${s}">${s}</option>`).join('') || '';
                  }}>
                    {Object.keys(categories).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Subcategorie</label>
                  <select id="pSub" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none">
                    {(categories[Object.keys(categories)[0]] || []).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex gap-2 pt-4">
              <button onClick={() => setShowAddModal(false)} className="flex-1 py-3 bg-slate-100 rounded-lg font-black uppercase text-xs text-slate-600">Annuleer</button>
              <button onClick={() => {
                const name = (document.getElementById('pName') as HTMLInputElement).value;
                const cat = (document.getElementById('pCat') as HTMLSelectElement).value;
                const sub = (document.getElementById('pSub') as HTMLSelectElement).value;
                if(name) {
                  const newP: Product = {
                    id: `p-${Date.now()}`,
                    name,
                    category: cat,
                    subcategory: sub,
                    description: '',
                    unit: 'stuks',
                    image: 'https://picsum.photos/400/300'
                  };
                  setProducts([newP, ...products]);
                  setShowAddModal(false);
                  showMsg("Artikel toegevoegd!");
                }
              }} className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-black uppercase text-xs">Opslaan</button>
            </div>
          </div>
        </div>
      )}

      <CartDrawer 
        isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} items={cart}
        onRemove={id => setCart(prev => prev.filter(x => x.id !== id))}
        onUpdateQty={(id, q) => setCart(prev => prev.map(x => x.id === id ? {...x, quantity: q} : x))}
        onClear={() => { if(confirm('Lijst volledig wissen?')) setCart([]); }}
        orderInfo={orderInfo} setOrderInfo={setOrderInfo}
        stations={stations} warehouseEmail={warehouseEmail} requesters={requesters} projectNumbers={projectNumbers}
      />
      
      <GeminiAssistant currentCart={cart} />
    </Layout>
  );
};

export default App;