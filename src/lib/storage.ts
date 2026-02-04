import { readTextFile, writeTextFile, writeFile, exists, mkdir, remove } from '@tauri-apps/plugin-fs';
import { appDataDir, join } from '@tauri-apps/api/path';
import { Product } from '../types';

const PRODUCTS_FILE = 'products.json';
const IMAGES_DIR = 'product-images';
const CONFIG_FILE = 'config.json';

// Helper to initialize storage directory
async function initStorage() {
    try {
        const appDataDirPath = await appDataDir();
        const imagesDir = await join(appDataDirPath, IMAGES_DIR);

        // Use standard fs exists/mkdir with absolute paths (no baseDir option needed if path is absolute)
        // However, the plugin-fs APIs with absolute paths might behave differently in v2 
        // regarding the 'baseDir' argument. If we pass an absolute path, we usually omit baseDir 
        // OR we must ensure the scope allows it (which we just did with $APPLOCALDATA).

        // Note: For absolute paths, do not pass baseDir.
        const imagesExists = await exists(imagesDir);
        if (!imagesExists) {
            await mkdir(imagesDir, { recursive: true });
        }
    } catch (e) {
        console.error("Failed to init storage:", e);
    }
}

export async function getProducts(): Promise<Product[]> {
    await initStorage();
    try {
        const appDataDirPath = await appDataDir();
        const productsFile = await join(appDataDirPath, PRODUCTS_FILE);
        const content = await readTextFile(productsFile);
        return JSON.parse(content);
    } catch (e) {
        return [];
    }
}

async function writeProducts(products: Product[]) {
    const appDataDirPath = await appDataDir();
    const productsFile = await join(appDataDirPath, PRODUCTS_FILE);
    await writeTextFile(productsFile, JSON.stringify(products, null, 2));
}

export async function updateProduct(id: string, updateData: { name?: string }, newImageData?: Uint8Array): Promise<Product> {
    const products = await getProducts();
    const index = products.findIndex(p => p.id === id);
    if (index === -1) throw new Error("Ürün bulunamadı");

    const product = products[index];

    if (updateData.name && updateData.name.toLowerCase() !== product.name.toLowerCase()) {
        if (products.some(p => p.id !== id && p.name.toLowerCase() === updateData.name!.toLowerCase())) {
            throw new Error("Bu isimde başka bir ürün mevcut!");
        }
        product.name = updateData.name;
    }

    if (newImageData) {
        const appDataDirPath = await appDataDir();
        const oldImagePath = product.imagePath;

        // New image will be PNG
        const newImageName = `${id}.png`;
        const newImagePath = await join(appDataDirPath, IMAGES_DIR, newImageName);

        await writeFile(newImagePath, newImageData);
        product.imagePath = newImagePath;

        // Clean up old file if the path is different (e.g. if it was a jpg before)
        if (oldImagePath !== newImagePath) {
            try {
                // Determine if old file exists and is not the same as new file
                // (Though with different extensions they are definitely different files)
                if (await exists(oldImagePath)) {
                    await remove(oldImagePath);
                }
            } catch (e) {
                console.warn("Could not delete old image file:", oldImagePath, e);
            }
        }
    }

    products[index] = product;
    await writeProducts(products);
    return product;
}

export async function saveProduct(product: Omit<Product, 'id' | 'createdAt' | 'imagePath'>, imageData: Uint8Array): Promise<Product> {
    await initStorage();
    const products = await getProducts();

    if (products.some(p => p.name.toLowerCase() === product.name.toLowerCase())) {
        throw new Error("Bu isimde bir ürün zaten mevcut!");
    }

    const id = crypto.randomUUID();
    const newImageName = `${id}.png`; // Move to PNG for transparency support

    const appDataDirPath = await appDataDir();
    const destinationAbsPath = await join(appDataDirPath, IMAGES_DIR, newImageName);
    const productsFile = await join(appDataDirPath, PRODUCTS_FILE);

    await writeFile(destinationAbsPath, imageData);

    const newProduct: Product = {
        id,
        name: product.name,
        imagePath: destinationAbsPath,
        createdAt: new Date().toISOString(),
    };

    products.push(newProduct);

    await writeTextFile(productsFile, JSON.stringify(products, null, 2));

    return newProduct;
}

export async function deleteProduct(id: string): Promise<void> {
    const products = await getProducts();
    const updatedProducts = products.filter(p => p.id !== id);

    const appDataDirPath = await appDataDir();
    const productsFile = await join(appDataDirPath, PRODUCTS_FILE);

    await writeTextFile(productsFile, JSON.stringify(updatedProducts, null, 2));
}

export async function clearAllData(): Promise<void> {
    const appDataDirPath = await appDataDir();
    const productsFile = await join(appDataDirPath, PRODUCTS_FILE);
    const imagesDir = await join(appDataDirPath, IMAGES_DIR);

    if (await exists(productsFile)) {
        await remove(productsFile);
    }

    if (await exists(imagesDir)) {
        await remove(imagesDir, { recursive: true });
    }

    const configFile = await join(appDataDirPath, CONFIG_FILE);
    if (await exists(configFile)) {
        await remove(configFile);
    }
}

export async function getStoreName(): Promise<string | null> {
    const appDataDirPath = await appDataDir();
    const configFile = await join(appDataDirPath, CONFIG_FILE);

    if (await exists(configFile)) {
        try {
            const content = await readTextFile(configFile);
            const config = JSON.parse(content);
            return config.storeName || null;
        } catch (e) {
            return null;
        }
    }
    return null;
}

export async function setStoreName(name: string): Promise<void> {
    const appDataDirPath = await appDataDir();
    const configFile = await join(appDataDirPath, CONFIG_FILE);

    await initStorage();
    await writeTextFile(configFile, JSON.stringify({ storeName: name }));
}
