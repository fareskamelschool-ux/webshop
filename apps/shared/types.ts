/**
 * Represents a session
 */
export type SessionResponse = {
    /** ID of the session */
    sessionId: string;
};

/**
 * Represents a welcome message
 */
export type WelcomeResponse = {
    /** Contents of the welcome message */
    message: string;
};

/**
 * Represents a secret message
 */
export type SecretResponse = {
    /** ID of the session */
    sessionId: string;
    /** ID of the user */
    userId: string;
};

/**
 * Represents a game returned by the webshop API.
 */
export type Game = {
    /** Internal game ID */
    gameId: number;
    /** External SKU */
    sku: string;
    /** Display title */
    title: string;
    /** Game description */
    description: string;
    /** Game price */
    price: number;
    /** Currency code returned by the backend price integration */
    priceCurrency?: string;
    /** Timestamp until when the current price is valid */
    priceValidUntil?: string | null;
    /** Whether the shown price is a fallback value */
    hasFallbackPrice?: boolean;
    /** Available stock */
    stock: number;
    /** Image URL */
    image: string | null;
    /** External product URL */
    url: string;
    /** Review rating */
    rating: number | null;
    /** Age rating label */
    ageRating: string | null;
    /** Whether the game is a bestseller */
    isBestseller: number;
    /** Whether the game is on sale */
    isOnSale: number;
};

/**
 * Represents one product review shown on the webshop.
 */
export type ProductReview = {
    /** Internal review ID */
    reviewId: number;
    /** Customer who wrote the review */
    customerId: number;
    /** Related game ID */
    gameId: number;
    /** Review body */
    description: string | null;
    /** Review score from 1 to 5 */
    rating: number;
    /** Review date */
    reviewDate: string;
};

/**
 * Request payload for creating a product review.
 */
export type CreateProductReviewRequest = {
    /** Related game ID */
    gameId: number;
    /** Review score from 1 to 5 */
    rating: number;
    /** Optional review body */
    description?: string;
};

/**
 * Response payload after creating a product review.
 */
export type CreateProductReviewResponse = {
    /** Newly created review */
    review: ProductReview;
};

/**
 * Request payload for logging in a customer.
 */
export type LoginRequest = {
    /** Customer email address */
    email: string;
    /** Plain-text password entered by the customer */
    password: string;
};

/**
 * Public customer data returned after a successful login.
 */
export type AuthenticatedCustomer = {
    /** Internal customer ID */
    customerId: number;
    /** Customer display name */
    name: string;
    /** Customer email address */
    email: string;
};

/**
 * Full customer profile data for the account page.
 */
export type CustomerProfile = {
    /** Internal customer ID */
    customerId: number;
    /** Customer display name */
    name: string;
    /** Customer email address */
    email: string;
    /** Street + house number */
    address: string | null;
    /** Postal code */
    postalCode: string | null;
    /** City name */
    city: string | null;
    /** Total loyalty points earned by the customer */
    loyaltyPoints: number;

};

/**
 * One historical order shown in the account order overview.
 */
export type CustomerOrderProductSummary = {
    /** Product title */
    productName: string;
    /** Ordered quantity */
    quantity: number;
};

/**
 * One historical order shown in the account order overview.
 */
export type CustomerOrderSummary = {
    /** Internal order ID */
    orderId: number;
    /** Human-readable order number */
    orderNumber: string;
    /** Order date and time in ISO format */
    orderDate: string | null;
    /** Current order status */
    status: string;
    /** Total order amount in EUR */
    totalPrice: number;
    /** Loyalty points earned for this order */
    loyaltyPointsEarned: number;
    /** Delivery or billing address line for this order */
    orderAddress?: string | null;
    /** Postal code for this order */
    orderPostalCode?: string | null;
    /** City for this order */
    orderCity?: string | null;
    /** Ordered products with quantities, shown in the order overview */
    orderedProducts?: CustomerOrderProductSummary[];
};

/**
 * One order line shown in the account order details.
 */
export type CustomerOrderLine = {
    /** Internal line ID when available */
    lineId: number | null;
    /** Product title */
    productName: string;
    /** Ordered quantity */
    quantity: number;
    /** Unit price in EUR */
    unitPrice: number;
    /** Line subtotal in EUR */
    subtotal: number;
};

/**
 * Full order details shown after opening a historical order.
 */
export type CustomerOrderDetail = CustomerOrderSummary & {
    /** Order line items */
    lines: CustomerOrderLine[];
};

/**
 * Response payload for a successful login.
 */
export type LoginResponse = {
    /** Generated session identifier */
    sessionId: string;
    /** Authenticated customer data */
    customer: AuthenticatedCustomer;
};
