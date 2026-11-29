<?php
require_once __DIR__ . '/../config/Database.php';

class ProductController {
    private $conn;

    public function __construct() {
        $db = new Database();
        $this->conn = $db->getConnection();
    }

    public function index() {
        // Handle pagination and filtering (e.g., category, price, search)
        $query = "SELECT p.*, c.name as category_name 
                  FROM products p 
                  LEFT JOIN categories c ON p.category_id = c.id 
                  WHERE p.active = 1";
                  
        // Simple search logic
        if (isset($_GET['search'])) {
            $search = "%" . htmlspecialchars($_GET['search']) . "%";
            $query .= " AND (p.name LIKE :search OR p.description LIKE :search)";
        }

        // Category filter
        if (isset($_GET['category'])) {
            $category = htmlspecialchars($_GET['category']);
            $query .= " AND c.slug = :category";
        }

        $query .= " ORDER BY p.created_at DESC LIMIT 50";
        
        $stmt = $this->conn->prepare($query);
        
        if (isset($_GET['search'])) {
            $stmt->bindParam(":search", $search);
        }
        if (isset($_GET['category'])) {
            $stmt->bindParam(":category", $category);
        }

        $stmt->execute();
        
        $products = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            // Include images
            $img_query = "SELECT image_url FROM product_images WHERE product_id = :id ORDER BY sort_order ASC";
            $img_stmt = $this->conn->prepare($img_query);
            $img_stmt->bindParam(":id", $row['id']);
            $img_stmt->execute();
            $images = $img_stmt->fetchAll(PDO::FETCH_COLUMN);
            $row['images'] = $images;
            
            array_push($products, $row);
        }

        http_response_code(200);
        echo json_encode(["data" => $products]);
    }

    public function show($id) {
        $query = "SELECT p.*, c.name as category_name 
                  FROM products p 
                  LEFT JOIN categories c ON p.category_id = c.id 
                  WHERE p.id = :id AND p.active = 1 LIMIT 1";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":id", $id);
        $stmt->execute();
        
        if($stmt->rowCount() > 0) {
            $product = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Fetch variants
            $var_query = "SELECT pv.*, ps.name as size, pc.name as color, i.quantity as stock
                          FROM product_variants pv
                          LEFT JOIN product_sizes ps ON pv.size_id = ps.id
                          LEFT JOIN product_colors pc ON pv.color_id = pc.id
                          LEFT JOIN inventory i ON pv.id = i.product_variant_id
                          WHERE pv.product_id = :id";
            $var_stmt = $this->conn->prepare($var_query);
            $var_stmt->bindParam(":id", $id);
            $var_stmt->execute();
            $product['variants'] = $var_stmt->fetchAll(PDO::FETCH_ASSOC);

            // Fetch images
            $img_query = "SELECT image_url FROM product_images WHERE product_id = :id ORDER BY sort_order ASC";
            $img_stmt = $this->conn->prepare($img_query);
            $img_stmt->bindParam(":id", $id);
            $img_stmt->execute();
            $product['images'] = $img_stmt->fetchAll(PDO::FETCH_COLUMN);

            http_response_code(200);
            echo json_encode(["data" => $product]);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "Product not found."]);
        }
    }
}
