import { beforeEach, describe, expect, test, vi } from "vitest";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    vi.resetModules();
    fetchMock.resetMocks();
    window.localStorage.clear();
    document.body.innerHTML = "";
    window.history.replaceState({}, "", "/betaling-bevestiging.html");
});

function renderBevestigingDom(): void {
    document.body.innerHTML = `
        <div id="bevestiging-laden"></div>
        <div id="bevestiging-succes" style="display: none;">
            <p id="bevestiging-ordernummer"></p>
        </div>
        <div id="bevestiging-mislukt" style="display: none;"></div>
    `;
}

async function waitFor(predicate: () => boolean, maxAttempts: number = 20): Promise<void> {
    for (let attempt: number = 0; attempt < maxAttempts; attempt++) {
        if (predicate()) {
            return;
        }

        await new Promise(resolve => setTimeout(resolve, 0));
    }

    throw new Error("Expected condition was not met in time.");
}

describe("betaling-bevestiging page", () => {
    test("shows the exact order number after a successful payment", async () => {
        renderBevestigingDom();
        window.localStorage.setItem("questoria-cart", JSON.stringify([
            {
                gameId: 1,
                title: "Elden Ring",
                description: "Open world RPG",
                price: 49.95,
                image: null,
                quantity: 1,
            },
        ]));
        window.history.replaceState({}, "", "/betaling-bevestiging.html?orderId=321");
        fetchMock.mockResponseOnce(JSON.stringify({
            orderId: 321,
            status: "paid",
            orderNumber: "ORD-20260513-321",
        }));

        await import("@web/pages/betaling-bevestiging");
        await waitFor(() => {
            const successElement: HTMLDivElement | null = document.querySelector("#bevestiging-succes");

            return successElement?.style.display === "block";
        });

        const orderNumberElement: HTMLParagraphElement | null = document.querySelector("#bevestiging-ordernummer");
        expect(orderNumberElement?.textContent).toContain("ORD-20260513-321");
        expect(window.localStorage.getItem("questoria-cart")).toBe("[]");
    });
});
