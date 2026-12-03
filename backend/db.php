<?php
/**
 * Database connection helper using PDO (PHP 7.4+ compatible).
 */
function getDb()
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $configPath = __DIR__ . '/config.php';
    if (!file_exists($configPath)) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(array(
            'error' => array(
                'code' => 'CONFIG_MISSING',
                'message' => 'Database configuration file (config.php) is missing.',
            ),
        ));
        exit;
    }

    $config = require $configPath;
    $host = isset($config['db_host']) ? $config['db_host'] : '127.0.0.1';
    $port = isset($config['db_port']) ? $config['db_port'] : '3306';
    $dbname = isset($config['db_name']) ? $config['db_name'] : 'kesca';
    $user = isset($config['db_user']) ? $config['db_user'] : 'root';
    $pass = isset($config['db_pass']) ? $config['db_pass'] : '';

    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $dbname);
    $options = array(
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    );

    $pdo = new PDO($dsn, $user, $pass, $options);
    return $pdo;
}

