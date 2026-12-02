// Web Component voor het registratieformulier
// Wordt gebruikt als <registration-form> in HTML
export class RegistrationFormComponent extends HTMLElement {
    // Wordt automatisch aangeroepen als het component in de DOM wordt gezet
    public connectedCallback(): void {
        this.render();
        this.bindEvents();
    }

    // Zet de HTML van het formulier in het component
    private render(): void {
        this.innerHTML = `
            <form class="Inlogform" id="Inlogform">
                <label for="name">Voornaam:</label>
                <input type="text" id="name" name="name" required>

                <label for="achternaam">Achternaam:</label>
                <input type="text" id="achternaam" name="achternaam" required>

                <label for="Email">Email:</label>
                <input type="email" id="Email" name="email" required>

                <label for="Wachtwoord">Wachtwoord:</label>
                <!-- minlength="8" is HTML validatie, maar wordt ook nog in handleSubmit gecheckt -->
                <input type="password" id="Wachtwoord" name="Wachtwoord" minlength="8" required>

                <label for="straatnaam">Straatnaam:</label>
                <input type="text" id="straatnaam" name="straatnaam" required>

                <label for="huisnummer">Huisnummer:</label>
                <input type="text" id="huisnummer" name="huisnummer" required>

                <label for="postcode">Postcode:</label>
                <input type="text" id="postcode" name="postcode" required>

                <input type="submit" value="Maak account aan">
            </form>
        `;
    }

    // Koppelt de submit event listener aan het formulier
    private bindEvents(): void {
        const form: HTMLFormElement | null = this.querySelector("#Inlogform");
        // void = we negeren de returned Promise hier bewust (geen await nodig)
        form?.addEventListener("submit", event => {
            void this.handleSubmit(event);
        });
    }

    // Verwerkt het formulier bij het submitten
    private async handleSubmit(event: SubmitEvent): Promise<void> {
        event.preventDefault(); // Voorkomt dat de pagina herlaadt bij submit

        // Haal alle veldwaarden op uit het formulier
        const name: string = (this.querySelector("#name") as HTMLInputElement).value;
        const achternaam: string = (this.querySelector("#achternaam") as HTMLInputElement).value;
        const email: string = (this.querySelector("#Email") as HTMLInputElement).value;
        const straatnaam: string = (this.querySelector("#straatnaam") as HTMLInputElement).value;
        const huisnummer: string = (this.querySelector("#huisnummer") as HTMLInputElement).value;
        const postcode: string = (this.querySelector("#postcode") as HTMLInputElement).value;
        const password: string = (this.querySelector("#Wachtwoord") as HTMLInputElement).value;

        // Extra wachtwoordvalidatie als fallback naast de HTML minlength check
        if (password.length < 8) {
            alert("Wachtwoord moet minimaal 8 tekens bevatten.");

            return;
        }

        // Stuur de registratiedata naar de backend
        const response: Response = await fetch("http://localhost:3001/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, achternaam, email, straatnaam, huisnummer, postcode, password }),
        });

        // 409 Conflict = email bestaat al in de database
        if (response.status === 409) {
            alert("Dit email is al in gebruik");

            return;
        }

        // 200/201 = registratie geslaagd, stuur door naar de successpagina
        if (response.status === 200 || response.status === 201) {
            window.location.href = "/registration-success.html";
        }
    }
}

// Registreer het component zodat <registration-form> bruikbaar is in HTML
window.customElements.define("registration-form", RegistrationFormComponent);
