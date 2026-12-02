import { beforeEach, describe, expect, test, vi } from "vitest";
import { createMockDatabaseService, MockDatabaseService } from "../__helpers__/databaseService.helpers";
import { Game, GameService } from "@api/services/GameService";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    vi.restoreAllMocks();
});

describe("GameService", () => {
    test("getGames returns games from the database", async () => {
        // Arrange
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        // Dit is de nepdata die normaal uit de tabel game zou komen.
        mockDatabaseService.query.mockResolvedValue([
            {
                gameId: 1,
                sku: "QST-001",
                title: "Questoria",
                description: "A text adventure game.",
                price: "19.99",
                stock: 10,
                image: "https://example.com/questoria.jpg",
                url: "https://example.com/questoria",
                rating: null,
                ageRating: "12+",
                isBestseller: 1,
                isOnSale: 0,
            },
        ]);

        const gameService: GameService = new GameService();

        // Act
        // Hier testen we de echte method van GameService.
        const games: Game[] = await gameService.getGames();

        // Assert
        // De service moet precies de game teruggeven die uit de database-response kwam.
        expect(games).toHaveLength(1);
        const firstGame: Game | undefined = games.at(0);

        expect(firstGame).toBeDefined();
        expect(firstGame?.title).toBe("Questoria");
        // De service zet de prijs om van string ("19.99") naar number (19.99).
        expect(firstGame?.price).toBe(19.99);
        expect(typeof firstGame?.price).toBe("number");
    });

    test("getGameById returns null when the database has no matching game", async () => {
        // Arrange
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query.mockResolvedValue([]);
        const gameService: GameService = new GameService();

        // Act
        // We zoeken bewust naar een ID dat in deze test niet bestaat.
        const game: Game | null = await gameService.getGameById(999);

        // Assert
        expect(game).toBeNull();
        expect(mockDatabaseService.query).toHaveBeenCalledWith(
            expect.anything(),
            expect.stringContaining("WHERE game_id = ?"),
            999
        );
    });
});
