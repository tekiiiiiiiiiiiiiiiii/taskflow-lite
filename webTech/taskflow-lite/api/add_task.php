<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Dozvoljen je samo POST metod.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$rawBody = file_get_contents('php://input');
$data = json_decode($rawBody ?: '', true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['error' => 'Neispravan JSON format.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$allowedCategories = ['Frontend', 'Backend', 'UI/UX'];
$allowedPriorities = ['Nizak', 'Srednji', 'Visok'];

$title = isset($data['title']) && is_string($data['title']) ? trim($data['title']) : '';
$description = isset($data['description']) && is_string($data['description']) ? trim($data['description']) : '';
$category = isset($data['category']) && is_string($data['category']) ? trim($data['category']) : '';
$priority = isset($data['priority']) && is_string($data['priority']) ? trim($data['priority']) : '';

$errors = [];

$titleLen = mb_strlen($title, 'UTF-8');
if ($titleLen < 4 || $titleLen > 150) {
    $errors['title'] = 'Naslov mora imati između 4 i 150 karaktera.';
}

$descLen = mb_strlen($description, 'UTF-8');
if ($descLen < 10 || $descLen > 500) {
    $errors['description'] = 'Opis mora imati između 10 i 500 karaktera.';
}

if (!in_array($category, $allowedCategories, true)) {
    $errors['category'] = 'Kategorija nije dozvoljena.';
}

if (!in_array($priority, $allowedPriorities, true)) {
    $errors['priority'] = 'Prioritet nije dozvoljen.';
}

if (!empty($errors)) {
    http_response_code(400);
    echo json_encode([
        'error' => 'Neispravni podaci.',
        'fields' => $errors,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$status = 'U toku';

try {
    require __DIR__ . '/db.php';
    $pdo = getDb();

    $stmt = $pdo->prepare(
        'INSERT INTO tasks (title, description, category, priority, status)
         VALUES (:title, :description, :category, :priority, :status)'
    );
    $stmt->execute([
        ':title' => $title,
        ':description' => $description,
        ':category' => $category,
        ':priority' => $priority,
        ':status' => $status,
    ]);

    $id = (int) $pdo->lastInsertId();

    http_response_code(201);
    echo json_encode([
        'id' => $id,
        'title' => $title,
        'description' => $description,
        'category' => $category,
        'priority' => $priority,
        'status' => $status,
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Greška na serveru prilikom čuvanja zadatka.'], JSON_UNESCAPED_UNICODE);
}
