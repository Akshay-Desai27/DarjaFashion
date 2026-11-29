<?php
require_once __DIR__ . '/../config/Database.php';

class CheckoutController {
    private $conn;

    public function __construct() {
        $db = new Database();
        $this->conn = $db->getConnection();
    }

    public function createRazorpayOrder() {
        $data = json_decode(file_get_contents("php://input"));
        
        // 1. Verify Cart/Items, Calculate Total Securely
        // Simplified for this architecture snippet:
        // You would typically loop through $data->items, fetch prices from DB, and calculate total.
        $calculatedTotal = 1500.00; // Example fixed total
        $amountInPaise = $calculatedTotal * 100;
        
        // 2. Call Razorpay API to create order
        $keyId = getenv('RAZORPAY_KEY_ID');
        $keySecret = getenv('RAZORPAY_KEY_SECRET');
        
        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, 'https://api.razorpay.com/v1/orders');
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
        curl_setopt($ch, CURLOPT_POST, 1);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
            'amount' => $amountInPaise,
            'currency' => 'INR',
            'receipt' => 'receipt_' . time(),
            'payment_capture' => 1
        ]));
        curl_setopt($ch, CURLOPT_USERPWD, $keyId . ':' . $keySecret);
        curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type: application/json'));
        $result = curl_exec($ch);
        curl_close($ch);
        
        $response = json_decode($result);
        
        if (isset($response->id)) {
            // 3. Save order to database as pending
            $order_number = 'ORD-' . time();
            $query = "INSERT INTO orders (order_number, total_amount, payment_method, payment_status, shipping_address_id) 
                      VALUES (:order_number, :total, 'razorpay', 'pending', :address_id)";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':order_number', $order_number);
            $stmt->bindParam(':total', $calculatedTotal);
            $stmt->bindValue(':address_id', 1); // Mock address ID
            $stmt->execute();
            $order_id = $this->conn->lastInsertId();

            // Save Razorpay order relation
            $query = "INSERT INTO payments (order_id, razorpay_order_id, amount, status) VALUES (:order_id, :rzp_id, :amount, 'created')";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':order_id', $order_id);
            $stmt->bindParam(':rzp_id', $response->id);
            $stmt->bindParam(':amount', $calculatedTotal);
            $stmt->execute();
            
            http_response_code(200);
            echo json_encode([
                "razorpay_order_id" => $response->id,
                "amount" => $amountInPaise,
                "currency" => "INR",
                "key" => $keyId,
                "db_order_id" => $order_id
            ]);
        } else {
            http_response_code(500);
            echo json_encode(["error" => "Failed to create Razorpay order.", "details" => $response]);
        }
    }

    public function verifyRazorpayPayment() {
        $data = json_decode(file_get_contents("php://input"));
        
        $razorpay_order_id = $data->razorpay_order_id;
        $razorpay_payment_id = $data->razorpay_payment_id;
        $razorpay_signature = $data->razorpay_signature;
        
        $keySecret = getenv('RAZORPAY_KEY_SECRET');
        
        $generated_signature = hash_hmac('sha256', $razorpay_order_id . "|" . $razorpay_payment_id, $keySecret);
        
        if ($generated_signature === $razorpay_signature) {
            // Update payment and order status
            $query = "UPDATE payments SET razorpay_payment_id = :payment_id, razorpay_signature = :signature, status = 'paid' WHERE razorpay_order_id = :order_id";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':payment_id', $razorpay_payment_id);
            $stmt->bindParam(':signature', $razorpay_signature);
            $stmt->bindParam(':order_id', $razorpay_order_id);
            $stmt->execute();
            
            $query2 = "UPDATE orders SET payment_status = 'paid', order_status = 'processing' WHERE id = (SELECT order_id FROM payments WHERE razorpay_order_id = :order_id)";
            $stmt2 = $this->conn->prepare($query2);
            $stmt2->bindParam(':order_id', $razorpay_order_id);
            $stmt2->execute();
            
            http_response_code(200);
            echo json_encode(["status" => "success", "message" => "Payment verified successfully."]);
        } else {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "Payment verification failed."]);
        }
    }
}
