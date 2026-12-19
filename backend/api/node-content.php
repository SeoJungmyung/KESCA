<?php
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';

function ensureNodeContentsTable($pdo)
{
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS node_contents (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            node_id VARCHAR(64) NOT NULL,
            body LONGTEXT NOT NULL,
            version INT NOT NULL DEFAULT 1,
            created_by VARCHAR(255) NOT NULL DEFAULT \'\',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            is_current TINYINT(1) NOT NULL DEFAULT 1,
            PRIMARY KEY (id),
            KEY idx_node_contents_node (node_id, is_current, version)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
}

// GET: current body (enrolled users + admin only)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $user = requireAuth();
    $nodeId = isset($_GET['node_id']) ? trim((string) $_GET['node_id']) : '';
    if ($nodeId === '') {
        jsonError('VALIDATION_ERROR', 'node_id is required.', 400);
    }

    try {
        $pdo = getDb();
        // ensureNodeContentsTable($pdo);

        $nStmt = $pdo->prepare('SELECT id, course_id, title FROM course_nodes WHERE id = :id LIMIT 1');
        $nStmt->execute(array(':id' => $nodeId));
        $node = $nStmt->fetch();

        if (!$node) {
            jsonError('NOT_FOUND', 'Course node not found.', 404);
        }

        if ($user['role'] !== 'admin') {
            $eStmt = $pdo->prepare(
                'SELECT status FROM enrollments WHERE user_id = :user_id AND course_id = :course_id ORDER BY created_at DESC LIMIT 1'
            );
            $eStmt->execute(array(
                ':user_id' => $user['id'],
                ':course_id' => $node['course_id'],
            ));
            $enrollment = $eStmt->fetch();

            if ($enrollment && $enrollment['status'] === 'pending') {
                jsonError('ENROLLMENT_PENDING', 'Your enrollment is pending admin approval.', 403);
            }

            $allowedRoles = array('educator', 'business', 'inspector');
            if (!in_array($user['role'], $allowedRoles, true) || !$enrollment || $enrollment['status'] !== 'enrolled') {
                jsonError('FORBIDDEN', 'Approved enrollment is required to view this content.', 403);
            }
        }

        $cStmt = $pdo->prepare(
            'SELECT id, node_id, body, version, created_by, created_at
             FROM node_contents
             WHERE node_id = :node_id AND is_current = 1
             ORDER BY version DESC, id DESC
             LIMIT 1'
        );
        $cStmt->execute(array(':node_id' => $nodeId));
        $current = $cStmt->fetch();

        jsonResponse(array(
            'node_id' => $nodeId,
            'title' => $node['title'],
            'body' => $current ? (string) $current['body'] : '',
            'version' => $current ? (int) $current['version'] : 0,
        ));
    } catch (PDOException $e) {
        jsonError('DB_ERROR', 'Failed to load node content.', 500);
    }
}

// POST: admin only; save new version and set is_current = 1
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $admin = requireRole('admin');
    $payload = getJsonBody();
    $nodeId = isset($payload['node_id']) ? trim((string) $payload['node_id']) : '';
    $body = isset($payload['body']) ? (string) $payload['body'] : '';

    if ($nodeId === '') {
        jsonError('VALIDATION_ERROR', 'node_id is required.', 400);
    }

    $createdBy = !empty($admin['name']) ? (string) $admin['name'] : (string) $admin['email'];

    try {
        $pdo = getDb();
        // ensureNodeContentsTable($pdo);
        $pdo->beginTransaction();

        $maxStmt = $pdo->prepare('SELECT COALESCE(MAX(version), 0) FROM node_contents WHERE node_id = :node_id');
        $maxStmt->execute(array(':node_id' => $nodeId));
        $nextVersion = ((int) $maxStmt->fetchColumn()) + 1;

        $resetStmt = $pdo->prepare('UPDATE node_contents SET is_current = 0 WHERE node_id = :node_id');
        $resetStmt->execute(array(':node_id' => $nodeId));

        $insStmt = $pdo->prepare(
            'INSERT INTO node_contents (node_id, body, version, created_by, is_current)
             VALUES (:node_id, :body, :version, :created_by, 1)'
        );
        $insStmt->execute(array(
            ':node_id' => $nodeId,
            ':body' => $body,
            ':version' => $nextVersion,
            ':created_by' => $createdBy,
        ));

        $pdo->commit();

        jsonResponse(array(
            'ok' => true,
            'node_id' => $nodeId,
            'body' => $body,
            'version' => $nextVersion,
        ), 201);
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        jsonError('DB_ERROR', 'Failed to save node content.', 500);
    }
}

jsonError('METHOD_NOT_ALLOWED', 'Method not allowed.', 405);
