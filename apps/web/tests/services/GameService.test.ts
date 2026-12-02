import { beforeEach, describe, expect, test, vi } from "vitest";
import { Game } from "@shared/types";
import { GameService } from "@web/services/GameService";

function createGame(overrides: Partial<Game> = {}): Game {
    // Maakt een complete game aan, terwijl elke test alleen de nodige velden kan overschrijven.
    return {
        gameId: 1,
        sku: "QST-001",
        title: "Questoria",
        description: "A text adventure game.",
        price: 19.99,
        stock: 10,
        image: "https://example.com/questoria.jpg",
        url: "https://example.com/questoria",
        rating: null,
        ageRating: "12+",
        isBestseller: 1,
        isOnSale: 0,
        ...overrides,
    };
}

beforeEach(() => {
    // Reset fetch en andere mocks voor elke test, zodat tests onafhankelijk blijven.
    vi.clearAllMocks();
    vi.resetAllMocks();
    fetchMock.resetMocks();
});

describe("GameService", () => {
    test("getGames filters invalid titles and trims valid game titles", async () => {
        // Arrange
        // In een unit test gebruiken we geen echte backend, dus fetch geeft deze nep-response terug.
        fetchMock.mockResponseOnce(JSON.stringify([
            createGame({ gameId: 1, title: "  Questoria  " }),
            createGame({ gameId: 2, title: "unknown" }),
            createGame({ gameId: 3, title: "" }),
        ]));
        // Hier maken we een echte instantie van de GameService.
        const gameService: GameService = new GameService();

        // Act
        // // Roep de echte getGames method aan om de gemockte API-data te verwerken.
        const games: Game[] = await gameService.getGames();

        // Assert
        expect(games).toHaveLength(1);
        expect(games[0].title).toBe("Questoria");
        expect(fetchMock).toHaveBeenCalledWith("/games");
    });

    test("getGameById returns one game with fallback display values", async () => {
        // Arrange
        fetchMock.mockResponseOnce(JSON.stringify(createGame({
            gameId: 7,
            title: "Fallback Quest",
            description: "   ",
            image: "",
            url: "",
        })));

        const gameService: GameService = new GameService();

        // Act
        // // Roep de service aan om de game met ID 7 op te halen uit de gemockte API-response
        const game: Game = await gameService.getGameById(7);

        // Assert
        expect(game.description).toBe("Er is nog geen omschrijving beschikbaar voor dit product.");
        expect(game.image).toBe("assets/images/questoria-banner.jpg");
        expect(game.url).toBe("#");
        expect(fetchMock).toHaveBeenCalledWith("/products/7");
    });
});
