import { Game, ProductReview } from "@shared/types";
import { html } from "@web/helpers/webComponents";
import { GameService } from "@web/services/GameService";
import { AuthService } from "@web/services/AuthService";
import { ReviewService } from "@web/services/ReviewService";
import "@web/components/NavigationComponent";
import "@web/components/FooterComponent";
import "@web/components/ProductReviewModalComponent";

type ProductFilters = {
    genre: string;
    ageRating: string;
    priceMax: number;
    onSaleOnly: boolean;
};

type ProductSortOption = "featured" |
  "price-asc" |
  "price-desc" |
  "title-asc" |
  "title-desc";

/**
 * Renders the products page layout with game cards loaded from the API.
 */
export class ProductsPageComponent extends HTMLElement {
    private _gameService: GameService = new GameService();
    private _authService: AuthService = new AuthService();
    private _reviewService: ReviewService = new ReviewService();
    private _games: Game[] = [];
    private _priceInputValue: string = "";
    private _searchQuery: string = "";
    private _sortOption: ProductSortOption = "featured";
    private _showReviewLoginPrompt: boolean = false;

    private readonly _onSearchQueryChanged = (event: Event): void => {
        const customEvent: CustomEvent<{ query?: string; source?: string }> = event as CustomEvent<{
            query?: string;
            source?: string;
        }>;

        if (customEvent.detail.source === "products") {
            return;
        }

        const navigationElement: HTMLElement | null =
            this.shadowRoot?.querySelector("webshop-navigation") ?? null;
        const navigationSearchInput: HTMLInputElement | null =
            navigationElement?.shadowRoot?.querySelector("#search-input") ?? null;
        const cursorPosition: number =
            navigationSearchInput?.selectionStart ?? customEvent.detail.query?.length ?? 0;

        this.setSearchQuery(customEvent.detail.query ?? "");
        this.renderAndRestoreNavigationSearchInput(cursorPosition);
    };

    private _isLoading: boolean = true;
    private _hasError: boolean = false;
    private _filters: ProductFilters = {
        genre: "all",
        ageRating: "all",
        priceMax: Number.POSITIVE_INFINITY,
        onSaleOnly: false,
    };

    // Initialiseert de component en laadt productdata bij de eerste render.
    /**
     * Initializes the component and loads product data on first render.
     *
     * @returns Resolves when initial data has been loaded.
     */
    public async connectedCallback(): Promise<void> {
        this.attachShadow({ mode: "open" });
        this.loadSearchQueryFromUrl();
        window.addEventListener("webshop:search-query-changed", this._onSearchQueryChanged);

        await this.loadGames();
        this.render();
    }

    /**
     * Cleans up global listeners when the component is removed.
     *
     * @returns Does not return a value.
     */
    public disconnectedCallback(): void {
        window.removeEventListener(
            "webshop:search-query-changed",
            this._onSearchQueryChanged
        );
    }

    // Haalt producten op en houdt loading/error status gelijk met de UI.
    /**
     * Loads games from the webshop API.
     *
     * @returns Resolves when loading state is finished.
     */
    private async loadGames(): Promise<void> {
        this._isLoading = true;
        this._hasError = false;

        try {
            const games: Game[] = await this._gameService.getGames();
            this._games = await this.applyReviewAverages(games);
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
     * Adds review averages to each game card model.
     *
     * @param games - Raw game list from the API.
     * @returns Games enriched with average rating values.
     */
    private async applyReviewAverages(games: Game[]): Promise<Game[]> {
        return await Promise.all(
            games.map(async (game: Game) => ({
                ...game,
                rating: await this.getAverageReviewRating(game.gameId),
            }))
        );
    }

    /**
     * Calculates the average review rating for one game.
     *
     * @param gameId - Identifier of the target game.
     * @returns Average rating or `null` when unavailable.
     */
    private async getAverageReviewRating(gameId: number): Promise<number | null> {
        try {
            const reviews: ProductReview[] = await this._reviewService.getReviewsByGameId(gameId);

            if (reviews.length === 0) {
                return null;
            }

            const totalRating: number = reviews.reduce((total: number, review) => total + review.rating, 0);

            return totalRating / reviews.length;
        }
        catch {
            return null;
        }
    }

    // Rendert per product een kaart met kerninformatie en navigatie-acties.
    /**
     * Renders all fetched game cards.
     *
     * @param games - Games to render as product cards.
     * @returns Rendered card elements.
     */
    private renderGameCards(games: Game[]): HTMLElement[] {
        return games.map(
            (game: Game) => html`
                <article class="product-card">
                    ${game.isOnSale === 1 ? html`<span class="sale-flag">Aanbieding</span>` : ""}

                    <a class="product-link" href="/product-detail.html?id=${game.gameId}">
                        <img
                            class="game-thumbnail"
                            src="${game.image ?? "assets/images/questoria-banner.jpg"}"
                            alt="${game.title}"
                        />

                        <div class="game-card-content">
                            <h3>${game.title}</h3>
                            <p>EUR ${game.price.toFixed(2)}</p>
                            <div class="game-rating-box">
                                <p class="game-rating-label">Klantbeoordeling</p>
                                <p class="game-rating-stars ${this.hasRating(game.rating) ? "" : "empty"}">
                                    ${this.getRatingStars(game.rating)}
                                </p>
                            </div>
                        </div>
                    </a>

                    <div class="product-card-actions">
                        <a class="product-card-cta" href="/product-detail.html?id=${game.gameId}">Bekijk product</a>
                        <button class="product-review-cta" type="button" data-game-id="${game.gameId}">
                            Review achterlaten
                        </button>
                    </div>
                </article>
            `
        );
    }

    /**
     * Returns a star-based rating label for card display.
     *
     * @param rating - Average rating value.
     * @returns Star label or empty-state text.
     */
    private getRatingStars(rating: number | null): string {
        if (typeof rating !== "number" || !Number.isFinite(rating)) {
            return "Nog geen beoordelingen";
        }

        const roundedRating: number = Math.max(0, Math.min(5, Math.round(rating)));

        return "\u2605".repeat(roundedRating) + "\u2606".repeat(5 - roundedRating);
    }

    /**
     * Returns whether a game has a usable numeric rating.
     *
     * @param rating - Average rating value.
     * @returns `true` when rating is a finite number.
     */
    private hasRating(rating: number | null): boolean {
        return typeof rating === "number" && Number.isFinite(rating);
    }

    /**
     * Returns a display genre based on known keywords.
     */
    private getGenre(game: Game): string {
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

    /**
     * Returns games that match the current filter state.
     */
    private getFilteredGames(): Game[] {
        return this._games.filter((game: Game) => {
            const searchMatch: boolean = this.matchesSearchQuery(game);
            const genreMatch: boolean =
                this._filters.genre === "all" || this.getGenre(game) === this._filters.genre;
            const ageMatch: boolean =
                this._filters.ageRating === "all" ||
                (game.ageRating ?? "Unknown") === this._filters.ageRating;
            const priceMatch: boolean = game.price <= this._filters.priceMax;
            const saleMatch: boolean = !this._filters.onSaleOnly || game.isOnSale === 1;

            return searchMatch && genreMatch && ageMatch && priceMatch && saleMatch;
        });
    }

    /**
     * Returns games sorted by the selected sort option.
     */
    private getSortedGames(games: Game[]): Game[] {
        const sortedGames: Game[] = [...games];

        switch (this._sortOption) {
            case "price-asc": return sortedGames.sort((a, b) => a.price - b.price);
            case "price-desc": return sortedGames.sort((a, b) => b.price - a.price);
            case "title-asc":
                return sortedGames.sort((a, b) => a.title.localeCompare(b.title, "nl"));
            case "title-desc":
                return sortedGames.sort((a, b) => b.title.localeCompare(a.title, "nl"));
            default: return sortedGames;
        }
    }

    /**
     * Returns active filter labels for feedback messages.
     */
    private getActiveFilterLabels(): string[] {
        const labels: string[] = [];
        const activeSearchQuery: string = this.getSearchQuery();

        if (activeSearchQuery) {
            labels.push(`Zoekterm: ${activeSearchQuery}`);
        }

        if (this._filters.genre !== "all") {
            labels.push(`Genre: ${this._filters.genre}`);
        }

        if (this._filters.ageRating !== "all") {
            labels.push(`Leeftijd: ${this._filters.ageRating}`);
        }

        if (Number.isFinite(this._filters.priceMax)) {
            labels.push(`Max prijs: EUR ${this._filters.priceMax.toFixed(2)}`);
        }

        if (this._filters.onSaleOnly) {
            labels.push("Alleen aanbiedingen");
        }

        return labels;
    }

    /**
     * Returns the normalized search query.
     */
    private getSearchQuery(): string {
        return this._searchQuery;
    }

    /**
     * Normalizes a raw search query value.
     */
    private normalizeSearchQuery(rawValue: string): string {
        return rawValue.replace(/\s+/g, " ");
    }

    /**
     * Normalizes values for stable search matching.
     */
    private normalizeSearchMatchValue(rawValue: string): string {
        return this.normalizeSearchQuery(rawValue).trim()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    /**
     * Updates the internal search query state.
     */
    private setSearchQuery(rawValue: string): void {
        this._searchQuery = this.normalizeSearchQuery(rawValue);
    }

    /**
     * Returns whether a search query is currently active.
     */
    private hasActiveSearchQuery(): boolean {
        return this.getSearchQuery().trim().length > 0;
    }

    /**
     * Loads the search query from the page URL.
     */
    private loadSearchQueryFromUrl(): void {
        const queryParams: URLSearchParams = new URLSearchParams(window.location.search);
        this.setSearchQuery(queryParams.get("q") ?? "");
        this.updateSearchQueryInUrl();
    }

    /**
     * Returns whether a game matches the active search query.
     */
    private matchesSearchQuery(game: Game): boolean {
        const searchQuery: string = this.normalizeSearchMatchValue(this.getSearchQuery());

        if (!searchQuery) {
            return true;
        }

        const searchableValue: string = this.normalizeSearchMatchValue(
            `${game.title} ${game.description} ${this.getGenre(game)}`
        );

        return searchableValue.includes(searchQuery);
    }

    /**
     * Returns a contextual no-results message.
     */
    private getNoResultsMessage(): string {
        const hasSearchQuery: boolean = this.hasActiveSearchQuery();
        const hasOtherFilters: boolean =
            this._filters.genre !== "all" ||
            this._filters.ageRating !== "all" ||
            Number.isFinite(this._filters.priceMax) ||
            this._filters.onSaleOnly;

        if (hasSearchQuery && hasOtherFilters) {
            return "Geen games gevonden voor je zoekterm met de gekozen filters.";
        }

        if (hasSearchQuery) {
            return "Geen games gevonden voor je zoekterm.";
        }

        return "Geen games gevonden met de gekozen filters.";
    }

    /**
     * Syncs the current search query with the page URL.
     */
    private updateSearchQueryInUrl(): void {
        const searchParams: URLSearchParams = new URLSearchParams(window.location.search);

        if (this.hasActiveSearchQuery()) {
            searchParams.set("q", this.getSearchQuery());
        }
        else {
            searchParams.delete("q");
        }

        const nextSearch: string = searchParams.toString();
        const nextUrl: string = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;

        window.history.replaceState({}, "", nextUrl);
    }

    /**
     * Broadcasts the active search query to other components.
     */
    private broadcastSearchQueryChange(): void {
        window.dispatchEvent(
            new CustomEvent("webshop:search-query-changed", {
                detail: {
                    query: this.getSearchQuery(),
                    source: "products",
                },
            })
        );
    }

    /**
     * Clears the active search query and updates the URL.
     */
    private clearSearchQuery(): void {
        if (!this.hasActiveSearchQuery()) {
            return;
        }

        this.setSearchQuery("");
        this.updateSearchQueryInUrl();
        this.broadcastSearchQueryChange();
        this.render();
    }

    /**
     * Resets all filters back to defaults.
     */
    private resetFilters(): void {
        this._filters = {
            genre: "all",
            ageRating: "all",
            priceMax: Number.POSITIVE_INFINITY,
            onSaleOnly: false,
        };
        this._priceInputValue = "";
        this.setSearchQuery("");
        this.updateSearchQueryInUrl();
        this.broadcastSearchQueryChange();
    }

    /**
     * Re-renders and restores focus/cursor on the price filter input.
     */
    private renderAndRestorePriceInput(cursorPosition: number): void {
        this.render();

        if (!this.shadowRoot) {
            return;
        }

        const restoredPriceInput: HTMLInputElement | null = this.shadowRoot.querySelector("#price-filter");

        if (!restoredPriceInput) {
            return;
        }

        const safeCursorPosition: number = Math.max(
            0,
            Math.min(cursorPosition, restoredPriceInput.value.length)
        );

        restoredPriceInput.focus();
        restoredPriceInput.setSelectionRange(safeCursorPosition, safeCursorPosition);
    }

    /**
     * Re-renders and restores focus/cursor on the navigation search input.
     */
    private renderAndRestoreNavigationSearchInput(cursorPosition: number): void {
        this.render();

        if (!this.shadowRoot) {
            return;
        }

        const navigationElement: HTMLElement | null = this.shadowRoot.querySelector("webshop-navigation");
        const navigationSearchInput: HTMLInputElement | null =
            navigationElement?.shadowRoot?.querySelector("#search-input") ?? null;

        if (!navigationSearchInput) {
            return;
        }

        // Keep the live query value (including a trailing space while typing)
        // instead of only relying on the URL value.
        navigationSearchInput.value = this.getSearchQuery();

        const safeCursorPosition: number = Math.max(
            0,
            Math.min(cursorPosition, navigationSearchInput.value.length)
        );

        navigationSearchInput.focus();
        navigationSearchInput.setSelectionRange(safeCursorPosition, safeCursorPosition);
    }

    /**
     * Binds filter input listeners after render.
     */
    private bindFilterEvents(): void {
        if (!this.shadowRoot) {
            return;
        }

        const genreSelect: HTMLSelectElement | null = this.shadowRoot.querySelector("#genre-filter");
        const ageSelect: HTMLSelectElement | null = this.shadowRoot.querySelector("#age-filter");
        const priceInput: HTMLInputElement | null = this.shadowRoot.querySelector("#price-filter");
        const saleCheckbox: HTMLInputElement | null = this.shadowRoot.querySelector("#sale-filter");
        const sortSelect: HTMLSelectElement | null = this.shadowRoot.querySelector("#sort-filter");
        const resetButton: HTMLButtonElement | null = this.shadowRoot.querySelector("#reset-filters-button");
        const clearSearchButton: HTMLButtonElement | null =
            this.shadowRoot.querySelector("#clear-search-button");

        if (genreSelect) {
            genreSelect.value = this._filters.genre;
        }

        if (ageSelect) {
            ageSelect.value = this._filters.ageRating;
        }

        if (saleCheckbox) {
            saleCheckbox.checked = this._filters.onSaleOnly;
        }

        if (sortSelect) {
            sortSelect.value = this._sortOption;
        }

        genreSelect?.addEventListener("change", () => {
            this._filters.genre = genreSelect.value || "all";
            this.render();
        });

        ageSelect?.addEventListener("change", () => {
            this._filters.ageRating = ageSelect.value || "all";
            this.render();
        });

        priceInput?.addEventListener("input", () => {
            const rawInputValue: string = priceInput.value;
            const inputValue: string = rawInputValue.trim();
            const cursorPosition: number = priceInput.selectionStart ?? rawInputValue.length;
            const normalizedInputValue: string = inputValue.replace(",", ".");

            this._priceInputValue = rawInputValue;

            if (inputValue === "") {
                this._filters.priceMax = Number.POSITIVE_INFINITY;
            }
            else {
                const parsedValue: number = Number(normalizedInputValue);
                this._filters.priceMax =
                    Number.isFinite(parsedValue) && parsedValue >= 0 ? parsedValue : Number.POSITIVE_INFINITY;
            }

            this.renderAndRestorePriceInput(cursorPosition);
        });

        saleCheckbox?.addEventListener("change", () => {
            this._filters.onSaleOnly = saleCheckbox.checked;
            this.render();
        });

        sortSelect?.addEventListener("change", () => {
            this._sortOption = sortSelect.value as ProductSortOption;
            this.render();
        });

        resetButton?.addEventListener("click", () => {
            this.resetFilters();
            this.render();
        });

        clearSearchButton?.addEventListener("click", () => {
            this.clearSearchQuery();
        });

        const reviewButtons: NodeListOf<HTMLButtonElement> = this.shadowRoot.querySelectorAll(".product-review-cta");
        const reviewModal: HTMLElement | null = this.shadowRoot.querySelector("product-review-modal");
        const reviewLoginOverlay: HTMLElement | null = this.shadowRoot.querySelector(".review-login-overlay");

        reviewButtons.forEach((button: HTMLButtonElement) => {
            button.addEventListener("click", () => {
                const gameId: number = Number.parseInt(button.dataset.gameId ?? "", 10);

                if (!Number.isFinite(gameId)) {
                    return;
                }

                if (!this._authService.isAuthenticated()) {
                    this.toggleReviewLoginPrompt(true);

                    return;
                }

                const game: Game | undefined = this._games.find((item: Game) => item.gameId === gameId);

                if (!game || !reviewModal || !("openForGame" in reviewModal)) {
                    return;
                }

                (reviewModal as { openForGame: (targetGame: Game) => void }).openForGame(game);
            });
        });

        reviewModal?.addEventListener("review-created", async (event: Event) => {
            const customEvent: CustomEvent<{ gameId: number }> = event as CustomEvent<{ gameId: number }>;
            await this.refreshGameRating(customEvent.detail.gameId);
            this.render();
        });

        reviewLoginOverlay?.addEventListener("click", (event: Event) => {
            const target: HTMLElement = event.target as HTMLElement;
            const actionElement: HTMLElement | null = target.closest("[data-review-login-action]");
            const action: string = actionElement?.dataset.reviewLoginAction ?? "";

            if (action === "login") {
                window.location.href = "/login.html";

                return;
            }

            if (action === "close" || target === reviewLoginOverlay) {
                this.toggleReviewLoginPrompt(false);
            }
        });
    }

    private toggleReviewLoginPrompt(visible: boolean): void {
        this._showReviewLoginPrompt = visible;
        this.render();
    }

    private async refreshGameRating(gameId: number): Promise<void> {
        try {
            const reviews: ProductReview[] = await this._reviewService.getReviewsByGameId(gameId);
            const game: Game | undefined = this._games.find((item: Game) => item.gameId === gameId);

            if (!game) {
                return;
            }

            if (reviews.length === 0) {
                game.rating = null;

                return;
            }

            const totalRating: number = reviews.reduce((total: number, review) => total + review.rating, 0);
            const averageRating: number = totalRating / reviews.length;
            game.rating = averageRating;
        }
        catch {
            // Keep the current score when refreshing reviews fails.
        }
    }

    // Rendert de pagina inclusief statusafhandeling (laden, fout, leeg, resultaten).
    /**
     * Renders the full products page and state content.
     *
     * @returns Does not return a value.
     */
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
            }

            .page {
                min-height: 100vh;
                display: flex;
                flex-direction: column;
                width: 100%;
                background-color: #ffffff;
            }

            .page-header {
                background-color: #31493c;
                border-bottom: 1px solid #2d2d2d;
                padding: 0.75rem 3rem;
            }

            .page-content {
                padding: clamp(1.25rem, 3vw, 2rem) clamp(0.9rem, 2.5vw, 1.5rem) 3rem;
                width: 100%;
                max-width: 1200px;
                margin: 0 auto;
                flex: 1;
                background-color: transparent;
            }

            .page-title {
                margin-top: 0;
                margin-bottom: 1.5rem;
                font-size: clamp(1.45rem, 2.7vw, 2rem);
            }

            .state-message {
                color: #31493c;
                font-size: 1rem;
                margin: 0;
            }

            .no-results-box {
                border: 1px solid #d8e0dc;
                border-radius: 12px;
                background: linear-gradient(180deg, #f8fbf9 0%, #f2f7f4 100%);
                padding: 1rem 1.05rem;
            }

            .active-filters-title {
                margin: 0.85rem 0 0.5rem;
                color: #31493c;
                font-weight: 600;
                font-size: 0.95rem;
            }

            .active-filters-list {
                margin: 0;
                padding: 0;
                list-style: none;
                display: flex;
                flex-wrap: wrap;
                gap: 0.5rem;
            }

            .active-filter-chip {
                border: 1px solid #8ca497;
                border-radius: 999px;
                background-color: #eef4f0;
                color: #31493c;
                padding: 0.24rem 0.68rem;
                font-size: 0.82rem;
                font-weight: 600;
            }

            .error-message {
                color: #c62828;
                font-weight: 600;
            }

            .filters-panel {
                border: 1px solid #d8e0dc;
                border-radius: 14px;
                background: linear-gradient(180deg, #fbfdfc 0%, #f4f8f6 100%);
                padding: 1rem;
                box-shadow: 0 10px 24px rgba(28, 43, 35, 0.08);
                position: sticky;
                top: 1rem;
            }

            .products-layout {
                display: grid;
                grid-template-columns: 280px minmax(0, 1fr);
                gap: 1.25rem;
                align-items: start;
            }

            .results-panel {
                min-width: 0;
            }

            .filters-title {
                margin: 0 0 0.75rem;
                font-size: 1.02rem;
                color: #31493c;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 0.75rem;
                padding-bottom: 0.65rem;
                border-bottom: 1px solid #d6e1db;
            }

            .filters-count {
                border: 1px solid #90a89c;
                border-radius: 999px;
                background-color: #ffffff;
                color: #31493c;
                padding: 0.14rem 0.58rem;
                font-size: 0.76rem;
                font-weight: 600;
                white-space: nowrap;
            }

            .results-toolbar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 0.75rem;
                flex-wrap: wrap;
                margin-bottom: 0.9rem;
            }

            .results-count {
                margin: 0;
                color: #31493c;
                font-size: 0.9rem;
                font-weight: 500;
            }

            #sort-filter {
                border: 1px solid #9db3a8;
                border-radius: 8px;
                padding: 0.4rem 0.55rem;
                font-family: "Poppins", sans-serif;
                font-size: 0.84rem;
                background-color: #ffffff;
                color: #1f1f1f;
            }

            #sort-filter:focus {
                outline: none;
                border-color: #486a58;
                box-shadow: 0 0 0 3px rgba(72, 106, 88, 0.14);
            }

            .clear-search-button {
                border: 1px solid #90a89c;
                border-radius: 8px;
                padding: 0.38rem 0.68rem;
                background-color: #ffffff;
                color: #31493c;
                font-family: "Poppins", sans-serif;
                font-size: 0.82rem;
                font-weight: 600;
                cursor: pointer;
                transition: background-color 0.15s ease, border-color 0.15s ease;
            }

            .clear-search-button:hover {
                background-color: #f2f7f4;
                border-color: #7f9a8e;
            }

            .filters-grid {
                display: flex;
                flex-direction: column;
                gap: 0.85rem;
            }

            .filter-field {
                display: flex;
                flex-direction: column;
                gap: 0.35rem;
            }

            .filter-field label {
                font-size: 0.8rem;
                font-weight: 600;
                color: #31493c;
                letter-spacing: 0.02em;
            }

            .filter-field select,
            .filter-field input[type="text"] {
                border: 1px solid #9db3a8;
                border-radius: 8px;
                padding: 0.58rem 0.68rem;
                font-family: "Poppins", sans-serif;
                font-size: 0.9rem;
                color: #1f1f1f;
                background-color: #ffffff;
                transition: border-color 0.15s ease, box-shadow 0.15s ease;
            }

            .filter-field select:focus,
            .filter-field input[type="text"]:focus {
                outline: none;
                border-color: #486a58;
                box-shadow: 0 0 0 3px rgba(72, 106, 88, 0.14);
            }

            .filter-checkbox {
                flex-direction: row;
                align-items: center;
                gap: 0.5rem;
                margin-top: 0.2rem;
                padding: 0.5rem 0.55rem;
                border: 1px solid #cfddd5;
                border-radius: 8px;
                background-color: #ffffff;
            }

            .filter-checkbox input[type="checkbox"] {
                accent-color: #486a58;
            }

            .filter-reset {
                border: 1px solid #2a3f34;
                border-radius: 8px;
                padding: 0.6rem 0.9rem;
                font-family: "Poppins", sans-serif;
                font-size: 0.88rem;
                font-weight: 600;
                background-color: #31493c;
                color: #ffffff;
                cursor: pointer;
                width: 100%;
                text-align: center;
                transition: transform 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
            }

            .filter-reset:hover {
                background-color: #26382e;
                box-shadow: 0 6px 14px rgba(38, 56, 46, 0.25);
                transform: translateY(-1px);
            }

            .filter-reset:active {
                transform: translateY(0);
            }

            .product-grid {
                display: grid;
                grid-template-columns: 1fr;
                gap: 1.25rem;
            }

            .product-card {
                border: 1px solid #597b69;
                position: relative;
                border-radius: 8px;
                padding: 1.25rem;
                background-color: #486a58;
                color: #ffffff;
                text-decoration: none;
                display: flex;
                flex-direction: column;
                transition: transform 0.2s ease, box-shadow 0.2s ease;
            }

            .product-link {
                color: inherit;
                text-decoration: none;
                display: block;
            }

            .product-link:visited {
                color: #ffffff;
            }

            .product-card:hover {
                transform: translateY(-2px);
                box-shadow: 0 8px 18px rgba(0, 0, 0, 0.2);
            }

            .game-thumbnail {
                width: 100%;
                height: 190px;
                object-fit: cover;
                border-radius: 6px;
                margin-bottom: 1rem;
                display: block;
            }

            .game-card-content h3 {
                margin-top: 0;
                margin-bottom: 0.5rem;
                color: #ffffff;
            }

            .game-card-content p {
                margin-top: 0;
                line-height: 1.6;
                color: #ffffff;
            }

            .game-rating-box {
                margin-top: 0.2rem;
                padding: 0.45rem 0.6rem;
                border: 1px solid rgba(228, 240, 233, 0.28);
                border-radius: 10px;
                background: linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 100%);
            }

            .game-rating-label {
                margin-bottom: 0.16rem;
                color: #d4e4dc;
                font-size: 0.74rem;
                font-weight: 600;
                letter-spacing: 0.06em;
                text-transform: uppercase;
            }

            .game-rating-stars {
                margin-top: 0;
                margin-bottom: 0;
                color: #f2c86a;
                font-size: 1.15rem;
                font-weight: 700;
                letter-spacing: 0.04em;
                line-height: 1.1;
            }

            .game-rating-stars.empty {
                color: #d2e2da;
                font-size: 0.9rem;
                font-weight: 500;
                letter-spacing: 0;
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

            .product-card-actions {
                margin-top: auto;
                padding-top: 0.75rem;
                display: flex;
                justify-content: flex-end;
                align-items: center;
                gap: 0.9rem;
            }


            .product-card-cta {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 126px;
                border-radius: 999px;
                padding: 0.55rem 0.9rem;
                border: 1px solid #e4bf77;
                background: linear-gradient(180deg, #f6d991 0%, #d5ab5e 100%);
                box-shadow: 0 9px 18px rgba(15, 31, 22, 0.24);
                font-family: "Poppins", sans-serif;
                font-size: 0.83rem;
                font-weight: 700;
                color: #2e2a18;
                text-decoration: none;
                text-align: center;
                transition: background-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
            }

            .product-card-cta:hover {
                background: linear-gradient(180deg, #f9e2ab 0%, #deba76 100%);
                transform: translateY(-1px);
                box-shadow: 0 12px 22px rgba(15, 31, 22, 0.3);
            }

            .product-review-cta {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 126px;
                border: 1px solid #b94b28;
                border-radius: 999px;
                padding: 0.55rem 0.9rem;
                background: linear-gradient(180deg, #ff8a4b 0%, #e1642a 100%);
                color: #ffffff;
                font-family: "Poppins", sans-serif;
                font-size: 0.83rem;
                font-weight: 700;
                text-align: center;
                cursor: pointer;
                box-shadow: 0 9px 18px rgba(15, 31, 22, 0.24);
                transition: background-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
            }

            .product-review-cta:hover {
                background: linear-gradient(180deg, #ff9d66 0%, #ea7644 100%);
                transform: translateY(-1px);
                box-shadow: 0 12px 22px rgba(15, 31, 22, 0.3);
            }

            .review-login-overlay {
                position: fixed;
                inset: 0;
                background: rgba(15, 20, 18, 0.45);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 1rem;
                z-index: 1400;
            }

            .review-login-modal {
                width: min(100%, 420px);
                background: #ffffff;
                border: 1px solid #d6e1db;
                border-radius: 12px;
                box-shadow: 0 18px 36px rgba(10, 20, 15, 0.22);
                padding: 1rem;
            }

            .review-login-title {
                margin: 0 0 0.45rem;
                color: #21342a;
                font-size: 1rem;
                font-weight: 700;
            }

            .review-login-text {
                margin: 0;
                color: #385647;
                font-size: 0.9rem;
                line-height: 1.45;
            }

            .review-login-actions {
                margin-top: 0.9rem;
                display: flex;
                justify-content: flex-end;
                gap: 0.55rem;
            }

            .review-login-button {
                border-radius: 999px;
                padding: 0.5rem 0.82rem;
                font-family: "Poppins", sans-serif;
                font-size: 0.82rem;
                font-weight: 700;
                cursor: pointer;
            }

            .review-login-button.cancel {
                border: 1px solid #c8d7cf;
                background: #ffffff;
                color: #2f4b3d;
            }

            .review-login-button.confirm {
                border: 1px solid #2a3f34;
                background: #31493c;
                color: #ffffff;
            }

            @media (max-width: 1024px) {
                .page-header {
                    padding: 0.75rem 1.5rem;
                }
            }

            @media (min-width: 768px) {
                .product-grid {
                    grid-template-columns: repeat(2, 1fr);
                }
            }

            @media (min-width: 1100px) {
                .product-grid {
                    grid-template-columns: repeat(3, 1fr);
                }
            }

            @media (max-width: 767px) {
                .page-content {
                    padding: 1.5rem 1rem 2rem;
                }

                .page-title {
                    margin-bottom: 1rem;
                    font-size: 1.6rem;
                }

                .products-layout {
                    grid-template-columns: 1fr;
                }

                .product-grid {
                    gap: 1rem;
                }

                .product-card {
                    padding: 1rem;
                }

                .game-thumbnail {
                    height: 170px;
                }
            }

            @media (max-width: 480px) {
                .page-header {
                    padding: 0.65rem 0.75rem;
                }

                .page-title {
                    font-size: 1.35rem;
                }
            }

            @media (hover: none) {
                .product-card:hover {
                    transform: none;
                    box-shadow: none;
                }
            }

            @media (max-width: 1024px) {
                .products-layout {
                    grid-template-columns: 1fr;
                }

                .filters-panel {
                    padding: 0.9rem;
                    position: static;
                }
            }
        `;

        const filteredGames: Game[] = this.getSortedGames(this.getFilteredGames());
        const activeFilterLabels: string[] = this.getActiveFilterLabels();
        const noResultsMessage: string = this.getNoResultsMessage();
        const hasActiveSearchQuery: boolean = this.hasActiveSearchQuery();

        const element: HTMLElement = html`
            <div class="page">
                <header class="page-header">
                    <webshop-navigation></webshop-navigation>
                </header>

                <main class="page-content">
                    <h1 class="page-title">Alle producten</h1>

                    <div class="products-layout">
                        <section class="filters-panel">
                            <h2 class="filters-title">
                                Filter producten
                                ${activeFilterLabels.length > 0
                                    ? html`<span class="filters-count"
                                          >${activeFilterLabels.length} actief</span
                                      >`
                                    : ""}
                            </h2>

                            <div class="filters-grid">
                                <div class="filter-field">
                                    <label for="genre-filter">Genre</label>
                                    <select id="genre-filter" name="genre-filter">
                                        <option value="all">Alle genres</option>
                                        <option value="Action">Action</option>
                                        <option value="Adventure">Adventure</option>
                                        <option value="RPG">RPG</option>
                                        <option value="Shooter">Shooter</option>
                                        <option value="Sport">Sport</option>
                                        <option value="Racing">Racing</option>
                                        <option value="Strategy">Strategy</option>
                                    </select>
                                </div>

                                <div class="filter-field">
                                    <label for="age-filter">Leeftijd</label>
                                    <select id="age-filter" name="age-filter">
                                        <option value="all">Alle leeftijden</option>
                                        <option value="3+">3+</option>
                                        <option value="7+">7+</option>
                                        <option value="12+">12+</option>
                                        <option value="16+">16+</option>
                                        <option value="18+">18+</option>
                                    </select>
                                </div>

                                <div class="filter-field">
                                    <label for="price-filter">Max prijs (EUR)</label>
                                    <input
                                        id="price-filter"
                                        name="price-filter"
                                        type="text"
                                        inputmode="decimal"
                                        autocomplete="off"
                                        value="${this._priceInputValue}"
                                        placeholder="Geen limiet"
                                    />
                                </div>

                                <label class="filter-field filter-checkbox" for="sale-filter">
                                    <input
                                        id="sale-filter"
                                        name="sale-filter"
                                        type="checkbox"
                                    />
                                    Alleen aanbiedingen
                                </label>

                                <button class="filter-reset" id="reset-filters-button" type="button">
                                    Reset filters
                                </button>
                            </div>
                        </section>

                        <section class="results-panel">
                            ${!this._isLoading && !this._hasError && this._games.length > 0
                                ? html`
                                      <div class="results-toolbar">
                                          <p class="results-count">
                                              ${filteredGames.length} van ${this._games.length} games
                                              zichtbaar
                                          </p>
                                          <div>
                                              <label for="sort-filter">Sorteer op</label>
                                              <select id="sort-filter" name="sort-filter">
                                                  <option value="featured">Uitgelicht</option>
                                                  <option value="price-asc">Prijs: laag naar hoog</option>
                                                  <option value="price-desc">Prijs: hoog naar laag</option>
                                                  <option value="title-asc">Naam: A-Z</option>
                                                  <option value="title-desc">Naam: Z-A</option>
                                              </select>
                                          </div>
                                          ${hasActiveSearchQuery
                                              ? html`<button
                                                    class="clear-search-button"
                                                    id="clear-search-button"
                                                    type="button"
                                                >
                                                    Wis zoekterm
                                                </button>`
                                              : ""}
                                      </div>
                                  `
                                : ""}
                            ${/* Statusweergave: laden */ ""}
                            ${this._isLoading
                                ? html` <p class="state-message">Games worden geladen...</p> `
                                : this._hasError
                                    ? html`
                                        ${/* Statusweergave: fout */ ""}
                                        <p class="state-message error-message">
                                            De games konden niet worden geladen. Probeer het later opnieuw.
                                        </p>
                                    `
                                    : this._games.length === 0
                                        ? html`
                                          ${/* Statusweergave: leeg */ ""}
                                          <p class="state-message">
                                              Er zijn momenteel geen games beschikbaar.
                                          </p>
                                      `
                                        : filteredGames.length === 0
                                            ? html`
                                            <div class="no-results-box">
                                                <p class="state-message">${noResultsMessage}</p>
                                                ${activeFilterLabels.length > 0
                                                    ? html`
                                                          <p class="active-filters-title">Actieve filters:</p>
                                                          <ul class="active-filters-list">
                                                              ${activeFilterLabels.map(
                                                                  (label: string) =>
                                                                      html`<li class="active-filter-chip">
                                                                          ${label}
                                                                      </li>`
                                                              )}
                                                          </ul>
                                                      `
                                                    : ""}
                                            </div>
                                        `
                                            : html`
                                            <div class="product-grid">
                                                ${this.renderGameCards(filteredGames)}
                                            </div>
                                        `}
                        </section>
                    </div>
                </main>

                <webshop-footer></webshop-footer>
                ${this._showReviewLoginPrompt
                    ? html`
                        <div class="review-login-overlay">
                            <article
                                class="review-login-modal"
                                role="dialog"
                                aria-modal="true"
                                aria-labelledby="review-login-title"
                            >
                                <h3 id="review-login-title" class="review-login-title">Inloggen vereist</h3>
                                <p class="review-login-text">
                                    Je moet ingelogd zijn om een review achter te laten.
                                </p>
                                <div class="review-login-actions">
                                    <button
                                        data-review-login-action="close"
                                        class="review-login-button cancel"
                                        type="button"
                                    >
                                        Annuleren
                                    </button>
                                    <button
                                        data-review-login-action="login"
                                        class="review-login-button confirm"
                                        type="button"
                                    >
                                        Inloggen
                                    </button>
                                </div>
                            </article>
                        </div>
                    `
                    : ""}
                <product-review-modal></product-review-modal>
            </div>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
        this.bindFilterEvents();
    }
}

window.customElements.define("webshop-products-page", ProductsPageComponent);
