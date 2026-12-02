---
title: Game Data Flow En Loyalty Points
---

# Game Data Flow En Loyalty Points

Dit document is bedoeld om te leren voor de beoordeling. Het legt twee verticale user stories uit:

1. Games ophalen en tonen op de homepage.
2. Loyalty points geven na een succesvolle betaling.

Bij beide user stories gaat de code door meerdere lagen heen: frontend, service, route, controller, backend service en database.

## Korte Samenvatting Voor De Beoordeling

### User Story 1: Games Op De Homepage

De homepage haalt games op via de frontend `GameService`. Die service stuurt een request naar `GET /games`. In de backend stuurt `routes.ts` deze request door naar `GameController`. De controller roept de backend `GameService` aan. Die service haalt games op uit de database met SQL. Daarna stuurt de backend de games als JSON terug. De frontend filtert en mapt de data en toont de games als bestsellers, alle games en aanbiedingen.

### User Story 2: Loyalty Points

Na een betaling controleert de frontend via `GET /payment/verify` of de betaling succesvol was. De backend haalt de betaalstatus op bij de PSP. Als de betaling succesvol is, zet de backend de order op `paid`. Daarna controleert de backend of de order aan een klant gekoppeld is. Als dat zo is en de order nog geen punten heeft gekregen, worden loyalty points berekend en opgeslagen bij de klant en de order.

## 1. Games Ophalen Op De Homepage

### Wat Ziet De Gebruiker?

De gebruiker opent de homepage en ziet:

- bestsellers;
- alle games;
- aanbiedingen.

De frontend leest niet direct uit de database. De frontend vraagt de games op via de backend API.

### Complete Flow

```text
Gebruiker opent homepage
-> HomePageComponent.connectedCallback()
-> loadGames()
-> frontend GameService.getGames()
-> fetch naar GET /games
-> routes.ts
-> GameController.getGames()
-> backend GameService.getGames()
-> SQL SELECT uit tabel game
-> JSON response met games
-> frontend filtert en mapt games
-> HomePageComponent toont gamekaarten en carousels
```

### Belangrijkste Bestanden

| Laag | Bestand | Verantwoordelijkheid |
| --- | --- | --- |
| Frontend component | `apps/web/src/components/HomePageComponent.ts` | Toont de homepage en rendert de gamekaarten. |
| Frontend service | `apps/web/src/services/GameService.ts` | Doet de API-call naar de backend. |
| Backend routes | `apps/api/src/routes.ts` | Koppelt `GET /games` aan de controller. |
| Backend controller | `apps/api/src/controllers/GameController.ts` | Handelt request en response af. |
| Backend service | `apps/api/src/services/GameService.ts` | Haalt games op uit de database. |
| Database | tabel `game` | Bewaart de gamegegevens. |

## 2. Frontend: HomePageComponent

Bestand:

```text
apps/web/src/components/HomePageComponent.ts
```

Wanneer de homepage wordt geladen, wordt `connectedCallback()` uitgevoerd.

```ts
public async connectedCallback(): Promise<void> {
    this.attachShadow({ mode: "open" });

    await this.loadGames();
    this.render();
}
```

Daarna haalt `loadGames()` de games op via de frontend `GameService`.

```ts
private async loadGames(): Promise<void> {
    this._isLoading = true;
    this._hasError = false;

    try {
        this._games = await this._gameService.getGames();
    }
    catch {
        this._games = [];
        this._hasError = true;
    }
    finally {
        this._isLoading = false;
    }
}
```

### Wat Is Hier Belangrijk?

- `await this.loadGames()` zorgt dat de games eerst worden opgehaald.
- `_isLoading` wordt gebruikt voor laadmeldingen.
- `_hasError` wordt gebruikt voor foutmeldingen.
- Bij een fout wordt `_games` leeg gemaakt, zodat de pagina niet crasht.

### Spreektekst

> In `HomePageComponent` wordt bij het laden van de component eerst `loadGames()` aangeroepen. Deze methode gebruikt de frontend `GameService` om de games op te halen. Met `_isLoading` en `_hasError` kan de frontend laten zien of de data nog laadt of dat er iets fout is gegaan.

## 3. Frontend: GameService

Bestand:

```text
apps/web/src/services/GameService.ts
```

De frontend service doet de API-call:

```ts
public async getGames(): Promise<Game[]> {
    const response: Response = await fetch(this.getApiUrl("games"));

    if (!response.ok) {
        throw new Error("Unable to fetch games.");
    }

    const games: Game[] = (await response.json()) as Game[];

    return games.filter((game: Game) => this.hasValidTitle(game)).map((game: Game) => this.mapGame(game));
}
```

Deze code maakt de request:

```text
GET /games
```

De frontend controleert ook of de titel geldig is:

```ts
private hasValidTitle(game: Game): boolean {
    const normalizedTitle: string = game.title.trim().toLowerCase();

    return normalizedTitle !== "" && normalizedTitle !== "unknown";
}
```

Daarna worden fallbackwaardes gezet:

```ts
private mapGame(game: Game): Game {
    return {
        ...game,
        title: game.title.trim(),
        description: game.description.trim() || FALLBACK_DESCRIPTION,
        image: game.image?.trim() || FALLBACK_IMAGE,
        url: game.url.trim() || "#",
    };
}
```

### Wat Is Hier Belangrijk?

- De frontend gebruikt `fetch` om de backend te benaderen.
- De frontend verwacht JSON terug.
- Ongeldige titels worden eruit gefilterd.
- Ontbrekende data krijgt fallbackwaardes.

### Spreektekst

> De frontend `GameService` is verantwoordelijk voor de communicatie met de backend. De component hoeft daardoor niet zelf te weten hoe de API-call werkt. De service haalt de games op, controleert de response, filtert ongeldige titels en zet fallbackwaardes klaar voor bijvoorbeeld afbeeldingen of beschrijvingen.

## 4. Backend: Routes

Bestand:

```text
apps/api/src/routes.ts
```

De route voor alle games is:

```ts
router.get("/games", (req, res) => gameController.getGames(req, res));
```

Er bestaat ook een route voor een specifieke game:

```ts
router.get("/products/:id", (req, res) => gameController.getGameById(req, res));
```

Voor de homepage is vooral `GET /games` belangrijk.

### Wat Is Hier Belangrijk?

- `routes.ts` bevat alleen de koppeling tussen URL en controller.
- De route zelf doet geen database-logica.
- Dit past bij de projectstructuur.

### Spreektekst

> In `routes.ts` wordt de URL gekoppeld aan de controller. De route `GET /games` stuurt de request door naar `GameController.getGames()`. De route zelf houdt de code simpel en bevat geen database-logica.

## 5. Backend: GameController

Bestand:

```text
apps/api/src/controllers/GameController.ts
```

De controller handelt de HTTP request en response af:

```ts
public async getGames(_req: Request, res: Response): Promise<void> {
    try {
        const games: Game[] = await this._gameService.getGames();
        res.status(200).json(games);
    }
    catch {
        res.status(500).json({ message: "Unable to load games." });
    }
}
```

### Wat Is Hier Belangrijk?

- De controller roept de backend `GameService` aan.
- Bij succes stuurt de controller status `200` met JSON terug.
- Bij een fout stuurt de controller status `500` terug.
- De controller doet niet zelf de SQL-query.

### Spreektekst

> De controller is de tussenlaag tussen route en service. Hij vraagt de games op bij de backend `GameService` en bepaalt welke HTTP-response teruggaat naar de frontend. Bij succes is dat een `200` met JSON, bij een fout een `500` met een foutmelding.

## 6. Backend: GameService

Bestand:

```text
apps/api/src/services/GameService.ts
```

De backend service opent een databaseverbinding en voert een SQL-query uit:

```ts
public async getGames(): Promise<Game[]> {
    const connection: PoolConnection = await this._databaseService.openConnection();

    try {
        const rows: GameRow[] = await this._databaseService.query<GameRow[]>(
            connection,
            `
                SELECT
                    game_id AS gameId,
                    sku,
                    title,
                    description,
                    price,
                    stock,
                    image,
                    url,
                    rating,
                    age_rating AS ageRating,
                    is_bestseller AS isBestseller,
                    is_on_sale AS isOnSale
                FROM game
                WHERE title IS NOT NULL
                    AND TRIM(title) <> ''
                    AND LOWER(TRIM(title)) <> 'unknown'
                ORDER BY title ASC
            `
        );

        return rows.map((row: GameRow) => ({
            ...row,
            price: Number(row.price),
        }));
    }
    finally {
        connection.release();
    }
}
```

### Wat Is Hier Belangrijk?

- De service opent een databaseverbinding.
- De SQL-query haalt data uit de tabel `game`.
- Ongeldige titels worden gefilterd.
- De games worden alfabetisch gesorteerd.
- Databasekolommen worden met aliases omgezet naar TypeScript-namen.
- `price` wordt omgezet naar een number.
- `finally` zorgt dat de databaseverbinding altijd wordt gesloten.

### Voorbeelden Van SQL Aliases

```sql
game_id AS gameId
age_rating AS ageRating
is_bestseller AS isBestseller
is_on_sale AS isOnSale
```

### Spreektekst

> In de backend `GameService` zit de database-logica. Hier wordt een SQL-query uitgevoerd op de tabel `game`. De query filtert ongeldige titels en sorteert de games op titel. Met aliases worden databasekolommen zoals `game_id` omgezet naar TypeScript-namen zoals `gameId`. Daarna wordt de prijs omgezet naar een number.

## 7. Tonen Op De Homepage

Nadat de games zijn opgehaald, rendert `HomePageComponent` drie onderdelen:

```ts
private renderBestsellersSection(): HTMLElement
private renderAllGamesSection(): HTMLElement
private renderOffersSection(): HTMLElement
```

De kaarten worden gemaakt met:

```ts
private renderGameCards(): HTMLElement[]
private renderFeaturedGameCards(): HTMLElement[]
private renderBestsellerCards(): HTMLElement[]
```

### Belangrijke Nuance

De frontend doet geen aparte API-call voor bestsellers of aanbiedingen. De frontend haalt eerst alle games op via `GET /games` en filtert daarna zelf:

- `isBestseller === 1` voor bestsellers;
- `isOnSale === 1` voor aanbiedingen.

Bij aanbiedingen berekent de frontend ook een tijdelijke kortingsprijs:

```ts
private getDiscountPrice(price: number): number {
    return Number((price * 0.8).toFixed(2));
}
```

### Spreektekst

> De backend stuurt alle games terug. Daarna bepaalt de frontend welke games in welke sectie komen. Bestsellers worden gefilterd met `isBestseller` en aanbiedingen met `isOnSale`. Voor aanbiedingen wordt in de frontend een kortingsprijs berekend met `price * 0.8`.

## 8. Complexiteit Bij Games Ophalen

Deze user story toont complexiteit door:

- meerdere lagen: component, frontend service, route, controller, backend service en database;
- asynchrone code met `async` en `await`;
- foutafhandeling met `try`, `catch` en `finally`;
- SQL filtering en sortering;
- mapping van databasekolommen naar TypeScript-property's;
- frontend filtering voor bestsellers en aanbiedingen;
- fallbackwaardes voor ontbrekende afbeeldingen, beschrijvingen en URLs;
- een berekening voor de aanbiedingsprijs.

### Sterke Beoordelingszin

> Deze user story laat zien dat ik de projectarchitectuur heb toegepast. De frontend toont alleen de data, de frontend service doet de API-call, de route koppelt de URL aan de controller, de controller handelt de response af en de backend service bevat de database-logica.

## 9. Loyalty Points Na Betaling

### Wat Ziet De Gebruiker?

Een ingelogde klant rondt een bestelling af. Na een succesvolle betaling ziet de klant op de bevestigingspagina hoeveel punten zijn verdiend. Op de accountpagina ziet de klant het totale aantal loyalty points en de punten per order.

Guest users kunnen wel afrekenen, maar krijgen geen loyalty points omdat er geen klantaccount is om de punten aan te koppelen.

### Complete Flow

```text
Klant maakt een order aan
-> POST /orders
-> OrderService slaat order op met customer_id als klant is ingelogd
-> POST /payment/create maakt PSP-betaling aan
-> klant komt terug op betaling-bevestiging.html
-> betaling-bevestiging.ts roept GET /api/payment/verify?orderId=...
-> PaymentController.verifyPayment()
-> PaymentService.verifyPayment()
-> backend haalt betaling en order op met LEFT JOIN
-> backend vraagt status op bij PSP
-> payment.status wordt bijgewerkt
-> bij succesvolle betaling wordt order.status op paid gezet
-> backend berekent loyalty points
-> customer.loyalty_points wordt verhoogd
-> orders.loyalty_points_earned wordt opgeslagen
-> response gaat terug naar frontend
-> frontend toont "+X punten verdiend!"
```

## 10. Backend: PaymentService

Bestand:

```text
apps/api/src/services/PaymentService.ts
```

De belangrijkste methode is:

```ts
public async verifyPayment(orderId: number): Promise<PaymentVerificationResult>
```

Eerst haalt de backend de betaling en order op:

```sql
SELECT
    p.transaction_id,
    o.order_number,
    o.customer_id,
    o.total_price,
    o.loyalty_points_earned
FROM payment p
LEFT JOIN orders o ON o.order_id = p.order_id
WHERE p.order_id = ?
```

Daarna vraagt de backend de status op bij de PSP:

```ts
const response: Response = await fetch(`${PSP_BASE_URL}/payments/${transactionId}`, {
    headers: {
        Authorization: `Bearer ${API_KEY}`,
    },
});
```

De betaalstatus wordt opgeslagen:

```ts
await this.db.query(
    connection,
    "UPDATE payment SET status = ?, payment_date = NOW() WHERE order_id = ?",
    [status, orderId]
);
```

Als de betaling succesvol is, wordt de order betaald:

```ts
if (this.isSuccessfulPaymentStatus(status)) {
    await this.db.query(
        connection,
        "UPDATE orders SET status = 'paid' WHERE order_id = ?",
        [orderId]
    );
}
```

Succesvolle statussen zijn:

```ts
["paid", "success", "succeeded", "completed"]
```

## 11. Loyalty Points Berekenen

De regel is:

```text
1 loyalty point per hele euro
```

Voorbeeld:

```text
Orderbedrag: EUR 49.95
Punten: 49
```

De code:

```ts
private calculateLoyaltyPoints(totalPrice: number): number {
    return Math.floor(totalPrice);
}
```

De backend geeft alleen punten als:

- de betaling succesvol is;
- de order een geldige `customer_id` heeft;
- de order nog niet eerder punten heeft gekregen.

Dit voorkomt dubbele punten:

```ts
const alreadyReceivedPoints: boolean = loyaltyPointsEarned > 0;

if (customerId > 0 && !alreadyReceivedPoints) {
    loyaltyPointsEarned = this.calculateLoyaltyPoints(this.normalizeNumber(order.total_price));
}
```

Daarna worden de punten opgeslagen:

```ts
await this.db.query(
    connection,
    "UPDATE customer SET loyalty_points = loyalty_points + ? WHERE customer_id = ?",
    [loyaltyPointsEarned, customerId]
);

await this.db.query(
    connection,
    "UPDATE orders SET loyalty_points_earned = ? WHERE order_id = ?",
    [loyaltyPointsEarned, orderId]
);
```

### Spreektekst

> Bij loyalty points zit de belangrijkste logica in `PaymentService.verifyPayment`. Eerst wordt de betaalstatus opgehaald bij de PSP. Alleen als de status succesvol is, wordt de order op `paid` gezet. Daarna controleert de backend of er een klant gekoppeld is aan de order. Als de klant bestaat en de order nog geen punten heeft gekregen, worden de punten berekend met `Math.floor(totalPrice)` en opgeslagen bij de klant en de order.

## 12. Frontend: Betaling Bevestiging

Bestand:

```text
apps/web/src/pages/betaling-bevestiging.ts
```

De frontend controleert de betaling:

```ts
const response: Response = await fetch(`/api/payment/verify?orderId=${orderId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
});
```

Daarna leest de frontend de response:

```ts
const data: {
    orderId: number;
    status: string;
    orderNumber?: string;
    loyaltyPointsEarned?: number;
} = await response.json();
```

Als de betaling succesvol is, toont de frontend de punten:

```ts
loyaltyPointsElement.textContent = loyaltyPointsEarned > 0
    ? `+${loyaltyPointsEarned} punten verdiend!`
    : "Log in om punten te verdienen!";
```

### Spreektekst

> De bevestigingspagina vraagt aan de backend of de betaling gelukt is. Als de backend een succesvolle status teruggeeft, wordt de winkelwagen geleegd en toont de pagina hoeveel punten de klant heeft verdiend. Als er geen punten zijn, bijvoorbeeld bij een guest user, krijgt de gebruiker de melding om in te loggen om punten te verdienen.

## 13. Accountpagina

Bestanden:

```text
apps/api/src/services/AccountService.ts
apps/web/src/components/AccountPageComponent.ts
```

De accountdata bevat:

```ts
loyaltyPoints: number;
loyaltyPointsEarned: number;
```

Waarvoor wordt dit gebruikt?

- `loyaltyPoints` toont het totale aantal punten van de klant.
- `loyaltyPointsEarned` toont hoeveel punten een specifieke order heeft opgeleverd.

### Spreektekst

> De accountpagina gebruikt accountdata uit de backend. In `AccountService` worden de totale punten van de klant en de punten per order opgehaald. Daardoor kan de frontend niet alleen de bevestiging tonen, maar ook later in het accountoverzicht laten zien hoeveel punten de klant heeft.

## 14. Complexiteit Bij Loyalty Points

Deze user story toont meer complexiteit dan alleen data tonen:

- `POST /orders` maakt een order aan;
- `POST /payment/create` maakt een betaling aan;
- `GET /payment/verify` controleert de betaling;
- SQL gebruikt een `LEFT JOIN` tussen `payment` en `orders`;
- de backend gebruikt condities voor succesvolle betaalstatussen;
- de backend berekent punten met `Math.floor(totalPrice)`;
- de backend update meerdere tabellen;
- guest users krijgen geen punten;
- dubbele punten worden voorkomen met `orders.loyalty_points_earned`;
- de frontend toont een andere melding afhankelijk van het aantal punten.

### Sterke Beoordelingszin

> Deze user story is complexer, omdat er een proces in meerdere stappen wordt uitgevoerd. De backend controleert eerst de betaling, werkt daarna de betaalstatus bij, zet de order op betaald, berekent loyalty points en slaat die punten op bij de klant en de order. Daarbij worden condities gebruikt om guest users en dubbele puntentoekenning af te handelen.

## 15. Coding Conventions En Architectuur

Deze twee user stories passen bij de projectstructuur:

| Onderdeel | Voorbeeld |
| --- | --- |
| Frontend component/page | `HomePageComponent`, `betaling-bevestiging.ts` |
| Frontend service | `GameService` |
| Backend route | `routes.ts` |
| Backend controller | `GameController`, `PaymentController` |
| Backend service | `GameService`, `PaymentService`, `AccountService` |
| Shared types | `apps/shared/types.ts` |
| Database | `game`, `payment`, `orders`, `customer` |

Je kunt uitleggen dat iedere laag zijn eigen verantwoordelijkheid heeft:

- componenten tonen data;
- frontend services communiceren met de API;
- routes koppelen URLs aan controllers;
- controllers regelen HTTP request en response;
- services bevatten businesslogica en database-logica;
- de database bewaart de gegevens.

## 16. Wat Moet Ik Uit Mijn Hoofd Kennen?

Leer vooral deze twee flows.

### Flow Games

```text
HomePageComponent
-> frontend GameService
-> GET /games
-> routes.ts
-> GameController
-> backend GameService
-> database tabel game
-> JSON terug
-> homepage rendert games
```

### Flow Loyalty Points

```text
betaling-bevestiging.ts
-> GET /payment/verify
-> PaymentController
-> PaymentService
-> PSP status controleren
-> order op paid zetten
-> punten berekenen
-> customer en orders updaten
-> punten tonen op frontend
```

## 17. Mogelijke Vragen Van De Docent

### Waar Zit De Database-Logica Voor Games?

In `apps/api/src/services/GameService.ts`. Daar staat de SQL-query die games uit de tabel `game` haalt.

### Waarom Gebruik Je Een Controller?

Omdat de controller de HTTP request en response afhandelt. De route blijft daardoor simpel en de database-logica blijft in de service.

### Waar Zit De Complexiteit Bij Games?

In de combinatie van frontend/backend flow, SQL filtering, mapping, foutafhandeling, frontend filtering en de kortingsberekening voor aanbiedingen.

### Waar Zit De Complexiteit Bij Loyalty Points?

In het proces na betaling: PSP-status ophalen, status controleren, order updaten, punten berekenen, klant updaten en dubbele punten voorkomen.

### Hoe Voorkom Je Dubbele Loyalty Points?

De order bewaart `loyalty_points_earned`. Als die waarde al groter is dan `0`, krijgt de klant niet opnieuw punten bij refresh.

### Wat Gebeurt Er Bij Een Guest User?

Een guest user heeft geen geldige `customer_id`. Daardoor worden er geen punten toegevoegd aan een account en geeft de frontend aan dat de gebruiker moet inloggen om punten te verdienen.

## 18. Korte Einduitleg Om Te Oefenen

> Ik heb twee verticale user stories gekozen. Bij games ophalen gaat de flow van de homepage naar de frontend service, daarna naar `GET /games`, via de route naar de controller en daarna naar de backend service die de SQL-query uitvoert. De data komt als JSON terug en wordt door de homepage getoond als gamekaarten, bestsellers en aanbiedingen.
>
> Bij loyalty points gaat het om een complexer proces na betaling. De frontend controleert de betaling via `GET /payment/verify`. De backend haalt de PSP-status op, zet de order op betaald als de betaling succesvol is en berekent daarna punten met `Math.floor(totalPrice)`. De punten worden opgeslagen bij de klant en bij de order. Door `loyalty_points_earned` op de order te bewaren, voorkom ik dat een refresh dubbele punten geeft.
