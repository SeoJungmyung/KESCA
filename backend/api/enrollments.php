<?php
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';

// Only business, inspector, or admin roles can enroll; visitors are read-only (403)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $user = requireRole(array('business', 'inspector', 'admin'));
    $body = getJsonBody();
    $courseId = isset($body['course_id']) ? trim($body['course_id']) : '';
    $applicantType = isset($body['applicant_type']) && $body['applicant_type'] === 'employee' ? 'employee' : 'owner';
    $notes = isset($body['notes']) ? trim($body['notes']) : null;

    if ($courseId === '') {
        jsonError('VALIDATION_ERROR', 'course_id is required.', 400);
    }

    try {
        $pdo = getDb();
        $stmt = $pdo->prepare(
            'INSERT INTO enrollments (user_id, course_id, applicant_type, status, notes)
             VALUES (:user_id, :course_id, :applicant_type, :status, :notes)'
        );
        $stmt->execute(array(
            ':user_id' => $user['id'],
            ':course_id' => $courseId,
            ':applicant_type' => $applicantType,
            ':status' => 'enrolled',
            ':notes' => $notes,
        ));
        jsonResponse(array(
            'ok' => true,
            'enrollment_id' => (int) $pdo->lastInsertId(),
        ), 201);
    } catch (PDOException $e) {
        jsonError('DB_ERROR', 'Failed to record enrollment.', 500);
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $user = requireRole(array('business', 'inspector', 'admin'));
    try {
        $pdo = getDb();
        if ($user['role'] === 'admin') {
            $stmt = $pdo->query('SELECT e.*, u.email, u.name FROM enrollments e JOIN users u ON u.id = e.user_id ORDER BY e.created_at DESC');
            $rows = $stmt->fetchAll();
        } else {
            $stmt = $pdo->prepare('SELECT * FROM enrollments WHERE user_id = :user_id ORDER BY created_at DESC');
            $stmt->execute(array(':user_id' => $user['id']));
            $rows = $stmt->fetchAll();
        }
        jsonResponse(array('enrollments' => $rows));
    } catch (PDOException $e) {
        jsonError('DB_ERROR', 'Failed to load enrollments.', 500);
    }
}

jsonError('METHOD_NOT_ALLOWED', 'Method not allowed.', 405);

