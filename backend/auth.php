<?php
/**
 * Session authentication & role-based authorization helpers (PHP 7.4+ compatible).
 */

function startSession($readOnly = false)
{
    if (session_status() === PHP_SESSION_NONE) {
        $isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
        session_set_cookie_params(array(
            'lifetime' => 60 * 60 * 24 * 7, // 7 days
            'path' => '/',
            'httponly' => true,
            'secure' => $isSecure,
            'samesite' => 'Lax',
        ));
        if ($readOnly) {
            ini_set('session.gc_probability', '0');
            session_start(array('read_and_close' => true));
        } else {
            session_start();
        }
    }
}

function jsonResponse($data, $statusCode = 200)
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function jsonError($code, $message, $statusCode = 400)
{
    jsonResponse(array(
        'error' => array(
            'code' => $code,
            'message' => $message,
        ),
    ), $statusCode);
}

function getJsonBody()
{
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return array();
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : array();
}

function getCurrentUser()
{
    startSession(true);
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    return array(
        'id' => (string) $_SESSION['user_id'],
        'email' => $_SESSION['email'],
        'role' => $_SESSION['role'],
        'name' => isset($_SESSION['name']) ? $_SESSION['name'] : '',
    );
}

/**
 * Require an authenticated user. Sends 401 if not logged in.
 */
function requireAuth()
{
    $user = getCurrentUser();
    if ($user === null) {
        jsonError('UNAUTHORIZED', 'Authentication required.', 401);
    }
    return $user;
}

/**
 * Require the authenticated user to have one of the allowed roles.
 * Sends 401 if not logged in, or 403 if role is not permitted.
 *
 * @param array|string $allowedRoles
 */
function requireRole($allowedRoles)
{
    $user = requireAuth();
    if (!is_array($allowedRoles)) {
        $allowedRoles = array($allowedRoles);
    }
    if (!in_array($user['role'], $allowedRoles, true)) {
        jsonError('FORBIDDEN', 'You do not have permission to access this resource.', 403);
    }
    return $user;
}

