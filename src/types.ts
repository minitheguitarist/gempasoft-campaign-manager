export interface Product {
    id: string;
    name: string;
    imagePath: string; // Yerel dosya sistemi yolu (tauri://localhost/... veya absolute path)
    createdAt: string;
}

export interface BrochureItem {
    id: string; // unique item id
    productId: string;
    product: Product;
    oldPrice: number;
    newPrice: number;
    discountRate?: number;
    showDiscountRate?: boolean;
    isDiscount?: boolean;
}
