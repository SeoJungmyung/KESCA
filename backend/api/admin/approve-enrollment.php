<?php
require_once __DIR__ . '/../../db.php';
require_once __DIR__ . '/../../auth.php';

// Admin-only endpoint: approve pending enrollment -> enrolled, and if visitor -> educator
requireRole('admin');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonError('METHOD_NOT_ALLOWED', 'Only POST is allowed.', 405);
}

$payload = getJsonBody();
$enrollmentId = isset($payload['enrollment_id']) ? trim((string) $payload['enrollment_id']) : '';

if ($enrollmentId === '') {
    jsonError('VALIDATION_ERROR', 'enrollment_id is required.', 400);
}

try {
    $pdo = getDb();
    $pdo->beginTransaction();

    $stmt = $pdo->prepare('SELECT id, user_id, course_id, status FROM enrollments WHERE id = :id LIMIT 1');
    $stmt->execute(array(':id' => $enrollmentId));
    $enrollment = $stmt->fetch();

    if (!$enrollment) {
        $pdo->rollBack();
        jsonError('NOT_FOUND', 'Enrollment not found.', 404);
    }

    $updEnroll = $pdo->prepare('UPDATE enrollments SET status = :status WHERE id = :id');
    $updEnroll->execute(array(
        ':status' => 'enrolled',
        ':id' => $enrollmentId,
    ));

    $uStmt = $pdo->prepare('SELECT id, role FROM users WHERE id = :id LIMIT 1');
    $uStmt->execute(array(':id' => $enrollment['user_id']));
    $user = $uStmt->fetch();

    $newRole = $user ? $user['role'] : null;
    if ($user && $user['role'] === 'visitor') {
        $newRole = 'educator';
        $updUser = $pdo->prepare('UPDATE users SET role = :role WHERE id = :id');
        $updUser->execute(array(
            ':role' => 'educator',
            ':id' => $user['id'],
        ));
    }

    $pdo->commit();

    jsonResponse(array(
        'ok' => true,
        'enrollment_id' => $enrollmentId,
        'status' => 'enrolled',
        'user_role' => $newRole,
    ));
} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    jsonError('DB_ERROR', 'Failed to approve enrollment.', 500);
}
