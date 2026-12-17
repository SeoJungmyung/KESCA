<?php
require_once __DIR__ . '/../../db.php';
require_once __DIR__ . '/../../auth.php';

// Admin-only endpoint: returns 401 if not logged in, 403 if not admin
$admin = requireRole('admin');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonError('METHOD_NOT_ALLOWED', 'Only GET is allowed.', 405);
}

try {
    $pdo = getDb();
    $userCount = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    $enrollmentCount = (int) $pdo->query('SELECT COUNT(*) FROM enrollments')->fetchColumn();
    $users = $pdo->query('SELECT id, email, role, name FROM users LIMIT 50')->fetchAll();
    $enrollments = $pdo->query(
        'SELECT e.id, e.user_id, e.course_id, e.status, e.created_at,
                u.email, u.name, u.role AS user_role
         FROM enrollments e
         JOIN users u ON u.id = e.user_id
         ORDER BY e.created_at DESC
         LIMIT 100'
    )->fetchAll();

    jsonResponse(array(
        'admin' => $admin,
        'stats' => array(
            'users' => $userCount,
            'enrollments' => $enrollmentCount,
        ),
        'users' => $users,
        'enrollments' => $enrollments,
    ));
} catch (PDOException $e) {
    jsonError('DB_ERROR', 'Database error loading admin dashboard.', 500);
}
