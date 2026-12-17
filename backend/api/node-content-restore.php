<?php
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';

// Admin-only endpoint
$admin = requireRole('admin');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonError('METHOD_NOT_ALLOWED', 'Only POST is allowed.', 405);
}

$payload = getJsonBody();
$nodeId = isset($payload['node_id']) ? trim((string) $payload['node_id']) : '';
$versionId = isset($payload['version_id']) ? (int) $payload['version_id'] : 0;

if ($nodeId === '' || $versionId <= 0) {
    jsonError('VALIDATION_ERROR', 'node_id and version_id are required.', 400);
}

$createdBy = !empty($admin['name']) ? (string) $admin['name'] : (string) $admin['email'];

try {
    $pdo = getDb();

    $findStmt = $pdo->prepare(
        'SELECT id, node_id, body FROM node_contents WHERE id = :id AND node_id = :node_id LIMIT 1'
    );
    $findStmt->execute(array(
        ':id' => $versionId,
        ':node_id' => $nodeId,
    ));
    $target = $findStmt->fetch();

    if (!$target) {
        jsonError('NOT_FOUND', 'Version not found.', 404);
    }

    $restoredBody = (string) $target['body'];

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
        ':body' => $restoredBody,
        ':version' => $nextVersion,
        ':created_by' => $createdBy,
    ));

    $pdo->commit();

    $hStmt = $pdo->prepare(
        'SELECT id, node_id, body, version, created_by, created_at, is_current
         FROM node_contents
         WHERE node_id = :node_id
         ORDER BY version DESC, id DESC'
    );
    $hStmt->execute(array(':node_id' => $nodeId));

    jsonResponse(array(
        'ok' => true,
        'node_id' => $nodeId,
        'body' => $restoredBody,
        'version' => $nextVersion,
        'versions' => $hStmt->fetchAll(),
    ));
} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    jsonError('DB_ERROR', 'Failed to restore node content version.', 500);
}
