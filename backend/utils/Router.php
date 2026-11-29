<?php
class Router {
    private $routes = [];

    public function get($path, $handler) {
        $this->routes['GET'][$path] = $handler;
    }

    public function post($path, $handler) {
        $this->routes['POST'][$path] = $handler;
    }

    public function put($path, $handler) {
        $this->routes['PUT'][$path] = $handler;
    }

    public function delete($path, $handler) {
        $this->routes['DELETE'][$path] = $handler;
    }

    public function resolve() {
        $method = $_SERVER['REQUEST_METHOD'];
        
        // Handle CORS Preflight
        if ($method === 'OPTIONS') {
            header("Access-Control-Allow-Origin: *");
            header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
            header("Access-Control-Allow-Headers: Content-Type, Authorization");
            http_response_code(200);
            exit;
        }

        header("Access-Control-Allow-Origin: *");
        header("Content-Type: application/json; charset=UTF-8");

        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        // Remove trailing slash
        $uri = rtrim($uri, '/');
        if (empty($uri)) $uri = '/';

        if (isset($this->routes[$method])) {
            foreach ($this->routes[$method] as $route => $handler) {
                // Convert route params e.g. /api/products/{id} to regex
                $pattern = preg_replace('/\{([a-zA-Z0-9_]+)\}/', '([a-zA-Z0-9_]+)', $route);
                $pattern = "@^" . $pattern . "$@D";
                
                if (preg_match($pattern, $uri, $matches)) {
                    array_shift($matches); // remove the full match
                    // Call the handler
                    if (is_callable($handler)) {
                        call_user_func_array($handler, $matches);
                    } else if (is_array($handler)) {
                        $controllerName = $handler[0];
                        $methodName = $handler[1];
                        require_once __DIR__ . '/../controllers/' . $controllerName . '.php';
                        $controller = new $controllerName();
                        call_user_func_array([$controller, $methodName], $matches);
                    }
                    return;
                }
            }
        }
        
        http_response_code(404);
        echo json_encode(['error' => 'Route not found.']);
    }
}
