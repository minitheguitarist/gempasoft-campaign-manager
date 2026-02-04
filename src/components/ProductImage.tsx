import { useState, useEffect } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { readFile } from "@tauri-apps/plugin-fs";

interface ProductImageProps {
    src: string;
    className?: string;
    alt?: string;
    fallbackSrc?: string;
}

export default function ProductImage({ src, className, alt, fallbackSrc }: ProductImageProps) {
    const [blobUrl, setBlobUrl] = useState<string | null>(null);
    const defaultFallback = "https://placehold.co/400x400?text=Image+Error";

    useEffect(() => {
        let active = true;

        async function loadImage() {
            if (!src) {
                if (active) setBlobUrl(null);
                return;
            }

            try {
                // If it looks like a local file path, try reading it
                const isLocalPath = src.startsWith('/') || /^[a-zA-Z]:[\/\\]/.test(src);
                const isUrl = /^(https?|blob|data):/.test(src);

                if (isUrl) {
                    if (active) setBlobUrl(src);
                } else if (isLocalPath) {
                    try {
                        const data = await readFile(src);
                        const blob = new Blob([data]);
                        const url = URL.createObjectURL(blob);
                        if (active) setBlobUrl(url);
                    } catch (readError) {
                        console.warn("readFile failed, checking if convertFileSrc works...", readError);
                        if (active) setBlobUrl(convertFileSrc(src));
                    }
                } else {
                    // Fallback for relative paths or other formats
                    if (active) setBlobUrl(convertFileSrc(src));
                }
            } catch (e) {
                console.error("Failed to load image blob:", src, e);
                // Last resort fallback
                if (active) setBlobUrl(convertFileSrc(src));
            }
        }

        loadImage();

        return () => {
            active = false;
            if (blobUrl && blobUrl.startsWith('blob:')) {
                URL.revokeObjectURL(blobUrl);
            }
        };
    }, [src]);

    const handleOnError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
        // Prevent infinite loop if fallback also fails
        const img = e.currentTarget;
        const fallback = fallbackSrc || defaultFallback;
        if (img.src !== fallback) {
            img.src = fallback;
        }
    };

    if (!src) {
        return <div className={`${className} bg-gray-100 flex items-center justify-center text-gray-400 text-xs`}>Resim Yok</div>;
    }

    if (!blobUrl) {
        return <div className={`${className} bg-gray-100 animate-pulse`} />;
    }

    return (
        <img
            src={blobUrl}
            className={className}
            alt={alt || "Product Image"}
            onError={handleOnError}
        />
    );
}
