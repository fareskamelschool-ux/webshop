export type ProductPrice = {
    amount: number;
    currency: string;
    validUntil: string | null;
    isFallback: boolean;
};

/**
 * Contract for resolving a product price for the webshop.
 */
@Interface
export abstract class IPriceService {
    public abstract getPriceForProduct(productId: number, fallbackPrice: number): Promise<ProductPrice>;
}
