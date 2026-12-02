import { AuthenticatedCustomer, LoginResponse } from "@shared/types";
import { PoolConnection, RowDataPacket } from "mysql2/promise";
import { SessionService } from "./SessionService";
import { DatabaseService } from "./DatabaseService";
import { verifyPassword } from "./passwordHash";

type CustomerLoginRow = RowDataPacket & {
    customerId: number;
    email: string;
    passwordHash: string;
    name: string;
};

export class AuthError extends Error {
    public readonly statusCode: number;

    public constructor(message: string, statusCode: number) {
        super(message);
        this.name = "AuthError";
        this.statusCode = statusCode;
    }
}

export class AuthService {
    private readonly _databaseService: DatabaseService = new DatabaseService();
    private readonly _sessionService: SessionService = new SessionService();

    public async login(email: string, password: string): Promise<LoginResponse> {
        const normalizedEmail: string = email.trim().toLowerCase();
        const trimmedPassword: string = password.trim();

        if (!normalizedEmail || !trimmedPassword) {
            throw new AuthError("Email en wachtwoord zijn verplicht.", 400);
        }

        const customer: CustomerLoginRow | null = await this.getCustomerByEmail(normalizedEmail);

        if (!customer || !verifyPassword(trimmedPassword, customer.passwordHash)) {
            throw new AuthError("Ongeldige email of wachtwoord.", 401);
        }

        const sessionId: string | undefined = await this._sessionService.createSession(customer.customerId);

        if (!sessionId) {
            throw new AuthError("Sessie kon niet worden aangemaakt.", 500);
        }

        return {
            sessionId,
            customer: this.toAuthenticatedCustomer(customer),
        };
    }

    private async getCustomerByEmail(email: string): Promise<CustomerLoginRow | null> {
        const connection: PoolConnection = await this._databaseService.openConnection();

        try {
            const customers: CustomerLoginRow[] = await this._databaseService.query<CustomerLoginRow[]>(
                connection,
                `
                SELECT
                    customer_id AS customerId,
                    email,
                    password_hash AS passwordHash,
                    name
                FROM customer
                WHERE LOWER(email) = ?
                LIMIT 1
                `,
                email
            );

            return customers[0] ?? null;
        }
        finally {
            connection.release();
        }
    }

    private toAuthenticatedCustomer(customer: CustomerLoginRow): AuthenticatedCustomer {
        return {
            customerId: customer.customerId,
            email: customer.email,
            name: customer.name,
        };
    }
}
