<?php
require_once __DIR__ . '/../../auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonError('METHOD_NOT_ALLOWED', 'Only GET is allowed.', 405);
}

$user = getCurrentUser();
if ($user === null) {
    jsonResponse(array(
        'authenticated' => false,
        'user' => null,
    ));
}

jsonResponse(array(
    'authenticated' => true,
    'user' => $user,
));

