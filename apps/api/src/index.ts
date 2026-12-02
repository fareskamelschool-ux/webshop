// NOTE: These modules have to be loaded in a particular order
import "@hboictcloud/metadata";
import "./metadata.generated";

// Import all required modules
import cookieParser from "cookie-parser";
import cors from "cors";
import { config } from "dotenv";
import express, { Express } from "express";
import { router } from "./routes";

// Create an Express application
export const app: Express = express();

// Load the .env files
config({ quiet: true });
config({ path: ".env.local", override: true, quiet: true });

// Enable CORS headers
app.use(cors({
    credentials: true,
    origin(requestOrigin, callback) {
        callback(null, requestOrigin);
    },
}));

// Enable JSON-body support for requests
app.use(express.json());

// Enable cookie support for requests
app.use(cookieParser());

// Forward all requests to the router for further handling
app.use("/", router);

/**
 * Starts the API server on the configured port.
 */
export function startServer(): void {
    const port: number = Number(process.env.PORT || 8080);

    app.listen(port, () => {
        console.log(`API is running on http://localhost:${port}`);
    });
}

if (process.env.VITEST === undefined) {
    startServer();
}
