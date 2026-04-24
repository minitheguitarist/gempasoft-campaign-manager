import { useState, useMemo } from "react";
import { Product, BrochureItem } from "../types";

import ProductImage from "./ProductImage";

interface ProductSelectorModalProps {
    products: Product[];
    onClose: () => void;
    onSelect: (item: Omit<BrochureItem, "id">) => void;
}

export default function ProductSelectorModal({ products, onClose, onSelect }: ProductSelectorModalProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [oldPrice, setOldPrice] = useState("");
    const [newPrice, setNewPrice] = useState("");
    const [showDiscountRate, setShowDiscountRate] = useState(true);
    const [isDiscount, setIsDiscount] = useState(true);

    const filteredProducts = useMemo(() => {
        return products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [products, searchTerm]);

    function handleConfirm() {
        if (!selectedProduct || !newPrice) return;
        if (isDiscount && !oldPrice) return;

        const oldP = isDiscount ? parseFloat(oldPrice) : 0;
        const newP = parseFloat(newPrice);

        if (isNaN(newP) || (isDiscount && isNaN(oldP))) {
            alert("Lütfen geçerli fiyat giriniz.");
            return;
        }

        if (isDiscount && newP >= oldP) {
            alert("İndirimli fiyat, eski fiyattan düşük olmalıdır!");
            return;
        }

        onSelect({
            productId: selectedProduct.id,
            product: selectedProduct,
            oldPrice: oldP,
            newPrice: newP,
            discountRate: isDiscount ? Math.round(((oldP - newP) / oldP) * 100) : 0,
            showDiscountRate: isDiscount ? showDiscountRate : false,
            isDiscount
        });
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in zoom-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-emerald-800">Broşüre Ürün Ekle</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
                </div>

                <div className="flex gap-6 flex-1 overflow-hidden">
                    {/* Sol: Ürün Seçimi */}
                    <div className="flex-1 flex flex-col border-r border-gray-100 pr-6">
                        <input
                            type="text"
                            placeholder="Ürün ara..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4 outline-none focus:border-emerald-500"
                        />
                        <div className="grid grid-cols-2 gap-3 overflow-y-auto content-start pr-2">
                            {filteredProducts.map(p => (
                                <div
                                    key={p.id}
                                    onClick={() => setSelectedProduct(p)}
                                    className={`p-2 border rounded-lg cursor-pointer transition flex flex-col items-center gap-2 ${selectedProduct?.id === p.id ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-emerald-300'}`}
                                >
                                    <div className="h-20 w-full flex items-center justify-center bg-white rounded">
                                        <ProductImage
                                            src={p.imagePath}
                                            className="max-h-full max-w-full object-contain"
                                        />
                                    </div>
                                    <span className="text-sm font-medium text-center line-clamp-2">{p.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Sağ: Fiyatlandırma */}
                    <div className="w-64 flex flex-col gap-4">
                        <h3 className="font-semibold text-gray-700">Fiyat Bilgileri</h3>

                        {selectedProduct ? (
                            <div className="space-y-4">
                                <div className="p-3 bg-gray-50 rounded-lg flex items-center gap-3">
                                    <ProductImage
                                        src={selectedProduct.imagePath}
                                        className="h-12 w-12 object-contain bg-white rounded border border-gray-200"
                                    />
                                    <div className="text-sm font-bold text-gray-800">{selectedProduct.name}</div>
                                </div>

                                <div className="flex items-center gap-3 p-3 bg-emerald-50/50 rounded-lg border border-emerald-100">
                                    <div className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none bg-gray-200">
                                        <input
                                            type="checkbox"
                                            checked={isDiscount}
                                            onChange={(e) => setIsDiscount(e.target.checked)}
                                            className="absolute h-5 w-10 cursor-pointer opacity-0 z-10"
                                        />
                                        <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isDiscount ? 'translate-x-5' : 'translate-x-0'}`}></span>
                                        <span className={`absolute inset-0 rounded-full transition-colors duration-200 ease-in-out ${isDiscount ? 'bg-emerald-500' : 'bg-gray-200'}`}></span>
                                    </div>
                                    <span className="text-sm font-bold text-emerald-800">Bu bir indirimdir</span>
                                </div>

                                {isDiscount && (
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-500 mb-1">Eski Fiyat (₺)</label>
                                        <input
                                            type="number"
                                            value={oldPrice}
                                            onChange={(e) => setOldPrice(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-1 focus:ring-emerald-500 outline-none"
                                            placeholder="0.00"
                                        />
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-emerald-600 mb-1">{isDiscount ? 'İndirimli Fiyat (₺)' : 'Fiyat (₺)'}</label>
                                    <input
                                        type="number"
                                        value={newPrice}
                                        onChange={(e) => setNewPrice(e.target.value)}
                                        className="w-full px-3 py-2 border border-emerald-500 rounded-md focus:ring-1 focus:ring-emerald-500 outline-none font-bold text-emerald-700"
                                        placeholder="0.00"
                                    />
                                </div>

                                {isDiscount && oldPrice && newPrice && (
                                    <div className="p-3 bg-yellow-50 text-yellow-800 text-center rounded-lg font-bold border border-yellow-200">
                                        % {Math.round(((parseFloat(oldPrice) - parseFloat(newPrice)) / parseFloat(oldPrice)) * 100)} İndirim
                                    </div>
                                )}

                                {isDiscount && (
                                    <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                                        <input
                                            type="checkbox"
                                            id="showDiscount"
                                            checked={showDiscountRate}
                                            onChange={(e) => setShowDiscountRate(e.target.checked)}
                                            className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
                                        />
                                        <label htmlFor="showDiscount" className="text-sm text-gray-700 select-none cursor-pointer">
                                            İndirim Yüzdesini Göster
                                        </label>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm text-center italic">
                                Lütfen soldan bir ürün seçin
                            </div>
                        )}

                        <div className="mt-auto flex gap-2">
                            <button onClick={onClose} className="flex-1 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">İptal</button>
                            <button
                                onClick={handleConfirm}
                                disabled={!selectedProduct || (isDiscount ? (!oldPrice || !newPrice) : !newPrice)}
                                className="flex-1 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 font-medium"
                            >
                                Ekle
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
