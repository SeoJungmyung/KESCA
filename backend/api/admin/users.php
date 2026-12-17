<?php
require_once __DIR__ . '/../../db.php';
require_once __DIR__ . '/../../auth.php';

// Admin-only endpoint
requireRole('admin');

function getUsersCreatedColumn($pdo)
{
    $cols = $pdo->query('SHOW COLUMNS FROM users')->fetchAll(PDO::FETCH_COLUMN);
    if (in_array('created_at', $cols, true)) {
        return 'created_at';
    }
    if (in_array('createdAt', $cols, true)) {
        return 'createdAt';
    }
    return null;
}

function getEnrollmentsCreatedColumn($pdo)
{
    $cols = $pdo->query('SHOW COLUMNS FROM enrollments')->fetchAll(PDO::FETCH_COLUMN);
    if (in_array('created_at', $cols, true)) {
        return 'created_at';
    }
    if (in_array('createdAt', $cols, true)) {
        return 'createdAt';
    }
    return null;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $pdo = getDb();
        $userCreatedCol = getUsersCreatedColumn($pdo);
        $enrollCreatedCol = getEnrollmentsCreatedColumn($pdo);

        $userSelect = $userCreatedCol
            ? "SELECT id, name, email, role, `$userCreatedCol` AS created_at FROM users ORDER BY `$userCreatedCol` DESC"
            : 'SELECT id, name, email, role, NULL AS created_at FROM users';
        $users = $pdo->query($userSelect)->fetchAll();

        $enrollSelect = $enrollCreatedCol
            ? "SELECT id, user_id, course_id, status, `$enrollCreatedCol` AS created_at FROM enrollments ORDER BY `$enrollCreatedCol` DESC"
            : 'SELECT id, user_id, course_id, status, NULL AS created_at FROM enrollments';
        $enrollments = $pdo->query($enrollSelect)->fetchAll();

        $byUser = array();
        foreach ($enrollments as $e) {
            $uid = (string) $e['user_id'];
            if (!isset($byUser[$uid])) {
                $byUser[$uid] = array();
            }
            $byUser[$uid][] = $e;
        }

        foreach ($users as &$u) {
            $uid = (string) $u['id'];
            $u['enrollments'] = isset($byUser[$uid]) ? $byUser[$uid] : array();
        }
        unset($u);

        jsonResponse(array('users' => $users));
    } catch (PDOException $e) {
        jsonError('DB_ERROR', 'Failed to load users.', 500);
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = getJsonBody();
    $action = isset($body['action']) ? trim((string) $body['action']) : '';

    // Infer action if not explicitly passed
    if ($action === '') {
        if (isset($body['course_id'])) {
            $action = 'open_course';
        } else {
            $action = 'update_user';
        }
    }

    try {
        $pdo = getDb();

        if ($action === 'open_course') {
            $userId = isset($body['user_id']) ? trim((string) $body['user_id']) : '';
            $courseId = isset($body['course_id']) ? trim((string) $body['course_id']) : '';
            if ($userId === '' || $courseId === '') {
                jsonError('VALIDATION_ERROR', 'user_id and course_id are required.', 400);
            }

            $uStmt = $pdo->prepare('SELECT id FROM users WHERE id = :id LIMIT 1');
            $uStmt->execute(array(':id' => $userId));
            if (!$uStmt->fetch()) {
                jsonError('NOT_FOUND', 'User not found.', 404);
            }

            $checkStmt = $pdo->prepare(
                'SELECT id FROM enrollments WHERE user_id = :user_id AND course_id = :course_id LIMIT 1'
            );
            $checkStmt->execute(array(
                ':user_id' => $userId,
                ':course_id' => $courseId,
            ));
            $existing = $checkStmt->fetch();

            if ($existing) {
                $updStmt = $pdo->prepare('UPDATE enrollments SET status = :status WHERE id = :id');
                $updStmt->execute(array(
                    ':status' => 'enrolled',
                    ':id' => $existing['id'],
                ));
                $enrollmentId = $existing['id'];
            } else {
                $insStmt = $pdo->prepare(
                    'INSERT INTO enrollments (user_id, course_id, applicant_type, status)
                     VALUES (:user_id, :course_id, :applicant_type, :status)'
                );
                $insStmt->execute(array(
                    ':user_id' => $userId,
                    ':course_id' => $courseId,
                    ':applicant_type' => 'owner',
                    ':status' => 'enrolled',
                ));
                $enrollmentId = $pdo->lastInsertId();
            }

            jsonResponse(array(
                'ok' => true,
                'enrollment_id' => $enrollmentId,
                'user_id' => $userId,
                'course_id' => $courseId,
                'status' => 'enrolled',
            ));
        }

        if ($action === 'update_user') {
            $userId = isset($body['user_id']) ? trim((string) $body['user_id']) : '';
            $name = isset($body['name']) ? trim((string) $body['name']) : '';
            $email = isset($body['email']) ? trim((string) $body['email']) : '';
            $role = isset($body['role']) ? trim((string) $body['role']) : '';
            $allowedRoles = array('admin', 'business', 'inspector', 'educator', 'visitor');

            if ($userId === '' || $email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                jsonError('VALIDATION_ERROR', 'Valid user_id and email are required.', 400);
            }
            if (!in_array($role, $allowedRoles, true)) {
                jsonError('VALIDATION_ERROR', 'Invalid role.', 400);
            }

            $dupStmt = $pdo->prepare('SELECT id FROM users WHERE email = :email AND id <> :id LIMIT 1');
            $dupStmt->execute(array(
                ':email' => $email,
                ':id' => $userId,
            ));
            if ($dupStmt->fetch()) {
                jsonError('EMAIL_EXISTS', 'Another user already uses that email.', 409);
            }

            $updStmt = $pdo->prepare(
                'UPDATE users SET name = :name, email = :email, role = :role WHERE id = :id'
            );
            $updStmt->execute(array(
                ':name' => $name,
                ':email' => $email,
                ':role' => $role,
                ':id' => $userId,
            ));

            jsonResponse(array(
                'ok' => true,
                'user' => array(
                    'id' => $userId,
                    'name' => $name,
                    'email' => $email,
                    'role' => $role,
                ),
            ));
        }

        jsonError('VALIDATION_ERROR', 'Unknown action.', 400);
    } catch (PDOException $e) {
        jsonError('DB_ERROR', 'Failed to update user.', 500);
    }
}

jsonError('METHOD_NOT_ALLOWED', 'Method not allowed.', 405);
