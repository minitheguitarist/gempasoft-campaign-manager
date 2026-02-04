import { useState, useEffect } from "react";
import "./App.css";
import ProductsPage from "./pages/ProductsPage";
import BrochurePage from "./pages/BrochurePage";
import SettingsPage from "./pages/SettingsPage";
import SetupPage from "./pages/SetupPage";
import { getStoreName } from "./lib/storage";

type Page = "products" | "brochure" | "settings";

function App() {
  const [currentPage, setCurrentPage] = useState<Page>("products");
  const [storeName, setStoreName] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    async function checkStore() {
      const name = await getStoreName();
      setStoreName(name);
      setChecking(false);
    }
    checkStore();
  }, []);

  if (checking) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-emerald-50">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-emerald-800 font-semibold">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!storeName) {
    return <SetupPage onComplete={(name) => setStoreName(name)} />;
  }

  return (
    <div className="flex h-screen w-full bg-emerald-50 text-slate-800">
      <div className="w-64 bg-emerald-800 text-white flex flex-col p-4 shadow-xl z-10">
        <h1 className="text-2xl font-bold mb-8 tracking-tight break-words">{storeName}</h1>
        <nav className="flex flex-col gap-2">
          <button
            onClick={() => setCurrentPage("products")}
            className={`text-left px-4 py-3 rounded-lg transition-all duration-200 flex items-center gap-2 ${currentPage === 'products' ? 'bg-white text-emerald-900 font-semibold shadow-sm' : 'hover:bg-emerald-700/50 text-emerald-100'}`}
          >
            <span>📦</span> Ürünler
          </button>
          <button
            onClick={() => setCurrentPage("brochure")}
            className={`text-left px-4 py-3 rounded-lg transition-all duration-200 flex items-center gap-2 ${currentPage === 'brochure' ? 'bg-white text-emerald-900 font-semibold shadow-sm' : 'hover:bg-emerald-700/50 text-emerald-100'}`}
          >
            <span>📰</span> Broşür Tasarla
          </button>
          <button
            onClick={() => setCurrentPage("settings")}
            className={`text-left px-4 py-3 rounded-lg transition-all duration-200 flex items-center gap-2 ${currentPage === 'settings' ? 'bg-white text-emerald-900 font-semibold shadow-sm' : 'hover:bg-emerald-700/50 text-emerald-100'}`}
          >
            <span>⚙️</span> Ayarlar
          </button>
        </nav>
      </div>
      <main className="flex-1 overflow-auto bg-gray-50">
        <div className="p-8">
          {currentPage === "products" && (
            <ProductsPage />
          )}
          {currentPage === "brochure" && (
            <BrochurePage storeName={storeName} />
          )}
          {currentPage === "settings" && (
            <SettingsPage />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
