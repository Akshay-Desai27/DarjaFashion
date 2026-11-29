<?php
// Mock script to seed products 
require_once __DIR__ . '/../config/Database.php';

$db = new Database();
$conn = $db->getConnection();

echo "Seeding Categories...\n";
$conn->exec("INSERT IGNORE INTO categories (id, name, slug) VALUES (1, 'Kids', 'kids'), (2, 'Adults / Unisex', 'adults')");

echo "Seeding Dummy Products...\n";
for($i = 1; $i <= 100; $i++) {
    // Kids
    $sku = 'KID-' . str_pad($i, 4, '0', STR_PAD_LEFT);
    $price = rand(500, 2000);
    $conn->exec("INSERT IGNORE INTO products (sku, name, slug, base_price, category_id, active) 
                 VALUES ('$sku', 'Kids Product $i', 'kids-product-$i', $price, 1, 1)");
}

for($i = 1; $i <= 100; $i++) {
    // Adults
    $sku = 'ADU-' . str_pad($i, 4, '0', STR_PAD_LEFT);
    $price = rand(1000, 4000);
    $conn->exec("INSERT IGNORE INTO products (sku, name, slug, base_price, category_id, active) 
                 VALUES ('$sku', 'Adults Product $i', 'adults-product-$i', $price, 2, 1)");
}

echo "Database Seeded successfully!\n";
