import userEvent, { UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { Game } from "@shared/types";
import { ProductDetailPageComponent } from "@web/components/ProductDetailPageComponent";
import { GameService } from "@web/services/GameService";
import { ReviewService } from "@web/services/ReviewService";
import { createMockWindowLocation, deepQuerySelector } from "../__helpers__/web.helpers";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    window.localStorage.clear();
    document.body.innerHTML = "";
});

describe("ProductDetailPageComponent", () => {
    test("adds a digital product once and shows info feedback when clicked again", async () => {
        const game: Game = {
            gameId: 10,
            sku: "LSG-010",
            title: "Elden Ring",
            description: "Open world RPG",
            price: 49.95,
            stock: 25,
            image: "https://example.com/elden-ring.jpg",
            url: "https://example.com/elden-ring",
            rating: 4.8,
            ageRating: "18+",
            isBestseller: 1,
            isOnSale: 0,
        };

        const locationMock: Location = createMockWindowLocation();
        Object.defineProperty(locationMock, "origin", { value: "http://localhost" });
        locationMock.pathname = "/product-detail.html";
        locationMock.search = "?id=10";
        locationMock.hash = "";

        vi.spyOn(GameService.prototype, "getGameById").mockResolvedValue(game);
        vi.spyOn(GameService.prototype, "getGames").mockResolvedValue([game]);
        vi.spyOn(ReviewService.prototype, "getReviewsByGameId").mockResolvedValue([]);

        const component: ProductDetailPageComponent = new ProductDetailPageComponent();
        document.body.append(component);

        await waitFor(() => deepQuerySelector(document, "#add-to-cart-button") !== null);

        const user: UserEvent = userEvent.setup();
        const firstAddButton: HTMLElement = deepQuerySelector(document, "#add-to-cart-button")!;
        await user.click(firstAddButton);

        await waitFor(() => {
            const rawCart: string | null = window.localStorage.getItem("questoria-cart");

            if (!rawCart) {
                return false;
            }

            const items: Array<{ gameId: number }> = JSON.parse(rawCart) as Array<{ gameId: number }>;

            return items.length === 1 && items[0].gameId === 10;
        });

        const secondAddButton: HTMLElement = deepQuerySelector(document, "#add-to-cart-button")!;
        await user.click(secondAddButton);

        await waitFor(() => {
            const feedback: HTMLElement | null = deepQuerySelector(document, ".cart-feedback-info");

            return feedback !== null && feedback.textContent.includes("staat al in je winkelmand");
        });

        const rawCartAfterSecondClick: string | null = window.localStorage.getItem("questoria-cart");
        expect(rawCartAfterSecondClick).toBeTruthy();

        const cartItemsAfterSecondClick: Array<{ gameId: number }> = JSON.parse(rawCartAfterSecondClick!) as Array<{ gameId: number }>;
        expect(cartItemsAfterSecondClick).toHaveLength(1);
        expect(cartItemsAfterSecondClick[0].gameId).toBe(10);
    });

    test("shows a fallback message when the backend returns a fallback price", async () => {
        const game: Game = {
            gameId: 11,
            sku: "LSG-011",
            title: "Hogwarts Legacy",
            description: "Fantasy adventure",
            price: 39.95,
            priceCurrency: "EURO",
            priceValidUntil: null,
            hasFallbackPrice: true,
            stock: 15,
            image: "https://example.com/hogwarts-legacy.jpg",
            url: "https://example.com/hogwarts-legacy",
            rating: 4.4,
            ageRating: "12+",
            isBestseller: 0,
            isOnSale: 1,
        };

        const locationMock: Location = createMockWindowLocation();
        Object.defineProperty(locationMock, "origin", { value: "http://localhost" });
        locationMock.pathname = "/product-detail.html";
        locationMock.search = "?id=11";
        locationMock.hash = "";

        vi.spyOn(GameService.prototype, "getGameById").mockResolvedValue(game);
        vi.spyOn(GameService.prototype, "getGames").mockResolvedValue([game]);
        vi.spyOn(ReviewService.prototype, "getReviewsByGameId").mockResolvedValue([]);

        const component: ProductDetailPageComponent = new ProductDetailPageComponent();
        document.body.append(component);

        await waitFor(() => {
            const fallbackMessage: HTMLElement | null = deepQuerySelector(document, ".price-status-warning");
            const price: HTMLElement | null = deepQuerySelector(document, ".price");

            return fallbackMessage !== null && price !== null;
        });

        const fallbackMessage: HTMLElement = deepQuerySelector(document, ".price-status-warning")!;
        const price: HTMLElement = deepQuerySelector(document, ".price")!;

        expect(price.textContent).toContain("39,95");
        expect(fallbackMessage.textContent).toContain("fallbackprijs");
    });

    test("shows the hero and supporting sections without extra detail cards", async () => {
        const game: Game = {
            gameId: 12,
            sku: "LSG-012",
            title: "Forza Horizon 5",
            description: "Racing game met overzichtelijke productinformatie",
            price: 59.99,
            priceCurrency: "EURO",
            priceValidUntil: "2026-12-31T23:59:59.000Z",
            stock: 8,
            image: "https://example.com/forza-horizon-5.jpg",
            url: "https://example.com/forza-horizon-5",
            rating: 4.6,
            ageRating: "3+",
            isBestseller: 0,
            isOnSale: 1,
        };

        const locationMock: Location = createMockWindowLocation();
        Object.defineProperty(locationMock, "origin", { value: "http://localhost" });
        locationMock.pathname = "/product-detail.html";
        locationMock.search = "?id=12";
        locationMock.hash = "";

        vi.spyOn(GameService.prototype, "getGameById").mockResolvedValue(game);
        vi.spyOn(GameService.prototype, "getGames").mockResolvedValue([game]);
        vi.spyOn(ReviewService.prototype, "getReviewsByGameId").mockResolvedValue([]);

        const component: ProductDetailPageComponent = new ProductDetailPageComponent();
        document.body.append(component);

        await waitFor(() => deepQuerySelector(document, ".reviews-section") !== null);

        expect(deepQuerySelector(document, "#product-overview-heading")?.textContent).toBe("Forza Horizon 5");
        expect(deepQuerySelector(document, ".media-card")).not.toBeNull();
        expect(deepQuerySelector(document, ".info-card")).not.toBeNull();
        expect(deepQuerySelector(document, ".reviews-section")).not.toBeNull();
        expect(deepQuerySelector(document, ".related-products-section")).not.toBeNull();
        expect(deepQuerySelector(document, ".details-card")).toBeNull();
        expect(deepQuerySelector(document, ".product-details-card")).toBeNull();
        expect(deepQuerySelector(document, ".product-description-card")).toBeNull();
    });
});

async function waitFor(predicate: () => boolean, maxAttempts: number = 20): Promise<void> {
    for (let attempt: number = 0; attempt < maxAttempts; attempt++) {
        if (predicate()) {
            return;
        }

        await new Promise(resolve => setTimeout(resolve, 0));
    }

    throw new Error("Expected condition was not met in time.");
}
