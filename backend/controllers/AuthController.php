<?php
require_once __DIR__ . '/../config/Database.php';

class AuthController {
    private $conn;

    public function __construct() {
        $db = new Database();
        $this->conn = $db->getConnection();
    }

    public function register() {
        $data = json_decode(file_get_contents("php://input"));
        
        if(empty($data->first_name) || empty($data->last_name) || empty($data->email) || empty($data->password)) {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
            return;
        }

        // Check if email exists
        $query = "SELECT id FROM users WHERE email = :email LIMIT 1";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":email", $data->email);
        $stmt->execute();
        
        if($stmt->rowCount() > 0) {
            http_response_code(409);
            echo json_encode(["message" => "Email already exists."]);
            return;
        }

        // Create user
        $query = "INSERT INTO users SET first_name=:first_name, last_name=:last_name, email=:email, password=:password";
        $stmt = $this->conn->prepare($query);
        
        $password_hash = password_hash($data->password, PASSWORD_BCRYPT);
        
        $stmt->bindParam(":first_name", $data->first_name);
        $stmt->bindParam(":last_name", $data->last_name);
        $stmt->bindParam(":email", $data->email);
        $stmt->bindParam(":password", $password_hash);
        
        if($stmt->execute()) {
            http_response_code(201);
            echo json_encode(["message" => "User was created."]);
        } else {
            http_response_code(503);
            echo json_encode(["message" => "Unable to create user."]);
        }
    }

    public function login() {
        $data = json_decode(file_get_contents("php://input"));
        
        if(empty($data->email) || empty($data->password)) {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
            return;
        }
        
        $query = "SELECT id, first_name, last_name, password FROM users WHERE email = :email LIMIT 1";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":email", $data->email);
        $stmt->execute();
        
        if($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if(password_verify($data->password, $row['password'])) {
                // In production, generate a JWT here instead of a simple token string
                $token = base64_encode(bin2hex(random_bytes(32))); 
                http_response_code(200);
                echo json_encode([
                    "message" => "Successful login.",
                    "token" => $token,
                    "user" => [
                        "id" => $row['id'],
                        "first_name" => $row['first_name'],
                        "last_name" => $row['last_name'],
                        "email" => $data->email
                    ]
                ]);
            } else {
                http_response_code(401);
                echo json_encode(["message" => "Invalid credentials."]);
            }
        } else {
            http_response_code(401);
            echo json_encode(["message" => "Invalid credentials."]);
        }
    }
}
