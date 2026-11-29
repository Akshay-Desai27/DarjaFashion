<?php
require_once __DIR__ . '/../config/Database.php';
require_once __DIR__ . '/../utils/Router.php';

// Load Env
EnvLoader::load(__DIR__ . '/../.env');

$router = new Router();

// --- Auth Routes ---
$router->post('/api/auth/register', ['AuthController', 'register']);
$router->post('/api/auth/login', ['AuthController', 'login']);

// --- Product Routes ---
$router->get('/api/products', ['ProductController', 'index']);
$router->get('/api/products/{id}', ['ProductController', 'show']);

// --- Cart Routes ---
$router->get('/api/cart', ['CartController', 'index']);
$router->post('/api/cart', ['CartController', 'store']);
$router->put('/api/cart/{id}', ['CartController', 'update']);
$router->delete('/api/cart/{id}', ['CartController', 'destroy']);

// --- Checkout / Payment Routes ---
$router->post('/api/checkout/razorpay/create', ['CheckoutController', 'createRazorpayOrder']);
$router->post('/api/checkout/razorpay/verify', ['CheckoutController', 'verifyRazorpayPayment']);
$router->post('/api/webhooks/razorpay', ['WebhookController', 'razorpay']);

$router->resolve();
