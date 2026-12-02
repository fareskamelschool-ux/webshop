import { PoolConnection, RowDataPacket } from "mysql2/promise";
import { ResultSetHeader } from "mysql2";
import { ProductReview } from "@shared/types";
import { DatabaseService } from "./DatabaseService";

type ProductReviewRow = ProductReview;
type CustomerEmailRow = RowDataPacket & {
    email: string;
};
type ExistsRow = RowDataPacket & {
    existsValue: number;
};
type NameRow = RowDataPacket & {
    name: string;
};
type OrderOwnershipFilter = {
    clause: string;
    values: Array<number | string>;
};

export class ProductReviewService {
    private _databaseService: DatabaseService = new DatabaseService();

    public async getReviewsByGameId(gameId: number): Promise<ProductReview[]> {
        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            const rows: ProductReviewRow[] = await this._databaseService.query<ProductReviewRow[]>(
                connection,
                `
                    SELECT
                        review_id AS reviewId,
                        customer_id AS customerId,
                        game_id AS gameId,
                        description,
                        rating,
                        review_date AS reviewDate
                    FROM review
                    WHERE game_id = ?
                    ORDER BY review_date DESC
                `,
                gameId
            );

            return rows;
        }
        finally {
            connection.release();
        }
    }

    public async hasCustomerPurchasedGame(customerId: number, gameId: number): Promise<boolean> {
        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            const customerEmail: string = await this.getCustomerEmailById(connection, customerId);
            const orderColumns: Set<string> = await this.getAvailableColumns(connection, "orders");
            const orderIdColumn: string | null = this.getFirstAvailableName(orderColumns, ["order_id", "id"]);
            const ownershipFilter: OrderOwnershipFilter | null = this.getOrderOwnershipFilter(
                orderColumns,
                customerId,
                customerEmail
            );
            const lineTables: string[] = await this.getExistingLineTables(connection);

            if (!orderIdColumn || !ownershipFilter || lineTables.length === 0) {
                return false;
            }

            for (const lineTable of lineTables) {
                const lineColumns: Set<string> = await this.getAvailableColumns(connection, lineTable);
                const lineOrderIdColumn: string | null = this.getFirstAvailableName(lineColumns, ["order_id", "orderId"]);
                const lineGameColumn: string | null = this.getFirstAvailableName(lineColumns, [
                    "game_id",
                    "gameId",
                    "product_id",
                    "productId",
                ]);

                if (!lineOrderIdColumn || !lineGameColumn) {
                    continue;
                }

                const result: ExistsRow[] = await this._databaseService.query<ExistsRow[]>(
                    connection,
                    `
                    SELECT EXISTS(
                        SELECT 1
                        FROM orders o
                        INNER JOIN \`${lineTable}\` ol
                            ON ol.\`${lineOrderIdColumn}\` = o.\`${orderIdColumn}\`
                        WHERE ${ownershipFilter.clause}
                          AND ol.\`${lineGameColumn}\` = ?
                    ) AS existsValue
                    `,
                    ...ownershipFilter.values,
                    gameId
                );

                if (result[0]?.existsValue === 1) {
                    return true;
                }
            }

            return false;
        }
        finally {
            connection.release();
        }
    }

    public async hasCustomerReviewedGame(customerId: number, gameId: number): Promise<boolean> {
        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            // Controle: een gebruiker mag dezelfde game maar 1 keer reviewen.
            const rows: ExistsRow[] = await this._databaseService.query<ExistsRow[]>(
                connection,
                `
                SELECT EXISTS(
                    SELECT 1
                    FROM review
                    WHERE customer_id = ?
                      AND game_id = ?
                ) AS existsValue
                `,
                customerId,
                gameId
            );

            return rows[0]?.existsValue === 1;
        }
        finally {
            connection.release();
        }
    }

    public async createReview(
        customerId: number,
        gameId: number,
        rating: number,
        description: string | null
    ): Promise<ProductReview> {
        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            const insertResult: ResultSetHeader = await this._databaseService.query<ResultSetHeader>(
                connection,
                `
                INSERT INTO review (customer_id, game_id, description, rating, review_date)
                VALUES (?, ?, ?, ?, NOW())
                `,
                customerId,
                gameId,
                description,
                rating
            );

            const rows: ProductReviewRow[] = await this._databaseService.query<ProductReviewRow[]>(
                connection,
                `
                SELECT
                    review_id AS reviewId,
                    customer_id AS customerId,
                    game_id AS gameId,
                    description,
                    rating,
                    review_date AS reviewDate
                FROM review
                WHERE review_id = ?
                LIMIT 1
                `,
                insertResult.insertId
            );

            if (!rows[0]) {
                throw new Error("Unable to load created review.");
            }

            return rows[0];
        }
        finally {
            connection.release();
        }
    }

    private async getCustomerEmailById(connection: PoolConnection, customerId: number): Promise<string> {
        const rows: CustomerEmailRow[] = await this._databaseService.query<CustomerEmailRow[]>(
            connection,
            `
            SELECT email
            FROM customer
            WHERE customer_id = ?
            LIMIT 1
            `,
            customerId
        );

        return rows[0]?.email.trim().toLowerCase() ?? "";
    }

    private async getAvailableColumns(connection: PoolConnection, tableName: string): Promise<Set<string>> {
        const rows: NameRow[] = await this._databaseService.query<NameRow[]>(
            connection,
            `
            SELECT COLUMN_NAME AS name
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = ?
            `,
            tableName
        );

        return new Set(rows.map(row => row.name.toLowerCase()));
    }

    private async getExistingLineTables(connection: PoolConnection): Promise<string[]> {
        const rows: NameRow[] = await this._databaseService.query<NameRow[]>(
            connection,
            `
            SELECT TABLE_NAME AS name
            FROM INFORMATION_SCHEMA.TABLES
            WHERE TABLE_SCHEMA = DATABASE()
            `
        );
        const tableNames: Set<string> = new Set(rows.map(row => row.name.toLowerCase()));
        const candidates: string[] = [
            "order_line",
            "order_lines",
            "order_item",
            "order_items",
            "order_detail",
            "order_details",
        ];

        return candidates.filter(candidate => tableNames.has(candidate));
    }

    private getFirstAvailableName(availableNames: Set<string>, candidates: readonly string[]): string | null {
        for (const candidate of candidates) {
            if (availableNames.has(candidate.toLowerCase())) {
                return candidate;
            }
        }

        return null;
    }

    private getOrderOwnershipFilter(
        orderColumns: Set<string>,
        customerId: number,
        customerEmail: string
    ): OrderOwnershipFilter | null {
        const customerIdColumn: string | null = this.getFirstAvailableName(orderColumns, [
            "customer_id",
            "customerId",
            "user_id",
            "userId",
        ]);
        const customerEmailColumn: string | null = this.getFirstAvailableName(orderColumns, [
            "customer_email",
            "customerEmail",
            "email",
        ]);
        const clauses: string[] = [];
        const values: Array<number | string> = [];

        if (customerIdColumn) {
            clauses.push(`o.\`${customerIdColumn}\` = ?`);
            values.push(customerId);
        }

        if (customerEmailColumn && customerEmail) {
            clauses.push(`LOWER(o.\`${customerEmailColumn}\`) = ?`);
            values.push(customerEmail);
        }

        if (clauses.length === 0) {
            return null;
        }

        return {
            clause: `(${clauses.join(" OR ")})`,
            values,
        };
    }
}
