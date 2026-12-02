import { beforeEach, describe, expect, MockInstance, test, vi } from "vitest";
import { createMockDatabaseService, MockDatabaseService } from "../__helpers__/databaseService.helpers";
import { GameImportService } from "@api/services/GameImportService";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    vi.restoreAllMocks();
});

describe("GameImportService", () => {
    test("importGames skips games with an empty or unknown title", async () => {
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query.mockResolvedValue([]);

        vi.spyOn(globalThis, "fetch").mockResolvedValue({
            ok: true,
            json: async () => [
                {
                    SKU: "EMPTY-001",
                    Title: "",
                    Thumbnail: "https://example.com/empty.jpg",
                    Url: "https://example.com/empty",
                },
                {
                    SKU: "UNKNOWN-001",
                    Title: "unknown",
                    Thumbnail: "https://example.com/unknown.jpg",
                    Url: "https://example.com/unknown",
                },
                {
                    SKU: "VALID-001",
                    Title: "Valid Game",
                    Thumbnail: "https://example.com/valid.jpg",
                    Url: "https://example.com/valid",
                },
            ],
        } as Response);

        const gameImportService: GameImportService = new GameImportService();

        const importedCount: number = await gameImportService.importGames();

        expect(importedCount).toBe(2);
        expect(mockDatabaseService.query).toHaveBeenCalledTimes(2);

        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            1,
            expect.anything(),
            expect.stringContaining("INSERT INTO game"),
            "VALID-001",
            1,
            "Valid Game",
            "Imported from LucaStars: Valid Game",
            19.99,
            10,
            "https://example.com/valid.jpg",
            "https://example.com/valid",
            null,
            "18+",
            0,
            0
        );

        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            2,
            expect.anything(),
            expect.stringContaining("INSERT INTO game"),
            "QST-SHADOW-OF-THE-SULTAN",
            1,
            "Shadow of the Sultan",
            "Imported from LucaStars: Shadow of the Sultan",
            21.99,
            10,
            "https://images.igdb.com/igdb/image/upload/t_cover_big/co1tmu.jpg",
            "https://lucastars.hbo-ict.cloud/",
            null,
            "18+",
            0,
            0
        );

        expect(mockDatabaseService.poolConnection.release).toHaveBeenCalled();
    });

    test("importGames adds Shadow of the Sultan when it is missing from the external API", async () => {
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query.mockResolvedValue([]);
        const fetchMock: MockInstance<typeof fetch> = vi.spyOn(globalThis, "fetch").mockResolvedValue({
            ok: true,
            json: async () => [
                {
                    SKU: "EXAMPLE-001",
                    Title: "Another Game",
                    Thumbnail: "https://example.com/another-game.jpg",
                    Url: "https://example.com/another-game",
                },
            ],
        } as Response);

        const gameImportService: GameImportService = new GameImportService();

        const importedCount: number = await gameImportService.importGames();

        expect(fetchMock).toHaveBeenCalledWith("https://lucastars.hbo-ict.cloud/api/games/json");
        expect(importedCount).toBe(2);
        expect(mockDatabaseService.query).toHaveBeenCalledTimes(2);
        expect(mockDatabaseService.query).toHaveBeenLastCalledWith(
            expect.anything(),
            expect.stringContaining("INSERT INTO game"),
            "QST-SHADOW-OF-THE-SULTAN",
            1,
            "Shadow of the Sultan",
            "Imported from LucaStars: Shadow of the Sultan",
            21.99,
            10,
            "https://images.igdb.com/igdb/image/upload/t_cover_big/co1tmu.jpg",
            "https://lucastars.hbo-ict.cloud/",
            null,
            "18+",
            0,
            0
        );
        expect(mockDatabaseService.poolConnection.release).toHaveBeenCalled();
    });

    test("importGames does not duplicate Shadow of the Sultan when it already exists in the external API", async () => {
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query.mockResolvedValue([]);

        vi.spyOn(globalThis, "fetch").mockResolvedValue({
            ok: true,
            json: async () => [
                {
                    SKU: "API-SHADOW-001",
                    Title: "Shadow of the Sultan",
                    Thumbnail: "https://example.com/shadow.jpg",
                    Url: "https://example.com/shadow",
                },
            ],
        } as Response);

        const gameImportService: GameImportService = new GameImportService();

        const importedCount: number = await gameImportService.importGames();

        expect(importedCount).toBe(1);
        expect(mockDatabaseService.query).toHaveBeenCalledTimes(1);
        expect(mockDatabaseService.query).toHaveBeenCalledWith(
            expect.anything(),
            expect.stringContaining("INSERT INTO game"),
            "API-SHADOW-001",
            1,
            "Shadow of the Sultan",
            "Imported from LucaStars: Shadow of the Sultan",
            19.99,
            10,
            "https://example.com/shadow.jpg",
            "https://example.com/shadow",
            null,
            "18+",
            0,
            0
        );
        expect(mockDatabaseService.poolConnection.release).toHaveBeenCalled();
    });
});
