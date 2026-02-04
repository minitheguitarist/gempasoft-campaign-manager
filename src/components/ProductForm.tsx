import { useState, useCallback } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { readFile } from "@tauri-apps/plugin-fs";
import ProductImage from "./ProductImage";
import Cropper from "react-easy-crop";
import { saveProduct, updateProduct } from "../lib/storage";
import { Product } from "../types";
import getCroppedImg from "../lib/cropUtils";

interface ProductFormProps {
    onProductAdded: (product: Product) => void;
    onClose: () => void;
    initialData?: Product;
}

export default function ProductForm({ onProductAdded, onClose, initialData }: ProductFormProps) {
    const [name, setName] = useState(initialData?.name || "");
    const [loading, setLoading] = useState(false);

    // Crop related state
    const [imageSrc, setImageSrc] = useState<string | null>(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
    const [isCropping, setIsCropping] = useState(false);

    // Final cropped image blob (for display in form before saving) and raw data
    const [previewImage, setPreviewImage] = useState<string | null>(
        initialData ? initialData.imagePath : null
    );
    const [finalImageData, setFinalImageData] = useState<Uint8Array | null>(null);

    const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    async function handleSelectImage() {
        try {
            const selectedPath = await open({
                multiple: false,
                directory: false,
                filters: [{
                    name: 'Resimler',
                    extensions: ['png', 'jpg', 'jpeg', 'webp']
                }]
            });

            if (selectedPath) {
                // Read file to blob URL for the cropper
                const fileData = await readFile(selectedPath as string);
                const blob = new Blob([fileData as any]);
                const url = URL.createObjectURL(blob);
                setImageSrc(url);
                setIsCropping(true);
            }
        } catch (err) {
            console.error(err);
            alert("Resim seçilirken hata oluştu");
        }
    }

    async function handleCropSave() {
        if (!imageSrc || !croppedAreaPixels) return;
        try {
            const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels);
            if (croppedImage) {
                setFinalImageData(croppedImage);
                // Create preview URL
                const blob = new Blob([croppedImage as any]);
                setPreviewImage(URL.createObjectURL(blob));
                setIsCropping(false);
            }
        } catch (e) {
            console.error(e);
            alert("Resim kırpılamadı");
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        // If editing, image is optional (can keep old one). If new, image is required.
        if (!name || (!initialData && !finalImageData)) return;

        setLoading(true);
        try {
            let resultProduct: Product;

            if (initialData) {
                // Update existing
                resultProduct = await updateProduct(
                    initialData.id,
                    { name },
                    finalImageData || undefined
                );
            } else {
                // Create new
                if (!finalImageData) throw new Error("Resim zorunludur");
                resultProduct = await saveProduct({ name }, finalImageData);
            }

            onProductAdded(resultProduct);
            setName("");
            setPreviewImage(null);
            setFinalImageData(null);
        } catch (err) {
            console.error("Hata:", err);
            alert("İşlem sırasında bir hata oluştu: " + err);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold text-emerald-800 mb-6">
                    {initialData ? 'Ürünü Düzenle' : 'Yeni Ürün Ekle'}
                </h2>

                {!isCropping ? (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Ürün Adı</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                                placeholder="Örn: Coca Cola 2.5L"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Ürün Görseli</label>
                            <div
                                onClick={handleSelectImage}
                                className={`border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer transition ${previewImage ? 'border-emerald-500 bg-emerald-50' : 'border-gray-300 hover:border-emerald-400 hover:bg-gray-50'}`}
                            >
                                {previewImage ? (
                                    <div className="relative w-full h-32 flex justify-center">
                                        <ProductImage
                                            src={previewImage}
                                            alt="Seçilen"
                                            className="h-full object-contain shadow-sm rounded"
                                        />
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleSelectImage();
                                            }}
                                            className="absolute bottom-0 right-0 bg-emerald-600 text-white text-xs px-2 py-1 rounded shadow"
                                        >
                                            Değiştir
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <span className="text-4xl mb-2">📷</span>
                                        <span className="text-sm text-gray-500">Fotoğraf seçmek için tıklayın</span>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-8">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                            >
                                İptal
                            </button>
                            <button
                                type="submit"
                                disabled={loading || !name || (!initialData && !finalImageData)}
                                className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-md font-medium"
                            >
                                {loading ? 'Kaydediliyor...' : 'Kaydet'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="flex flex-col h-[400px]">
                        <div className="relative flex-1 bg-gray-900 rounded-lg overflow-hidden mb-4">
                            <Cropper
                                image={imageSrc!}
                                crop={crop}
                                zoom={zoom}
                                aspect={1}
                                onCropChange={setCrop}
                                onCropComplete={onCropComplete}
                                onZoomChange={setZoom}
                            />
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-500">Zoom</span>
                                <input
                                    type="range"
                                    value={zoom}
                                    min={1}
                                    max={3}
                                    step={0.1}
                                    aria-labelledby="Zoom"
                                    onChange={(e) => setZoom(Number(e.target.value))}
                                    className="w-full accent-emerald-600 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                />
                            </div>
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => setIsCropping(false)}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                                >
                                    İptal
                                </button>
                                <button
                                    onClick={handleCropSave}
                                    className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                                >
                                    Kırp ve Kullan
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
