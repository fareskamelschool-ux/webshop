import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createMockDatabaseService, MockDatabaseService } from "../__helpers__/databaseService.helpers";

import { ISessionService } from "@api/interfaces/ISessionService";
import { SessionService } from "@api/services/SessionService";

beforeEach(() => {
    // Clear and reset all mocks
    vi.clearAllMocks();
    vi.resetAllMocks();
});

afterEach(() => {
    vi.useRealTimers();
});

describe("SessionService", () => {
    test("getUserBySessionId returns user", async () => {
        // Arrange
        const sessionService: ISessionService = new SessionService();

        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query
            .mockResolvedValue([
                {
                    userId: 1337,
                    created: new Date(),
                },
            ]);

        // Act
        const userId: number | undefined = await sessionService.getUserIdBySession("test-session");

        // Assert
        expect(mockDatabaseService.query).toBeCalledWith(expect.anything(), expect.anything(), "test-session");
        expect(userId).toBe(1337);
    });

    test("getUserBySessionId keeps checkout-length sessions valid", async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-05-10T12:05:00.000Z"));

        const sessionService: ISessionService = new SessionService();

        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query
            .mockResolvedValue([
                {
                    id: "test-session",
                    userId: 1337,
                    created: new Date("2026-05-10T12:00:00.000Z"),
                },
            ]);

        const userId: number | undefined = await sessionService.getUserIdBySession("test-session");

        expect(userId).toBe(1337);
        expect(mockDatabaseService.query).toHaveBeenCalledTimes(1);
    });

    test("getUserBySessionId deletes sessions after the configured expiry window", async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-05-10T13:01:00.000Z"));

        const sessionService: ISessionService = new SessionService();

        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query
            .mockResolvedValueOnce([
                {
                    id: "test-session",
                    userId: 1337,
                    created: new Date("2026-05-10T12:00:00.000Z"),
                },
            ])
            .mockResolvedValueOnce({ affectedRows: 1 });

        const userId: number | undefined = await sessionService.getUserIdBySession("test-session");

        expect(userId).toBeUndefined();
        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            2,
            expect.anything(),
            expect.stringContaining("DELETE FROM session"),
            "test-session"
        );
    });

    test("getUserBySessionId should release connection on exception", async () => {
        // Arrange
        const sessionService: ISessionService = new SessionService();

        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query.mockImplementation(() => {
            throw new Error();
        });

        // Act
        let throwError: boolean = false;

        try {
            await sessionService.getUserIdBySession("test-session");
        }
        catch {
            throwError = true;
        }

        // Assert
        expect(throwError, "getUserIdBySession should throw exception").toBe(true);
        expect(mockDatabaseService.poolConnection["release"]).toBeCalled();
    });
});
