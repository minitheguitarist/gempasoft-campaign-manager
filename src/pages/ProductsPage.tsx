import { useEffect, useState } from "react";

import { getProducts, deleteProduct } from "../lib/storage";
import { Product } from "../types";
import ProductForm from "../components/ProductForm";
import ProductImage from "../components/ProductImage";
import { Trash2, Pencil } from "lucide-react";

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);

    useEffect(() => {
        loadProducts();
    }, []);

    async function loadProducts() {
        const data = await getProducts();
        setProducts(data);
    }

    async function handleDelete(id: string) {
        if (confirm("Bu ürünü silmek istediğinize emin misiniz?")) {
            await deleteProduct(id);
            loadProducts();
        }
    }

    function handleEdit(product: Product) {
        setEditingProduct(product);
        setIsFormOpen(true);
    }

    function handleFormClose() {
        setIsFormOpen(false);
        setEditingProduct(undefined);
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4 bg-white p-5 rounded-xl shadow-sm border border-emerald-100">
                <div>
                    <h2 className="text-2xl font-bold text-emerald-800">Ürün Listesi</h2>
                    <p className="text-gray-500 text-sm">Toplam {products.length} ürün kayıtlı</p>
                </div>
                <button
                    onClick={() => {
                        setEditingProduct(undefined);
                        setIsFormOpen(true);
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg shadow-md transition flex items-center gap-2 font-medium"
                >
                    <span>+</span> Ürün Ekle
                </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {products.map((product) => (
                    <div key={product.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition group">
                        <div className="h-40 p-4 bg-gray-50 flex items-center justify-center relative">
                            <ProductImage
                                src={product.imagePath}
                                alt={product.name}
                                className="max-h-full max-w-full object-contain drop-shadow-sm group-hover:scale-105 transition-transform duration-300"
                            />

                            {/* Action Buttons */}
                            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                                <button
                                    onClick={() => handleEdit(product)}
                                    className="p-1.5 bg-white/90 text-blue-500 rounded-full shadow-sm hover:bg-blue-50"
                                    title="Düzenle"
                                >
                                    <Pencil size={16} />
                                </button>
                                <button
                                    onClick={() => handleDelete(product.id)}
                                    className="p-1.5 bg-white/90 text-red-500 rounded-full shadow-sm hover:bg-red-50"
                                    title="Sil"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                        <div className="p-3 border-t border-gray-100">
                            <h3 className="font-semibold text-gray-800 truncate" title={product.name}>{product.name}</h3>
                        </div>
                    </div>
                ))}

                {products.length === 0 && (
                    <div className="col-span-full py-12 flex flex-col items-center justify-center text-gray-400 bg-white rounded-xl border border-dashed border-gray-300">
                        <span className="text-4xl mb-3">📦</span>
                        <p>Henüz hiç ürün eklenmemiş.</p>
                    </div>
                )}
            </div>

            {isFormOpen && (
                <ProductForm
                    onClose={handleFormClose}
                    initialData={editingProduct}
                    onProductAdded={(p) => {
                        // If updating, replace. If new, append.
                        setProducts(prev => {
                            const exists = prev.findIndex(item => item.id === p.id);
                            if (exists !== -1) {
                                const updated = [...prev];
                                updated[exists] = p;
                                return updated;
                            }
                            return [...prev, p];
                        });
                        handleFormClose();
                    }}
                />
            )}
        </div>
    );
}
