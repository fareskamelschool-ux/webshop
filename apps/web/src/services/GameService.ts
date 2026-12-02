import { Game } from "@shared/types";

const FALLBACK_IMAGE: string = "assets/images/questoria-banner.jpg";
const FALLBACK_DESCRIPTION: string = "Er is nog geen omschrijving beschikbaar voor dit product.";

/**
 * Service for fetching games from the webshop API.
 */
export class GameService {
    private getApiUrl(path: string): string {
        const baseUrl: string = VITE_API_URL.endsWith("/") ? VITE_API_URL : `${VITE_API_URL}/`;

        return `${baseUrl}${path}`;
    }

    /**
     * Returns whether a game has a valid display title.
     */
    private hasValidTitle(game: Game): boolean {
        const normalizedTitle: string = game.title.trim().toLowerCase();

        return normalizedTitle !== "" && normalizedTitle !== "unknown";
    }

    private mapGame(game: Game): Game {
        return {
            ...game,
            title: game.title.trim(),
            description: game.description.trim() || FALLBACK_DESCRIPTION,
            image: game.image?.trim() || FALLBACK_IMAGE,
            url: game.url.trim() || "#",
        };
    }

    /**
     * Fetches all available games from the webshop API.
     */
    public async getGames(): Promise<Game[]> {
        const response: Response = await fetch(this.getApiUrl("games"));

        if (!response.ok) {
            throw new Error("Unable to fetch games.");
        }

        const games: Game[] = (await response.json()) as Game[];

        return games.filter((game: Game) => this.hasValidTitle(game)).map((game: Game) => this.mapGame(game));
    }

    /**
     * Fetches one game by its ID.
     */
    public async getGameById(gameId: number): Promise<Game> {
        const response: Response = await fetch(this.getApiUrl(`products/${gameId}`));

        if (!response.ok) {
            throw new Error("Unable to fetch game.");
        }

        const game: Game = (await response.json()) as Game;

        return this.mapGame(game);
    }
}
