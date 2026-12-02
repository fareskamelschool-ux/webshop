import { beforeEach, describe, expect, test, vi } from "vitest";
import { CartService, CartSummary } from "@api/services/CartService";
import { GameService } from "@api/services/GameService";
import { Game } from "@api/services/GameService";

function createMockGame(gameId: number, title: string, price: number): Game {
    return {
        gameId,
        sku: `SKU-${gameId}`,
        title,
        description: `${title} description`,
        price,
        stock: 5,
        image: `https://example.com/${gameId}.jpg`,
        url: `https://example.com/game-${gameId}`,
        rating: null,
        ageRating: "12+",
        isBestseller: 0,
        isOnSale: 0,
    };
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    vi.restoreAllMocks();
});

describe("CartService", () => {
    test("removeItem removes an existing product from the cart", async () => {
        const cartService: CartService = new CartService();

        vi.spyOn(GameService.prototype, "getGameById").mockResolvedValue(createMockGame(10, "Test Game", 19.99));

        await cartService.addItem(1, 10, 1);

        const summary: CartSummary = cartService.removeItem(1, 10);

        expect(summary.items).toEqual([]);
        expect(summary.totalItems).toBe(0);
        expect(summary.totalPrice).toBe(0);
    });

    test("removeItem keeps remaining items and recalculates totals", async () => {
        const cartService: CartService = new CartService();

        vi.spyOn(GameService.prototype, "getGameById").mockImplementation((gameId: number): Promise<Game> => {
            if (gameId === 10) {
                return Promise.resolve(createMockGame(10, "Test Game", 19.99));
            }

            return Promise.resolve(createMockGame(20, "Second Game", 29.99));
        });

        await cartService.addItem(1, 10, 1);
        await cartService.addItem(1, 20, 1);

        const summary: CartSummary = cartService.removeItem(1, 10);

        expect(summary.items).toEqual([
            expect.objectContaining({
                gameId: 20,
                quantity: 1,
            }),
        ]);
        expect(summary.totalItems).toBe(1);
        expect(summary.totalPrice).toBe(29.99);
    });

    test("removeItem throws when the product is not in the cart", () => {
        const cartService: CartService = new CartService();

        expect(() => cartService.removeItem(1, 999)).toThrow("Item not found in cart.");
    });

    test("addItem throws when quantity is greater than one", async () => {
        const cartService: CartService = new CartService();
        vi.spyOn(GameService.prototype, "getGameById").mockResolvedValue(createMockGame(10, "Test Game", 19.99));

        await expect(cartService.addItem(1, 10, 2))
            .rejects
            .toThrow("Digital products can only be added once.");
    });

    test("addItem throws when the same game is added again", async () => {
        const cartService: CartService = new CartService();
        vi.spyOn(GameService.prototype, "getGameById").mockResolvedValue(createMockGame(10, "Test Game", 19.99));

        await cartService.addItem(1, 10, 1);

        await expect(cartService.addItem(1, 10, 1))
            .rejects
            .toThrow("Digital products can only be added once.");
    });
});
