import { IPriceService, ProductPrice } from "@api/interfaces/IPriceService";

type ProductPriceApiResponse = {
    productId: string;
    price: number;
    currency: string;
    validUntil: string;
};

/**
 * Resolves product prices for the webshop.
 */
export class PriceService implements IPriceService {
    private readonly _priceServiceBaseUrl: string =
        process.env.PRODUCT_PRICE_SERVICE_URL ?? "http://localhost:8080/api";

    private readonly _timeoutMs: number = Number(process.env.PRODUCT_PRICE_SERVICE_TIMEOUT_MS ?? 2500);

    private getCandidateBaseUrls(): string[] {
        const baseUrls: string[] = [
            this._priceServiceBaseUrl,
            "http://localhost:8080/api",
            "http://localhost:8081/api",
            "http://product-price:8080/api",
        ];

        return baseUrls.filter((baseUrl: string, index: number) => baseUrls.indexOf(baseUrl) === index);
    }

    private buildPriceUrl(baseUrl: string, productId: number): string {
        const normalizedBaseUrl: string = baseUrl.endsWith("/")
            ? baseUrl.slice(0, -1)
            : baseUrl;

        return `${normalizedBaseUrl}/productprices/${productId}`;
    }

    private async fetchExternalPrices(productId: number): Promise<ProductPriceApiResponse[]> {
        const candidateBaseUrls: string[] = this.getCandidateBaseUrls();

        for (const candidateBaseUrl of candidateBaseUrls) {
            const controller: AbortController = new AbortController();
            const timeoutId: NodeJS.Timeout = setTimeout(() => controller.abort(), this._timeoutMs);

            try {
                const response: Response = await fetch(this.buildPriceUrl(candidateBaseUrl, productId), {
                    method: "GET",
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(`price-service-http-${response.status}`);
                }

                return (await response.json()) as ProductPriceApiResponse[];
            }
            catch {
                continue;
            }
            finally {
                clearTimeout(timeoutId);
            }
        }

        throw new Error("price-service-unavailable");
    }

    private createFallbackPrice(fallbackPrice: number): ProductPrice {
        return {
            amount: fallbackPrice,
            currency: "EURO",
            validUntil: null,
            isFallback: true,
        };
    }

    private mapToProductPrice(entry: ProductPriceApiResponse | undefined, fallbackPrice: number): ProductPrice {
        if (
            !entry ||
            typeof entry.price !== "number" ||
            !Number.isFinite(entry.price) ||
            typeof entry.currency !== "string" ||
            entry.currency.trim() === ""
        ) {
            return this.createFallbackPrice(fallbackPrice);
        }

        return {
            amount: entry.price,
            currency: entry.currency,
            validUntil: typeof entry.validUntil === "string" && entry.validUntil.trim() !== "" ? entry.validUntil : null,
            isFallback: false,
        };
    }

    /**
     * Returns the current product price or a safe fallback when the external service fails.
     */
    public async getPriceForProduct(productId: number, fallbackPrice: number): Promise<ProductPrice> {
        try {
            const prices: ProductPriceApiResponse[] = await this.fetchExternalPrices(productId);

            return this.mapToProductPrice(prices.at(0), fallbackPrice);
        }
        catch {
            return this.createFallbackPrice(fallbackPrice);
        }
    }
}
