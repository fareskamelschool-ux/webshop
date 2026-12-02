import { DatabaseService } from "@api/services/DatabaseService";
import { ResultSetHeader } from "mysql2";
import { PoolConnection } from "mysql2/promise";

export type CreateOrderInput = {
    customerName: string;
    customerEmail: string;
    totalPrice: number;
};

export class OrderService {
    private db: DatabaseService = new DatabaseService();

    public async createOrder(input: CreateOrderInput): Promise<number> {
        const connection: PoolConnection = await this.db.openConnection();

        try {
            const orderNumber: string = `ORD-${Date.now()}`;

            const result: ResultSetHeader = await this.db.query<ResultSetHeader>(
                connection,
                `INSERT INTO orders (order_number, total_price, status, customer_name, customer_email)
                 VALUES (?, ?, 'pending', ?, ?)`,
                orderNumber,
                input.totalPrice,
                input.customerName,
                input.customerEmail
            );

            return result.insertId;
        }
        finally {
            connection.release();
        }
    }
}
