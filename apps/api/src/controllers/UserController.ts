import { UserService } from "@api/services/UserService";
import { Request, Response } from "express";

export class UserController {
    private readonly _userService: UserService = new UserService();

    public async register(req: Request, res: Response): Promise<void> { // functie die word aangeroepen als register gedaan word
        const body: {
            name: string;
            achternaam: string;
            email: string;
            straatnaam: string;
            huisnummer: string;
            postcode: string;
            password: string;
        } = req.body as {
            name: string;
            achternaam: string;
            email: string;
            straatnaam: string;
            huisnummer: string;
            postcode: string;
            password: string;
        };

        const name: string = body.name;
        const achternaam: string = body.achternaam;
        const email: string = body.email;
        const straatnaam: string = body.straatnaam;
        const huisnummer: string = body.huisnummer;
        const postcode: string = body.postcode;
        const password: string = body.password; // haalt de 3 waardes op

        if (password.length < 8) {
            res.status(400).json({ message: "Wachtwoord moet minimaal 8 tekens bevatten." });

            return;
        }

        try {
            await this._userService.register(name, achternaam, email, straatnaam, huisnummer, postcode, password);
            res.status(201).end(); // probeer gebruiker aan te maken via userservice
        }
        catch {
            res.status(409).json({ message: "Email bestaat al." }); // als het mislukt stuurt ie deze error met de bericht
        }
    }
}
// korthom. Ontvangt de data van de frontend, geef het door aan UserService, en stuur terug of het gelukt is of niet.
