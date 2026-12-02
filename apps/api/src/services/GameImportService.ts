import { DatabaseService } from "./DatabaseService";
import { PoolConnection } from "mysql2/promise";

/**
 * Represents a game from the LucaStars API.
 */
type LucastarsApiGame = {
    SKU: string;
    Title: string;
    Thumbnail: string | null;
    Url: string | null;
};

const SUPPLEMENTAL_GAMES: LucastarsApiGame[] = [
    {
        SKU: "QST-SHADOW-OF-THE-SULTAN",
        Title: "Shadow of the Sultan",
        Thumbnail: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1tmu.jpg",
        Url: "https://lucastars.hbo-ict.cloud/",
    },
];

/**
 * Service for importing games from the LucaStars API into the local database.
 */
export class GameImportService {
    private _databaseService: DatabaseService = new DatabaseService();

    /**
     * Returns whether the provided title is valid for import and display.
     */
    private isValidTitle(title: string | null | undefined): boolean {
        if (title === null || title === undefined) {
            return false;
        }

        const normalizedTitle: string = title.trim().toLowerCase();

        return normalizedTitle !== "" && normalizedTitle !== "unknown";
    }

    /**
     * Imports all games from the LucaStars API into the local database.
     *
     * @returns Number of imported or updated games
     */
    public async importGames(): Promise<number> {
        const response: Response = await fetch("https://lucastars.hbo-ict.cloud/api/games/json");

        if (!response.ok) {
            throw new Error("Unable to fetch games from LucaStars API.");
        }

        const apiGames: LucastarsApiGame[] = await response.json() as LucastarsApiGame[];
        const validApiGames: LucastarsApiGame[] = apiGames.filter((game: LucastarsApiGame) => {
            const isValid: boolean = this.isValidTitle(game.Title);

            if (!isValid) {
                console.warn(`[GameImportService] Skipping game with invalid title. SKU: ${game.SKU}`);
            }

            return isValid;
        });
        const games: LucastarsApiGame[] = this.mergeSupplementalGames(validApiGames);

        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            for (let index: number = 0; index < games.length; index++) {
                const game: LucastarsApiGame = games[index];
                const fallbackPrice: number = 19.99 + (index * 2);

                await this._databaseService.query(
                    connection,
    `
        INSERT INTO game (
            sku,
            category_id,
            title,
            description,
            price,
            stock,
            image,
            url,
            rating,
            age_rating,
            is_bestseller,
            is_on_sale
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            image = VALUES(image),
            url = VALUES(url),
            price = VALUES(price)
    `,
    game.SKU,
    1,
    game.Title,
    `Imported from LucaStars: ${game.Title}`,
    fallbackPrice,
    10,
    game.Thumbnail,
    game.Url || "https://lucastars.hbo-ict.cloud/",
    null,
    "18+",
    0,
    0
                );
            }

            return games.length;
        }
        finally {
            connection.release();
        }
    }

    private mergeSupplementalGames(apiGames: LucastarsApiGame[]): LucastarsApiGame[] {
        const existingTitles: Set<string> = new Set(
            apiGames.map((game: LucastarsApiGame) => game.Title.trim().toLowerCase())
        );

        const missingSupplementalGames: LucastarsApiGame[] = SUPPLEMENTAL_GAMES.filter(
            (game: LucastarsApiGame) => !existingTitles.has(game.Title.trim().toLowerCase())
        );

        return [...apiGames, ...missingSupplementalGames];
    }
}
