import { beforeEach, describe, expect, test, vi } from "vitest";
import { deepQuerySelector } from "../__helpers__/web.helpers";

import { Game } from "@shared/types";
import { IndexPageComponent } from "@web/pages";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
});

async function waitForElement(selector: string): Promise<HTMLElement> {
    for (let attempt: number = 0; attempt < 50; attempt++) {
        const element: HTMLElement | null = deepQuerySelector(document, selector);

        if (element) {
            return element;
        }

        await new Promise(resolve => setTimeout(resolve, 20));
    }

    throw new Error(`Element not found for selector: ${selector}`);
}

describe("Index page", () => {
    test("page should render games from the webshop API", async () => {
        fetchMock.mockResponseOnce(JSON.stringify(<Game[]>[
            {
                gameId: 1,
                sku: "LSG-test-1",
                title: "Test Game One",
                description: "Test description one",
                price: 29.99,
                stock: 10,
                image: "https://example.com/game-one.png",
                url: "https://example.com/game-one",
                rating: 4.5,
                ageRating: "18+",
                isBestseller: 1,
                isOnSale: 0,
            },
            {
                gameId: 2,
                sku: "LSG-test-2",
                title: "Test Game Two",
                description: "Test description two",
                price: 39.99,
                stock: 8,
                image: "https://example.com/game-two.png",
                url: "https://example.com/game-two",
                rating: 4.2,
                ageRating: "18+",
                isBestseller: 1,
                isOnSale: 1,
            },
            {
                gameId: 3,
                sku: "LSG-test-3",
                title: "Test Game Three",
                description: "Test description three",
                price: 49.99,
                stock: 12,
                image: "https://example.com/game-three.png",
                url: "https://example.com/game-three",
                rating: 4.8,
                ageRating: "16+",
                isBestseller: 1,
                isOnSale: 0,
            },
        ]));

        const page: IndexPageComponent = new IndexPageComponent();
        document.body.append(page);

        const heading: HTMLElement = await waitForElement("h1");
        const searchInput: HTMLElement = await waitForElement("input");
        const footerText: HTMLElement = await waitForElement(".footer-bottom p");
        const homePage: HTMLElement = await waitForElement("webshop-home-page");
        const carouselComponents: NodeListOf<Element> = homePage.shadowRoot!.querySelectorAll("webshop-game-carousel");
        const bestsellersCarousel: Element | undefined = Array.from(carouselComponents).find(
            (carousel: Element) => carousel.getAttribute("title") === "Bestsellers"
        );
        const allGamesCarousel: Element | undefined = Array.from(carouselComponents).find(
            (carousel: Element) => carousel.getAttribute("title") === "Alle games"
        );
        const saleFlags: NodeListOf<Element> = homePage.shadowRoot!.querySelectorAll(".sale-flag");
        const bestsellerCards: NodeListOf<Element> = homePage.shadowRoot!.querySelectorAll(".bestseller-card");
        const allGameCards: NodeListOf<Element> = homePage.shadowRoot!.querySelectorAll("#all-games .product-card");

        expect(bestsellersCarousel).toBeTruthy();
        expect(allGamesCarousel).toBeTruthy();
        expect(saleFlags.length).toBeGreaterThan(0);
        expect(searchInput).toBeTruthy();
        expect(heading.innerHTML.trim()).toEqual("Welkom bij de Questoria Webshop");
        expect(bestsellerCards.length).toBeGreaterThanOrEqual(3);
        expect(allGameCards.length).toBeGreaterThanOrEqual(3);
        expect(footerText.innerHTML.trim()).toContain("Questoria Webshop");
    });

    test("page should show an empty state when no games are returned", async () => {
        fetchMock.mockResponseOnce(JSON.stringify([]));

        const page: IndexPageComponent = new IndexPageComponent();
        document.body.append(page);

        const emptyMessage: HTMLElement = await waitForElement("#all-games .state-message");
        expect(emptyMessage.innerHTML.trim()).toContain("Er zijn momenteel geen games beschikbaar");
    });

    test("page should show an error state when the API request fails", async () => {
        fetchMock.mockRejectOnce(new Error("API unavailable"));

        const page: IndexPageComponent = new IndexPageComponent();
        document.body.append(page);

        const errorMessage: HTMLElement = await waitForElement("#all-games .error-message");
        expect(errorMessage.innerHTML.trim()).toContain("De games konden niet worden geladen");
    });
});
