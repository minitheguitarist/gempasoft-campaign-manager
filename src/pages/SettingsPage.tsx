import { useState } from "react";
import { Download, Upload, CheckCircle, AlertCircle, Trash2 } from "lucide-react";
import { createBackup, restoreBackup } from "../lib/backup";
import { clearAllData } from "../lib/storage";
import { ask } from "@tauri-apps/plugin-dialog";

export default function SettingsPage() {
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<"idle" | "success" | "error" | "restored">("idle");
    const [message, setMessage] = useState("");

    async function handleBackup() {
        setLoading(true);
        setStatus("idle");
        try {
            const success = await createBackup();
            if (success) {
                setStatus("success");
                setMessage("Yedekleme başarıyla tamamlandı!");
            } else {
                // User cancelled save dialog
                setStatus("idle");
            }
        } catch (e) {
            console.error(e);
            setStatus("error");
            setMessage("Yedekleme sırasında bir hata oluştu.");
        } finally {
            setLoading(false);
        }
    }

    async function handleRestore() {
        const confirmRestore = await ask("Yedek dosyası geri yüklendiğinde mevcut verilerin üzerine yazılacaktır. Devam etmek istiyor musunuz?", {
            title: "Geri Yükle",
            kind: "warning"
        });

        if (!confirmRestore) return;

        setLoading(true);
        setStatus("idle");
        try {
            const success = await restoreBackup();
            if (success) {
                setStatus("restored");
                setMessage("Geri yükleme başarılı! Lütfen değişikliklerin görünmesi için uygulamayı yeniden başlatın veya sayfayı yenileyin.");
            } else {
                // User cancelled open dialog
                setStatus("idle");
            }
        } catch (e) {
            console.error(e);
            setStatus("error");
            setMessage("Geri yükleme başarısız oldu. Dosya bozuk veya uyumsuz olabilir.");
        } finally {
            setLoading(false);
        }
    }

    async function handleReset() {
        const confirmReset = await ask("DİKKAT! Bu işlem geri alınamaz.\n\nTüm ürünler ve resimler kalıcı olarak silinecektir.\nDevam etmek istediğinize emin misiniz?", {
            title: "FABRİKA AYARLARINA DÖN",
            kind: "error"
        });

        if (!confirmReset) return;

        // Double confirmation
        const doubleConfirm = await ask("Gerçekten emin misiniz? Tüm verileriniz kaybolacak!", {
            title: "SON UYARI",
            kind: "error"
        });

        if (!doubleConfirm) return;

        setLoading(true);
        setStatus("idle");
        try {
            await clearAllData();
            setStatus("success");
            setMessage("Tüm veriler başarıyla silindi. Uygulama yeniden başlatılıyor...");

            // Reload page after a short delay
            setTimeout(() => {
                window.location.reload();
            }, 2000);
        } catch (e: any) {
            console.error(e);
            setStatus("error");
            setMessage("Sıfırlama işlemi sırasında bir hata oluştu: " + (e.message || String(e)));
            setLoading(false);
        }
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div>
                <h2 className="text-2xl font-bold text-emerald-800">Veri Yedekleme & Geri Yükleme</h2>
                <p className="text-gray-500 mt-1">Verilerinizi güvenle saklayın ve ihtiyaç duyduğunuzda geri yükleyin.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* Backup Card */}
                <div className="bg-white p-8 rounded-xl shadow-sm border border-emerald-100 flex flex-col items-center text-center hover:shadow-md transition group">
                    <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition">
                        <Download className="text-emerald-600 w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">Yedekle</h3>
                    <p className="text-gray-500 mb-8 text-sm">
                        Tüm ürünlerinizi ve görsellerinizi tek bir zip dosyası olarak bilgisayarınıza kaydeder.
                    </p>
                    <button
                        onClick={handleBackup}
                        disabled={loading}
                        className="mt-auto w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition disabled:opacity-50"
                    >
                        {loading ? 'İşleniyor...' : 'Yedeği İndir'}
                    </button>
                </div>

                {/* Restore Card */}
                <div className="bg-white p-8 rounded-xl shadow-sm border border-blue-100 flex flex-col items-center text-center hover:shadow-md transition group">
                    <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition">
                        <Upload className="text-blue-600 w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">Geri Yükle</h3>
                    <p className="text-gray-500 mb-8 text-sm">
                        Daha önce indirdiğiniz yedek dosyasını seçerek verilerinizi geri yükleyin.
                        <br /><span className="text-red-500 text-xs font-semibold">(Mevcut verilerin üzerine yazılır!)</span>
                    </p>
                    <button
                        onClick={handleRestore}
                        disabled={loading}
                        className="mt-auto w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50"
                    >
                        {loading ? 'İşleniyor...' : 'Yedek Yükle'}
                    </button>
                </div>
            </div>

            {/* Status Messages */}
            {status !== "idle" && (
                <div className={`p-4 rounded-lg flex items-center gap-3 animate-in fade-in slide-in-from-top-4 ${status === "error" ? "bg-red-50 text-red-700 border border-red-200" :
                    status === "restored" ? "bg-blue-50 text-blue-700 border border-blue-200" :
                        "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    }`}>
                    {status === "error" ? <AlertCircle className="w-6 h-6" /> : <CheckCircle className="w-6 h-6" />}
                    <span className="font-medium">{message}</span>
                </div>
            )}

            {/* Danger Zone */}
            <div className="mt-12 border border-red-200 rounded-xl overflow-hidden mb-12">
                <div className="bg-red-50 p-4 border-b border-red-200 flex items-center gap-2 text-red-800">
                    <AlertCircle className="w-5 h-5" />
                    <h3 className="font-bold">Tehlikeli Alan</h3>
                </div>
                <div className="p-6 bg-white flex flex-col md:flex-row items-center justify-between gap-6">
                    <div>
                        <h4 className="font-bold text-gray-900 mb-1">Tüm Verileri Sıfırla</h4>
                        <p className="text-sm text-gray-500">
                            Bu işlem kayıtlı tüm ürünleri ve görselleri kalıcı olarak siler.
                            <br />Bu işlem geri alınamaz!
                        </p>
                    </div>
                    <button
                        onClick={handleReset}
                        disabled={loading}
                        className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold transition disabled:opacity-50 flex items-center gap-2 whitespace-nowrap shadow-sm hover:shadow-md"
                    >
                        <Trash2 className="w-5 h-5" />
                        Fabrika Ayarlarına Dön
                    </button>
                </div>
            </div>
        </div>
    );
}
