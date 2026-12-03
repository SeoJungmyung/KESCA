<?php
require_once __DIR__ . '/../../db.php';
require_once __DIR__ . '/../../auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonError('METHOD_NOT_ALLOWED', 'Only POST is allowed.', 405);
}

$body = getJsonBody();
$email = isset($body['email']) ? trim($body['email']) : '';
$password = isset($body['password']) ? $body['password'] : '';

if ($email === '' || $password === '') {
    jsonError('VALIDATION_ERROR', 'Email and password are required.', 400);
}

try {
    $pdo = getDb();
    $stmt = $pdo->prepare('SELECT id, email, password_hash, role, name FROM users WHERE email = :email LIMIT 1');
    $stmt->execute(array(':email' => $email));
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        jsonError('INVALID_CREDENTIALS', 'Invalid email or password.', 401);
    }

    startSession();
    session_regenerate_id(true);
    $_SESSION['user_id'] = (string) $user['id'];
    $_SESSION['email'] = $user['email'];
    $_SESSION['role'] = $user['role'];
    $_SESSION['name'] = $user['name'];

    jsonResponse(array(
        'user' => array(
            'id' => (string) $user['id'],
            'email' => $user['email'],
            'role' => $user['role'],
            'name' => $user['name'],
        ),
    ));
} catch (PDOException $e) {
    jsonError('DB_ERROR', 'Database error during login.', 500);
}

