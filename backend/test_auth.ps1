$body1 = '{\"nombre\": \"Juan Perez\", \"email\": \"juan@example.com\", \"password\": \"password123\"}'
$res1 = curl.exe -s -X POST http://localhost:3001/auth/register -H "Content-Type: application/json" -d $body1
Write-Host "Step 1 (Register): $res1"

$body2 = '{\"email\": \"juan@example.com\", \"password\": \"password123\"}'
$res2 = curl.exe -s -X POST http://localhost:3001/auth/login -H "Content-Type: application/json" -d $body2
Write-Host "Step 2 (Login): $res2"

$token = ($res2 | ConvertFrom-Json).token

$res3 = curl.exe -s -X GET http://localhost:3001/auth/me -H "Authorization: Bearer $token"
Write-Host "Step 3 (Me): $res3"

$res4 = curl.exe -s -w "\nCode: %{http_code}" -X GET http://localhost:3001/auth/me
Write-Host "Step 4 (No Token): $res4"

$body5 = '{\"email\": \"juan@example.com\", \"password\": \"contraseña_mala\"}'
$res5 = curl.exe -s -w "\nCode: %{http_code}" -X POST http://localhost:3001/auth/login -H "Content-Type: application/json" -d $body5
Write-Host "Step 5 (Bad Pass): $res5"

$res6 = curl.exe -s -w "\nCode: %{http_code}" -X POST http://localhost:3001/auth/register -H "Content-Type: application/json" -d $body1
Write-Host "Duplicate test (Register twice): $res6"
