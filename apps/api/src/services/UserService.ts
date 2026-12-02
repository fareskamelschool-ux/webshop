import { PoolConnection } from "mysql2/promise";
import { DatabaseService } from "./DatabaseService";
import { hashPassword } from "./passwordHash";

export type User = {
    userId: number;
    name: string;
    passwordHash: string;
    email: string;
    createdAt: Date; // blauwdruk van hoe een gebruiker eruit ziet
};

export class UserService {
    private _databaseService: DatabaseService = new DatabaseService(); // gebruik databaseservice en maak new database service om te gebruiken

    public async register(
        name: string,
        achternaam: string,
        email: string,
        straatnaam: string,
        huisnummer: string,
        postcode: string,
        password: string
    ): Promise<void> { // ontvangt 3 waardes maar geeft niks terug
        const connection: PoolConnection = await this._databaseService.openConnection(); // pool connection pakt verbinding die klaar staat
        const passwordHash: string = hashPassword(password);

        try {
            await this._databaseService.query(
                connection,
                "INSERT INTO customer (name, achternaam, email, straatnaam, huisnummer, postcode, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)",
                name,
                achternaam,
                email,
                straatnaam,
                huisnummer,
                postcode,
                passwordHash
            );
        }
        finally {
            connection.release();
        } // sluit de database verbinding
    }
}
