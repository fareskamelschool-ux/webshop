import { html } from "@web/helpers/webComponents";
import { AuthenticatedCustomer } from "@shared/types";
import { AuthService } from "@web/services/AuthService";
import { CartItem, CartService } from "@web/services/CartService";
import { winkelwagenStyles } from "@web/components/winkelwagenStyles";

/**
 * Renders the checkout layout.
 */
export class CheckoutComponent extends HTMLElement {
    // extends erft van HTMLElement
    private readonly _authService: AuthService = new AuthService();
    private readonly _cartService: CartService = new CartService();
    private readonly _onCartUpdated = (): void => {
        this.renderCartFromService();
    };

    private readonly _onCheckoutFormSubmit = (event: Event): void => {
        // private is verborgen voor buiten af
        event.preventDefault();
        void this.submitPayment(this._cartService.getTotalPrice());
    };

    /**
     * Initializes the component, binds listeners, and renders initial cart state.
     *
     * @returns Does not return a value.
     */
    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });

        this.render();
        this.populateCustomerFields();
        this.bindFormSubmission();
        this.renderCartFromService();
        window.addEventListener(CartService.cartUpdatedEventName, this._onCartUpdated);
    }

    /**
     * Cleans up listeners when the component is detached.
     *
     * @returns Does not return a value.
     */
    public disconnectedCallback(): void {
        window.removeEventListener(CartService.cartUpdatedEventName, this._onCartUpdated);
        this.getCheckoutForm()?.removeEventListener("submit", this._onCheckoutFormSubmit);
    }

    /**
     * Renders the cart summary section in the checkout sidebar.
     *
     * @param items - Cart items to render.
     * @param totalItems - Total number of items in the cart.
     * @param totalPrice - Total cart amount.
     * @returns Does not return a value.
     */
    private renderCartSummary(items: CartItem[], totalItems: number, totalPrice: number): void {
        if (!this.shadowRoot) {
            return;
        }

        const productList: HTMLDivElement | null = this.shadowRoot.querySelector(".product-lijst");
        const emptyCartMessage: HTMLParagraphElement | null =
            this.shadowRoot.querySelector(".winkelwagen-leeg");
        const totalItemsElement: HTMLSpanElement | null = this.shadowRoot.querySelector(".overzicht-aantal");
        const totalPriceElement: HTMLSpanElement | null = this.shadowRoot.querySelector(".overzicht-bedrag");
        const loyaltyPointsElement: HTMLSpanElement | null =
            this.shadowRoot.querySelector(".overzicht-punten");

        if (
            !productList ||
            !emptyCartMessage ||
            !totalItemsElement ||
            !totalPriceElement ||
            !loyaltyPointsElement
        ) {
            return;
        }

        productList.innerHTML = "";

        if (items.length === 0) {
            emptyCartMessage.style.display = "block";
        }
        else {
            emptyCartMessage.style.display = "none";
            items.forEach((item: CartItem) => productList.append(this.createCartItemElement(item)));
        }

        totalItemsElement.textContent = totalItems.toString();
        totalPriceElement.textContent = this.formatPrice(totalPrice);
        loyaltyPointsElement.textContent = `${this.getLoyaltyPointsPreview(totalPrice)} punten`;
    }

    /**
     * Creates an order and payment, then redirects the user to the PSP checkout page.
     *
     * @param totalPrice - Current total amount to pay.
     * @returns Resolves when the submit flow is complete.
     */
    private async submitPayment(totalPrice: number): Promise<void> {
        // Dit is een privé, asynchrone methode die een totaalbedrag ontvangt en niks teruggeeft

        const checkoutRoot: ShadowRoot | null = this.shadowRoot;
        // haalt de dom van dit webcomponent op de checkoutcomponent

        const naamInput: HTMLInputElement | null = checkoutRoot?.querySelector("#naam") ?? null;
        const achternaamInput: HTMLInputElement | null = checkoutRoot?.querySelector("#achternaam") ?? null;
        const emailInput: HTMLInputElement | null = checkoutRoot?.querySelector("#email") ?? null;
        // regel 69 tot 71 zoeken naar het input veld van de DOM. Undifined word NULL

        if (totalPrice <= 0 || !naamInput || !achternaamInput || !emailInput) {
            alert("Je winkelwagen is leeg!");

            return;
        } // Als het bedrag 0 of lager is,
        // of een van de velden niet gevonden is → melding tonen en stoppen.

        try {
            const currentCustomer: AuthenticatedCustomer | null = this._authService.getCurrentCustomer();
            // regel 84 checkt of iemand is ingelogd. Nee? null terug

            const customerName: string =
                currentCustomer?.name ?? `${naamInput.value} ${achternaamInput.value}`.trim();
            const customerEmail: string = currentCustomer?.email ?? emailInput.value.trim();
            // regel 87 en 88 is iemand ingelogd? gebruik die gegevens
            // niet ingelogd? pak de waarden uit de invoervelden 71 tot 73

            const items: CartItem[] = this._cartService.getItems();
            // haalt items op uit de winkelwagen

            const orderResponse: Response = await fetch("/api/orders", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                }, // stuurt een post naar de backend om bestelling aan te maken
                body: JSON.stringify({
                    customerName,
                    customerEmail,
                    totalPrice,
                    // De body bevat naam, email, totaalprijs en de items
                    items: items.map((item: CartItem) => ({
                        // Zet elk CartItem object om naar het formaat dat de backend verwacht.
                        gameId: item.gameId,
                        productName: item.title,
                        quantity: item.quantity,
                        unitPrice: item.price,
                    })),
                }),
            });

            if (!orderResponse.ok) {
                alert("Er ging iets mis.");

                return;
            } // checkt of de respons goed is anders error "er ging iets mis"

            const orderData: { orderId: number } = (await orderResponse.json()) as { orderId: number };
            // Pakt het orderId uit de response van de vorige POST paar regels terug
            const redirectUrl: string = `${window.location.origin}/betaling-bevestiging.html`;
            // Bouwt de URL waar de gebruiker naartoe gestuurd wordt na betaling

            const paymentResponse: Response = await fetch("/api/payment/create", {
                // Stuurt een tweede POST naar de backend om de  echte betaling aan te maken.
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    orderId: orderData.orderId,
                    amount: totalPrice,
                    redirectUrl,
                    // meegegeven orderID, totaal bedrag en redirect URL
                }),
            });

            if (!paymentResponse.ok) {
                alert("Er ging iets mis.");

                return;
            } // checkt de respons hier weer

            const paymentData: { checkoutUrl: string } = (await paymentResponse.json()) as {
                checkoutUrl: string;
            };
            window.location.href = paymentData.checkoutUrl;
            // Pakt de checkoutUrl uit de response dit is een URL van de betaalprovider
            // Daarna stuurt window.location.href de gebruiker daar direct naartoe.
        }
        catch {
            alert("Er ging iets mis. Probeer het opnieuw.");
        }
    }

    /**
     * Renders the checkout page markup.
     *
     * @returns Does not return a value.
     */
    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const style: HTMLStyleElement = document.createElement("style");
        style.textContent = winkelwagenStyles;

        const element: HTMLElement = html`
            <main class="winkelwagen-container betaling-pagina">
                <aside class="overzicht-sectie betaling-overzicht">
                    <h2>Jouw bestelling</h2>
                    <div class="product-lijst"></div>
                    <p class="winkelwagen-leeg">Je winkelwagen is nog leeg.</p>

                    <div class="overzicht-rij">
                        <span>Totaal artikelen</span>
                        <span class="overzicht-aantal">0</span>
                    </div>

                    <div class="overzicht-totaal">
                        <span>Totaal te betalen</span>
                        <span class="overzicht-bedrag">€ 0,00</span>
                    </div>

                    <div class="loyalty-preview" aria-live="polite">
                        <span>Te verdienen punten</span>
                        <strong class="overzicht-punten">0 punten</strong>
                    </div>

                    <a href="winkelwagen.html" class="Inlog-knop terug-knop">Terug naar winkelwagen</a>
                </aside>

                <section class="betaling-sectie">
                    <h1>Betaling</h1>
                    <p class="betaling-tekst">Vul je gegevens in om de betaling verder te zetten.</p>

                    <form class="betaling-form" id="betalingForm">
                        <label for="naam">Naam</label>
                        <input type="text" id="naam" name="naam" placeholder="Jan" required />

                        <label for="achternaam">Achternaam</label>
                        <input type="text" id="achternaam" name="achternaam" placeholder="Jansen" required />

                        <label for="email">Email</label>
                        <input type="email" id="email" name="email" placeholder="jan@example.com" required />

                        <label for="straat">Straat</label>
                        <input type="text" id="straat" name="straat" placeholder="Straatnaam" required />

                        <label for="huisnummer">Huisnummer</label>
                        <input type="text" id="huisnummer" name="huisnummer" placeholder="123A" required />

                        <button type="submit" class="bestel-knop">Betaal nu</button>
                        <div class="Inloggen">
                            <span>Gegevens bewaren?</span>
                            <a class="Inlog-knop" href="accountmaken.html">Maak hier een account aan</a>
                        </div>
                    </form>
                </section>
            </main>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
    }

    /**
     * Prefills customer form fields when an authenticated customer is present.
     *
     * @returns Does not return a value.
     */
    private populateCustomerFields(): void {
        const currentCustomer: AuthenticatedCustomer | null = this._authService.getCurrentCustomer();

        if (!currentCustomer || !this.shadowRoot) {
            return;
        }

        const naamInput: HTMLInputElement | null = this.shadowRoot.querySelector("#naam");
        const achternaamInput: HTMLInputElement | null = this.shadowRoot.querySelector("#achternaam");
        const emailInput: HTMLInputElement | null = this.shadowRoot.querySelector("#email");
        const [firstName, ...lastNameParts]: string[] = currentCustomer.name.split(" ");

        if (naamInput && naamInput.value.trim().length === 0) {
            naamInput.value = firstName;
        }

        if (achternaamInput && achternaamInput.value.trim().length === 0) {
            achternaamInput.value = lastNameParts.join(" ");
        }

        if (emailInput) {
            emailInput.value = currentCustomer.email;
            emailInput.readOnly = true;
        }
    }

    /**
     * Binds the checkout submit handler.
     *
     * @returns Does not return a value.
     */
    private bindFormSubmission(): void {
        this.getCheckoutForm()?.addEventListener("submit", this._onCheckoutFormSubmit);
    }

    /**
     * Returns the checkout form element from the shadow root.
     *
     * @returns Checkout form element or `null`.
     */
    private getCheckoutForm(): HTMLFormElement | null {
        return this.shadowRoot?.querySelector("#betalingForm") ?? null;
    }

    /**
     * Renders cart information based on current cart service state.
     *
     * @returns Does not return a value.
     */
    private renderCartFromService(): void {
        this.renderCartSummary(
            this._cartService.getItems(),
            this._cartService.getTotalItems(),
            this._cartService.getTotalPrice()
        );
    }

    /**
     * Creates a single cart item DOM element for the checkout summary.
     *
     * @param item - Cart item to render.
     * @returns Cart item element.
     */
    private createCartItemElement(item: CartItem): HTMLDivElement {
        const cartItem: HTMLDivElement = document.createElement("div");
        cartItem.className = "product-kaart";

        const image: HTMLImageElement = document.createElement("img");
        image.src = item.image ?? "assets/images/questoria-banner.jpg";
        image.alt = item.title;

        const info: HTMLDivElement = document.createElement("div");
        info.className = "product-info";

        const title: HTMLParagraphElement = document.createElement("p");
        title.className = "product-naam";
        title.textContent = item.title;

        const description: HTMLParagraphElement = document.createElement("p");
        description.className = "product-beschrijving";
        description.textContent = item.description;

        const quantity: HTMLParagraphElement = document.createElement("p");
        quantity.className = "product-aantal";
        quantity.textContent = `Aantal: ${item.quantity}`;

        const price: HTMLParagraphElement = document.createElement("p");
        price.className = "product-prijs";
        price.textContent = this.formatPrice(item.price * item.quantity);

        info.append(title, description, quantity, price);
        cartItem.append(image, info);

        return cartItem;
    }

    /**
     * Returns the loyalty points preview for the checkout total.
     * The backend awards the final points after payment.
     *
     * @param totalPrice - Current cart total shown during checkout.
     * @returns One loyalty point per full euro.
     */
    private getLoyaltyPointsPreview(totalPrice: number): number {
        if (!Number.isFinite(totalPrice) || totalPrice <= 0) {
            return 0;
        }

        return Math.floor(totalPrice);
    }

    /**
     * Formats a price as EUR for checkout display.
     *
     * @param price - Numeric amount to format.
     * @returns Localized price string.
     */
    private formatPrice(price: number): string {
        return `€ ${price.toFixed(2).replace(".", ",")}`;
    }
}

window.customElements.define("webshop-checkout", CheckoutComponent);
