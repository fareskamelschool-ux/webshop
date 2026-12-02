import { html } from "@web/helpers/webComponents";
import { AuthService } from "@web/services/AuthService";
import { CartService } from "@web/services/CartService";
import { AuthenticatedCustomer } from "@shared/types";

/**
 * Renders the main navigation for the webshop.
 */
export class NavigationComponent extends HTMLElement {
    private readonly _authService: AuthService = new AuthService();
    private readonly _cartService: CartService = new CartService();
    private _totalItemsInCart: number = 0;
    private _currentCustomer: AuthenticatedCustomer | null = null;
    private _cartCountBadge: HTMLSpanElement | null = null;
    private _cartLinkElement: HTMLAnchorElement | null = null;
    private _searchInputElement: HTMLInputElement | null = null;

    private readonly _onLogoutClicked = (event: Event): void => {
        event.preventDefault();
        void this.logout();
    };

    private readonly _onStorageUpdated = (): void => {
        this.setCartItemCount(this._cartService.getTotalItems());
        this.syncAuthState();
    };

    private readonly _onCartUpdated: EventListener = (event: Event): void => {
        const cartUpdatedEvent: CustomEvent<{ totalItems?: number }> = event as CustomEvent<{ totalItems?: number }>;
        const totalItems: number | undefined = cartUpdatedEvent.detail.totalItems;

        if (typeof totalItems === "number") {
            this.setCartItemCount(totalItems);

            return;
        }

        this.setCartItemCount(this._cartService.getTotalItems());
    };

    private readonly _onSearchQueryChanged = (event: Event): void => {
        const customEvent: CustomEvent<{ query?: string; source?: string }> = event as CustomEvent<{
            query?: string;
            source?: string;
        }>;

        if (customEvent.detail.source === "navigation") {
            return;
        }

        if (this._searchInputElement) {
            this._searchInputElement.value = customEvent.detail.query ?? "";
        }
    };

    private readonly _onAuthUpdated = (): void => {
        this.syncAuthState();
    };

    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });
        this._totalItemsInCart = this._cartService.getTotalItems();
        this._currentCustomer = this._authService.getCurrentCustomer();

        this.render();
        window.addEventListener("storage", this._onStorageUpdated);
        window.addEventListener(CartService.cartUpdatedEventName, this._onCartUpdated);
        window.addEventListener(AuthService.authUpdatedEventName, this._onAuthUpdated);
        window.addEventListener("webshop:search-query-changed", this._onSearchQueryChanged);
    }

    public disconnectedCallback(): void {
        window.removeEventListener("storage", this._onStorageUpdated);
        window.removeEventListener(CartService.cartUpdatedEventName, this._onCartUpdated);
        window.removeEventListener(AuthService.authUpdatedEventName, this._onAuthUpdated);
        window.removeEventListener("webshop:search-query-changed", this._onSearchQueryChanged);
    }

    /**
     * Renders the component content.
     */
    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const initialSearchValue: string = this.getSearchQueryFromUrl();

        const homeActive: boolean = this.isActive("/index.html");
        const bestsellersActive: boolean = this.isActive("/index.html#bestsellers");
        const productsActive: boolean = this.isActive("/products.html");
        const dealsActive: boolean = this.isActive("/index.html#offers");
        const contactActive: boolean = this.isActive("/index.html#contact");
        const cartActive: boolean = this.isActive("/winkelwagen.html");
        const accountHref: string = this._currentCustomer ? "/account.html" : "/login.html";
        const accountActive: boolean = this.isActive(accountHref);
        const accountLabel: string = this._currentCustomer ? "Account" : "Login";

        const style: HTMLStyleElement = document.createElement("style");
        style.textContent = `
    @import url("https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap");

    :host {
        display: block;
        width: 100%;
        font-family: "Poppins", sans-serif;
        box-sizing: border-box;
    }

    .navigation {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        width: 100%;
        gap: 2rem;
        box-sizing: border-box;
    }

    .nav-group {
        display: flex;
        align-items: center;
        gap: 1.25rem;
        min-width: 0;
    }


    .nav-group-left {
        justify-content: flex-start;
    }

    .nav-group-right {
        justify-content: flex-end;
    }

    .nav-group a {
        text-decoration: none;
        color: #ffffff;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        font-size: 0.85rem;
        transition: color 0.2s ease;
    }

    .logout-button {
        border: 1px solid #ffffff;
        border-radius: 999px;
        background-color: transparent;
        color: #ffffff;
        cursor: pointer;
        font-family: "Poppins", sans-serif;
        font-size: 0.78rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        padding: 0.45rem 0.75rem;
        text-transform: uppercase;
        transition: background-color 0.2s ease, color 0.2s ease;
    }

    .logout-button:hover {
        background-color: #ffffff;
        color: #31493c;
    }

    .cart-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 1;
        position: relative;
    }

    .cart-count-badge {
        position: absolute;
        top: -0.35rem;
        right: -0.45rem;
        min-width: 1rem;
        height: 1rem;
        padding: 0 0.2rem;
        border-radius: 999px;
        background-color: #d64045;
        color: #ffffff;
        font-size: 0.62rem;
        font-weight: 700;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        text-decoration: none;
    }

    .cart-count-badge.hidden {
        display: none;
    }

    .cart-icon {
        width: 1.5rem;
        height: 1.5rem;
        font-size: 1.6rem;
        fill: currentColor;
    }

    .nav-group a:hover {
        color: #d6d6d6;
    }

    .nav-group a.active {
        color: #ffffff;
        text-decoration: underline;
        text-underline-offset: 0.3rem;
        text-decoration-thickness: 0.14rem;
    }

    .brand {
        display: flex;
        justify-content: center;
        align-items: center;
        text-decoration: none;
    }

    .brand img {
        height: 120px;
        width: auto;
        display: block;
        object-fit: contain;
    }

    .search-box {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        background-color: #ffffff;
        border-radius: 6px;
        padding: 0.35rem 0.4rem 0.35rem 0.75rem;
        box-sizing: border-box;
    }

    .search-box input {
        border: none;
        outline: none;
        font-family: "Poppins", sans-serif;
        font-size: 0.9rem;
        min-width: 150px;
        color: #1f1f1f;
    }


    .search-link {
        border: none;
        cursor: pointer;
        background-color: #1f1f1f;
        color: #ffffff !important;
        padding: 0.55rem 0.8rem;
        border-radius: 6px;
        font-family: "Poppins", sans-serif;
        text-transform: none !important;
        letter-spacing: 0 !important;
        font-size: 0.85rem !important;
    }

    .search-link:hover {
        background-color: #444444;
        color: #ffffff !important;
    }

    @media (max-width: 1024px) {
        .navigation {
            grid-template-columns: 1fr;
            justify-items: center;
            gap: 1rem;
        }

        .nav-group {
            justify-content: center;
            flex-wrap: wrap;
        }

        .nav-group-left,
        .nav-group-right {
            justify-content: center;
        }

        .brand img {
            height: 100px;
        }
    }

    @media (max-width: 768px) {
        .search-box {
            width: 100%;
            max-width: 320px;
        }

        .search-box input {
            min-width: 0;
            width: 100%;
        }
    }
`;
        ;

        const element: HTMLElement = html`
    <nav class="navigation">
        <div class="nav-group nav-group-left">
            <a class="${homeActive ? "active" : ""}" href="/index.html">Home</a>
            <a class="${bestsellersActive ? "active" : ""}" href="/index.html#bestsellers">Bestsellers</a>
            <a class="${productsActive ? "active" : ""}" href="/products.html">Assortiment</a>
        </div>

        <a class="brand" href="/index.html">
            <img src="assets/images/questoria-logo.png" alt="Questoria logo">
        </a>

        <div class="nav-group nav-group-right">
            <form class="search-box" id="search-form" role="search">
                <input id="search-input" type="text" placeholder="Zoek games..." value="${initialSearchValue}">
                <button class="search-link" type="submit">Zoeken</button>
            </form>
            <a class="${dealsActive ? "active" : ""}" href="/index.html#offers">Deals</a>
            <a class="${contactActive ? "active" : ""}" href="/index.html#contact">Contact</a>
            <a class="${accountActive ? "active" : ""}" href="${accountHref}">${accountLabel}</a>
            ${this._currentCustomer ? html`<button class="logout-button" id="logout-button" type="button">Uitloggen</button>` : ""}
            <a class="cart-link ${cartActive ? "active" : ""}" href="/winkelwagen.html" aria-label="${this.getCartAriaLabel()}">
                <svg class="cart-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2Zm10 0c-1.1 0-1.99.9-1.99 2S15.9 22 17 22s2-.9 2-2-.9-2-2-2ZM7.17 14h9.92c.75 0 1.41-.41 1.75-1.03L22.7 6H6.21l-.94-2H2v2h2l3.6 7.59-1.35 2.44A1.99 1.99 0 0 0 8 19h12v-2H8l1.17-2Z"></path>
                </svg>
                <span class="cart-count-badge ${this._totalItemsInCart > 0 ? "" : "hidden"}" aria-hidden="true">
                    ${this.formatCartCount(this._totalItemsInCart)}
                </span>
            </a>
        </div>
    </nav>
`;
        ;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
        this._cartCountBadge = element.querySelector(".cart-count-badge");
        this._cartLinkElement = element.querySelector(".cart-link");
        this.updateCartBadge();

        const searchForm: HTMLFormElement | null = this.shadowRoot.querySelector("#search-form");
        this._searchInputElement = this.shadowRoot.querySelector("#search-input");
        this.shadowRoot.querySelector("#logout-button")?.addEventListener("click", this._onLogoutClicked);

        this._searchInputElement?.addEventListener("input", () => {
            if (!this.isProductsPage()) {
                return;
            }

            const searchInputElement: HTMLInputElement | null = this._searchInputElement;

            if (!searchInputElement) {
                return;
            }

            this.syncProductsSearchQuery(searchInputElement.value);
        });

        searchForm?.addEventListener("submit", (event: SubmitEvent) => {
            event.preventDefault();

            const searchInputValue: string = this._searchInputElement?.value ?? "";

            if (this.isProductsPage()) {
                this.syncProductsSearchQuery(searchInputValue);

                return;
            }

            this.navigateToProductsSearch(searchInputValue);
        });
    }

    private setCartItemCount(totalItems: number): void {
        this._totalItemsInCart = Math.max(0, totalItems);
        this.updateCartBadge();
    }

    private updateCartBadge(): void {
        if (!this._cartCountBadge || !this._cartLinkElement) {
            return;
        }

        const hasItems: boolean = this._totalItemsInCart > 0;
        this._cartCountBadge.classList.toggle("hidden", !hasItems);
        this._cartCountBadge.textContent = this.formatCartCount(this._totalItemsInCart);
        this._cartLinkElement.setAttribute("aria-label", this.getCartAriaLabel());
    }

    private formatCartCount(totalItems: number): string {
        if (totalItems > 99) {
            return "99+";
        }

        return totalItems.toString();
    }

    private getCartAriaLabel(): string {
        if (this._totalItemsInCart <= 0) {
            return "Winkelwagen";
        }

        const productLabel: string = this._totalItemsInCart === 1 ? "product" : "producten";

        return `Winkelwagen met ${this._totalItemsInCart} ${productLabel}`;
    }

    /**
     * Returns whether the provided navbar link should be active.
     */
    private isActive(targetHref: string): boolean {
        const targetUrl: URL = new URL(targetHref, window.location.origin);
        const currentPath: string = window.location.pathname === "/" ? "/index.html" : window.location.pathname;
        const currentHash: string = window.location.hash;

        if (currentPath !== targetUrl.pathname) {
            return false;
        }

        if (!targetUrl.hash) {
            return currentHash === "";
        }

        return currentHash === targetUrl.hash;
    }

    /**
     * Returns the current search query from the URL.
     */
    private getSearchQueryFromUrl(): string {
        const queryParams: URLSearchParams = new URLSearchParams(window.location.search);

        return this.normalizeSearchValue(queryParams.get("q") ?? "");
    }

    /**
     * Normalizes raw input search values.
     */
    private normalizeSearchValue(rawValue: string): string {
        return rawValue.replace(/\s+/g, " ");
    }

    /**
     * Returns a query value that is safe to store in the URL.
     */
    private normalizeSearchValueForUrl(rawValue: string): string {
        return this.normalizeSearchValue(rawValue).trim();
    }

    /**
     * Returns whether the current page is the products page.
     */
    private isProductsPage(): boolean {
        const currentPath: string = window.location.pathname === "/" ? "/index.html" : window.location.pathname;

        return currentPath === "/products.html";
    }

    /**
     * Syncs the search query on the current products page and triggers live updates.
     */
    private syncProductsSearchQuery(rawValue: string): void {
        const normalizedValue: string = this.normalizeSearchValue(rawValue);
        const normalizedUrlValue: string = this.normalizeSearchValueForUrl(rawValue);
        const searchParams: URLSearchParams = new URLSearchParams(window.location.search);

        if (normalizedUrlValue) {
            searchParams.set("q", normalizedUrlValue);
        }
        else {
            searchParams.delete("q");
        }

        const nextSearch: string = searchParams.toString();
        const nextUrl: string = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;

        window.history.replaceState({}, "", nextUrl);

        window.dispatchEvent(new CustomEvent("webshop:search-query-changed", {
            detail: {
                query: normalizedValue,
                source: "navigation",
            },
        }));
    }

    /**
     * Navigates to the products page with an optional search query.
     */
    private navigateToProductsSearch(rawValue: string): void {
        const normalizedValue: string = this.normalizeSearchValueForUrl(rawValue);
        const destinationUrl: string = normalizedValue
            ? `/products.html?q=${encodeURIComponent(normalizedValue)}`
            : "/products.html";

        window.location.href = destinationUrl;
    }

    private syncAuthState(): void {
        this._currentCustomer = this._authService.getCurrentCustomer();
        this.render();
    }

    private async logout(): Promise<void> {
        await this._authService.logout();
        window.location.href = "/login.html";
    }
}

window.customElements.define("webshop-navigation", NavigationComponent);
