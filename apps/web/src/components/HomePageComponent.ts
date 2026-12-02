import { AuthenticatedCustomer, Game } from "@shared/types";
import { html } from "@web/helpers/webComponents";
import { AuthService } from "@web/services/AuthService";
import { GameService } from "@web/services/GameService";
import "@web/components/FaqAccordionComponent";
import "@web/components/GameCarouselComponent";

/**
 * Renders the homepage content of the webshop.
 */
export class HomePageComponent extends HTMLElement {
    private readonly _authService: AuthService = new AuthService();
    /** Service used to load game data for the homepage. */
    private _gameService: GameService = new GameService();
    /** Full list of games returned by the webshop API. */
    private _games: Game[] = [];

    /** Whether the homepage is still loading product data. */
    private _isLoading: boolean = true;
    /** Whether loading product data failed. */
    private _hasError: boolean = false;
    /** Keeps hash-link scrolling in sync with sections rendered inside the shadow root. */
    private readonly _onHashChange = (): void => {
        this.scrollToHashTarget();
    };

    /** Re-renders account links when the authentication state changes. */
    private readonly _onAuthUpdated = (): void => {
        this.render();
    };

    /**
     * Loads the component when it is added to the page.
     */
    public async connectedCallback(): Promise<void> {
        this.attachShadow({ mode: "open" });

        await this.loadGames();
        this.render();
        window.addEventListener("hashchange", this._onHashChange);
        window.addEventListener(AuthService.authUpdatedEventName, this._onAuthUpdated);
        this.scrollToHashTarget();
    }

    /**
     * Removes window event listeners when the component is removed from the page.
     */
    public disconnectedCallback(): void {
        window.removeEventListener("hashchange", this._onHashChange);
        window.removeEventListener(AuthService.authUpdatedEventName, this._onAuthUpdated);
    }

    /**
     * Loads games from the webshop API.
     */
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

    /**
     * Renders all fetched game cards.
     */
    private renderGameCards(): HTMLElement[] {
        return this._games.map(
            (game: Game) => html`
                <article class="product-card">
                    ${game.isOnSale === 1 ? html`<span class="sale-flag">Aanbieding</span>` : ""}

                    <a class="game-card-link" href="${this.getProductDetailUrl(game)}">
                        <img
                            class="game-thumbnail"
                            src="${game.image ?? "assets/images/questoria-banner.jpg"}"
                            alt="${game.title}"
                        />

                        <div class="game-card-content">
                            <h3>${game.title}</h3>
                            <p>EUR ${game.price.toFixed(2)}</p>
                            <span class="card-button">Bekijk product</span>
                        </div>
                    </a>
                </article>
            `
        );
    }

    /**
     * Returns the games that should be shown in the bestseller carousel.
     */
    private getBestsellers(): Game[] {
        const validGames: Game[] = this._games.filter(
            (game: Game) =>
                game.title.trim().length > 0 &&
                game.title !== "Onbekende game" &&
                game.url.trim().length > 0 &&
                game.image !== null &&
                game.image.trim().length > 0
        );

        const flaggedBestsellers: Game[] = validGames.filter((game: Game) => game.isBestseller === 1);

        if (flaggedBestsellers.length >= 6) {
            return flaggedBestsellers.slice(0, 6);
        }

        return validGames.slice(0, 6);
    }

    /**
     * Returns sale games for the featured offers carousel.
     */
    private getFeaturedGames(): Game[] {
        const saleGames: Game[] = this._games.filter(
            (game: Game) =>
                game.isOnSale === 1 &&
                game.title.trim().length > 0 &&
                game.title !== "Onbekende game" &&
                game.url.trim().length > 0 &&
                game.image !== null &&
                game.image.trim().length > 0
        );

        return saleGames.slice(0, 6);
    }

    /**
     * Returns a discounted display price for featured games.
     */
    private getDiscountPrice(price: number): number {
        return Number((price * 0.8).toFixed(2));
    }

    /**
     * Returns the internal product detail page URL for a game.
     */
    private getProductDetailUrl(game: Game): string {
        return `/product-detail.html?id=${game.gameId}`;
    }

    /**
     * Renders product cards for games that are currently on sale.
     */
    private renderFeaturedGameCards(): HTMLElement[] {
        return this.getFeaturedGames().map(
            (game: Game) => html`
                <article class="product-card featured-product-card">
                    <span class="sale-flag">Aanbieding</span>

                    <a class="game-card-link" href="${this.getProductDetailUrl(game)}">
                        <img class="game-thumbnail" src="${game.image}" alt="${game.title}" />

                        <div class="game-card-content">
                            <h3>${game.title}</h3>
                            <p>
                                <s>EUR ${game.price.toFixed(2)}</s> EUR
                                ${this.getDiscountPrice(game.price).toFixed(2)}
                            </p>
                            <span class="card-button">Bekijk product</span>
                        </div>
                    </a>
                </article>
            `
        );
    }

    /**
     * Renders product cards for the bestseller carousel.
     */
    private renderBestsellerCards(): HTMLElement[] {
        return this.getBestsellers().map(
            (game: Game) => html`
                <article class="product-card bestseller-card">
                    ${game.isOnSale === 1 ? html`<span class="sale-flag">Aanbieding</span>` : ""}

                    <span class="bestseller-flag">Bestseller</span>

                    <a class="game-card-link" href="${this.getProductDetailUrl(game)}">
                        <img class="game-thumbnail" src="${game.image}" alt="${game.title}" />

                        <div class="game-card-content">
                            <h3>${game.title}</h3>
                            <p>EUR ${game.price.toFixed(2)}</p>
                        </div>
                    </a>
                </article>
            `
        );
    }

    /**
     * Scrolls to the section targeted by the current URL hash inside the shadow root.
     */
    private scrollToHashTarget(): void {
        if (!this.shadowRoot || !window.location.hash) {
            return;
        }

        const targetElement: HTMLElement | null = this.shadowRoot.querySelector(window.location.hash);
        targetElement?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    }

    /**
     * Wires internal hash links to sections rendered inside the shadow root.
     */
    private bindHashLinks(): void {
        if (!this.shadowRoot) {
            return;
        }

        const hashLinks: NodeListOf<HTMLAnchorElement> = this.shadowRoot.querySelectorAll("a[href^=\"#\"]");

        hashLinks.forEach((hashLink: HTMLAnchorElement) => {
            hashLink.addEventListener("click", (event: MouseEvent) => {
                const targetHash: string | null = hashLink.getAttribute("href");

                if (!targetHash || targetHash === "#") {
                    return;
                }

                const targetElement: HTMLElement | null = this.shadowRoot?.querySelector(targetHash) ?? null;

                if (!targetElement) {
                    return;
                }

                event.preventDefault();

                if (window.location.hash !== targetHash) {
                    window.history.pushState(null, "", targetHash);
                }

                targetElement.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                });
            });
        });
    }

    /**
     * Renders the bestseller carousel state.
     */
    private renderBestsellersSection(): HTMLElement {
        if (this._isLoading) {
            return html`<p class="state-message">Bestsellers worden geladen...</p>`;
        }

        if (this._hasError) {
            return html`
                <p class="state-message error-message">
                    De bestsellers konden niet worden geladen. Probeer het later opnieuw.
                </p>
            `;
        }

        if (this.getBestsellers().length === 0) {
            return html`<p class="state-message">Er zijn momenteel geen bestsellers beschikbaar.</p>`;
        }

        return html`
            <webshop-game-carousel title="Bestsellers">
                ${this.renderBestsellerCards()}
            </webshop-game-carousel>
        `;
    }

    /**
     * Renders the all-games carousel state.
     */
    private renderAllGamesSection(): HTMLElement {
        if (this._isLoading) {
            return html`<p class="state-message">Games worden geladen...</p>`;
        }

        if (this._hasError) {
            return html`
                <p class="state-message error-message">
                    De games konden niet worden geladen. Probeer het later opnieuw.
                </p>
            `;
        }

        if (this._games.length === 0) {
            return html`<p class="state-message">Er zijn momenteel geen games beschikbaar.</p>`;
        }

        return html`
            <webshop-game-carousel title="Alle games">
                ${this.renderGameCards()}
            </webshop-game-carousel>
        `;
    }

    /**
     * Renders the sale carousel state.
     */
    private renderOffersSection(): HTMLElement {
        if (this._isLoading) {
            return html`<p class="state-message">Aanbiedingen worden geladen...</p>`;
        }

        if (this._hasError) {
            return html`
                <p class="state-message error-message">
                    De aanbiedingen konden niet worden geladen. Probeer het later opnieuw.
                </p>
            `;
        }

        if (this.getFeaturedGames().length === 0) {
            return html`<p class="state-message">Er zijn momenteel geen aanbiedingen beschikbaar.</p>`;
        }

        return html`
            <webshop-game-carousel title="Aanbiedingen" variant="offers">
                ${this.renderFeaturedGameCards()}
            </webshop-game-carousel>
        `;
    }

    /**
     * Renders the component content.
     */
    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const style: HTMLStyleElement = document.createElement("style");
        const currentCustomer: AuthenticatedCustomer | null = this._authService.getCurrentCustomer();
        const heroEyebrow: string = "Discover Your Next Adventure";
        const heroIntro: string = currentCustomer
            ? "Ontdek populaire games, tijdelijke aanbiedingen en nieuwe releases die klaarstaan voor jouw volgende avontuur."
            : "Ontdek populaire games, tijdelijke aanbiedingen en nieuwe releases in een overzichtelijke en professionele webshop.";
        style.textContent = `
            @import url("https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap");
            @import url("https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700&display=swap");

            :host {
                display: block;
                width: 100%;
                max-width: 100%;
                overflow-x: hidden;
                font-family: "Poppins", sans-serif;
                background: linear-gradient(180deg, #eef3e9 0%, #dfe8d9 52%, #ccd9c3 100%);
            }

            .home-page {
                width: 100%;
                max-width: 100%;
                padding: 0 1rem 1rem;
                box-sizing: border-box;
                overflow-x: hidden;
                background: linear-gradient(180deg, #eef3e9 0%, #dfe8d9 52%, #ccd9c3 100%);
            }

            .promo-slider {
                margin: 0 -1rem 1rem;
                overflow: hidden;
            }

            .promo-slide {
                position: relative;
                min-height: 480px;
                display: flex;
                align-items: center;
                background-color: #1f1f1f;
            }

            .promo-image-wrapper {
                position: absolute;
                inset: 0;
            }

            .promo-image {
                width: 100%;
                height: 100%;
                object-fit: cover;
                display: block;
                filter: brightness(0.55);
            }

            .promo-overlay {
                position: relative;
                z-index: 1;
                max-width: 700px;
                padding: 3rem;
                color: #ffffff;
            }

            .promo-label,
            .eyebrow {
                margin: 0;
                color: #d7e1db;
                font-size: 0.85rem;
                letter-spacing: 0.08em;
                text-transform: uppercase;
            }

            .promo-overlay h2 {
                margin: 0.5rem 0 1rem;
                font-family: "Orbitron", sans-serif;
                font-size: 2.8rem;
                line-height: 1.1;
                color: #ffffff;
            }

            .promo-overlay p,
            .hero p,
            .contact p {
                color: #ffffff;
                line-height: 1.7;
            }

            .hero,
            .contact {
                margin-bottom: 0.85rem;
                padding: 1.5rem;
                border: 1px solid #3f5d4d;
                border-radius: 10px;
                background-color: #31493c;
                box-shadow: 0 10px 22px rgba(8, 18, 13, 0.22);
                box-sizing: border-box;
            }

            .hero h1 {
                margin: 0 0 1rem;
                color: #ffffff;
                font-size: 2.6rem;
                line-height: 1.15;
            }

            .personal-hero-card {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 1rem;
                margin-bottom: 1.25rem;
                padding: 1rem;
                border: 1px solid rgba(214, 179, 107, 0.55);
                border-radius: 8px;
                background: linear-gradient(135deg, rgba(214, 179, 107, 0.2), rgba(255, 255, 255, 0.08));
                box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
            }

            .personal-avatar {
                width: 3rem;
                height: 3rem;
                flex: 0 0 auto;
                border-radius: 50%;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                background-color: #d6b36b;
                color: #263218;
                font-weight: 800;
                font-size: 1.2rem;
            }

            .personal-copy {
                flex: 1;
                min-width: 0;
            }

            .personal-copy p {
                margin: 0;
                color: #ffffff;
                line-height: 1.45;
            }

            .personal-copy strong {
                display: block;
                margin-bottom: 0.15rem;
                color: #ffffff;
                font-size: 1.05rem;
            }

            .personal-link {
                flex: 0 0 auto;
                padding: 0.65rem 0.9rem;
                border: 1px solid rgba(255, 255, 255, 0.7);
                border-radius: 999px;
                color: #ffffff;
                font-size: 0.85rem;
                font-weight: 700;
                text-decoration: none;
                transition: background-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
            }

            .personal-link:hover {
                background-color: #ffffff;
                color: #31493c;
                transform: translateY(-2px);
            }

            .contact h2 {
                margin: 0 0 1rem;
                color: #ffffff;
                font-size: 1.8rem;
            }

            .hero-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 1rem;
                margin-top: 1.5rem;
            }

            .store-benefits {
                display: grid;
                grid-template-columns: 1fr;
                gap: 0.85rem;
                margin: 0.85rem 0;
            }

            .benefit-card {
                padding: 1rem;
                border: 1px solid #486a58;
                border-radius: 10px;
                background-color: #263e33;
                color: #ffffff;
            }

            .benefit-card h3 {
                margin: 0 0 0.5rem;
            }

            .benefit-card p {
                margin: 0;
                line-height: 1.6;
            }

            .game-card-link {
                display: block;
                color: inherit;
                text-decoration: none;
            }

            .product-card {
                position: relative;
                padding: 1.25rem;
                border: 1px solid #597b69;
                border-radius: 10px;
                background-color: #3f5d4d;
                box-shadow: 0 10px 22px rgba(8, 18, 13, 0.22);
                transition: transform 0.2s ease, box-shadow 0.2s ease;
            }

            .product-card:hover {
                transform: translateY(-3px);
                box-shadow: 0 14px 26px rgba(8, 18, 13, 0.28);
            }

            .featured-product-card {
                min-width: 400px;
                flex: 0 0 280px;
            }

            .game-thumbnail {
                width: 100%;
                height: 220px;
                object-fit: cover;
                display: block;
                margin-bottom: 1rem;
                border-radius: 6px;
            }

            .game-card-content h3 {
                margin: 0 0 0.5rem;
                color: #ffffff;
            }

            .game-card-content p,
            .product-card s {
                color: #d7e1db;
            }

            .sale-flag,
            .bestseller-flag {
                position: absolute;
                top: 1rem;
                left: 1rem;
                z-index: 2;
                padding: 0.4rem 0.85rem;
                border-radius: 999px;
                font-size: 0.75rem;
                font-weight: 700;
                text-transform: uppercase;
            }

            .sale-flag {
                background-color: #ff6b57;
                color: #ffffff;
            }

            .bestseller-flag {
                background-color: #f2d680;
                color: #2a2412;
            }

            .promo-link,
            .primary-button,
            .secondary-button,
            .card-button {
                display: inline-block;
                padding: 0.85rem 1.15rem;
                border-radius: 999px;
                font-weight: 700;
                text-decoration: none;
                transition: transform 0.2s ease, background-color 0.2s ease;
            }

            .promo-link,
            .primary-button,
            .card-button {
                border: 1px solid #d6b36b;
                background-color: #d6b36b;
                color: #263218;
            }

            .secondary-button {
                border: 1px solid #ffffff;
                background-color: transparent;
                color: #ffffff;
            }

            .promo-link:hover,
            .primary-button:hover,
            .secondary-button:hover,
            .card-button:hover {
                transform: translateY(-2px);
            }

            .promo-link:hover,
            .primary-button:hover,
            .card-button:hover {
                background-color: #e3c784;
            }

            .secondary-button:hover {
                background-color: #ffffff;
                color: #31493c;
            }

            .state-message {
                margin: 0 0 0.85rem;
                padding: 1rem;
                border-radius: 10px;
                background-color: #31493c;
                color: #ffffff;
            }

            .error-message {
                color: #ffb4b4;
                font-weight: 600;
            }

            @media (min-width: 768px) {
                .store-benefits {
                    grid-template-columns: repeat(3, 1fr);
                }
            }

            @media (max-width: 768px) {
                .promo-slide {
                    min-height: 420px;
                }

                .promo-overlay {
                    padding: 2rem;
                }

                .promo-overlay h2,
                .hero h1 {
                    font-size: 1.9rem;
                }

                .personal-hero-card {
                    align-items: flex-start;
                    flex-direction: column;
                }

                .personal-link {
                    width: 100%;
                    box-sizing: border-box;
                    text-align: center;
                }
            }
        `;

        const element: HTMLElement = html`
            <div class="home-page">
                <section class="promo-slider" id="offers">
                    <div class="promo-slide">
                        <div class="promo-image-wrapper">
                            <img
                                class="promo-image"
                                src="assets/images/questoria-banner.jpg"
                                alt="Questoria seasonal promotion banner"
                            />
                        </div>

                        <div class="promo-overlay">
                            <p class="promo-label">Featured Promotion</p>
                            <h2>Spring Sale: tot 50% korting op geselecteerde games</h2>
                            <p>
                                Ontdek tijdelijke deals, bestsellers en nieuwe releases in de Questoria
                                collectie.
                            </p>
                            <a class="promo-link" href="#offers-grid">Bekijk deals</a>
                        </div>
                    </div>
                </section>

                <section class="hero">
                    <div class="hero-content">
                        ${currentCustomer
                            ? html`
                                <div class="personal-hero-card">
                                    <span class="personal-avatar" aria-hidden="true">
                                        ${currentCustomer.name.charAt(0).toUpperCase()}
                                    </span>
                                    <div class="personal-copy">
                                        <strong>Welkom terug, ${currentCustomer.name}</strong>
                                    </div>
                                    <a class="personal-link" href="/account.html">Naar account</a>
                                </div>
                            `
                            : ""}
                        <p class="eyebrow">${heroEyebrow}</p>
                        <h1>Welkom bij de Questoria Webshop</h1>
                        <p>${heroIntro}</p>

                        <div class="hero-actions">
                            <a class="primary-button" href="#bestsellers">Bekijk bestsellers</a>
                            <a class="secondary-button" href="#offers-grid">Bekijk aanbiedingen</a>
                        </div>
                    </div>
                </section>

                <section class="store-benefits">
                    <article class="benefit-card">
                        <h3>Direct geleverd🚚</h3>
                        <p>Bestel vandaag en krijg snel toegang tot jouw volgende avontuur.</p>
                    </article>

                    <article class="benefit-card">
                        <h3>Veilig betalen💲</h3>
                        <p>Reken eenvoudig en betrouwbaar af in onze webshopomgeving.</p>
                    </article>

                    <article class="benefit-card">
                        <h3>Wekelijks nieuwe deals🤝</h3>
                        <p>Ontdek iedere week nieuwe aanbiedingen en populaire titels.</p>
                    </article>
                </section>

                <section id="bestsellers">
                    ${this.renderBestsellersSection()}
                </section>

                <section id="all-games">
                    ${this.renderAllGamesSection()}
                </section>

                <section id="offers-grid">
                    ${this.renderOffersSection()}
                </section>

                <webshop-faq-accordion></webshop-faq-accordion>

                <section class="contact" id="contact">
                    <h2>Contact</h2>
                    <p>Neem contact met ons op via support@questoria.nl.</p>
                </section>
            </div>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
        this.bindHashLinks();
    }
}

window.customElements.define("webshop-home-page", HomePageComponent);
