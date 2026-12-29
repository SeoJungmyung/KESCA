<?php
require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth.php';

define('GALLERY_MAX_FILE_SIZE', 10 * 1024 * 1024); // 10MB
define('GALLERY_UPLOAD_DIR', __DIR__ . '/../uploads/gallery');
define('GALLERY_UPLOAD_REL_PREFIX', 'uploads/gallery/');

function ensureGalleryTable($pdo)
{
    $userColType = 'INT UNSIGNED';
    try {
        $colStmt = $pdo->query("SHOW COLUMNS FROM users LIKE 'id'");
        $col = $colStmt->fetch();
        if ($col && !empty($col['Type']) && stripos($col['Type'], 'char') !== false) {
            $userColType = $col['Type'];
        }
    } catch (PDOException $e) {
        // Fallback to INT UNSIGNED if users table check fails
    }

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS gallery_images (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id $userColType NOT NULL,
            title VARCHAR(255) NOT NULL,
            description TEXT NULL,
            image_path VARCHAR(500) NOT NULL,
            image_type ENUM('general', 'before', 'after') NOT NULL DEFAULT 'general',
            pair_id VARCHAR(64) NULL,
            status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
            is_visible TINYINT(1) NOT NULL DEFAULT 1,
            sort_order INT NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_gallery_status_visible (status, is_visible, sort_order, id),
            KEY idx_gallery_user (user_id),
            KEY idx_gallery_pair (pair_id),
            CONSTRAINT fk_gallery_images_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function formatGalleryRow($row)
{
    return array(
        'id' => (int) $row['id'],
        'user_id' => (string) $row['user_id'],
        'user_name' => isset($row['user_name']) ? (string) $row['user_name'] : '',
        'title' => (string) $row['title'],
        'description' => isset($row['description']) ? $row['description'] : null,
        'image_path' => (string) $row['image_path'],
        'image_type' => (string) $row['image_type'],
        'pair_id' => isset($row['pair_id']) ? $row['pair_id'] : null,
        'status' => (string) $row['status'],
        'is_visible' => (int) $row['is_visible'],
        'sort_order' => (int) $row['sort_order'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
    );
}

function deleteGalleryFile($imagePath)
{
    if (!$imagePath || strpos($imagePath, GALLERY_UPLOAD_REL_PREFIX) !== 0) {
        return;
    }
    $filename = basename($imagePath);
    $fullPath = GALLERY_UPLOAD_DIR . DIRECTORY_SEPARATOR . $filename;
    if (is_file($fullPath)) {
        @unlink($fullPath);
    }
}

$method = $_SERVER['REQUEST_METHOD'];

// GET: public approved+visible images, or ?mine=1 for logged-in user's uploads
if ($method === 'GET') {
    try {
        $pdo = getDb();
        ensureGalleryTable($pdo);

        if (isset($_GET['mine']) && $_GET['mine'] === '1') {
            $user = requireAuth();
            $stmt = $pdo->prepare(
                'SELECT g.*, u.name AS user_name
                 FROM gallery_images g
                 LEFT JOIN users u ON u.id = g.user_id
                 WHERE g.user_id = :user_id
                 ORDER BY g.created_at DESC, g.id DESC'
            );
            $stmt->execute(array(':user_id' => $user['id']));
            $rows = $stmt->fetchAll();

            $items = array();
            foreach ($rows as $row) {
                $items[] = formatGalleryRow($row);
            }
            jsonResponse(array('images' => $items));
        }

        if (isset($_GET['all']) && $_GET['all'] === '1') {
            requireRole('admin');
            $stmt = $pdo->query(
                'SELECT g.*, u.name AS user_name
                 FROM gallery_images g
                 LEFT JOIN users u ON u.id = g.user_id
                 ORDER BY g.sort_order ASC, g.id DESC'
            );
            $rows = $stmt->fetchAll();

            $items = array();
            foreach ($rows as $row) {
                $items[] = formatGalleryRow($row);
            }
            jsonResponse(array('images' => $items));
        }

        $stmt = $pdo->query(
            "SELECT g.*, u.name AS user_name
             FROM gallery_images g
             LEFT JOIN users u ON u.id = g.user_id
             WHERE g.status = 'approved' AND g.is_visible = 1
             ORDER BY g.sort_order ASC, g.id ASC"
        );
        $rows = $stmt->fetchAll();

        $items = array();
        foreach ($rows as $row) {
            $items[] = formatGalleryRow($row);
        }
        jsonResponse(array('images' => $items));
    } catch (PDOException $e) {
        jsonError('DB_ERROR', 'Failed to load gallery images.', 500);
    }
}

// POST: logged-in educator/business/inspector/admin can upload
if ($method === 'POST') {
    $user = requireRole(array('educator', 'business', 'inspector', 'admin'));

    $file = null;
    if (isset($_FILES['image'])) {
        $file = $_FILES['image'];
    } elseif (isset($_FILES['file'])) {
        $file = $_FILES['file'];
    }

    if (!$file || !isset($file['error']) || $file['error'] !== UPLOAD_ERR_OK) {
        jsonError('VALIDATION_ERROR', 'A valid image file is required.', 400);
    }

    if ($file['size'] > GALLERY_MAX_FILE_SIZE) {
        jsonError('FILE_TOO_LARGE', 'Image size must not exceed 10MB.', 400);
    }

    $allowedMimeToExt = array(
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    );
    $allowedExts = array('jpg', 'jpeg', 'png', 'webp');

    $origExt = strtolower(pathinfo(isset($file['name']) ? $file['name'] : '', PATHINFO_EXTENSION));
    if (!in_array($origExt, $allowedExts, true)) {
        jsonError('INVALID_FILE_TYPE', 'Only jpg, png, and webp images are allowed.', 400);
    }

    $mimeType = '';
    if (function_exists('finfo_open')) {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        if ($finfo) {
            $mimeType = (string) finfo_file($finfo, $file['tmp_name']);
            finfo_close($finfo);
        }
    } elseif (function_exists('getimagesize')) {
        $imgInfo = @getimagesize($file['tmp_name']);
        if ($imgInfo && isset($imgInfo['mime'])) {
            $mimeType = $imgInfo['mime'];
        }
    }

    if (!isset($allowedMimeToExt[$mimeType])) {
        jsonError('INVALID_FILE_TYPE', 'Only jpg, png, and webp images are allowed.', 400);
    }

    $title = isset($_POST['title']) ? trim((string) $_POST['title']) : '';
    if ($title === '') {
        jsonError('VALIDATION_ERROR', 'title is required.', 400);
    }

    $description = isset($_POST['description']) ? trim((string) $_POST['description']) : null;
    if ($description === '') {
        $description = null;
    }

    $imageType = isset($_POST['image_type']) ? trim((string) $_POST['image_type']) : 'general';
    $allowedTypes = array('general', 'before', 'after');
    if (!in_array($imageType, $allowedTypes, true)) {
        jsonError('VALIDATION_ERROR', 'Invalid image_type. Allowed: general, before, after.', 400);
    }

    $pairId = isset($_POST['pair_id']) ? trim((string) $_POST['pair_id']) : null;
    if ($pairId === '') {
        $pairId = null;
    }

    if (!is_dir(GALLERY_UPLOAD_DIR)) {
        if (!mkdir(GALLERY_UPLOAD_DIR, 0755, true) && !is_dir(GALLERY_UPLOAD_DIR)) {
            jsonError('UPLOAD_ERROR', 'Failed to create gallery upload directory.', 500);
        }
    }

    $ext = $allowedMimeToExt[$mimeType];
    $newFilename = uniqid('gallery_', true) . '.' . $ext;
    $destPath = GALLERY_UPLOAD_DIR . DIRECTORY_SEPARATOR . $newFilename;
    $relPath = GALLERY_UPLOAD_REL_PREFIX . $newFilename;

    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        jsonError('UPLOAD_ERROR', 'Failed to save uploaded image.', 500);
    }

    $status = ($user['role'] === 'admin') ? 'approved' : 'pending';

    try {
        $pdo = getDb();
        ensureGalleryTable($pdo);

        $stmt = $pdo->prepare(
            'INSERT INTO gallery_images (user_id, title, description, image_path, image_type, pair_id, status, is_visible, sort_order)
             VALUES (:user_id, :title, :description, :image_path, :image_type, :pair_id, :status, 1, 0)'
        );
        $stmt->execute(array(
            ':user_id' => $user['id'],
            ':title' => $title,
            ':description' => $description,
            ':image_path' => $relPath,
            ':image_type' => $imageType,
            ':pair_id' => $pairId,
            ':status' => $status,
        ));

        $newId = (int) $pdo->lastInsertId();
        $fetchStmt = $pdo->prepare(
            'SELECT g.*, u.name AS user_name
             FROM gallery_images g
             LEFT JOIN users u ON u.id = g.user_id
             WHERE g.id = :id LIMIT 1'
        );
        $fetchStmt->execute(array(':id' => $newId));
        $created = $fetchStmt->fetch();

        jsonResponse(array(
            'ok' => true,
            'image' => formatGalleryRow($created),
        ), 201);
    } catch (PDOException $e) {
        deleteGalleryFile($relPath);
        jsonError('DB_ERROR', 'Failed to save gallery image record.', 500);
    }
}

// PUT: admin only — update status, title, description, image_type, pair_id, sort_order, is_visible
if ($method === 'PUT') {
    requireRole('admin');
    $body = getJsonBody();
    $id = isset($body['id']) ? (int) $body['id'] : 0;

    if ($id <= 0) {
        jsonError('VALIDATION_ERROR', 'Valid image id is required.', 400);
    }

    try {
        $pdo = getDb();
        ensureGalleryTable($pdo);

        $findStmt = $pdo->prepare('SELECT * FROM gallery_images WHERE id = :id LIMIT 1');
        $findStmt->execute(array(':id' => $id));
        $existing = $findStmt->fetch();

        if (!$existing) {
            jsonError('NOT_FOUND', 'Gallery image not found.', 404);
        }

        $fields = array();
        $params = array(':id' => $id);

        if (array_key_exists('status', $body)) {
            $status = trim((string) $body['status']);
            if (!in_array($status, array('pending', 'approved', 'rejected'), true)) {
                jsonError('VALIDATION_ERROR', 'Invalid status.', 400);
            }
            $fields[] = 'status = :status';
            $params[':status'] = $status;
        }

        if (array_key_exists('title', $body)) {
            $title = trim((string) $body['title']);
            if ($title === '') {
                jsonError('VALIDATION_ERROR', 'title cannot be empty.', 400);
            }
            $fields[] = 'title = :title';
            $params[':title'] = $title;
        }

        if (array_key_exists('description', $body)) {
            $desc = $body['description'] !== null ? trim((string) $body['description']) : null;
            $fields[] = 'description = :description';
            $params[':description'] = ($desc === '') ? null : $desc;
        }

        if (array_key_exists('image_type', $body)) {
            $imageType = trim((string) $body['image_type']);
            if (!in_array($imageType, array('general', 'before', 'after'), true)) {
                jsonError('VALIDATION_ERROR', 'Invalid image_type.', 400);
            }
            $fields[] = 'image_type = :image_type';
            $params[':image_type'] = $imageType;
        }

        if (array_key_exists('pair_id', $body)) {
            $pairId = $body['pair_id'] !== null ? trim((string) $body['pair_id']) : null;
            $fields[] = 'pair_id = :pair_id';
            $params[':pair_id'] = ($pairId === '') ? null : $pairId;
        }

        if (array_key_exists('sort_order', $body)) {
            $fields[] = 'sort_order = :sort_order';
            $params[':sort_order'] = (int) $body['sort_order'];
        }

        if (array_key_exists('is_visible', $body)) {
            $fields[] = 'is_visible = :is_visible';
            $params[':is_visible'] = !empty($body['is_visible']) ? 1 : 0;
        }

        if (empty($fields)) {
            jsonError('VALIDATION_ERROR', 'No fields provided to update.', 400);
        }

        $sql = 'UPDATE gallery_images SET ' . implode(', ', $fields) . ' WHERE id = :id';
        $updStmt = $pdo->prepare($sql);
        $updStmt->execute($params);

        $fetchStmt = $pdo->prepare(
            'SELECT g.*, u.name AS user_name
             FROM gallery_images g
             LEFT JOIN users u ON u.id = g.user_id
             WHERE g.id = :id LIMIT 1'
        );
        $fetchStmt->execute(array(':id' => $id));
        $updated = $fetchStmt->fetch();

        jsonResponse(array(
            'ok' => true,
            'image' => formatGalleryRow($updated),
        ));
    } catch (PDOException $e) {
        jsonError('DB_ERROR', 'Failed to update gallery image.', 500);
    }
}

// DELETE: admin or owner — deletes DB row and file
if ($method === 'DELETE') {
    $user = requireAuth();
    $body = getJsonBody();
    $id = isset($_GET['id']) ? (int) $_GET['id'] : (isset($body['id']) ? (int) $body['id'] : 0);

    if ($id <= 0) {
        jsonError('VALIDATION_ERROR', 'Valid image id is required.', 400);
    }

    try {
        $pdo = getDb();
        ensureGalleryTable($pdo);

        $findStmt = $pdo->prepare('SELECT * FROM gallery_images WHERE id = :id LIMIT 1');
        $findStmt->execute(array(':id' => $id));
        $existing = $findStmt->fetch();

        if (!$existing) {
            jsonError('NOT_FOUND', 'Gallery image not found.', 404);
        }

        if ($user['role'] !== 'admin' && (string) $existing['user_id'] !== (string) $user['id']) {
            jsonError('FORBIDDEN', 'You do not have permission to delete this image.', 403);
        }

        $delStmt = $pdo->prepare('DELETE FROM gallery_images WHERE id = :id');
        $delStmt->execute(array(':id' => $id));

        deleteGalleryFile($existing['image_path']);

        jsonResponse(array(
            'ok' => true,
            'id' => $id,
        ));
    } catch (PDOException $e) {
        jsonError('DB_ERROR', 'Failed to delete gallery image.', 500);
    }
}

jsonError('METHOD_NOT_ALLOWED', 'Method not allowed.', 405);
