import { DatabaseService } from "./DatabaseService";
import { PoolConnection } from "mysql2/promise";

/**
 * Represents a game record returned by the webshop API.
 */
export type Game = {
    gameId: number;
    sku: string;
    title: string;
    description: string;
    price: number;
    priceCurrency?: string;
    priceValidUntil?: string | null;
    hasFallbackPrice?: boolean;
    stock: number;
    image: string | null;
    url: string;
    rating: number | null;
    ageRating: string | null;
    isBestseller: number;
    isOnSale: number;
};

type GameRow = Omit<Game, "price"> & {
    price: string | number;
};

/**
 * Service for retrieving games from the local database.
 */
export class GameService {
    private _databaseService: DatabaseService = new DatabaseService();

    /**
     * Returns all games stored in the local database.
     */
    public async getGames(): Promise<Game[]> {
        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            const rows: GameRow[] = await this._databaseService.query<GameRow[]>(
                connection,
                `
                    SELECT
                        game_id AS gameId,
                        sku,
                        title,
                        description,
                        price,
                        stock,
                        image,
                        url,
                        rating,
                        age_rating AS ageRating,
                        is_bestseller AS isBestseller,
                        is_on_sale AS isOnSale
                    FROM game
                    WHERE title IS NOT NULL
                        AND TRIM(title) <> ''
                        AND LOWER(TRIM(title)) <> 'unknown'
                    ORDER BY title ASC
                `
            );

            return rows.map((row: GameRow) => ({
                ...row,
                price: Number(row.price),
            }));
        }
        finally {
            connection.release();
        }
    }

    /**
     * Returns one game by its internal ID.
     */
    public async getGameById(gameId: number): Promise<Game | null> {
        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            const rows: GameRow[] = await this._databaseService.query<GameRow[]>(
                connection,
                `
                    SELECT
                        game_id AS gameId,
                        sku,
                        title,
                        description,
                        price,
                        stock,
                        image,
                        url,
                        rating,
                        age_rating AS ageRating,
                        is_bestseller AS isBestseller,
                        is_on_sale AS isOnSale
                    FROM game
                    WHERE game_id = ?
                        AND title IS NOT NULL
                        AND TRIM(title) <> ''
                        AND LOWER(TRIM(title)) <> 'unknown'
                    LIMIT 1

                `,
                gameId
            );

            const game: GameRow | undefined = rows.at(0);

            if (!game) {
                return null;
            }

            return {
                ...game,
                price: Number(game.price),
            };
        }
        finally {
            connection.release();
        }
    }

    /**
     * Returns games related to a given game based on shared category.
     *
     * @param gameId - The ID of the game to find related products for.
     * @param limit - Maximum number of related games to return. Defaults to 4.
     */
    public async getRelatedProducts(gameId: number, limit: number = 4): Promise<Game[]> {
        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            const rows: GameRow[] = await this._databaseService.query<GameRow[]>(
                connection,
                `
                    SELECT
                        g.game_id AS gameId,
                        g.sku,
                        g.title,
                        g.description,
                        g.price,
                        g.stock,
                        g.image,
                        g.url,
                        g.rating,
                        g.age_rating AS ageRating,
                        g.is_bestseller AS isBestseller,
                        g.is_on_sale AS isOnSale
                    FROM game g
                    WHERE g.category_id = (
                        SELECT category_id FROM game WHERE game_id = ?
                    )
                    AND g.game_id != ?
                    AND g.title IS NOT NULL
                    AND TRIM(g.title) != ''
                    AND LOWER(TRIM(g.title)) != 'unknown'
                    ORDER BY g.title ASC
                    LIMIT ?
                `,
                gameId,
                gameId,
                limit
            );

            return rows.map((row: GameRow) => ({
                ...row,
                price: Number(row.price),
            }));
        }
        finally {
            connection.release();
        }
    }
}
