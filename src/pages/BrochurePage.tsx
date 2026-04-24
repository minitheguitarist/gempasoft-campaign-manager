import { useState, useEffect } from "react";
import { Product, BrochureItem } from "../types";
import { getProducts } from "../lib/storage";
import ProductImage from "../components/ProductImage";
import ProductSelectorModal from "../components/ProductSelectorModal";
import { toPng } from 'html-to-image';
// ... imports

import { save, ask } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";

interface BrochurePageProps {
    storeName: string;
}

export default function BrochurePage({ storeName }: BrochurePageProps) {
    const [gridSize, setGridSize] = useState<1 | 2 | 3>(2);
    const [selectedFormat, setSelectedFormat] = useState<'a4' | 'instagram'>('a4');
    const [products, setProducts] = useState<Product[]>([]);
    const [exporting, setExporting] = useState(false);

    // Brochure State
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [isDiscountList, setIsDiscountList] = useState(true);
    const [items, setItems] = useState<(BrochureItem | null)[]>([]); // Array matching grid size

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [activeCellIndex, setActiveCellIndex] = useState<number | null>(null);

    useEffect(() => {
        getProducts().then(setProducts);
    }, []);

    useEffect(() => {
        // Reset or adjust items array when grid size changes
        // For now, we just resize and keep what fits, or fill with null
        setItems(prev => {
            const newSize = gridSize * gridSize;
            const newItems = [...prev];
            if (newItems.length < newSize) {
                return [...newItems, ...Array(newSize - newItems.length).fill(null)];
            }
            return newItems.slice(0, newSize);
        });
    }, [gridSize]);

    const handleCellClick = (index: number) => {
        if (products.length === 0) {
            alert("Lütfen önce ürün ekleyin.");
            return;
        }
        setActiveCellIndex(index);
        setIsModalOpen(true);
    };

    const handleProductSelect = (itemData: Omit<BrochureItem, "id">) => {
        if (activeCellIndex === null) return;

        const newItem: BrochureItem = {
            ...itemData,
            id: crypto.randomUUID()
        };

        const newItems = [...items];
        newItems[activeCellIndex] = newItem;
        setItems(newItems);
        setIsModalOpen(false);
        setActiveCellIndex(null);
    };

    const handleReset = async () => {
        const answer = await ask("Tüm broşürü temizlemek istediğinize emin misiniz?", {
            title: "Sıfırla",
            kind: "warning"
        });

        if (answer) {
            setItems(Array(gridSize * gridSize).fill(null));
            setStartDate("");
            setEndDate("");
        }
    };

    const handleExport = async () => {
        const element = document.getElementById('brochure-canvas');
        if (!element) return;

        setExporting(true);
        try {
            const dataUrl = await toPng(element, {
                cacheBust: false, // Local files don't need cache busting and it breaks them
                backgroundColor: '#ffffff',
                pixelRatio: 4,
                style: {
                    transform: 'none',
                    margin: '0',
                    width: selectedFormat === 'a4' ? '595px' : '600px',
                    height: selectedFormat === 'a4' ? '842px' : '750px',
                }
            });

            // Convert Base64 to Uint8Array for Tauri write
            const res = await fetch(dataUrl);
            const blob = await res.blob();
            const buffer = await blob.arrayBuffer();
            const uint8Array = new Uint8Array(buffer);

            const filePath = await save({
                filters: [{
                    name: 'Resim (PNG)',
                    extensions: ['png']
                }],
                defaultPath: 'brochure.png'
            });

            if (filePath) {
                await writeFile(filePath, uint8Array);
                alert("Broşür başarıyla kaydedildi!");
            }

        } catch (err) {
            console.error(err);
            alert("Kaydetme sırasında bir hata oluştu: " + err);
        } finally {
            setExporting(false);
        }
    };



    // Date formatting helper
    const formatDate = (dateStr: string) => {
        if (!dateStr) return "DD.MM.YYYY";
        const date = new Date(dateStr);
        return date.toLocaleDateString("tr-TR");
    };

    return (
        <div className="flex gap-6 h-full">
            {/* Sol Panel: Ayarlar */}
            <div className="w-80 flex flex-col gap-6 overflow-y-auto pb-4">
                <div className="bg-white p-5 rounded-xl shadow-sm border border-emerald-100 relative">
                    <button
                        onClick={handleReset}
                        className="absolute top-4 right-4 text-xs font-semibold text-red-500 hover:text-red-700 underline"
                    >
                        Sıfırla
                    </button>
                    <h3 className="font-bold text-emerald-800 mb-4">Düzen Ayarları</h3>

                    <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Izgara Düzeni</label>
                        <div className="grid grid-cols-3 gap-2">
                            {[1, 2, 3].map((size) => (
                                <button
                                    key={size}
                                    onClick={() => setGridSize(size as 1 | 2 | 3)}
                                    className={`p-3 rounded-lg border-2 transition flex flex-col items-center justify-center gap-1 ${gridSize === size ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-gray-200 hover:border-emerald-300'}`}
                                >
                                    <div className={`grid gap-0.5 w-6 h-6`} style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
                                        {Array(size * size).fill(0).map((_, i) => (
                                            <div key={i} className="bg-current opacity-40 rounded-[1px]"></div>
                                        ))}
                                    </div>
                                    <span className="text-xs font-semibold">{size}x{size}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Çıktı Formatı</label>
                        <div className="flex bg-gray-100 p-1 rounded-lg">
                            <button
                                onClick={() => setSelectedFormat('a4')}
                                className={`flex-1 py-1.5 text-sm font-medium rounded-md transition ${selectedFormat === 'a4' ? 'bg-white shadow-sm text-emerald-700' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                A4 Kağıt
                            </button>
                            <button
                                onClick={() => setSelectedFormat('instagram')}
                                className={`flex-1 py-1.5 text-sm font-medium rounded-md transition ${selectedFormat === 'instagram' ? 'bg-white shadow-sm text-emerald-700' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                Instagram
                            </button>
                        </div>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl shadow-sm border border-emerald-100 flex-1 flex flex-col">
                    <h3 className="font-bold text-emerald-800 mb-4">Kampanya Tarihleri</h3>
                    <div className="space-y-3 mb-6">
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Başlangıç</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-emerald-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Bitiş</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-emerald-500 outline-none"
                            />
                        </div>
                    </div>

                    <div className="mb-6 pt-4 border-t border-gray-100">
                        <div className="flex items-center justify-between p-3 bg-emerald-50/50 rounded-lg border border-emerald-100">
                            <span className="text-sm font-bold text-emerald-800">İndirim Listesi mi?</span>
                            <div className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none bg-gray-200">
                                <input
                                    type="checkbox"
                                    checked={isDiscountList}
                                    onChange={(e) => setIsDiscountList(e.target.checked)}
                                    className="absolute h-5 w-10 cursor-pointer opacity-0 z-10"
                                />
                                <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isDiscountList ? 'translate-x-5' : 'translate-x-0'}`}></span>
                                <span className={`absolute inset-0 rounded-full transition-colors duration-200 ease-in-out ${isDiscountList ? 'bg-emerald-500' : 'bg-gray-200'}`}></span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={handleExport}
                        disabled={exporting}
                        className="mt-auto w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-lg shadow-emerald-200 transition font-bold flex items-center justify-center gap-2"
                    >
                        {exporting ? 'Hazırlanıyor...' : (
                            <>
                                <span>💾</span> Broşürü Kaydet
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Sağ Panel: Canvas */}
            <div className="flex-1 bg-gray-200/50 rounded-xl border border-gray-200 overflow-hidden flex items-center justify-center p-8">
                <div
                    id="brochure-canvas"
                    className={`bg-emerald-600 shadow-2xl transition-all duration-500 relative flex flex-col text-white transform origin-center`}
                    style={{
                        width: selectedFormat === 'a4' ? '595px' : '600px',
                        height: selectedFormat === 'a4' ? '842px' : '750px',
                        transform: 'scale(0.85)' // Biraz daha küçülttüm sığması için
                    }}
                >
                    <div className="h-28 bg-emerald-700 flex items-center justify-between px-10 absolute top-0 w-full z-10 border-b-4 border-emerald-800/20 shadow-xl overflow-hidden">
                        {/* Decorative Background Elements */}
                        <div className="absolute top-0 left-0 w-full h-full bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.05)_50%,transparent_75%,transparent_100%)] bg-[length:20px_20px]"></div>

                        <div className="relative z-10 transform -rotate-3 origin-left ml-2 max-w-[400px]">
                            <h1 className={`${storeName.length > 20 ? 'text-3xl' :
                                    storeName.length > 15 ? 'text-4xl' :
                                        storeName.length > 10 ? 'text-5xl' :
                                            'text-6xl'
                                } font-black italic tracking-tighter text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] leading-tight`}
                                style={{ textShadow: '4px 4px 0px rgba(6, 78, 59, 0.5)' }}>
                                {storeName}
                            </h1>
                        </div>

                        <div className="bg-yellow-400 text-emerald-950 px-6 py-2 rounded-full font-black text-lg uppercase tracking-wider drop-shadow-xl transform rotate-2 border-2 border-white/20 relative top-1 flex flex-col items-center justify-center text-center leading-tight">
                            {isDiscountList ? "İNDİRİM LİSTESİ" : "FİYAT LİSTESİ"}
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="flex-1 mt-24 mb-12 mx-8 bg-white rounded-t-xl shadow-inner overflow-hidden relative">
                        <div
                            className="grid h-full w-full bg-gray-50 gap-0.5 border-2 border-gray-100"
                            style={{
                                gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
                                gridTemplateRows: `repeat(${gridSize}, 1fr)`
                            }}
                        >
                            {items.map((item, i) => {
                                // Dynamic Styles based on Grid Size
                                const isSingle = gridSize === 1;
                                const isMedium = gridSize === 2;

                                const styles = {
                                    container: "bg-white relative flex flex-col items-center justify-between group cursor-pointer hover:bg-gray-50 transition overflow-hidden border border-gray-100",

                                    imageContainer: isSingle
                                        ? "h-[65%] w-full p-8"
                                        : "h-[55%] w-full p-4",

                                    infoContainer: isSingle
                                        ? "h-[35%] w-full px-8 pb-8 flex flex-col justify-center items-center gap-4"
                                        : "h-[45%] w-full px-3 pb-3 flex flex-col justify-center items-center gap-2",

                                    nameClass: isSingle
                                        ? "text-4xl font-black text-gray-900 text-center leading-none tracking-tight mb-2"
                                        : isMedium
                                            ? "text-xl font-black text-gray-900 text-center leading-tight tracking-tight line-clamp-2 h-14 flex items-center justify-center p-1"
                                            : "text-sm font-black text-gray-900 text-center leading-tight tracking-tight line-clamp-2 h-10 flex items-center justify-center",

                                    // UNIFIED YELLOW PILL PRICE
                                    priceContainer: isSingle
                                        ? "flex flex-col items-center justify-center bg-yellow-400 text-emerald-950 px-12 py-4 rounded-full drop-shadow-xl transform -rotate-1 min-w-[280px]"
                                        : isMedium
                                            ? "flex flex-col items-center justify-center bg-yellow-400 text-emerald-950 px-6 py-2 rounded-full drop-shadow-xl transform -rotate-1 w-full max-w-[140px]"
                                            : "flex flex-col items-center justify-center bg-yellow-400 text-emerald-950 px-2 py-1.5 rounded-full drop-shadow-md min-w-[90px]",

                                    oldPriceClass: isSingle
                                        ? "text-2xl font-bold text-emerald-900/60 relative inline-block mx-2"
                                        : isMedium
                                            ? "text-sm font-bold text-emerald-900/60 relative inline-block mx-1"
                                            : "text-[10px] font-bold text-emerald-900/60 relative inline-block mx-0.5",

                                    newPriceClass: isSingle
                                        ? "text-7xl font-black tracking-tighter"
                                        : isMedium
                                            ? "text-3xl font-black tracking-tighter"
                                            : "text-xl font-black tracking-tighter",

                                    // UNIFIED RED BADGE
                                    badgeClass: isSingle
                                        ? "absolute top-6 right-6 bg-red-600 text-white w-32 h-32 flex items-center justify-center rounded-full drop-shadow-xl transform rotate-12 z-10 border-4 border-white"
                                        : isMedium
                                            ? "absolute top-2 right-2 bg-red-600 text-white w-20 h-20 flex items-center justify-center rounded-full drop-shadow-lg transform rotate-6 z-10 border-2 border-white"
                                            : "absolute top-1 right-1 bg-red-600 text-white w-14 h-14 flex items-center justify-center rounded-full drop-shadow transform rotate-3 z-10 border-2 border-white",

                                    badgeText: isSingle
                                        ? "text-3xl font-black"
                                        : isMedium ? "text-xl font-black" : "text-sm font-black",

                                    badgeSub: isSingle
                                        ? "text-sm font-bold uppercase"
                                        : "hidden"
                                };

                                return (
                                    <div
                                        key={i}
                                        onClick={() => handleCellClick(i)}
                                        className={styles.container}
                                    >
                                        {item ? (
                                            <>
                                                {(item.isDiscount !== false && (item.showDiscountRate ?? true)) && (
                                                    <div className={styles.badgeClass}>
                                                        <div className="flex flex-col items-center leading-none">
                                                            <span className={styles.badgeText}>%{item.discountRate}</span>
                                                            <span className={styles.badgeSub}>İndirim</span>
                                                        </div>
                                                    </div>
                                                )}

                                                <div className={styles.imageContainer}>
                                                    <ProductImage
                                                        src={item.product.imagePath}
                                                        className="w-full h-full object-contain drop-shadow-lg filter"
                                                    />
                                                </div>

                                                <div className={styles.infoContainer}>
                                                    <div className={styles.nameClass}>{item.product.name}</div>

                                                    <div className={styles.priceContainer}>
                                                        {item.isDiscount !== false && (
                                                            <span className={styles.oldPriceClass}>
                                                                {item.oldPrice} ₺
                                                                <div className="absolute top-1/2 left-[-10%] w-[120%] h-[2px] bg-red-600/90 -rotate-12 transform -translate-y-1/2 origin-center rounded-full pointer-events-none"></div>
                                                            </span>
                                                        )}
                                                        <span className={styles.newPriceClass}>{item.newPrice} ₺</span>
                                                    </div>
                                                </div>

                                                <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition flex items-center justify-center pointer-events-none z-20">
                                                    <span className="bg-white text-gray-900 font-bold px-4 py-2 rounded-full shadow-lg transform translate-y-4 group-hover:translate-y-0 transition">Düzenle ✏️</span>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-full text-gray-300 group-hover:text-emerald-400 group-hover:scale-110 transition duration-300">
                                                <span className="text-6xl font-thin">+</span>
                                                <span className="text-sm font-medium opacity-0 group-hover:opacity-100 transition mt-2">Ürün Ekle</span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="h-12 bg-emerald-800 absolute bottom-0 w-full flex items-center justify-center text-emerald-100 text-sm">
                        <p>Keyifli Alışverişler Dileriz • Kampanya Tarihi: {formatDate(startDate)} - {formatDate(endDate)}</p>
                    </div>

                </div>
            </div>

            {isModalOpen && (
                <ProductSelectorModal
                    products={products}
                    onClose={() => setIsModalOpen(false)}
                    onSelect={handleProductSelect}
                />
            )}
        </div>
    );
}
