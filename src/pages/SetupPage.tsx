import { useState } from 'react';
import { setStoreName } from '../lib/storage';
import { Store } from 'lucide-react';

interface SetupPageProps {
    onComplete: (name: string) => void;
}

export default function SetupPage({ onComplete }: SetupPageProps) {
    const [name, setName] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            setError("Lütfen bir dükkan ismi giriniz.");
            return;
        }

        try {
            await setStoreName(name.trim());
            onComplete(name.trim());
        } catch (err) {
            console.error(err);
            setError("Kaydedilirken bir hata oluştu.");
        }
    };

    return (
        <div className="flex h-screen w-full items-center justify-center bg-emerald-900 text-slate-800">
            <div className="bg-white p-10 rounded-2xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in duration-500">
                <div className="flex justify-center mb-6">
                    <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                        <Store size={40} />
                    </div>
                </div>

                <h1 className="text-2xl font-bold text-center text-emerald-900 mb-2">Hoş Geldiniz!</h1>
                <p className="text-center text-gray-500 mb-8">
                    Başlamadan önce lütfen dükkanınızın ismini giriniz. Bu isim broşürlerde görünecektir.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Dükkan İsmi</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                setError("");
                            }}
                            placeholder="Örn: Gempa Gross"
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                            autoFocus
                        />
                        {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
                    </div>

                    <button
                        type="submit"
                        className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-lg shadow-emerald-200 transition transform active:scale-95"
                    >
                        Başla
                    </button>
                </form>
            </div>
        </div>
    );
}
