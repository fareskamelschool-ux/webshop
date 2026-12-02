import { DatabaseService } from "./DatabaseService";
import { ResultSetHeader } from "mysql2";
import { PoolConnection, RowDataPacket } from "mysql2/promise";

export type CreateOrderLineInput = {
    gameId: number;
    productName: string;
    quantity: number;
    unitPrice: number;
};

export type CreateOrderInput = {
    customerName: string;
    customerEmail: string;
    totalPrice: number;
    customerId?: number;
    items?: CreateOrderLineInput[];
};

type TableNameRow = RowDataPacket & {
    tableName: string;
};

type ColumnNameRow = RowDataPacket & {
    columnName: string;
};

export class OrderService {
    private db: DatabaseService = new DatabaseService();

    public async createOrder(input: CreateOrderInput): Promise<number> {
        const connection: PoolConnection = await this.db.openConnection();

        try {
            const orderNumber: string = `ORD-${Date.now()}`;
            const customerName: string = input.customerName.trim();
            const customerEmail: string = input.customerEmail.trim().toLowerCase();
            const orderColumns: Set<string> = await this.getAvailableColumns(connection, "orders");
            const customerIdColumn: string | null = this.getFirstAvailableName(orderColumns, ["customer_id", "customerId"]);
            const hasCustomerId: boolean = Number.isInteger(input.customerId) && Number(input.customerId) > 0 && !!customerIdColumn;

            const insertColumns: string[] = ["order_number", "total_price", "status", "customer_name", "customer_email"];
            const insertValues: Array<string | number> = [orderNumber, input.totalPrice, "pending", customerName, customerEmail];

            if (hasCustomerId) {
                insertColumns.push(customerIdColumn!);
                insertValues.push(Number(input.customerId));
            }

            const placeholders: string = insertColumns.map(() => "?").join(", ");

            const result: ResultSetHeader = await this.db.query<ResultSetHeader>(
                connection,
                `INSERT INTO orders (${insertColumns.map(column => `\`${column}\``).join(", ")}) VALUES (${placeholders})`,
                ...insertValues
            );

            await this.createOrderLines(connection, result.insertId, input.items ?? [], input.customerId);

            return result.insertId;
        }
        finally {
            connection.release();
        }
    }

    private async createOrderLines(
        connection: PoolConnection,
        orderId: number,
        items: CreateOrderLineInput[],
        customerId?: number
    ): Promise<void> {
        if (items.length === 0) {
            return;
        }

        const lineTable: string | null = await this.getOrderLineTable(connection);

        if (!lineTable) {
            return;
        }

        const availableColumns: Set<string> = await this.getAvailableColumns(connection, lineTable);
        const orderIdColumn: string | null = this.getFirstAvailableName(availableColumns, ["order_id", "orderId"]);

        if (!orderIdColumn) {
            return;
        }

        for (const item of items) {
            await this.createOrderLine(connection, lineTable, availableColumns, orderIdColumn, orderId, item, customerId);
        }
    }

    private async createOrderLine(
        connection: PoolConnection,
        lineTable: string,
        availableColumns: Set<string>,
        orderIdColumn: string,
        orderId: number,
        item: CreateOrderLineInput,
        customerId?: number
    ): Promise<void> {
        const columns: string[] = [orderIdColumn];
        const values: Array<number | string> = [orderId];

        if (Number.isInteger(customerId) && Number(customerId) > 0) {
            this.addOptionalLineValue(columns, values, availableColumns, ["customer_id", "customerId"], Number(customerId));
        }

        this.addOptionalLineValue(columns, values, availableColumns, ["game_id", "gameId", "product_id", "productId"], item.gameId);
        this.addOptionalLineValue(columns, values, availableColumns, ["product_name", "game_title", "title", "name", "product"], item.productName);
        this.addOptionalLineValue(columns, values, availableColumns, ["quantity", "aantal", "amount", "count"], item.quantity);
        this.addOptionalLineValue(columns, values, availableColumns, ["unit_price", "price", "product_price", "unitprice"], item.unitPrice);
        this.addOptionalLineValue(columns, values, availableColumns, ["subtotal", "line_total", "total_price", "total"], item.quantity * item.unitPrice);

        const placeholders: string = columns.map(() => "?").join(", ");

        await this.db.query<ResultSetHeader>(
            connection,
            `INSERT INTO \`${lineTable}\` (${columns.map(column => `\`${column}\``).join(", ")}) VALUES (${placeholders})`,
            ...values
        );
    }

    private addOptionalLineValue(
        columns: string[],
        values: Array<number | string>,
        availableColumns: Set<string>,
        candidates: readonly string[],
        value: number | string
    ): void {
        const columnName: string | null = this.getFirstAvailableName(availableColumns, candidates);

        if (!columnName) {
            return;
        }

        columns.push(columnName);
        values.push(value);
    }

    private async getOrderLineTable(connection: PoolConnection): Promise<string | null> {
        const tables: TableNameRow[] = await this.db.query<TableNameRow[]>(
            connection,
            `
            SELECT TABLE_NAME AS tableName
            FROM INFORMATION_SCHEMA.TABLES
            WHERE TABLE_SCHEMA = DATABASE()
            `
        );
        const availableTables: Set<string> = new Set(tables.map(table => table.tableName.toLowerCase()));

        return this.getFirstAvailableName(availableTables, [
            "order_line",
            "order_lines",
            "order_item",
            "order_items",
            "order_detail",
            "order_details",
        ]);
    }

    private async getAvailableColumns(connection: PoolConnection, tableName: string): Promise<Set<string>> {
        const columns: ColumnNameRow[] = await this.db.query<ColumnNameRow[]>(
            connection,
            `
            SELECT COLUMN_NAME AS columnName
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = ?
            `,
            tableName
        );

        return new Set(columns.map(column => column.columnName.toLowerCase()));
    }

    private getFirstAvailableName(availableNames: Set<string>, candidates: readonly string[]): string | null {
        for (const candidate of candidates) {
            if (availableNames.has(candidate.toLowerCase())) {
                return candidate;
            }
        }

        return null;
    }
}
