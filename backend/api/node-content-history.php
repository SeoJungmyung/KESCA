<?php
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';

// Admin-only endpoint
requireRole('admin');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonError('METHOD_NOT_ALLOWED', 'Only GET is allowed.', 405);
}

$nodeId = isset($_GET['node_id']) ? trim((string) $_GET['node_id']) : '';
if ($nodeId === '') {
    jsonError('VALIDATION_ERROR', 'node_id is required.', 400);
}

try {
    $pdo = getDb();
    $stmt = $pdo->prepare(
        'SELECT id, node_id, body, version, created_by, created_at, is_current
         FROM node_contents
         WHERE node_id = :node_id
         ORDER BY version DESC, id DESC'
    );
    $stmt->execute(array(':node_id' => $nodeId));

    jsonResponse(array(
        'node_id' => $nodeId,
        'versions' => $stmt->fetchAll(),
    ));
} catch (PDOException $e) {
    jsonError('DB_ERROR', 'Failed to load node content history.', 500);
}
