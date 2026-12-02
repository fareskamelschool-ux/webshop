import {
    CustomerOrderDetail,
    CustomerOrderLine,
    CustomerOrderProductSummary,
    CustomerOrderSummary,
    CustomerProfile
} from "@shared/types";
import { PoolConnection, RowDataPacket } from "mysql2/promise";
import { DatabaseService } from "./DatabaseService";

type CustomerProfileRow = RowDataPacket & {
    customerId: number;
    name: string;
    email: string;
    address: string | null;
    postalCode: string | null;
    city: string | null;
    loyaltyPoints: number | string | null;
};

type CustomerColumnRow = RowDataPacket & {
    columnName: string;
};

type TableNameRow = RowDataPacket & {
    tableName: string;
};

type CustomerIdentityRow = RowDataPacket & {
    email: string;
};

type OrderOwnershipFilter = {
    clause: string;
    values: Array<number | string>;
};

type CustomerOrderRow = RowDataPacket & {
    orderId: number | string;
    orderNumber: string | null;
    orderDate: Date | string | null;
    status: string | null;
    totalPrice: number | string | null;
    orderAddress: string | null;
    orderStreet: string | null;
    orderHouseNumber: string | null;
    orderPostalCode: string | null;
    orderCity: string | null;
    loyaltyPointsEarned: number | string | null;
};

type CustomerOrderLineRow = RowDataPacket & {
    lineId: number | string | null;
    productName: string | null;
    quantity: number | string | null;
    unitPrice: number | string | null;
    subtotal: number | string | null;
};

export class AccountError extends Error {
    public readonly statusCode: number;

    public constructor(message: string, statusCode: number) {
        super(message);
        this.name = "AccountError";
        this.statusCode = statusCode;
    }
}

/**
 * Loads account-related data for authenticated customers.
 */
export class AccountService {
    private readonly _databaseService: DatabaseService = new DatabaseService();

    /**
     * Loads profile data for a customer.
     */
    public async getProfileByCustomerId(customerId: number): Promise<CustomerProfile> {
        if (!Number.isInteger(customerId) || customerId <= 0) {
            throw new AccountError("Ongeldige klant-ID.", 400);
        }

        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            const availableColumns: Set<string> = await this.getAvailableColumns(connection, "customer");
            const addressExpression: string = this.getColumnExpression(availableColumns, ["address"]);
            const postalCodeExpression: string = this.getColumnExpression(availableColumns, [
                "postal_code",
                "postcode",
            ]);
            const cityExpression: string = this.getColumnExpression(availableColumns, ["city", "woonplaats"]);

            const loyaltyPointsExpression: string = this.getColumnExpression(
                availableColumns,
                ["loyalty_points"],
                "0"
            );

            const profiles: CustomerProfileRow[] = await this._databaseService.query<CustomerProfileRow[]>(
                connection,
                `
                SELECT
                    customer_id AS customerId,
                    name,
                    email,
                    ${addressExpression} AS address,
                    ${postalCodeExpression} AS postalCode,
                    ${cityExpression} AS city,
${loyaltyPointsExpression} AS loyaltyPoints

                FROM customer
                WHERE customer_id = ?
                LIMIT 1
                `,
                customerId
            );

            if (profiles.length === 0) {
                throw new AccountError("Klantprofiel niet gevonden.", 404);
            }

            const profile: CustomerProfileRow = profiles[0];

            return {
                customerId: profile.customerId,
                name: profile.name,
                email: profile.email,
                address: this.normalizeOptionalValue(profile.address),
                postalCode: this.normalizeOptionalValue(profile.postalCode),
                city: this.normalizeOptionalValue(profile.city),
                loyaltyPoints: this.normalizePositiveNumber(profile.loyaltyPoints),
            };
        }
        finally {
            connection.release();
        }
    }

    /**
     * Loads historical orders for a customer, ordered by newest first.
     */
    public async getOrderHistoryByCustomerId(customerId: number): Promise<CustomerOrderSummary[]> {
        if (!Number.isInteger(customerId) || customerId <= 0) {
            throw new AccountError("Ongeldige klant-ID.", 400);
        }

        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            const customerEmail: string = await this.getCustomerEmailById(connection, customerId);
            const availableOrderColumns: Set<string> = await this.getAvailableColumns(connection, "orders");
            const orderIdColumn: string | null = this.getFirstAvailableColumn(availableOrderColumns, [
                "order_id",
                "id",
            ]);

            if (!orderIdColumn) {
                throw new AccountError(
                    "Orderhistorie kon niet worden geladen door een databaseconfiguratie.",
                    500
                );
            }

            const orderNumberExpression: string = this.getColumnExpression(availableOrderColumns, [
                "order_number",
            ]);
            const orderDateExpression: string = this.getColumnExpression(availableOrderColumns, [
                "created_at",
                "created",
                "order_date",
            ]);
            const statusExpression: string = this.getColumnExpression(availableOrderColumns, ["status"], "'unknown'");
            const totalPriceExpression: string = this.getColumnExpression(availableOrderColumns, [
                "total_price",
                "totalPrice",
            ], "0");
            const loyaltyPointsEarnedExpression: string = this.getColumnExpression(
                availableOrderColumns,
                ["loyalty_points_earned"],
                "0"
            );
            const orderAddressExpression: string = this.getColumnExpression(availableOrderColumns, [
                "address",
                "order_address",
                "shipping_address",
                "billing_address",
            ]);
            const orderStreetExpression: string = this.getColumnExpression(availableOrderColumns, [
                "street",
                "street_name",
                "straatnaam",
            ]);
            const orderHouseNumberExpression: string = this.getColumnExpression(availableOrderColumns, [
                "house_number",
                "huisnummer",
            ]);
            const orderPostalCodeExpression: string = this.getColumnExpression(availableOrderColumns, [
                "postal_code",
                "postcode",
            ]);
            const orderCityExpression: string = this.getColumnExpression(availableOrderColumns, [
                "city",
                "woonplaats",
            ]);
            const ownershipFilter: OrderOwnershipFilter = this.getOrderOwnershipFilter(
                availableOrderColumns,
                customerId,
                customerEmail
            );
            const orderByClause: string = this.getOrderHistoryOrderByClause(
                availableOrderColumns,
                orderIdColumn
            );

            const orders: CustomerOrderRow[] = await this._databaseService.query<CustomerOrderRow[]>(
                connection,
                `
                SELECT
                    \`${orderIdColumn}\` AS orderId,
                    ${orderNumberExpression} AS orderNumber,
                    ${orderDateExpression} AS orderDate,
                    ${statusExpression} AS status,
                    ${totalPriceExpression} AS totalPrice,
                    ${loyaltyPointsEarnedExpression} AS loyaltyPointsEarned,
                    ${orderAddressExpression} AS orderAddress,
                    ${orderStreetExpression} AS orderStreet,
                    ${orderHouseNumberExpression} AS orderHouseNumber,
                    ${orderPostalCodeExpression} AS orderPostalCode,
                    ${orderCityExpression} AS orderCity
                FROM orders
                WHERE ${ownershipFilter.clause}
                ORDER BY ${orderByClause}
                `,
                ...ownershipFilter.values
            );

            const normalizedOrders: CustomerOrderSummary[] = [];

            for (const order of orders) {
                const orderId: number = this.normalizeOrderId(order.orderId);
                const fallbackOrderNumber: string = `ORD-${orderId}`;
                const lines: CustomerOrderLine[] = await this.getOrderLinesByOrderId(connection, orderId);

                normalizedOrders.push({
                    orderId,
                    orderNumber: this.normalizeOrderNumber(order.orderNumber, fallbackOrderNumber),
                    orderDate: this.normalizeDateValue(order.orderDate),
                    status: this.normalizeStatusValue(order.status),
                    totalPrice: this.normalizePriceValue(order.totalPrice),
                    loyaltyPointsEarned: this.normalizePositiveNumber(order.loyaltyPointsEarned),
                    orderAddress: this.normalizeOrderAddress(
                        order.orderAddress,
                        order.orderStreet,
                        order.orderHouseNumber
                    ),
                    orderPostalCode: this.normalizeOptionalValue(order.orderPostalCode),
                    orderCity: this.normalizeOptionalValue(order.orderCity),
                    orderedProducts: this.toOrderProductSummaries(lines),
                });
            }

            return normalizedOrders;
        }
        finally {
            connection.release();
        }
    }

    /**
     * Loads one historical order with its order lines for a customer.
     */
    public async getOrderDetailsByCustomerId(
        customerId: number,
        orderId: number
    ): Promise<CustomerOrderDetail> {
        if (!Number.isInteger(customerId) || customerId <= 0) {
            throw new AccountError("Ongeldige klant-ID.", 400);
        }

        if (!Number.isInteger(orderId) || orderId <= 0) {
            throw new AccountError("Ongeldig bestelnummer.", 400);
        }

        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            const customerEmail: string = await this.getCustomerEmailById(connection, customerId);
            const availableOrderColumns: Set<string> = await this.getAvailableColumns(connection, "orders");
            const orderIdColumn: string | null = this.getFirstAvailableColumn(availableOrderColumns, [
                "order_id",
                "id",
            ]);

            if (!orderIdColumn) {
                throw new AccountError(
                    "Bestelling kon niet worden geladen door een databaseconfiguratie.",
                    500
                );
            }

            const ownershipFilter: OrderOwnershipFilter = this.getOrderOwnershipFilter(
                availableOrderColumns,
                customerId,
                customerEmail
            );
            const orderNumberExpression: string = this.getColumnExpression(availableOrderColumns, [
                "order_number",
            ]);
            const orderDateExpression: string = this.getColumnExpression(availableOrderColumns, [
                "created_at",
                "created",
                "order_date",
            ]);
            const statusExpression: string = this.getColumnExpression(availableOrderColumns, ["status"], "'unknown'");
            const totalPriceExpression: string = this.getColumnExpression(availableOrderColumns, [
                "total_price",
                "totalPrice",
            ], "0");
            const loyaltyPointsEarnedExpression: string = this.getColumnExpression(
                availableOrderColumns,
                ["loyalty_points_earned"],
                "0"
            );
            const orderAddressExpression: string = this.getColumnExpression(availableOrderColumns, [
                "address",
                "order_address",
                "shipping_address",
                "billing_address",
            ]);
            const orderStreetExpression: string = this.getColumnExpression(availableOrderColumns, [
                "street",
                "street_name",
                "straatnaam",
            ]);
            const orderHouseNumberExpression: string = this.getColumnExpression(availableOrderColumns, [
                "house_number",
                "huisnummer",
            ]);
            const orderPostalCodeExpression: string = this.getColumnExpression(availableOrderColumns, [
                "postal_code",
                "postcode",
            ]);
            const orderCityExpression: string = this.getColumnExpression(availableOrderColumns, [
                "city",
                "woonplaats",
            ]);

            const orders: CustomerOrderRow[] = await this._databaseService.query<CustomerOrderRow[]>(
                connection,
                `
                SELECT
                    \`${orderIdColumn}\` AS orderId,
                    ${orderNumberExpression} AS orderNumber,
                    ${orderDateExpression} AS orderDate,
                    ${statusExpression} AS status,
                    ${totalPriceExpression} AS totalPrice,
                    ${loyaltyPointsEarnedExpression} AS loyaltyPointsEarned,
                    ${orderAddressExpression} AS orderAddress,
                    ${orderStreetExpression} AS orderStreet,
                    ${orderHouseNumberExpression} AS orderHouseNumber,
                    ${orderPostalCodeExpression} AS orderPostalCode,
                    ${orderCityExpression} AS orderCity
                FROM orders
                WHERE \`${orderIdColumn}\` = ?
                  AND ${ownershipFilter.clause}
                LIMIT 1
                `,
                orderId,
                ...ownershipFilter.values
            );

            if (orders.length === 0) {
                throw new AccountError("Bestelling niet gevonden.", 404);
            }

            const order: CustomerOrderRow = orders[0];
            const normalizedOrderId: number = this.normalizeOrderId(order.orderId);
            const fallbackOrderNumber: string = `ORD-${normalizedOrderId}`;
            const lines: CustomerOrderLine[] = await this.getOrderLinesByOrderId(
                connection,
                normalizedOrderId
            );

            return {
                orderId: normalizedOrderId,
                orderNumber: this.normalizeOrderNumber(order.orderNumber, fallbackOrderNumber),
                orderDate: this.normalizeDateValue(order.orderDate),
                status: this.normalizeStatusValue(order.status),
                totalPrice: this.normalizePriceValue(order.totalPrice),
                loyaltyPointsEarned: this.normalizePositiveNumber(order.loyaltyPointsEarned),
                orderAddress: this.normalizeOrderAddress(
                    order.orderAddress,
                    order.orderStreet,
                    order.orderHouseNumber
                ),
                orderPostalCode: this.normalizeOptionalValue(order.orderPostalCode),
                orderCity: this.normalizeOptionalValue(order.orderCity),
                orderedProducts: this.toOrderProductSummaries(lines),
                lines,
            };
        }
        finally {
            connection.release();
        }
    }

    /**
     * Reads available columns for a table so optional fields can be queried safely.
     */
    private async getAvailableColumns(connection: PoolConnection, tableName: string): Promise<Set<string>> {
        const rows: CustomerColumnRow[] = await this._databaseService.query<CustomerColumnRow[]>(
            connection,
            `
            SELECT COLUMN_NAME AS columnName
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = ?
            `,
            tableName
        );

        return new Set(rows.map(row => row.columnName.toLowerCase()));
    }

    /**
     * Reads available tables so optional relations can be queried safely.
     */
    private async getAvailableTables(connection: PoolConnection): Promise<Set<string>> {
        const rows: TableNameRow[] = await this._databaseService.query<TableNameRow[]>(
            connection,
            `
            SELECT TABLE_NAME AS tableName
            FROM INFORMATION_SCHEMA.TABLES
            WHERE TABLE_SCHEMA = DATABASE()
            `
        );

        return new Set(rows.map(row => row.tableName.toLowerCase()));
    }

    /**
     * Loads the customer email by ID.
     */
    private async getCustomerEmailById(connection: PoolConnection, customerId: number): Promise<string> {
        const customers: CustomerIdentityRow[] = await this._databaseService.query<CustomerIdentityRow[]>(
            connection,
            `
            SELECT email
            FROM customer
            WHERE customer_id = ?
            LIMIT 1
            `,
            customerId
        );

        if (customers.length === 0) {
            throw new AccountError("Klantprofiel niet gevonden.", 404);
        }

        return customers[0].email.trim().toLowerCase();
    }

    /**
     * Returns the first matching column from the candidate list.
     */
    private getFirstAvailableColumn(
        availableColumns: Set<string>,
        candidates: readonly string[]
    ): string | null {
        for (const candidate of candidates) {
            if (availableColumns.has(candidate.toLowerCase())) {
                return candidate;
            }
        }

        return null;
    }

    /**
     * Returns the first matching table from the candidate list.
     */
    private getFirstAvailableTable(
        availableTables: Set<string>,
        candidates: readonly string[]
    ): string | null {
        for (const candidate of candidates) {
            if (availableTables.has(candidate.toLowerCase())) {
                return candidate;
            }
        }

        return null;
    }

    /**
     * Returns a safe SQL expression for the first available column candidate.
     */
    private getColumnExpression(
        availableColumns: Set<string>,
        candidates: readonly string[],
        fallbackExpression: string = "NULL"
    ): string {
        const columnName: string | null = this.getFirstAvailableColumn(availableColumns, candidates);

        if (columnName) {
            return `\`${columnName}\``;
        }

        return fallbackExpression;
    }

    /**
     * Builds the order ownership filter based on the available schema.
     */
    private getOrderOwnershipFilter(
        availableOrderColumns: Set<string>,
        customerId: number,
        customerEmail: string
    ): OrderOwnershipFilter {
        const customerIdColumn: string | null = this.getFirstAvailableColumn(availableOrderColumns, [
            "customer_id",
            "customerId",
            "user_id",
            "userId",
        ]);

        const customerEmailColumn: string | null = this.getFirstAvailableColumn(availableOrderColumns, [
            "customer_email",
            "customerEmail",
            "email",
        ]);
        const clauses: string[] = [];
        const values: Array<number | string> = [];

        if (customerIdColumn) {
            clauses.push(`\`${customerIdColumn}\` = ?`);
            values.push(customerId);
        }

        if (customerEmailColumn) {
            clauses.push(`LOWER(\`${customerEmailColumn}\`) = ?`);
            values.push(customerEmail);
        }

        if (clauses.length > 0) {
            return {
                clause: `(${clauses.join(" OR ")})`,
                values,
            };
        }

        throw new AccountError("Orderhistorie kon niet worden geladen door een databaseconfiguratie.", 500);
    }

    /**
     * Returns a safe SQL expression for the first available column candidate on a table alias.
     */
    private getColumnExpressionWithAlias(
        availableColumns: Set<string>,
        candidates: readonly string[],
        tableAlias: string,
        fallbackExpression: string = "NULL"
    ): string {
        const columnName: string | null = this.getFirstAvailableColumn(availableColumns, candidates);

        if (columnName) {
            return `${tableAlias}.\`${columnName}\``;
        }

        return fallbackExpression;
    }

    /**
     * Loads order lines for one order.
     */
    private async getOrderLinesByOrderId(
        connection: PoolConnection,
        orderId: number
    ): Promise<CustomerOrderLine[]> {
        const availableTables: Set<string> = await this.getAvailableTables(connection);
        const lineTable: string | null = this.getFirstAvailableTable(availableTables, [
            "order_line",
            "order_lines",
            "order_item",
            "order_items",
            "order_detail",
            "order_details",
        ]);

        if (!lineTable) {
            return [];
        }

        const availableLineColumns: Set<string> = await this.getAvailableColumns(connection, lineTable);
        const lineOrderIdColumn: string | null = this.getFirstAvailableColumn(availableLineColumns, [
            "order_id",
            "orderId",
        ]);

        if (!lineOrderIdColumn) {
            return [];
        }

        const lineIdExpression: string = this.getColumnExpressionWithAlias(
            availableLineColumns,
            ["order_line_id", "order_item_id", "id"],
            "ol"
        );
        const quantityExpression: string = this.getColumnExpressionWithAlias(
            availableLineColumns,
            ["quantity", "aantal", "amount", "count"],
            "ol",
            "0"
        );
        const unitPriceExpression: string = this.getColumnExpressionWithAlias(
            availableLineColumns,
            ["unit_price", "price", "product_price", "unitprice"],
            "ol",
            "0"
        );
        const directSubtotalExpression: string = this.getColumnExpressionWithAlias(
            availableLineColumns,
            ["subtotal", "line_total", "total_price", "total"],
            "ol"
        );
        const subtotalExpression: string =
            directSubtotalExpression === "NULL"
                ? `(${quantityExpression} * ${unitPriceExpression})`
                : directSubtotalExpression;

        const gameIdColumn: string | null = this.getFirstAvailableColumn(availableLineColumns, [
            "game_id",
            "gameId",
            "product_id",
            "productId",
        ]);
        const canJoinGames: boolean = Boolean(gameIdColumn && availableTables.has("game"));
        const productNameExpression: string = canJoinGames
            ? "COALESCE(g.title, 'Onbekend product')"
            : this.getColumnExpressionWithAlias(
                availableLineColumns,
                ["product_name", "game_title", "title", "name", "product"],
                "ol",
                "'Onbekend product'"
            );
        const gameJoinClause: string =
            canJoinGames && gameIdColumn ? `LEFT JOIN game g ON g.game_id = ol.\`${gameIdColumn}\`` : "";

        const orderLines: CustomerOrderLineRow[] = await this._databaseService.query<CustomerOrderLineRow[]>(
            connection,
            `
            SELECT
                ${lineIdExpression} AS lineId,
                ${productNameExpression} AS productName,
                ${quantityExpression} AS quantity,
                ${unitPriceExpression} AS unitPrice,
                ${subtotalExpression} AS subtotal
            FROM \`${lineTable}\` ol
            ${gameJoinClause}
            WHERE ol.\`${lineOrderIdColumn}\` = ?
            ORDER BY ${lineIdExpression === "NULL" ? "productName ASC" : "lineId ASC"}
            `,
            orderId
        );

        return orderLines.map(line => {
            const quantity: number = this.normalizePositiveNumber(line.quantity);
            const unitPrice: number = this.normalizePriceValue(line.unitPrice);
            const subtotal: number = this.normalizePriceValue(line.subtotal);

            return {
                lineId: this.normalizeOptionalId(line.lineId),
                productName: this.normalizeOptionalValue(line.productName) ?? "Onbekend product",
                quantity,
                unitPrice,
                subtotal: subtotal > 0 ? subtotal : quantity * unitPrice,
            };
        });
    }

    /**
     * Builds the order by clause to show newest orders first.
     */
    private getOrderHistoryOrderByClause(availableOrderColumns: Set<string>, orderIdColumn: string): string {
        const orderDateColumn: string | null = this.getFirstAvailableColumn(availableOrderColumns, [
            "created_at",
            "created",
            "order_date",
        ]);

        if (orderDateColumn) {
            return `\`${orderDateColumn}\` DESC, \`${orderIdColumn}\` DESC`;
        }

        return `\`${orderIdColumn}\` DESC`;
    }

    /**
     * Converts an order ID from the database to a number.
     */
    private normalizeOrderId(value: number | string): number {
        if (typeof value === "number" && Number.isFinite(value)) {
            return value;
        }

        const parsedOrderId: number = Number.parseInt(String(value), 10);

        if (Number.isFinite(parsedOrderId)) {
            return parsedOrderId;
        }

        throw new AccountError("Orderhistorie bevat een ongeldig ordernummer.", 500);
    }

    /**
     * Converts optional order number values to a safe display value.
     */
    private normalizeOrderNumber(value: string | null, fallbackValue: string): string {
        if (value === null) {
            return fallbackValue;
        }

        const normalizedValue: string = value.trim();

        return normalizedValue.length > 0 ? normalizedValue : fallbackValue;
    }

    /**
     * Converts optional database date values to API strings.
     */
    private normalizeDateValue(value: Date | string | null): string | null {
        if (value === null) {
            return null;
        }

        if (value instanceof Date) {
            return value.toISOString();
        }

        const normalizedValue: string = value.trim();

        return normalizedValue.length > 0 ? normalizedValue : null;
    }

    /**
     * Converts optional database values to clean API values.
     */
    private normalizeOptionalValue(value: string | null | undefined): string | null {
        if (value === null || value === undefined) {
            return null;
        }

        const normalizedValue: string = value.trim();

        return normalizedValue.length > 0 ? normalizedValue : null;
    }

    /**
     * Converts order address fields to one normalized display value.
     */
    private normalizeOrderAddress(
        address: string | null | undefined,
        street: string | null | undefined,
        houseNumber: string | null | undefined
    ): string | null {
        const normalizedAddress: string | null = this.normalizeOptionalValue(address);

        if (normalizedAddress) {
            return normalizedAddress;
        }

        const normalizedStreet: string | null = this.normalizeOptionalValue(street);
        const normalizedHouseNumber: string | null = this.normalizeOptionalValue(houseNumber);

        if (!normalizedStreet && !normalizedHouseNumber) {
            return null;
        }

        if (normalizedStreet && normalizedHouseNumber) {
            return `${normalizedStreet} ${normalizedHouseNumber}`;
        }

        return normalizedStreet ?? normalizedHouseNumber;
    }

    /**
     * Converts detailed order lines to compact order overview entries.
     */
    private toOrderProductSummaries(lines: CustomerOrderLine[]): CustomerOrderProductSummary[] {
        const quantityByProductName: Map<string, number> = new Map<string, number>();

        for (const line of lines) {
            const productName: string = line.productName.trim().length > 0 ? line.productName.trim() : "Onbekend product";
            const currentQuantity: number = quantityByProductName.get(productName) ?? 0;
            quantityByProductName.set(productName, currentQuantity + Math.max(0, line.quantity));
        }

        return Array.from(quantityByProductName.entries()).map(([productName, quantity]) => ({
            productName,
            quantity,
        }));
    }

    /**
     * Converts status values to a non-empty string.
     */
    private normalizeStatusValue(value: string | null): string {
        if (value === null) {
            return "unknown";
        }

        const normalizedValue: string = value.trim().toLowerCase();

        return normalizedValue.length > 0 ? normalizedValue : "unknown";
    }

    /**
     * Converts total price values to a number.
     */
    private normalizePriceValue(value: number | string | null): number {
        if (typeof value === "number" && Number.isFinite(value)) {
            return value;
        }

        const parsedPrice: number = Number.parseFloat(String(value ?? 0));

        return Number.isFinite(parsedPrice) ? parsedPrice : 0;
    }

    /**
     * Converts an optional ID value to a number when available.
     */
    private normalizeOptionalId(value: number | string | null): number | null {
        if (value === null) {
            return null;
        }

        if (typeof value === "number" && Number.isFinite(value)) {
            return value;
        }

        const parsedValue: number = Number.parseInt(String(value), 10);

        return Number.isFinite(parsedValue) ? parsedValue : null;
    }

    /**
     * Converts quantity values to a positive integer.
     */
    private normalizePositiveNumber(value: number | string | null): number {
        if (typeof value === "number" && Number.isFinite(value)) {
            return Math.max(0, Math.floor(value));
        }

        const parsedValue: number = Number.parseFloat(String(value ?? 0));

        if (!Number.isFinite(parsedValue)) {
            return 0;
        }

        return Math.max(0, Math.floor(parsedValue));
    }
}
