<?php
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';

function ensureCourseTables($pdo)
{
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS course_nodes (
            id VARCHAR(64) NOT NULL,
            course_id VARCHAR(64) NOT NULL,
            parent_id VARCHAR(64) NULL,
            title VARCHAR(255) NOT NULL,
            node_type ENUM(\'section\', \'content\', \'quiz\') NOT NULL DEFAULT \'section\',
            sort_order INT NOT NULL DEFAULT 0,
            PRIMARY KEY (id),
            KEY idx_course_nodes_course (course_id, sort_order),
            KEY idx_course_nodes_parent (parent_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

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

function buildTree(array $rows)
{
    $byId = array();
    foreach ($rows as $row) {
        $byId[$row['id']] = array(
            'id' => $row['id'],
            'course_id' => $row['course_id'],
            'parent_id' => $row['parent_id'],
            'title' => $row['title'],
            'node_type' => $row['node_type'],
            'sort_order' => (int) $row['sort_order'],
            'has_content' => !empty($row['has_content']),
            'children' => array(),
        );
    }

    $roots = array();
    foreach ($byId as $id => &$node) {
        $parentId = $node['parent_id'];
        if ($parentId !== null && $parentId !== '' && isset($byId[$parentId])) {
            $byId[$parentId]['children'][] = &$node;
        } else {
            $roots[] = &$node;
        }
    }
    unset($node);

    return $roots;
}

function flattenTree(array $nodes, $courseId, $parentId = null, &$out = array())
{
    $allowedTypes = array('section', 'content', 'quiz');
    foreach (array_values($nodes) as $index => $node) {
        $id = isset($node['id']) && trim((string) $node['id']) !== ''
            ? trim((string) $node['id'])
            : uniqid('node_', true);
        $title = isset($node['title']) ? trim((string) $node['title']) : 'Untitled';
        if ($title === '') {
            $title = 'Untitled';
        }
        $nodeType = isset($node['node_type']) && in_array($node['node_type'], $allowedTypes, true)
            ? $node['node_type']
            : 'section';

        $out[] = array(
            'id' => $id,
            'course_id' => $courseId,
            'parent_id' => $parentId,
            'title' => $title,
            'node_type' => $nodeType,
            'sort_order' => $index,
        );

        if (!empty($node['children']) && is_array($node['children'])) {
            flattenTree($node['children'], $courseId, $id, $out);
        }
    }
    return $out;
}

function loadCourseTree($pdo, $courseId)
{
    $stmt = $pdo->prepare(
        'SELECT n.id, n.course_id, n.parent_id, n.title, n.node_type, n.sort_order,
                EXISTS(
                    SELECT 1 FROM node_contents c
                    WHERE c.node_id = n.id AND c.is_current = 1 AND TRIM(c.body) <> \'\'
                ) AS has_content
         FROM course_nodes n
         WHERE n.course_id = :course_id
         ORDER BY n.sort_order ASC, n.id ASC'
    );
    $stmt->execute(array(':course_id' => $courseId));
    return buildTree($stmt->fetchAll());
}

// GET: any logged-in user; structure only (no body)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    requireAuth();
    $courseId = isset($_GET['course_id']) ? trim((string) $_GET['course_id']) : '';
    if ($courseId === '') {
        jsonError('VALIDATION_ERROR', 'course_id is required.', 400);
    }

    try {
        $pdo = getDb();
        // ensureCourseTables($pdo);
        jsonResponse(array(
            'course_id' => $courseId,
            'nodes' => loadCourseTree($pdo, $courseId),
        ));
    } catch (PDOException $e) {
        jsonError('DB_ERROR', 'Failed to load course structure.', 500);
    }
}

// POST: admin only; insert/update/delete by id, keeping node_contents rows orphaned on delete
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    requireRole('admin');
    $body = getJsonBody();
    $courseId = isset($body['course_id']) ? trim((string) $body['course_id']) : '';
    $nodes = isset($body['nodes']) && is_array($body['nodes']) ? $body['nodes'] : null;

    if ($courseId === '' || $nodes === null) {
        jsonError('VALIDATION_ERROR', 'course_id and nodes array are required.', 400);
    }

    try {
        $pdo = getDb();
        // ensureCourseTables($pdo);
        $pdo->beginTransaction();

        $flat = flattenTree($nodes, $courseId);
        $keptIds = array();
        foreach ($flat as $item) {
            $keptIds[] = $item['id'];
        }

        // Delete removed nodes from course_nodes only; node_contents rows stay orphaned
        if (empty($keptIds)) {
            $delStmt = $pdo->prepare('DELETE FROM course_nodes WHERE course_id = :course_id');
            $delStmt->execute(array(':course_id' => $courseId));
        } else {
            $placeholders = implode(',', array_fill(0, count($keptIds), '?'));
            $delSql = "DELETE FROM course_nodes WHERE course_id = ? AND id NOT IN ($placeholders)";
            $delStmt = $pdo->prepare($delSql);
            $delStmt->execute(array_merge(array($courseId), $keptIds));
        }

        $upsertStmt = $pdo->prepare(
            'INSERT INTO course_nodes (id, course_id, parent_id, title, node_type, sort_order)
             VALUES (:id, :course_id, :parent_id, :title, :node_type, :sort_order)
             ON DUPLICATE KEY UPDATE
               parent_id = VALUES(parent_id),
               title = VALUES(title),
               node_type = VALUES(node_type),
               sort_order = VALUES(sort_order)'
        );

        foreach ($flat as $item) {
            $upsertStmt->execute(array(
                ':id' => $item['id'],
                ':course_id' => $item['course_id'],
                ':parent_id' => $item['parent_id'],
                ':title' => $item['title'],
                ':node_type' => $item['node_type'],
                ':sort_order' => $item['sort_order'],
            ));
        }

        $pdo->commit();

        jsonResponse(array(
            'ok' => true,
            'course_id' => $courseId,
            'nodes' => loadCourseTree($pdo, $courseId),
        ));
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        jsonError('DB_ERROR', 'Failed to save course structure.', 500);
    }
}

jsonError('METHOD_NOT_ALLOWED', 'Method not allowed.', 405);
