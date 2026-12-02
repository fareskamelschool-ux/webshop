import userEvent, { UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { NavigationComponent } from "@web/components/NavigationComponent";
import { AuthService } from "@web/services/AuthService";
import { createMockWindowLocation, deepQuerySelector } from "../__helpers__/web.helpers";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    window.localStorage.clear();
    document.body.innerHTML = "";
});

describe("NavigationComponent", () => {
    test("logs out the current customer from the navigation", async () => {
        const locationMock: Location = createMockWindowLocation();
        locationMock.origin = "http://localhost";
        locationMock.pathname = "/account.html";
        locationMock.search = "";
        locationMock.hash = "";

        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-1",
            customer: {
                customerId: 7,
                email: "player@example.com",
                name: "Player One",
            },
        }));
        fetchMock.mockResponseOnce("", { status: 204 });

        const component: NavigationComponent = new NavigationComponent();
        document.body.append(component);

        const logoutButton: HTMLElement = deepQuerySelector(document, "#logout-button")!;
        const user: UserEvent = userEvent.setup();
        await user.click(logoutButton);

        await waitFor(() => window.localStorage.getItem("questoria-auth") === null);

        expect(fetchMock).toHaveBeenCalledWith("/session", expect.objectContaining({
            method: "DELETE",
        }));
        expect(locationMock.href).toBe("/login.html");
        expect(AuthService.prototype.getCurrentCustomer.call(new AuthService())).toBeNull();
    });
});

async function waitFor(predicate: () => boolean, maxAttempts: number = 10): Promise<void> {
    for (let attempt: number = 0; attempt < maxAttempts; attempt++) {
        if (predicate()) {
            return;
        }

        await new Promise(resolve => setTimeout(resolve, 0));
    }

    throw new Error("Expected condition was not met in time.");
}
