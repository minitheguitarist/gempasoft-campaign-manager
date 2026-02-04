import { appDataDir, join } from '@tauri-apps/api/path';
import { readTextFile, readFile, writeFile, exists, mkdir } from '@tauri-apps/plugin-fs';
import { save, open } from '@tauri-apps/plugin-dialog';
import JSZip from 'jszip';
import { Product } from '../types';

const PRODUCTS_FILE = 'products.json';
const IMAGES_DIR = 'product-images';

export async function createBackup(): Promise<boolean> {
    try {
        const zip = new JSZip();

        // 1. Get Paths
        const appDataDirPath = await appDataDir();
        const productsFile = await join(appDataDirPath, PRODUCTS_FILE);
        const imagesDir = await join(appDataDirPath, IMAGES_DIR);

        // 2. Add products.json
        if (await exists(productsFile)) {
            const productsContent = await readTextFile(productsFile);
            zip.file(PRODUCTS_FILE, productsContent);

            // Parse to get image list
            const products: Product[] = JSON.parse(productsContent);
            const imgFolder = zip.folder(IMAGES_DIR);

            // 3. Add Images
            if (imgFolder) {
                for (const product of products) {
                    try {
                        // Product has absolute path. We need to read it.
                        if (await exists(product.imagePath)) {
                            const imgData = await readFile(product.imagePath);
                            // Get filename from path (e.g. /foo/bar/uuid.png -> uuid.png)
                            // Handle both forward and backward slashes just in case
                            const filename = product.imagePath.split(/[/\\]/).pop();
                            if (filename) {
                                imgFolder.file(filename, imgData);
                            }
                        }
                    } catch (err) {
                        console.warn(`Could not backup image for ${product.name}:`, err);
                    }
                }
            }
        } else {
            console.warn("products.json not found, creating empty backup.");
        }

        // 4. Generate ZIP
        const content = await zip.generateAsync({ type: "uint8array" });

        // 5. Save Dialog
        const defaultName = `gempa-yedek-${new Date().toISOString().slice(0, 10)}.zip`;
        const filePath = await save({
            filters: [{
                name: 'Gempa Yedek Dosyası',
                extensions: ['zip']
            }],
            defaultPath: defaultName
        });

        if (filePath) {
            await writeFile(filePath, content);
            return true;
        }

        return false;
    } catch (e) {
        console.error("Backup failed", e);
        throw e;
    }
}

export async function restoreBackup(): Promise<boolean> {
    try {
        // 1. Select File
        const selectedPath = await open({
            multiple: false,
            directory: false,
            filters: [{
                name: 'Zip Dosyası',
                extensions: ['zip']
            }]
        });

        if (!selectedPath) return false;

        const appDataDirPath = await appDataDir();
        const destImagesDir = await join(appDataDirPath, IMAGES_DIR);
        const destProductsFile = await join(appDataDirPath, PRODUCTS_FILE);

        // Ensure images dir exists
        if (!(await exists(destImagesDir))) {
            await mkdir(destImagesDir, { recursive: true });
        }

        // 2. Read ZIP
        const zipData = await readFile(selectedPath as string);
        const zip = await JSZip.loadAsync(zipData);

        // 3. Restore Images first (so they exist when we write metadata)
        const imgFolder = zip.folder(IMAGES_DIR);
        if (imgFolder) {
            // Get all files in the folder
            const files: { name: string, obj: JSZip.JSZipObject }[] = [];
            imgFolder.forEach((relativePath, file) => {
                files.push({ name: relativePath, obj: file });
            });

            for (const { name, obj } of files) {
                if (!obj.dir) {
                    const content = await obj.async("uint8array");
                    // name is relative path inside folder e.g. "uuid.png"
                    // We need to construct absolute destination path
                    const destPath = await join(destImagesDir, name);
                    await writeFile(destPath, content);
                }
            }
        }

        // 4. Restore products.json and rewrite paths
        const productsFile = zip.file(PRODUCTS_FILE);
        if (productsFile) {
            const productsContent = await productsFile.async("string");
            const products: Product[] = JSON.parse(productsContent);

            // Update paths to point to THIS machine
            const updatedProducts = await Promise.all(products.map(async (p) => {
                const filename = p.imagePath.split(/[/\\]/).pop();
                if (filename) {
                    const newPath = await join(destImagesDir, filename);
                    return { ...p, imagePath: newPath };
                }
                return p;
            }));

            await writeFile(destProductsFile, new TextEncoder().encode(JSON.stringify(updatedProducts, null, 2)));
        }

        return true;
    } catch (e) {
        console.error("Restore failed", e);
        throw e;
    }
}
