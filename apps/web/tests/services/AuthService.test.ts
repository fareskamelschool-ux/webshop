import { beforeEach, describe, expect, test, vi } from "vitest";
import { LoginResponse } from "@shared/types";
import { AuthService } from "@web/services/AuthService";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    window.localStorage.clear();
    fetchMock.resetMocks();
});

describe("AuthService", () => {
    test("login stores the returned session and customer", async () => {
        // Arrange
        const authService: AuthService = new AuthService();

        fetchMock.mockResponseOnce(JSON.stringify({
            sessionId: "session-1",
            customer: {
                customerId: 9,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        // act
        const response: LoginResponse = await authService.login("player@example.com", "super-secret");

        // Assert
        expect(response.sessionId).toBe("session-1");
        expect(authService.isAuthenticated()).toBe(true);
        expect(authService.getSessionId()).toBe("session-1");
        expect(authService.getCurrentCustomer()?.email).toBe("player@example.com");
        expect(authService.getAuthHeaders()).toEqual({
            "x-session": "session-1",
        });
    });

    test("logout clears the stored session even when the API call succeeds", async () => {
        // Arrange
        const authService: AuthService = new AuthService();

        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-1",
            customer: {
                customerId: 9,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        fetchMock.mockResponseOnce("", { status: 204 });

        // Act
        await authService.logout();

        // Assert
        expect(authService.isAuthenticated()).toBe(false);
        expect(window.localStorage.getItem("questoria-auth")).toBeNull();
    });

    // <-- Hierboven is van Ahmet -->

    // <-- Hieronder is van Fares -->

    // arrange = zet alles klaar wat je nodig hebt
    // act = roep de functies aan die je nodig hebt
    // assert = Controlleer of het resultaat klopt

    // Test: login gooit een error met de API foutmelding bij verkeerde inloggegevens
    test("login surfaces a friendly API error message", async () => {
        // Arrange
        const authService: AuthService = new AuthService();

        // Simuleer een 401 response van de API (verkeerde inloggegevens)
        fetchMock.mockResponseOnce(JSON.stringify({
            message: "Ongeldige email of wachtwoord.",
        }), { status: 401 });

        // Act + Assert (gecombineerd omdat de actie zelf de fout gooit)
        await expect(authService.login("player@example.com", "wrong-password"))
            .rejects
            .toThrow("Ongeldige email of wachtwoord.");

        // Na mislukte login moet gebruiker NIET ingelogd zijn
        expect(authService.isAuthenticated()).toBe(false);
    });

    // Test: isAuthenticated geeft false terug als er geen token in localStorage zit
    test("isAuthenticated geeft false terug als localStorage leeg is", () => {
        // Arrange
        const authService: AuthService = new AuthService();
        window.localStorage.clear(); // Simuleert een uitgelogde gebruiker

        // Act
        const result: boolean = authService.isAuthenticated();

        // Assert
        expect(result).toBe(false);
    });

    // Test: getAuthHeaders geeft {} terug als er geen token aanwezig is
    test("getAuthHeaders geeft een leeg object terug als de gebruiker niet ingelogd is", () => {
        // Arrange
        const authService: AuthService = new AuthService();
        window.localStorage.clear(); // Geen JWT token = geen Authorization header

        // Act
        const headers: Record<string, string> = authService.getAuthHeaders();

        // Assert — leeg object want geen token aanwezig
        expect(headers).toEqual({});
    });
});
