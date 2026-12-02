import "@web/components/FooterComponent";
import "@web/components/NavigationComponent";
import {
    CustomerOrderDetail,
    CustomerOrderLine,
    CustomerOrderProductSummary,
    CustomerOrderSummary,
    CustomerProfile
} from "@shared/types";
import { html } from "@web/helpers/webComponents";
import { AccountService, AccountUnauthorizedError } from "@web/services/AccountService";
import { AuthService } from "@web/services/AuthService";

/**
 * Page layout wrapper for authenticated customers on the account page.
 */
export class AccountPageComponent extends HTMLElement {
    private readonly _authService: AuthService = new AuthService();
    private readonly _accountService: AccountService = new AccountService();
    private _isLoading: boolean = true;
    private _errorMessage: string = "";
    private _profile: CustomerProfile | null = null;
    private _orders: CustomerOrderSummary[] = [];
    private _expandedOrderId: number | null = null;
    private readonly _orderDetailsById: Map<number, CustomerOrderDetail> = new Map();
    private readonly _loadingOrderDetailIds: Set<number> = new Set();
    private readonly _orderDetailErrorsById: Map<number, string> = new Map();

    /**
     * Initializes the component, guards unauthenticated users, and starts data loading.
     *
     * @returns Does not return a value.
     */
    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });

        if (!this._authService.isAuthenticated()) {
            this.redirectToLogin();

            return;
        }

        this.render();
        void this.loadAccountData();
    }

    /**
     * Loads profile and order overview data for the current authenticated customer.
     *
     * @returns Resolves when profile and order data loading has finished.
     */
    private async loadAccountData(): Promise<void> {
        this._isLoading = true;
        this._errorMessage = "";
        this.render();

        try {
            const [profile, orders]: [CustomerProfile, CustomerOrderSummary[]] = await Promise.all([
                this._accountService.getProfile(),
                this._accountService.getOrders(),
            ]);

            this._profile = profile;
            this._orders = orders;
            void this.hydrateOrderOverviewData();
        }
        catch (error: unknown) {
            if (error instanceof AccountUnauthorizedError) {
                await this._authService.logout();
                this.redirectToLogin();

                return;
            }

            this._profile = null;
            this._orders = [];
            this._errorMessage =
                error instanceof Error
                    ? error.message
                    : "Account- en bestelgegevens laden mislukt. Probeer het later opnieuw.";
        }
        finally {
            this._isLoading = false;

            if (this.isConnected) {
                this.render();
            }
        }
    }

    /**
     * Renders the complete account page shell into the component shadow root.
     *
     * @returns Does not return a value.
     */
    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const customerName: string = this.getCustomerName();
        const style: HTMLStyleElement = document.createElement("style");

        style.textContent = `
            @import url("https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap");

            :host {
                display: block;
                min-height: 100vh;
                font-family: "Poppins", sans-serif;
                background-color: #ffffff;
                color: #1f1f1f;
            }

            .page {
                min-height: 100vh;
                display: flex;
                flex-direction: column;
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
                padding: 2rem 1.5rem 3rem;
                box-sizing: border-box;
                flex: 1;
            }

            .account-shell {
                display: grid;
                gap: 1rem;
                padding: 1.6rem;
                border: 1px solid #d6dfda;
                border-radius: 14px;
                background-color: #f7fbf8;
            }

            .eyebrow {
                margin: 0;
                color: #486658;
                letter-spacing: 0.08em;
                text-transform: uppercase;
                font-size: 0.8rem;
                font-weight: 700;
            }

            h1 {
                margin: 0;
                font-size: 2rem;
            }

            p {
                margin: 0;
                line-height: 1.65;
            }

            .state-message {
                margin: 0;
                padding: 0.85rem 1rem;
                border-radius: 8px;
                border: 1px solid #d6dfda;
                background-color: #ffffff;
            }

            .state-message.loading {
                color: #2f4f3f;
                border-color: #b8cbc0;
                background-color: #eef5f0;
            }

            .state-message.error {
                color: #8b262b;
                border-color: #e6b3b5;
                background-color: #fceff0;
            }

            .state-message.success {
                color: #294939;
                border-color: #bed5c6;
                background-color: #f0f8f3;
            }

            .placeholder-grid {
                display: grid;
                gap: 1rem;
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }

            .placeholder-card {
                display: grid;
                gap: 0.4rem;
                padding: 1rem;
                border-radius: 10px;
                border: 1px solid #d6dfda;
                background-color: #ffffff;
            }

            .placeholder-card h2 {
                margin: 0;
                font-size: 1.1rem;
                color: #294939;
            }

            .placeholder-card p {
                color: #3f5348;
            }

            .loyalty-card {
    display: grid;
    gap: 0.35rem;
    margin-bottom: 0.8rem;
    padding: 1rem;
    border: 3px solid #1f2937;
    border-radius: 10px;
    background: linear-gradient(180deg, #ffd84d 0%, #f6b800 100%);
    box-shadow: 0 6px 0 #b45309;
}

.loyalty-label {
    margin: 0;
    color: #1f2937;
    font-size: 0.78rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
}

.loyalty-value {
    margin: 0;
    color: #1f2937;
    font-size: 1.8rem;
    font-weight: 800;
    line-height: 1.1;
}

.loyalty-helper {
    margin: 0;
    color: #3f2f0b;
    font-size: 0.88rem;
    font-weight: 600;
}


            .profile-list {
                display: grid;
                gap: 0.75rem;
                margin: 0;
            }

            .profile-field {
                display: grid;
                gap: 0.2rem;
                padding-bottom: 0.7rem;
                border-bottom: 1px solid #e2e8e4;
            }

            .profile-field:last-child {
                padding-bottom: 0;
                border-bottom: none;
            }

            .profile-label {
                color: #486658;
                font-size: 0.78rem;
                font-weight: 700;
                letter-spacing: 0.05em;
                text-transform: uppercase;
            }

            .profile-value {
                color: #1f1f1f;
                font-weight: 600;
                overflow-wrap: anywhere;
            }

            .orders-card {
                align-content: start;
            }

            .orders-list {
                display: grid;
                gap: 0.85rem;
            }

            .order-card {
                display: grid;
                gap: 0.8rem;
                padding: 0.9rem;
                border: 1px solid #dce6e0;
                border-radius: 8px;
                background: linear-gradient(180deg, #ffffff, #f9fcfa);
            }

            .order-card-header {
                display: flex;
                justify-content: space-between;
                gap: 0.75rem;
                align-items: flex-start;
            }

            .order-number {
                margin: 0;
                color: #1f1f1f;
                font-weight: 700;
                overflow-wrap: anywhere;
            }

            .order-status {
                flex: 0 0 auto;
                padding: 0.25rem 0.55rem;
                border-radius: 999px;
                background-color: #e7f1eb;
                color: #294939;
                font-size: 0.78rem;
                font-weight: 700;
                text-transform: capitalize;
            }

           .order-meta {
    display: grid;
    gap: 0.65rem;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin: 0;
}


            .order-meta div {
                display: grid;
                gap: 0.15rem;
            }

            .order-meta dt {
                color: #486658;
                font-size: 0.76rem;
                font-weight: 700;
                letter-spacing: 0.05em;
                text-transform: uppercase;
            }

            .order-meta dd {
                margin: 0;
                color: #1f1f1f;
                font-weight: 600;
            }

            .order-actions {
                display: flex;
                justify-content: flex-start;
            }

            .order-products {
                display: grid;
                gap: 0.5rem;
                padding: 0.75rem;
                border: 1px solid #dce6e0;
                border-radius: 8px;
                background-color: #ffffff;
            }

            .order-products-title {
                color: #486658;
                font-size: 0.76rem;
                font-weight: 700;
                letter-spacing: 0.05em;
                text-transform: uppercase;
            }

            .order-products-list {
                margin: 0;
                padding: 0;
                list-style: none;
                display: grid;
                gap: 0.45rem;
            }

            .order-product-item {
                display: flex;
                justify-content: space-between;
                gap: 0.65rem;
                color: #1f1f1f;
                font-weight: 600;
            }

            .order-product-name {
                overflow-wrap: anywhere;
            }

            .order-product-quantity {
                color: #294939;
                flex: 0 0 auto;
            }

            .order-details-button {
                border: 1px solid #31493c;
                border-radius: 8px;
                padding: 0.65rem 0.85rem;
                background-color: #31493c;
                color: #ffffff;
                cursor: pointer;
                font: inherit;
                font-weight: 700;
            }

            .order-details-button:hover:not(:disabled) {
                background-color: #24352b;
            }

            .order-details-button:disabled {
                opacity: 0.7;
                cursor: wait;
            }

            .order-details-panel {
                display: grid;
                gap: 0.75rem;
                padding-top: 0.85rem;
                border-top: 1px solid #dce6e0;
            }

            .order-lines {
                display: grid;
                gap: 0.55rem;
            }

            .order-line {
                display: grid;
                gap: 0.45rem;
                grid-template-columns: minmax(0, 1.5fr) repeat(3, minmax(5rem, 0.65fr));
                padding: 0.7rem;
                border-radius: 8px;
                background-color: #ffffff;
                border: 1px solid #e2e8e4;
            }

            .order-line span {
                display: grid;
                gap: 0.12rem;
                min-width: 0;
                color: #1f1f1f;
                font-weight: 600;
                overflow-wrap: anywhere;
            }

            .order-line span::before {
                content: attr(data-label);
                color: #486658;
                font-size: 0.72rem;
                font-weight: 700;
                letter-spacing: 0.05em;
                text-transform: uppercase;
            }

            .empty-orders {
                color: #3f5348;
            }

            @media (max-width: 768px) {
                .page-header {
                    padding: 0.75rem 1rem;
                }

                .page-content {
                    padding: 1.25rem 1rem 2rem;
                }

                .placeholder-grid {
                    grid-template-columns: 1fr;
                }

                .order-card-header {
                    display: grid;
                }

                .order-status {
                    justify-self: start;
                }

                .order-meta {
                    grid-template-columns: 1fr;
                }

                .order-line {
                    grid-template-columns: 1fr;
                }
            }
        `;

        const stateContent: HTMLElement = this.renderStateContent();

        const element: HTMLElement = html`
            <div class="page">
                <header class="page-header">
                    <webshop-navigation></webshop-navigation>
                </header>

                <main class="page-content">
                    <section class="account-shell">
                        <p class="eyebrow">Accountpagina</p>
                        <h1>Welkom terug, ${customerName}</h1>
                        ${stateContent}
                    </section>
                </main>

                <webshop-footer></webshop-footer>
            </div>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
        this.bindOrderDetailButtons();
    }

    /**
     * Returns the current UI state content: loading, error, or loaded cards.
     *
     * @returns Rendered state content for the account shell body.
     */
    private renderStateContent(): HTMLElement {
        if (this._isLoading) {
            return html` <p class="state-message loading">Account- en bestelgegevens worden geladen...</p> `;
        }

        if (this._errorMessage) {
            return html` <p class="state-message error">${this._errorMessage}</p> `;
        }

        const orderCount: number = this._orders.length;
        const orderText: string =
            orderCount === 1
                ? "1 bestelling succesvol geladen."
                : `${orderCount} bestellingen succesvol geladen.`;

        return html`
            <div class="placeholder-grid">
                ${this.renderProfileCard()} ${this.renderOrdersCard(orderText)}
            </div>
        `;
    }

    /**
     * Renders the personal profile card or a fallback when profile data is missing.
     *
     * @returns Profile card element for the account overview.
     */
    private renderProfileCard(): HTMLElement {
        const profile: CustomerProfile | null = this._profile;

        if (!profile) {
            return html`
                <article class="placeholder-card">
                    <h2>Persoonlijke Gegevens</h2>
                    <p class="state-message error">Profielgegevens konden niet worden weergegeven.</p>
                </article>
            `;
        }

        return html`
            <article class="placeholder-card profile-card">
                <h2>Persoonlijke Gegevens</h2>
                ${this.renderLoyaltyCard(profile.loyaltyPoints)}
                <dl class="profile-list">
                    ${this.renderProfileField("Naam", profile.name)}
                    ${this.renderProfileField("E-mail", profile.email)}
                    ${this.renderProfileField("Adres", profile.address)}
                    ${this.renderProfileField("Postcode", profile.postalCode)}
                    ${this.renderProfileField("Woonplaats", profile.city)}
                </dl>
            </article>
        `;
    }

    /**
     * Renders the loyalty points section inside the profile card.
     *
     * @param loyaltyPoints - Number of loyalty points earned by the customer.
     * @returns Loyalty card element.
     */
    private renderLoyaltyCard(loyaltyPoints: number): HTMLElement {
        return html`
            <section class="loyalty-card" aria-label="Loyaliteitspunten">
                <p class="loyalty-label">Loyaliteitspunten</p>
                <p class="loyalty-value">${loyaltyPoints} punten</p>
                <p class="loyalty-helper">Verdien punten na elke succesvolle bestelling.</p>
            </section>
        `;
    }

    /**
     * Renders one profile field row with a label and normalized value.
     *
     * @param label - Display label of the profile field.
     * @param value - Raw profile value to format.
     * @returns Profile field element.
     */
    private renderProfileField(label: string, value: string | null): HTMLElement {
        return html`
            <div class="profile-field">
                <dt class="profile-label">${label}</dt>
                <dd class="profile-value">${this.formatProfileValue(value)}</dd>
            </div>
        `;
    }

    /**
     * Renders the order overview card with either an empty state or order list.
     *
     * @param orderText - Summary text describing the number of loaded orders.
     * @returns Order overview card element.
     */
    private renderOrdersCard(orderText: string): HTMLElement {
        if (this._orders.length === 0) {
            return html`
                <article class="placeholder-card orders-card">
                    <h2>Besteloverzicht</h2>
                    <p class="state-message empty-orders">Je hebt nog geen bestellingen geplaatst.</p>
                </article>
            `;
        }

        return html`
            <article class="placeholder-card orders-card">
                <h2>Besteloverzicht</h2>
                <p class="state-message success">${orderText}</p>
                <div class="orders-list">
                    ${this._orders.map((order: CustomerOrderSummary) => this.renderOrderCard(order))}
                </div>
            </article>
        `;
    }

    /**
     * Renders one order summary card and its optional expandable details panel.
     *
     * @param order - Order summary to render.
     * @returns Rendered order card element.
     */
    private renderOrderCard(order: CustomerOrderSummary): HTMLElement {
        const isExpanded: boolean = this._expandedOrderId === order.orderId;

        return html`
            <article class="order-card">
                <div class="order-card-header">
                    <p class="order-number">${order.orderNumber}</p>
                    <span class="order-status">${this.formatStatus(order.status)}</span>
                </div>
                <dl class="order-meta">
                    <div>
                        <dt>Datum</dt>
                        <dd>${this.formatOrderDate(order.orderDate)}</dd>
                    </div>
                    <div>
                        <dt>Totaalbedrag</dt>
                        <dd>${this.formatPrice(order.totalPrice)}</dd>
                    </div>
                    <div>
                        <dt>Punten</dt>
                        <dd>+${order.loyaltyPointsEarned}</dd>
                    </div>
                </dl>
                ${this.renderOrderedProducts(order)}
                <div class="order-actions">
                    <button
                        class="order-details-button"
                        type="button"
                        data-order-id="${order.orderId}"
                        aria-expanded="${isExpanded}"
                        aria-controls="order-details-${order.orderId}"
                        ${this.isOrderDetailLoading(order.orderId) ? "disabled" : ""}
                    >
                        ${this.getOrderDetailsButtonText(order.orderId)}
                    </button>
                </div>
                ${this.renderOrderDetailsPanel(order.orderId)}
            </article>
        `;
    }

    /**
     * Renders compact product summaries for an order card.
     *
     * @param order - Order summary used to derive compact product information.
     * @returns Product summary section for the order card.
     */
    private renderOrderedProducts(order: CustomerOrderSummary): HTMLElement {
        const orderedProducts: CustomerOrderProductSummary[] = this.getOrderProductsForCard(order);

        if (orderedProducts.length === 0) {
            return html`
                <div class="order-products">
                    <p class="order-products-title">Producten</p>
                    <p class="empty-orders">Geen productregels beschikbaar.</p>
                </div>
            `;
        }

        return html`
            <div class="order-products">
                <p class="order-products-title">Producten</p>
                <ul class="order-products-list">
                    ${orderedProducts.map((product: CustomerOrderProductSummary) => html`
                        <li class="order-product-item">
                            <span class="order-product-name">${product.productName}</span>
                            <span class="order-product-quantity">x${Math.max(0, Math.floor(product.quantity))}</span>
                        </li>
                    `)}
                </ul>
            </div>
        `;
    }

    /**
     * Renders the details panel state for one order (closed, loading, error, or lines).
     *
     * @param orderId - Identifier of the order details panel.
     * @returns Details panel element for the requested order.
     */
    private renderOrderDetailsPanel(orderId: number): HTMLElement {
        if (this._expandedOrderId !== orderId) {
            return html`<div></div>`;
        }

        if (this.isOrderDetailLoading(orderId)) {
            return html`
                <div id="order-details-${orderId}" class="order-details-panel">
                    <p class="state-message loading">Orderregels worden geladen...</p>
                </div>
            `;
        }

        const errorMessage: string | undefined = this._orderDetailErrorsById.get(orderId);

        if (errorMessage) {
            return html`
                <div id="order-details-${orderId}" class="order-details-panel">
                    <p class="state-message error">${errorMessage}</p>
                </div>
            `;
        }

        const orderDetails: CustomerOrderDetail | undefined = this._orderDetailsById.get(orderId);

        if (!orderDetails) {
            return html`<div></div>`;
        }

        if (orderDetails.lines.length === 0) {
            return html`
                <div id="order-details-${orderId}" class="order-details-panel">
                    <p class="state-message empty-orders">Deze bestelling heeft geen orderregels.</p>
                </div>
            `;
        }

        return html`
            <div id="order-details-${orderId}" class="order-details-panel">
                <div class="order-lines">
                    ${orderDetails.lines.map((line: CustomerOrderLine) => this.renderOrderLine(line))}
                </div>
            </div>
        `;
    }

    /**
     * Renders one order line row with product, quantity, price, and subtotal.
     *
     * @param line - Order line data to render.
     * @returns Rendered order line element.
     */
    private renderOrderLine(line: CustomerOrderLine): HTMLElement {
        return html`
            <div class="order-line">
                <span data-label="Product">${line.productName}</span>
                <span data-label="Aantal">${line.quantity}</span>
                <span data-label="Prijs">${this.formatPrice(line.unitPrice)}</span>
                <span data-label="Subtotaal">${this.formatPrice(line.subtotal)}</span>
            </div>
        `;
    }

    /**
     * Attaches click handlers to all order detail toggle buttons in the current render.
     *
     * @returns Does not return a value.
     */
    private bindOrderDetailButtons(): void {
        const buttons: NodeListOf<HTMLButtonElement> | undefined =
            this.shadowRoot?.querySelectorAll(".order-details-button");

        buttons?.forEach((button: HTMLButtonElement) => {
            button.addEventListener("click", () => {
                const orderId: number = Number.parseInt(button.dataset.orderId ?? "", 10);

                if (!Number.isFinite(orderId)) {
                    return;
                }

                void this.toggleOrderDetails(orderId);
            });
        });
    }

    /**
     * Toggles order detail visibility and lazily loads missing order details.
     *
     * @param orderId - Identifier of the order to expand or collapse.
     * @returns Resolves when toggle handling has finished.
     */
    private async toggleOrderDetails(orderId: number): Promise<void> {
        if (this._expandedOrderId === orderId) {
            this._expandedOrderId = null;
            this.render();

            return;
        }

        this._expandedOrderId = orderId;

        if (this._orderDetailsById.has(orderId)) {
            this.render();

            return;
        }

        this._loadingOrderDetailIds.add(orderId);
        this._orderDetailErrorsById.delete(orderId);
        this.render();

        try {
            const orderDetails: CustomerOrderDetail = await this._accountService.getOrderDetails(orderId);
            this._orderDetailsById.set(orderId, orderDetails);
        }
        catch (error: unknown) {
            this._orderDetailErrorsById.set(
                orderId,
                error instanceof Error
                    ? error.message
                    : "Orderregels laden mislukt. Probeer het later opnieuw."
            );
        }
        finally {
            this._loadingOrderDetailIds.delete(orderId);

            if (this.isConnected) {
                this.render();
            }
        }
    }

    /**
     * Returns whether details for a given order are currently being loaded.
     *
     * @param orderId - Identifier of the order to inspect.
     * @returns `true` when details are being loaded; otherwise `false`.
     */
    private isOrderDetailLoading(orderId: number): boolean {
        return this._loadingOrderDetailIds.has(orderId);
    }

    /**
     * Returns the label text for the order details toggle button.
     *
     * @param orderId - Identifier of the order linked to the button.
     * @returns Button label for the current state.
     */
    private getOrderDetailsButtonText(orderId: number): string {
        if (this.isOrderDetailLoading(orderId)) {
            return "Orderregels laden...";
        }

        if (this._expandedOrderId === orderId) {
            return "Details verbergen";
        }

        return "Details bekijken";
    }

    /**
     * Normalizes profile values and replaces empty values with a fallback label.
     *
     * @param value - Profile field value that may be empty or null.
     * @returns Normalized display value for the profile card.
     */
    private formatProfileValue(value: string | null): string {
        const normalizedValue: string = value?.trim() ?? "";

        return normalizedValue.length > 0 ? normalizedValue : "Niet ingevuld";
    }

    /**
     * Formats an order date value for Dutch locale display.
     *
     * @param orderDate - Raw order date value from the API.
     * @returns Localized date string or fallback text.
     */
    private formatOrderDate(orderDate: string | null): string {
        if (!orderDate) {
            return "Datum onbekend";
        }

        const date: Date = new Date(orderDate);

        if (Number.isNaN(date.getTime())) {
            return orderDate;
        }

        return new Intl.DateTimeFormat("nl-NL", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        }).format(date);
    }

    /**
     * Formats numeric prices to EUR currency for Dutch locale.
     *
     * @param price - Numeric price value to format.
     * @returns Localized EUR currency string.
     */
    private formatPrice(price: number): string {
        return new Intl.NumberFormat("nl-NL", {
            style: "currency",
            currency: "EUR",
        }).format(price);
    }

    /**
     * Normalizes order status text and returns a fallback for empty values.
     *
     * @param status - Raw order status text.
     * @returns Normalized status label.
     */
    private formatStatus(status: string): string {
        const normalizedStatus: string = status.trim();

        return normalizedStatus.length > 0 ? normalizedStatus : "Onbekend";
    }

    /**
     * Prefetches order details for cards that miss product or address data.
     *
     * @returns Resolves when prefetch attempts are completed.
     */
    private async hydrateOrderOverviewData(): Promise<void> {
        const ordersNeedingHydration: CustomerOrderSummary[] = this._orders.filter((order: CustomerOrderSummary) => {
            const hasProducts: boolean = this.getOrderProductsForCard(order).length > 0;
            const hasAddress: boolean = this.getOrderAddressForCard(order).trim().length > 0;

            return !hasProducts || !hasAddress;
        });

        if (ordersNeedingHydration.length === 0) {
            return;
        }

        await Promise.all(ordersNeedingHydration.map(async (order: CustomerOrderSummary) => {
            try {
                const details: CustomerOrderDetail = await this._accountService.getOrderDetails(order.orderId);
                this._orderDetailsById.set(order.orderId, details);
                this._orders = this._orders.map((existingOrder: CustomerOrderSummary) => {
                    if (existingOrder.orderId !== order.orderId) {
                        return existingOrder;
                    }

                    return {
                        ...existingOrder,
                        orderAddress: existingOrder.orderAddress ?? details.orderAddress ?? null,
                        orderPostalCode: existingOrder.orderPostalCode ?? details.orderPostalCode ?? null,
                        orderCity: existingOrder.orderCity ?? details.orderCity ?? null,
                        orderedProducts: (existingOrder.orderedProducts && existingOrder.orderedProducts.length > 0)
                            ? existingOrder.orderedProducts
                            : this.toProductSummaries(details.lines),
                    };
                });
            }
            catch {
                // Ignore detail prefetch errors to keep account overview usable.
            }
        }));

        if (this.isConnected && !this._isLoading) {
            this.render();
        }
    }

    /**
     * Returns product summaries for an order card, using prefetched details as fallback.
     *
     * @param order - Order summary to resolve products for.
     * @returns Product summary list for the order card.
     */
    private getOrderProductsForCard(order: CustomerOrderSummary): CustomerOrderProductSummary[] {
        if (order.orderedProducts && order.orderedProducts.length > 0) {
            return order.orderedProducts;
        }

        const details: CustomerOrderDetail | undefined = this._orderDetailsById.get(order.orderId);

        if (!details) {
            return [];
        }

        return this.toProductSummaries(details.lines);
    }

    /**
     * Aggregates raw order lines into grouped product summaries per product name.
     *
     * @param lines - Detailed order lines to aggregate.
     * @returns Product summary list grouped by product name.
     */
    private toProductSummaries(lines: CustomerOrderLine[]): CustomerOrderProductSummary[] {
        const quantityByProduct: Map<string, number> = new Map<string, number>();

        for (const line of lines) {
            const normalizedProductName: string = line.productName.trim().length > 0
                ? line.productName.trim()
                : "Onbekend product";
            const previousQuantity: number = quantityByProduct.get(normalizedProductName) ?? 0;
            quantityByProduct.set(normalizedProductName, previousQuantity + Math.max(0, Math.floor(line.quantity)));
        }

        return Array.from(quantityByProduct.entries()).map(([productName, quantity]) => ({
            productName,
            quantity,
        }));
    }

    /**
     * Determines the best available address source for an order card.
     *
     * @param order - Order summary to resolve the address for.
     * @returns Best available address string for card rendering.
     */
    private getOrderAddressForCard(order: CustomerOrderSummary): string {
        const fromSummary: string = order.orderAddress?.trim() ?? "";

        if (fromSummary.length > 0) {
            return fromSummary;
        }

        const details: CustomerOrderDetail | undefined = this._orderDetailsById.get(order.orderId);
        const fromDetails: string = details?.orderAddress?.trim() ?? "";

        if (fromDetails.length > 0) {
            return fromDetails;
        }

        return this._profile?.address?.trim() ?? "";
    }

    /**
     * Resolves the display name used in the page welcome title.
     *
     * @returns Customer display name used in the heading.
     */
    private getCustomerName(): string {
        const profileName: string | null = this._profile ? this._profile.name.trim() : null;

        if (profileName) {
            return profileName;
        }

        return this._authService.getCurrentCustomer()?.name ?? "klant";
    }

    /**
     * Redirects unauthenticated users to login while preserving the current return URL.
     *
     * @returns Does not return a value.
     */
    private redirectToLogin(): void {
        const returnUrl: string = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        const loginUrl: string = `/login.html?redirect=${encodeURIComponent(returnUrl)}`;

        window.location.replace(loginUrl);
    }
}

window.customElements.define("webshop-page-account-shell", AccountPageComponent);
