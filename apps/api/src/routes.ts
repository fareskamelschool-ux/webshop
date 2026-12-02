import { Router } from "express";
import { AuthController } from "./controllers/AuthController";
import { WelcomeController } from "./controllers/WelcomeController";
import { GameController } from "./controllers/GameController";
import { requireValidSessionMiddleware, sessionMiddleware } from "./middleware/sessionMiddleware";
import { UserController } from "./controllers/UserController";
import { PaymentController } from "./controllers/PaymentController";
import { AccountController } from "./controllers/AccountController";
import { ProductReviewController } from "./controllers/ProductReviewController";
import { CartController } from "./controllers/CartController";
import { OrderController } from "./controllers/OrderController";

// Create a router
export const router: Router = Router();

// Setup endpoints
router.get("/", (_, res) => {
    res.send("Welcome to the API!");
});

const paymentController: PaymentController = new PaymentController();
const authController: AuthController = new AuthController();
const gameController: GameController = new GameController();
const productReviewController: ProductReviewController = new ProductReviewController();
const userController: UserController = new UserController();
const accountController: AccountController = new AccountController();
const cartController: CartController = new CartController();
const orderController: OrderController = new OrderController();

// Public game endpoints
router.get("/games", (req, res) => gameController.getGames(req, res));
router.get("/products/:id", (req, res) => gameController.getGameById(req, res));

router.get("/products/:id/related", (req, res) => gameController.getRelatedProducts(req, res));
router.get("/products/:id/reviews", (req, res) => productReviewController.getReviewsByGameId(req, res));

router.post("/games/import", (req, res) => gameController.importGames(req, res));

router.post("/register", (req, res) => userController.register(req, res));
router.post("/auth/login", (req, res) => authController.login(req, res));

router.post("/orders", sessionMiddleware, (req, res) => orderController.createOrder(req, res));

// Public payment endpoints (geen login nodig, want gebruiker komt terug van PSP)
router.post("/payment/create", (req, res) => paymentController.createPayment(req, res));
router.get("/payment/verify", (req, res) => paymentController.verifyPayment(req, res));

// Forward endpoints to other routers
const welcomeController: WelcomeController = new WelcomeController();

// NOTE: After this line, all endpoints will check for a session.
router.use(sessionMiddleware);

router.get("/session", (req, res) => welcomeController.getSession(req, res));
router.delete("/session", (req, res) => welcomeController.deleteSession(req, res));
router.delete("/session/expired", (req, res) => welcomeController.deleteExpiredSessions(req, res));
router.get("/welcome", (req, res) => welcomeController.getWelcome(req, res));

// NOTE: After this line, all endpoints will require a valid session.
router.use(requireValidSessionMiddleware);

router.get("/secret", (req, res) => welcomeController.getSecret(req, res));
router.get("/account/profile", (req, res) => accountController.getProfile(req, res));
router.get("/account/orders", (req, res) => accountController.getOrders(req, res));
router.get("/account/orders/:orderId", (req, res) => accountController.getOrderDetails(req, res));
router.post("/products/reviews", (req, res) => productReviewController.createReview(req, res));

router.post("/cart/add", (req, res) => cartController.addItem(req, res));
router.get("/cart", (req, res) => cartController.getCart(req, res));
router.delete("/cart/:gameId", (req, res) => cartController.removeItem(req, res));
