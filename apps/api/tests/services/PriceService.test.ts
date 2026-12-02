import { beforeEach, describe, expect, test, vi } from "vitest";
import { PriceService } from "@api/services/PriceService";
import { ProductPrice } from "@api/interfaces/IPriceService";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    fetchMock.resetMocks();
});

function restoreEnvValue(name: "PRODUCT_PRICE_SERVICE_URL", value: string | undefined): void {
    if (value === undefined) {
        Reflect.deleteProperty(process.env, name);

        return;
    }

    process.env[name] = value;
}

describe("PriceService", () => {
    test("maps a valid third-party price response", async () => {
        const priceService: PriceService = new PriceService();

        fetchMock.mockResponseOnce(JSON.stringify([
            {
                productId: "123",
                price: 25.99,
                currency: "EURO",
                validUntil: "2026-05-14T13:00:05.145+00:00",
            },
        ]));

        const price: ProductPrice = await priceService.getPriceForProduct(123, 19.99);

        expect(fetchMock).toHaveBeenCalledWith(
            "http://localhost:8080/api/productprices/123",
            expect.objectContaining({ method: "GET" })
        );
        expect(price).toEqual({
            amount: 25.99,
            currency: "EURO",
            validUntil: "2026-05-14T13:00:05.145+00:00",
            isFallback: false,
        });
    });

    test("falls back to the local host port when the configured price service is unavailable", async () => {
        const originalPriceServiceUrl: string | undefined = process.env.PRODUCT_PRICE_SERVICE_URL;
        process.env.PRODUCT_PRICE_SERVICE_URL = "http://product-price:8080/api";

        try {
            const priceService: PriceService = new PriceService();

            fetchMock.mockRejectOnce(new Error("network-error"));
            fetchMock.mockRejectOnce(new Error("network-error"));
            fetchMock.mockResponseOnce(JSON.stringify([
                {
                    productId: "123",
                    price: 26.49,
                    currency: "EURO",
                    validUntil: "2026-05-20T10:00:00.000+00:00",
                },
            ]));

            const price: ProductPrice = await priceService.getPriceForProduct(123, 19.99);

            expect(fetchMock).toHaveBeenNthCalledWith(
                1,
                "http://product-price:8080/api/productprices/123",
                expect.objectContaining({ method: "GET" })
            );
            expect(fetchMock).toHaveBeenNthCalledWith(
                2,
                "http://localhost:8080/api/productprices/123",
                expect.objectContaining({ method: "GET" })
            );
            expect(fetchMock).toHaveBeenNthCalledWith(
                3,
                "http://localhost:8081/api/productprices/123",
                expect.objectContaining({ method: "GET" })
            );
            expect(price).toEqual({
                amount: 26.49,
                currency: "EURO",
                validUntil: "2026-05-20T10:00:00.000+00:00",
                isFallback: false,
            });
        }
        finally {
            restoreEnvValue("PRODUCT_PRICE_SERVICE_URL", originalPriceServiceUrl);
        }
    });

    test("returns the fallback price when the third-party request fails", async () => {
        const priceService: PriceService = new PriceService();

        fetchMock.mockReject(new Error("network-error"));

        const price: ProductPrice = await priceService.getPriceForProduct(123, 19.99);

        expect(price).toEqual({
            amount: 19.99,
            currency: "EURO",
            validUntil: null,
            isFallback: true,
        });
    });
});
