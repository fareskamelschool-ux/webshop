import { beforeEach, describe, expect, test, vi } from "vitest";
import { createMockDatabaseService, MockDatabaseService } from "../__helpers__/databaseService.helpers";
import { AuthService } from "@api/services/AuthService";
import { SessionService } from "@api/services/SessionService";
import { hashPassword } from "@api/services/passwordHash";
import { LoginResponse } from "@shared/types";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
});

describe("AuthService", () => {
    test("login returns a session and customer data for valid credentials", async () => {
        // Arrange
        const authService: AuthService = new AuthService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query.mockResolvedValue([
            {
                customerId: 12,
                email: "player@example.com",
                passwordHash: hashPassword("super-secret"),
                name: "Player One",
            },
        ]);

        vi.spyOn(SessionService.prototype, "createSession").mockResolvedValue("session-123");

        // Act
        const response: LoginResponse = await authService.login("player@example.com", "super-secret");

        // Assert
        expect(mockDatabaseService.query).toHaveBeenCalledWith(
            expect.anything(),
            expect.stringContaining("FROM customer"),
            "player@example.com"
        );
        expect(response).toEqual({
            sessionId: "session-123",
            customer: {
                customerId: 12,
                email: "player@example.com",
                name: "Player One",
            },
        });
        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });
});
