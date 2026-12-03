<?php
require_once __DIR__ . '/../../db.php';
require_once __DIR__ . '/../../auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonError('METHOD_NOT_ALLOWED', 'Only POST is allowed.', 405);
}

$body = getJsonBody();
$name = isset($body['name']) ? trim($body['name']) : '';
$email = isset($body['email']) ? trim($body['email']) : '';
$password = isset($body['password']) ? $body['password'] : '';

if ($name === '' || $email === '' || strlen($password) < 8) {
    jsonError('VALIDATION_ERROR', 'Name, valid email, and password (min 8 characters) are required.', 400);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonError('VALIDATION_ERROR', 'Please provide a valid email address.', 400);
}

function generateUuidV4()
{
    $data = random_bytes(16);
    $data[6] = chr(ord($data[6]) & 0x0f | 0x40);
    $data[8] = chr(ord($data[8]) & 0x3f | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

try {
    $pdo = getDb();
    $check = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
    $check->execute(array(':email' => $email));
    if ($check->fetch()) {
        jsonError('EMAIL_EXISTS', 'An account with this email already exists.', 409);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $uuid = generateUuidV4();
    $now = date('Y-m-d H:i:s');

    // Support existing Sequelize char(36) users table (id, name, email, password_hash, role, createdAt, updatedAt)
    $stmt = $pdo->prepare(
        'INSERT INTO users (id, email, password_hash, role, name, createdAt, updatedAt)
         VALUES (:id, :email, :hash, :role, :name, :createdAt, :updatedAt)'
    );
    $stmt->execute(array(
        ':id' => $uuid,
        ':email' => $email,
        ':hash' => $hash,
        ':role' => 'visitor',
        ':name' => $name,
        ':createdAt' => $now,
        ':updatedAt' => $now,
    ));

    jsonResponse(array(
        'user' => array(
            'id' => $uuid,
            'email' => $email,
            'role' => 'visitor',
            'name' => $name,
        ),
    ), 201);
} catch (PDOException $e) {
    jsonError('DB_ERROR', 'Database error during registration.', 500);
}
