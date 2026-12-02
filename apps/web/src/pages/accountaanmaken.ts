const form: HTMLElement | null = document.getElementById("Inlogform"); // pakt het formulier uit de html

form?.addEventListener("submit", async event => {
    event.preventDefault(); // zorgt ervoor als iemand op submit drukt dat de pagina niet refresht

    const name: string = (document.getElementById("name") as HTMLInputElement).value;
    const achternaam: string = (document.getElementById("achternaam") as HTMLInputElement).value;
    const email: string = (document.getElementById("Email") as HTMLInputElement).value;
    const straatnaam: string = (document.getElementById("straatnaam") as HTMLInputElement).value;
    const huisnummer: string = (document.getElementById("huisnummer") as HTMLInputElement).value;
    const postcode: string = (document.getElementById("postcode") as HTMLInputElement).value;
    const password: string = (document.getElementById("Wachtwoord") as HTMLInputElement).value;

    if (password.length < 8) {
        alert("Wachtwoord moet minimaal 8 tekens bevatten.");

        return;
    }

    const response: Response = await fetch("http://localhost:3001/register", { // fetch is stuur bericht naar server
        method: "POST", // post is versturen van de data
        headers: {
            "Content-Type": "application/json", // verstuurt in een JSON bestand
        },
        body: JSON.stringify({ name, achternaam, email, straatnaam, huisnummer, postcode, password }),
    });

    if (response.status === 409) {
        alert("Dit email is al in gebruik");

        return;
    }

    if (response.status === 200 || response.status === 201) {
        window.location.href = "/registration-success.html";
    }
});
