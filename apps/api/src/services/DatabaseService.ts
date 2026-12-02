import { PoolConnection, Pool, createPool, Connection } from "mysql2/promise";

/**
 * Pool of database connections
 *
 * @remarks Purposely placed outside of the class below to treat the connection pool as a singleton
 */
let connectionPool: Pool | undefined;

function getRequiredEnv(name: "DB_PORT" | "DB_CONNECTION_LIMIT"): string {
    const value: string | undefined = process.env[name];

    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }

    return value;
}

function getRequiredNumberEnv(name: "DB_PORT" | "DB_CONNECTION_LIMIT"): number {
    const parsedValue: number = Number.parseInt(getRequiredEnv(name), 10);

    if (Number.isNaN(parsedValue)) {
        throw new Error(`Environment variable ${name} must be a number.`);
    }

    return parsedValue;
}

/**
 * Get the connection pool
 *
 * @remarks Will initialize the connection pool the first time this function is called
 */
function getConnectionPool(): Pool {
    if (!connectionPool) {
        connectionPool = createPool({
            host: process.env.DB_HOST,
            port: getRequiredNumberEnv("DB_PORT"),
            database: process.env.DB_DATABASE,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            connectionLimit: getRequiredNumberEnv("DB_CONNECTION_LIMIT"),
        });
    }

    return connectionPool;
}

/**
 * Service to communicate with a pre-configured database
 */
export class DatabaseService {
    /**
     * Opens a connection to a pre-configured database
     *
     * @remarks Do not forget to `release()` the connection when you are done with it
     *
     * @returns Connection to the database
     */
    public openConnection(): Promise<PoolConnection> {
        return getConnectionPool().getConnection();
    }

    /**
     * Use an existing connection to execute a query
     *
     * @template T Optional type to use for the query result, `unknown` if omitted.
     *
     * @param connection Connection to the database
     * @param query Query, optionally a prepared statement, to execute on the database.
     * @param values Optional values to use for the prepared statement
     *
     * @returns Query result of type {@link T}
     */
    public async query<T = unknown>(
        connection: Connection,
        query: string,
        ...values: unknown[]
    ): Promise<T> {
        const params: unknown[] = values.length === 1 && Array.isArray(values[0])
            ? values[0] as unknown[]
            : values;
        const [queryResult] = await connection.query(query, params);

        return queryResult as T;
    }
}
