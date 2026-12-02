import { Game, ProductReview } from "@shared/types";
import { html } from "@web/helpers/webComponents";
import { ApiCartError, ApiCartService } from "@web/services/ApiCartService";
import { CartService } from "@web/services/CartService";
import { GameService } from "@web/services/GameService";
import { ReviewService } from "@web/services/ReviewService";
import "@web/components/NavigationComponent";
import "@web/components/ProductReviewsComponent";
import "@web/components/FooterComponent";
import "@web/components/GameCarouselComponent";

/**
 * Renders the product detail page for one game.
 */
export class ProductDetailPageComponent extends HTMLElement {
    private readonly _cartService: CartService = new CartService();
    private readonly _apiCartService: ApiCartService = new ApiCartService();
    private readonly _gameService: GameService = new GameService();
    private readonly _reviewService: ReviewService = new ReviewService();
    private _catalogGames: Game[] = [];
    private _game: Game | null = null;
    private _relatedGames: Game[] = [];
    private _reviews: ProductReview[] = [];
    private _cartFeedbackMessage: string = "";
    private _cartFeedbackTone: "success" | "error" | "info" | "" = "";
    private _cartFeedbackTimeoutId: number | null = null;
    private _hasReviewsError: boolean = false;
    private _reviewsErrorMessage: string = "";
    private _isReviewsLoading: boolean = true;
    private _isRelatedProductsLoading: boolean = true;
    private _hasRelatedProductsError: boolean = false;
    private _relatedProductsMessage: string = "";
    private _isAddingToCart: boolean = false;
    private _isLoading: boolean = true;
    private _hasError: boolean = false;
    private _errorMessage: string = "";

    private isReviewsDebugEnabled(): boolean {
        return typeof window !== "undefined" && window.localStorage.getItem("debugReviews") === "1";
    }

    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });
        // Render immediately so the page never stays blank while API calls are pending.
        this.render();
        void this.loadGame();
    }

    public disconnectedCallback(): void {
        this.clearCartFeedbackTimeout();
    }

    private async loadGame(): Promise<void> {
        const gameId: number | null = this.getGameIdFromUrl();

        if (this.isReviewsDebugEnabled()) {
            console.groupCollapsed("[ProductDetailPage] loadGame");
            console.log("url", { href: window.location.href, id: gameId });
        }

        this.resetCartFeedback();
        this._game = null;
        this._catalogGames = [];
        this._relatedGames = [];
        this._reviews = [];
        this._hasError = false;
        this._errorMessage = "";
        this._hasReviewsError = false;
        this._reviewsErrorMessage = "";
        this._isReviewsLoading = true;
        this._isRelatedProductsLoading = true;
        this._hasRelatedProductsError = false;
        this._relatedProductsMessage = "";
        this._isLoading = true;

        if (gameId === null) {
            this._isLoading = false;
            this._hasError = true;
            this._errorMessage =
                "We kunnen dit product niet openen omdat de productcode ontbreekt of ongeldig is.";

            this.render();

            if (this.isReviewsDebugEnabled()) {
                console.log("state", { isLoading: this._isLoading, hasError: this._hasError });
                console.groupEnd();
            }

            return;
        }

        try {
            this._game = await this._gameService.getGameById(gameId);

            if (!this.isRenderableGame(this._game)) {
                throw new Error("empty-game-response");
            }

            if (this.isReviewsDebugEnabled()) {
                console.log("game loaded", {
                    gameId: this._game.gameId,
                    title: this._game.title,
                    rating: this._game.rating,
                    catalogCount: this._catalogGames.length,
                    relatedCount: this._relatedGames.length,
                });
            }
        }
        catch (error: unknown) {
            this._hasError = true;
            this._errorMessage = this.getFriendlyErrorMessage("game", error);
        }
        finally {
            this._isLoading = false;
        }

        // Show the product page as soon as the base game info is loaded.
        // The reviews component will render its own loading state until the review API call finishes.
        this.render();

        if (this._hasError || !this._game) {
            if (this.isReviewsDebugEnabled()) {
                console.groupEnd();
            }

            return;
        }

        try {
            this._catalogGames = await this._gameService.getGames();
            this._relatedGames = this.selectRelatedGames(this._game, this._catalogGames);
            this._relatedProductsMessage =
                this._relatedGames.length === 0
                    ? "Voor dit product hebben we op dit moment nog geen passende suggesties gevonden."
                    : "";
        }
        catch (error: unknown) {
            this._relatedGames = [];
            this._hasRelatedProductsError = true;
            this._relatedProductsMessage = this.getFriendlyErrorMessage("related", error);
        }
        finally {
            this._isRelatedProductsLoading = false;
            this.render();
        }

        if (this.isReviewsDebugEnabled()) {
            console.log("reviews fetch start", { isReviewsLoading: this._isReviewsLoading });
        }

        try {
            this._reviews = await this._reviewService.getReviewsByGameId(gameId);
        }
        catch (error: unknown) {
            this._reviews = [];
            this._hasReviewsError = true;
            this._reviewsErrorMessage = this.getFriendlyErrorMessage("reviews", error);
        }
        finally {
            this._isReviewsLoading = false;
            this.render();

            if (this.isReviewsDebugEnabled()) {
                console.log("reviews fetch done", {
                    reviewsCount: this._reviews.length,
                    firstReview: this._reviews[0] ?? null,
                    hasReviewsError: this._hasReviewsError,
                    isReviewsLoading: this._isReviewsLoading,
                });
                console.groupEnd();
            }
        }
    }

    private getGameIdFromUrl(): number | null {
        const params: URLSearchParams = new URLSearchParams(window.location.search);
        const rawGameId: string | null = params.get("id");

        if (!rawGameId) {
            return null;
        }

        const gameId: number = Number.parseInt(rawGameId, 10);

        return Number.isInteger(gameId) && gameId > 0 ? gameId : null;
    }

    private isRenderableGame(game: Game | null): game is Game {
        return Boolean(
            game &&
            typeof game.gameId === "number" &&
            Number.isFinite(game.gameId) &&
            typeof game.title === "string" &&
            game.title.trim() !== "" &&
            typeof game.description === "string" &&
            typeof game.price === "number" &&
            Number.isFinite(game.price) &&
            typeof game.stock === "number" &&
            Number.isFinite(game.stock)
        );
    }

    private isLikelyOfflineError(error: unknown): boolean {
        return error instanceof TypeError && typeof navigator !== "undefined" && !navigator.onLine;
    }

    private getFriendlyErrorMessage(scope: "game" | "related" | "reviews", error: unknown): string {
        if (this.isLikelyOfflineError(error)) {
            switch (scope) {
                case "game":
                    return "Geen verbinding met de server. Controleer je internetverbinding en laad de pagina opnieuw.";
                case "related":
                    return "Gerelateerde producten zijn tijdelijk niet beschikbaar door een verbindingsprobleem.";
                case "reviews":
                    return "Reviews zijn tijdelijk niet beschikbaar door een verbindingsprobleem.";
            }
        }

        if (error instanceof Error && error.message === "empty-game-response") {
            return "De productgegevens zijn onvolledig ontvangen. Probeer het later opnieuw.";
        }

        switch (scope) {
            case "game":
                return "De productgegevens konden niet worden geladen. Probeer het later opnieuw of ga terug naar het overzicht.";
            case "related":
                return "We konden geen gerelateerde producten laden. De rest van de pagina blijft wel beschikbaar.";
            case "reviews":
                return "We konden de reviews niet laden. Je kunt dit product verder wel gewoon bekijken.";
        }
    }

    private getStockLabel(game: Game): string {
        return game.stock > 0 ? "Direct beschikbaar" : "Tijdelijk niet beschikbaar";
    }

    private getCurrencyCode(game: Game): string {
        return game.priceCurrency === "EURO" || !game.priceCurrency ? "EUR" : game.priceCurrency;
    }

    private formatPrice(game: Game): string {
        try {
            return new Intl.NumberFormat("nl-NL", {
                style: "currency",
                currency: this.getCurrencyCode(game),
            }).format(game.price);
        }
        catch {
            return `EUR ${game.price.toFixed(2)}`;
        }
    }

    /**
     * Returns the loyalty points preview for a product price.
     * The actual awarded points are still calculated by the backend after payment.
     */
    private getLoyaltyPointsPreview(price: number): number {
        if (!Number.isFinite(price) || price <= 0) {
            return 0;
        }

        return Math.floor(price);
    }

    private formatPriceValidUntil(game: Game): string {
        if (!game.priceValidUntil) {
            return "Prijs via backend opgehaald";
        }

        const validUntil: Date = new Date(game.priceValidUntil);

        if (Number.isNaN(validUntil.getTime())) {
            return "Prijs via backend opgehaald";
        }

        return `Geldig tot ${validUntil.toLocaleString("nl-NL")}`;
    }

    private renderPriceStatus(game: Game): HTMLElement | string {
        if (game.hasFallbackPrice) {
            return html`
                <p class="price-status price-status-warning" role="status" aria-live="polite">
                    Tijdelijk tonen we een fallbackprijs omdat de prijsservice niet beschikbaar is.
                </p>
            `;
        }

        return html`
            <p class="price-status" role="status" aria-live="polite">${this.formatPriceValidUntil(game)}</p>
        `;
    }

    private getPlatformLabel(game: Game): string {
        const description: string = game.description.toLowerCase();

        if (description.includes("switch")) {
            return "Nintendo Switch";
        }

        if (description.includes("xbox")) {
            return "Xbox Series X|S";
        }

        if (description.includes("pc")) {
            return "PC";
        }

        return "PlayStation 5";
    }

    private getGenreLabel(game: Game): string {
        const value: string = `${game.title} ${game.description}`.toLowerCase();

        if (value.includes("fifa") || value.includes("sports") || value.includes("football")) {
            return "Sport";
        }

        if (value.includes("call of duty") || value.includes("shooter")) {
            return "Shooter";
        }

        if (value.includes("racing") || value.includes("f1") || value.includes("race")) {
            return "Racing";
        }

        if (value.includes("rpg") || value.includes("ring") || value.includes("fantasy")) {
            return "RPG";
        }

        if (value.includes("strategy")) {
            return "Strategy";
        }

        if (value.includes("adventure") || value.includes("legacy") || value.includes("creed")) {
            return "Adventure";
        }

        return "Action";
    }

    private getRelatedScore(currentGame: Game, candidate: Game): number {
        let score: number = 0;

        if (this.getGenreLabel(currentGame) === this.getGenreLabel(candidate)) {
            score += 5;
        }

        if ((currentGame.ageRating ?? "") === (candidate.ageRating ?? "")) {
            score += 2;
        }

        if (this.getPlatformLabel(currentGame) === this.getPlatformLabel(candidate)) {
            score += 2;
        }

        if (currentGame.isOnSale === candidate.isOnSale) {
            score += 1;
        }

        const currentWords: string[] = currentGame.title.toLowerCase().split(" ");
        const candidateWords: string[] = candidate.title.toLowerCase().split(" ");
        const sharedWords: number = currentWords.filter(
            (word: string) => candidateWords.includes(word) && word.length > 3
        ).length;

        return score + sharedWords;
    }

    private selectRelatedGames(currentGame: Game, games: Game[]): Game[] {
        return games
            .filter((candidate: Game) => candidate.gameId !== currentGame.gameId)
            .map((candidate: Game) => ({
                game: candidate,
                score: this.getRelatedScore(currentGame, candidate),
            }))
            .filter((entry: { game: Game; score: number }) => entry.score > 0)
            .sort(
                (left: { game: Game; score: number }, right: { game: Game; score: number }) =>
                    right.score - left.score
            )
            .slice(0, 4)
            .map((entry: { game: Game; score: number }) => entry.game);
    }

    private renderCartFeedback(): HTMLElement | string {
        if (!this._cartFeedbackMessage || !this._cartFeedbackTone) {
            return "";
        }

        return html`
            <p class="cart-feedback cart-feedback-${this._cartFeedbackTone}" aria-live="polite">
                ${this._cartFeedbackMessage}
            </p>
        `;
    }

    private clearCartFeedbackTimeout(): void {
        if (this._cartFeedbackTimeoutId === null) {
            return;
        }

        window.clearTimeout(this._cartFeedbackTimeoutId);
        this._cartFeedbackTimeoutId = null;
    }

    private resetCartFeedback(): void {
        this.clearCartFeedbackTimeout();
        this._cartFeedbackMessage = "";
        this._cartFeedbackTone = "";
    }

    private scheduleCartFeedbackReset(): void {
        this.clearCartFeedbackTimeout();
        this._cartFeedbackTimeoutId = window.setTimeout(() => {
            this.resetCartFeedback();
            this.render();
        }, 4000);
    }

    private syncReviewComponentState(): void {
        if (!this.shadowRoot) {
            return;
        }

        const reviewComponent: HTMLElement | null = this.shadowRoot.querySelector("product-reviews");

        if (!reviewComponent) {
            if (this.isReviewsDebugEnabled()) {
                console.log("[ProductDetailPage] product-reviews element not found in shadowRoot");
            }

            return;
        }

        if (this.isReviewsDebugEnabled()) {
            console.log("[ProductDetailPage] syncing reviews state to component", {
                count: this._reviews.length,
                loading: this._isReviewsLoading,
                error: this._hasReviewsError,
                firstReview: this._reviews[0] ?? null,
            });
        }

        Object.assign(reviewComponent, {
            reviews: this._reviews,
            isLoading: this._isReviewsLoading,
            hasError: this._hasReviewsError,
        });
    }

    private renderLoadingIndicator(label: string): HTMLElement {
        return html`
            <div class="loading-indicator" role="status" aria-live="polite" aria-label="${label}">
                <span class="loading-spinner" aria-hidden="true"></span>
                <span class="loading-copy">${label}</span>
            </div>
        `;
    }

    private renderBody(): HTMLElement {
        if (this._isLoading) {
            return html`
                <section class="state-card loading-state-card">
                    ${this.renderLoadingIndicator("Productinformatie en prijs worden geladen")}
                    <p class="eyebrow">Productdetail</p>
                    <h1>Product wordt geladen</h1>
                    <p>
                        We bouwen de productpagina op zodra de actuele gegevens binnen zijn. Daarna tonen we
                        overzicht, specificaties, reviews en aanbevelingen in aparte secties.
                    </p>
                </section>
            `;
        }

        if (this._hasError || !this._game) {
            return html`
                <section class="state-card state-card-error">
                    <p class="eyebrow">Productdetail</p>
                    <h1>Product niet beschikbaar</h1>
                    <p>${this._errorMessage || "Deze productpagina kon niet worden geladen."}</p>
                </section>
            `;
        }

        const game: Game = this._game;

        return html`
            <div class="detail-body">
                <section class="hero" aria-labelledby="product-overview-heading">
                    <div class="media-card">
                        ${game.isOnSale === 1 ? html`<span class="sale-flag">Aanbieding</span>` : ""}

                        <img
                            class="media-image"
                            src="${game.image ?? "assets/images/questoria-banner.jpg"}"
                            alt="${game.title}"
                        />
                    </div>

                    <div class="info-card">
                        <p class="eyebrow">Productoverzicht</p>
                        <h1 class="title" id="product-overview-heading">${game.title}</h1>
                        <p class="subtitle">${game.description}</p>

                        <div class="price-row">
                            <div class="price-block">
                                <p class="price">${this.formatPrice(game)}</p>
                                ${this.renderPriceStatus(game)}
                            </div>
                            <span class="stock-pill">${this.getStockLabel(game)}</span>
                        </div>

                        <p class="loyalty-preview" aria-live="polite">
                            Verdien ${this.getLoyaltyPointsPreview(game.price)} punten met dit product
                        </p>

                        <div class="tag-row">
                            <span class="tag">${game.ageRating ?? "Leeftijd nog onbekend"}</span>
                            <span class="tag">${this.getPlatformLabel(game)}</span>
                            <span class="tag"
                                >${game.isOnSale === 1 ? "Aanbieding" : "Standaard editie"}</span
                            >
                        </div>

                        <div class="action-row">
                            <button
                                class="primary-button"
                                id="add-to-cart-button"
                                type="button"
                                ?disabled=${game.stock <= 0 || this._isAddingToCart}
                            >
                                ${this._isAddingToCart ? "Bezig met toevoegen..." : "In winkelwagen"}
                            </button>
                            <a class="secondary-button" href="/products.html">Verder kijken</a>
                        </div>

                        ${this.renderCartFeedback()}
                    </div>
                </section>

                ${this.renderReviewsSection()} ${this.renderRelatedProductsSection()}
            </div>
        `;
    }

    private renderReviewsErrorFeedback(): HTMLElement | string {
        if (!this._hasReviewsError || !this._reviewsErrorMessage) {
            return "";
        }

        return html`
            <p class="section-feedback section-feedback-error" role="status" aria-live="polite">
                ${this._reviewsErrorMessage}
            </p>
        `;
    }

    private renderReviewsSection(): HTMLElement {
        return html`
            <section class="reviews-section" aria-label="Reviews">
                ${this._isReviewsLoading
                    ? this.renderSectionLoadingState(
                        "Reviews worden geladen",
                        "We halen de meest recente beoordelingen voor dit product op."
                    )
                    : ""}
                ${this.renderReviewsErrorFeedback()}
                <product-reviews></product-reviews>
            </section>
        `;
    }

    private renderSectionLoadingState(title: string, message: string): HTMLElement {
        return html`
            <section class="section-feedback loading-panel" aria-live="polite">
                ${this.renderLoadingIndicator(title)}
                <p>${message}</p>
            </section>
        `;
    }

    private renderRelatedProductsSection(): HTMLElement {
        if (this._isRelatedProductsLoading) {
            return html`
                <section class="related-products-section" aria-label="Gerelateerde producten">
                    ${this.renderSectionLoadingState(
                        "Gerelateerde producten worden geladen",
                        "We zoeken naar passende suggesties terwijl de productcatalogus wordt verwerkt."
                    )}
                </section>
            `;
        }

        if (this._hasRelatedProductsError) {
            return html`
                <section class="related-products-section" aria-label="Gerelateerde producten">
                    <p class="section-feedback section-feedback-error" role="status" aria-live="polite">
                        ${this._relatedProductsMessage}
                    </p>
                </section>
            `;
        }

        if (this._relatedGames.length === 0) {
            return html`
                <section class="related-products-section" aria-label="Gerelateerde producten">
                    <p class="section-feedback">${this._relatedProductsMessage}</p>
                </section>
            `;
        }

        return html`
            <section class="related-products-section" aria-label="Gerelateerde producten">
                <webshop-game-carousel title="Gerelateerde producten">
                    ${this._relatedGames.map(
                        (game: Game) => html`
                            <article class="product-card bestseller-card related-product-card">
                                <span class="bestseller-flag">Aanrader</span>

                                <a class="game-card-link" href="/product-detail.html?id=${game.gameId}">
                                    <img
                                        class="game-thumbnail related-product-image"
                                        src="${game.image ?? "assets/images/questoria-banner.jpg"}"
                                        alt="${game.title}"
                                    />

                                    <div class="game-card-content related-product-content">
                                        <h3>${game.title}</h3>
                                        <p>EUR ${game.price.toFixed(2)}</p>
                                    </div>
                                </a>
                            </article>
                        `
                    )}
                </webshop-game-carousel>
            </section>
        `;
    }

    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const style: HTMLStyleElement = document.createElement("style");
        style.textContent = `
            @import url("https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap");

            :host {
                display: block;
                width: 100%;
                min-height: 100vh;
                font-family: "Poppins", sans-serif;
                color: #1f1f1f;
                background-color: #ffffff;
                overflow-x: clip;
            }

            *,
            *::before,
            *::after {
                box-sizing: border-box;
            }

            .page {
                min-height: 100vh;
                display: flex;
                flex-direction: column;
                width: 100%;
                overflow-x: clip;
                background:
                    radial-gradient(circle at top right, rgba(244, 211, 94, 0.18), transparent 28%),
                    linear-gradient(180deg, #ffffff 0%, #f7faf8 100%);
            }

            .page-header {
                background-color: #31493c;
                border-bottom: 1px solid #2d2d2d;
                padding: 0.75rem 3rem;
            }

            .page-content {
                width: 100%;
                max-width: 1200px;
                margin: 0 auto;
                padding: clamp(1.25rem, 3vw, 2.5rem) clamp(1rem, 3vw, 1.75rem) 3rem;
                flex: 1;
                box-sizing: border-box;
            }

            .back-link {
                display: inline-flex;
                align-items: center;
                gap: 0.45rem;
                margin-bottom: 1.5rem;
                color: #31493c;
                text-decoration: none;
                font-weight: 600;
            }

            .media-card {
                overflow: hidden;
                position: relative;
                min-width: 0;
            }

            .sale-flag {
                position: absolute;
                top: 1rem;
                left: 1rem;
                z-index: 5;
                display: inline-block;
                padding: 0.4rem 0.85rem;
                border-radius: 999px;
                background-color: #ff6b57;
                color: #ffffff;
                font-size: 0.75rem;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                box-shadow: 0 6px 14px rgba(0, 0, 0, 0.18);
            }

            .detail-body{
                display: flex;
                flex-direction: column;
                gap: 1.5rem;
            }

            .reviews-section {
                display: flex;
                flex-direction: column;
                gap: 1rem;
            }

            .related-products-section {
                display: flex;
                flex-direction: column;
                gap: 1rem;
            }

            .hero {
                display: grid;
                grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
                gap: 1.5rem;
                align-items: stretch;
            }

            .media-card,
            .info-card,
            .details-card,
            .state-card {
                background-color: #ffffff;
                border: 1px solid #d8e0dc;
                border-radius: 18px;
                box-shadow: 0 18px 40px rgba(49, 73, 60, 0.08);
            }

            .media-card {
                overflow: hidden;
                display: flex;
                flex-direction: column;
            }

            .media-image {
                width: 100%;
                height: 100%;
                flex: 1;
                min-height: 0;
                object-fit: cover;
                object-position: center;
                display: block;
            }

            .info-card,
            .details-card,
            .state-card {
                padding: 1.75rem;
                min-width: 0;
                height: 100%;
            }

            .eyebrow {
                margin: 0 0 0.75rem;
                font-size: 0.78rem;
                font-weight: 700;
                letter-spacing: 0.14em;
                text-transform: uppercase;
                color: #597b69;
            }

            .title {
                margin: 0;
                font-size: clamp(2rem, 4vw, 3.2rem);
                line-height: 1.05;
                color: #21342a;
                overflow-wrap: anywhere;
            }

            .subtitle {
                margin: 0.75rem 0 0;
                color: #5d6f65;
                font-size: clamp(0.98rem, 1.15vw, 1.06rem);
                line-height: 1.7;
                max-width: 58ch;
                overflow-wrap: anywhere;
            }

            .price-row {
                display: flex;
                align-items: end;
                gap: 0.75rem;
                margin: 1.5rem 0 1.25rem;
                flex-wrap: wrap;
            }

            .price-block {
                display: flex;
                flex-direction: column;
                gap: 0.3rem;
            }

            .price {
                margin: 0;
                font-size: clamp(1.75rem, 3vw, 2rem);
                font-weight: 700;
                color: #21342a;
            }

            .price-status {
                margin: 0;
                color: #5d6f65;
                font-size: 0.9rem;
                line-height: 1.5;
            }

            .price-status-warning {
                color: #9a4d00;
            }

            .loyalty-preview {
                display: inline-block;
                max-width: max-content;
                margin: -0.35rem 0 1.25rem;
                padding: 0.95rem 1.1rem;
                border: 2px solid #f2b705;
                border-radius: 14px;
                background: linear-gradient(135deg, #fff3a8 0%, #ffd84d 55%, #ffb703 100%);
                color: #4a2f00;
                font-size: 0.98rem;
                font-weight: 800;
                box-shadow:
                    0 4px 0 #b77900,
                    0 12px 22px rgba(183, 121, 0, 0.18);
            }

            .stock-pill {
                padding: 0.45rem 0.8rem;
                border-radius: 999px;
                background-color: #e5f1ea;
                color: #2f6b49;
                font-size: 0.85rem;
                font-weight: 600;
            }

            .tag-row {
                display: flex;
                flex-wrap: wrap;
                gap: 0.6rem;
                margin-bottom: 1.5rem;
            }

            .tag {
                border: 1px solid #c9d6cf;
                border-radius: 999px;
                padding: 0.45rem 0.8rem;
                font-size: 0.85rem;
                color: #31493c;
                background-color: #f7faf8;
            }

            .action-row {
                display: flex;
                gap: 0.85rem;
                flex-wrap: wrap;
                margin-bottom: 1.5rem;
            }

            .primary-button,
            .secondary-button {
                min-width: 180px;
                border-radius: 999px;
                padding: 0.9rem 1.15rem;
                font-size: clamp(0.95rem, 1.2vw, 1rem);
                font-weight: 700;
                font-family: "Poppins", sans-serif;
                cursor: pointer;
                white-space: normal;
                transition: transform 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease, color 0.18s ease;
            }

            .primary-button {
                border: 1px solid #d6b36b;
                background: linear-gradient(180deg, #e7c985 0%, #c99f55 100%);
                color: #263218;
                box-shadow: 0 10px 20px rgba(49, 73, 60, 0.22);
            }

            .secondary-button {
                border: 1px solid #31493c;
                background-color: #ffffff;
                color: #31493c;
                text-align: center;
                text-decoration: none;
            }

            .primary-button:hover,
            .secondary-button:hover {
                transform: translateY(-2px);
                box-shadow: 0 14px 26px rgba(49, 73, 60, 0.24);
            }

            .primary-button:hover {
                background: linear-gradient(180deg, #efd9a3 0%, #d7ad62 100%);
                color: #1f2b16;
            }

            .cart-feedback {
                margin: -0.5rem 0 1.5rem;
                padding: 0.85rem 1rem;
                border-radius: 10px;
                font-size: 0.92rem;
                font-weight: 600;
            }

            .cart-feedback-success {
                background-color: #e5f1ea;
                color: #2f6b49;
            }

            .cart-feedback-error {
                background-color: #fbe9e7;
                color: #b23b2a;
            }

            .cart-feedback-info {
                background-color: #e7eef8;
                color: #2f4f80;
            }

            .state-card h1 {
                margin-top: 0;
                margin-bottom: 0.9rem;
                color: #21342a;
                font-size: 1.45rem;
                line-height: 1.15;
            }

            .state-card p {
                color: #4d5e55;
                line-height: 1.7;
            }

            .state-card {
                max-width: 720px;
            }

            .state-card-error {
                border-color: #e6c5c5;
            }

            .loading-state-card {
                display: flex;
                flex-direction: column;
                gap: 1rem;
                align-items: flex-start;
                background:
                    linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(247, 250, 248, 0.98)),
                    #ffffff;
            }

            .loading-indicator {
                display: inline-flex;
                align-items: center;
                gap: 0.85rem;
                padding: 0.9rem 1.1rem;
                border-radius: 999px;
                border: 1px solid #d8e0dc;
                background-color: #f7faf8;
                color: #31493c;
                max-width: 100%;
                box-sizing: border-box;
            }

            .loading-spinner {
                width: clamp(1rem, 2vw, 1.15rem);
                height: clamp(1rem, 2vw, 1.15rem);
                border-radius: 999px;
                border: 3px solid rgba(49, 73, 60, 0.15);
                border-top-color: #31493c;
                animation: spin 0.9s linear infinite;
                flex-shrink: 0;
            }

            .loading-copy {
                font-size: 0.95rem;
                font-weight: 600;
                line-height: 1.4;
                word-break: break-word;
            }
            .section-feedback {
                margin: 0;
                padding: 1rem 1.2rem;
                border-radius: 16px;
                border: 1px solid #d8e0dc;
                background-color: #fbfcfb;
                color: #4d5e55;
                line-height: 1.7;
            }

            .loading-panel {
                display: flex;
                flex-direction: column;
                gap: 0.9rem;
                background:
                    linear-gradient(180deg, rgba(247, 250, 248, 0.98), rgba(255, 255, 255, 0.98)),
                    #ffffff;
            }

            .loading-panel p {
                margin: 0;
            }

            .section-feedback-error {
                border-color: #e6c5c5;
                background-color: #fdf4f2;
                color: #b23b2a;
            }

            .product-card {
                border: 1px solid #597b69;
                border-radius: 10px;
                padding: 1.25rem;
                background: linear-gradient(180deg, #4c705d, #3f5d4d);
                box-shadow: 0 12px 28px rgba(0, 0, 0, 0.22);
                transition: transform 0.2s ease, box-shadow 0.2s ease;
            }

            .product-card:hover {
                transform: translateY(-4px);
                box-shadow: 0 18px 30px rgba(0, 0, 0, 0.28);
            }

            .bestseller-card {
                position: relative;
            }

            .bestseller-flag {
                position: absolute;
                top: 1rem;
                left: 1rem;
                z-index: 2;
                display: inline-block;
                padding: 0.4rem 0.85rem;
                border-radius: 999px;
                background-color: #f2d680;
                color: #2a2412;
                font-size: 0.75rem;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                box-shadow: 0 6px 14px rgba(0, 0, 0, 0.18);
            }

            .game-card-link {
                display: block;
                width: 100%;
                text-decoration: none;
                color: inherit;
            }

            .game-thumbnail {
                width: 100%;
                height: 220px;
                object-fit: cover;
                display: block;
                border-radius: 6px;
                margin-bottom: 1rem;
            }

            .game-card-content h3 {
                margin-top: 0;
                margin-bottom: 0.5rem;
                color: #ffffff;
                overflow-wrap: anywhere;
            }

            .game-card-content p {
                margin-top: 0;
                margin-bottom: 1rem;
                color: #ffffff;
                line-height: 1.6;
            }

            .card-button {
                display: inline-block;
                text-decoration: none;
                padding: 0.75rem 1rem;
                border-radius: 999px;
                font-weight: 700;
                transition: all 0.2s ease;
                background: linear-gradient(180deg, #e7c985 0%, #c99f55 100%);
                color: #263218;
                border: 1px solid #d6b36b;
                box-shadow: 0 8px 16px rgba(12, 22, 16, 0.2);
            }

            .card-button:hover {
                background: linear-gradient(180deg, #efd9a3 0%, #d7ad62 100%);
                color: #1f2b16;
                transform: translateY(-2px);
            }

            .page-footer {
                background-color: #31493c;
                color: #ffffff;
                text-align: center;
                padding: 1.25rem;
                letter-spacing: 0.04em;
                border-top: 1px solid #2d2d2d;
            }

            @keyframes spin {
                from {
                    transform: rotate(0deg);
                }

                to {
                    transform: rotate(360deg);
                }
            }

            @media (max-width: 1024px) {
                .page-header {
                    padding: 0.75rem 1.5rem;
                }

                .page-content {
                    padding-inline: 1.25rem;
                }

                .hero {
                    grid-template-columns: 1fr;
                }

                .media-image {
                    min-height: 340px;
                    max-height: 520px;
                    aspect-ratio: 16 / 10;
                }

                .info-card,
                .state-card {
                    padding: 1.4rem;
                }
            }

            @media (max-width: 900px) {
                .hero {
                    gap: 1.25rem;
                }

                .price-row,
                .tag-row,
                .action-row {
                    margin-bottom: 1.25rem;
                }
            }

            @media (max-width: 767px) {
                .page-content {
                    padding: 1.5rem 1rem 2rem;
                }

                .loading-indicator {
                    width: 100%;
                    border-radius: 18px;
                    align-items: flex-start;
                }

                .loading-state-card {
                    padding: 1.25rem;
                }

                .loading-copy {
                    font-size: 0.9rem;
                }

                .back-link {
                    margin-bottom: 1.25rem;
                    font-size: 0.95rem;
                    line-height: 1.5;
                }

                .detail-body {
                    gap: 1rem;
                }

                .hero {
                    gap: 1rem;
                }

                .media-image {
                    min-height: 260px;
                    max-height: 420px;
                    aspect-ratio: 4 / 3;
                }

                .info-card,
                .state-card,
                .section-feedback {
                    padding: 1.15rem;
                }

                .title {
                    font-size: clamp(1.65rem, 8vw, 2.2rem);
                    line-height: 1.12;
                }

                .subtitle {
                    font-size: 0.96rem;
                    line-height: 1.65;
                }

                .price-row {
                    margin: 1.25rem 0 1rem;
                    align-items: flex-start;
                }

                .action-row {
                    flex-direction: column;
                    gap: 0.75rem;
                }

                .primary-button,
                .secondary-button {
                    width: 100%;
                    min-width: 0;
                }

                .product-card {
                    padding: 1rem;
                }

                .game-thumbnail {
                    height: 200px;
                }
            }

            @media (max-width: 480px) {
                .page-header {
                    padding-inline: 1rem;
                }

                .page-content {
                    padding: 1.25rem 0.85rem 1.75rem;
                }

                .sale-flag,
                .bestseller-flag {
                    top: 0.75rem;
                    left: 0.75rem;
                }

                .media-image {
                    min-height: 220px;
                }

                .eyebrow {
                    font-size: 0.74rem;
                }

                .tag,
                .stock-pill {
                    font-size: 0.8rem;
                }

                .cart-feedback,
                .section-feedback {
                    font-size: 0.88rem;
                }
            }
        `;

        const element: HTMLElement = html`
            <div class="page">
                <header class="page-header">
                    <webshop-navigation></webshop-navigation>
                </header>

                <main class="page-content">
                    <a class="back-link" href="/products.html"> < Terug naar alle producten</a>
                    ${this.renderBody()}
                </main>
                <webshop-footer></webshop-footer>
            </div>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
        this.syncReviewComponentState();
        this.bindEvents();
    }

    private bindEvents(): void {
        if (!this.shadowRoot) {
            return;
        }

        const addToCartButton: HTMLButtonElement | null =
            this.shadowRoot.querySelector("#add-to-cart-button");

        addToCartButton?.addEventListener("click", async () => {
            console.log("[Cart] Clicked add to cart");

            if (!this._game || this._game.stock <= 0) {
                console.warn("[Cart] Invalid add-to-cart attempt", {
                    game: this._game,
                    stock: this._game?.stock,
                });

                return;
            }

            this._isAddingToCart = true;
            this.render();

            try {
                console.log("[Cart] Adding item:", this._game.title);
                const isAlreadyInCart: boolean = this._cartService.hasItem(this._game.gameId);
                let hasApiSyncError: boolean = false;

                if (isAlreadyInCart) {
                    this._cartFeedbackTone = "info";
                    this._cartFeedbackMessage = `${this._game.title} staat al in je winkelmand.`;
                }
                else {
                    this._cartService.addItem(this._game);

                    if (this._apiCartService.isAuthenticated()) {
                        try {
                            await this._apiCartService.addItem(this._game.gameId);
                        }
                        catch (error: unknown) {
                            if (error instanceof ApiCartError && error.statusCode === 409) {
                                // The backend already has this game in the account cart.
                                hasApiSyncError = false;
                            }
                            else {
                                hasApiSyncError = true;
                            }
                        }
                    }

                    this._cartFeedbackTone = hasApiSyncError ? "info" : "success";
                    this._cartFeedbackMessage = hasApiSyncError
                        ? `${this._game.title} is lokaal toegevoegd. Account-sync is nu niet gelukt.`
                        : `${this._game.title} is toegevoegd aan je winkelmand.`;
                }

                console.log("[Cart] Add-to-cart request handled");
                this.scheduleCartFeedbackReset();
            }
            catch (error) {
                console.error("[Cart] Add to cart failed:", error);

                this._cartFeedbackTone = "error";
                this._cartFeedbackMessage =
                    "Toevoegen aan de winkelmand is niet gelukt. Probeer het opnieuw.";
            }
            finally {
                this._isAddingToCart = false;
                this.render();
                console.log("[Cart] Add-to-cart flow finished");
            }
        });
    }
}

window.customElements.define("webshop-page-product-detail", ProductDetailPageComponent);
