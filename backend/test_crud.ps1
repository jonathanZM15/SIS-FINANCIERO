$loginBody = '{\"email\": \"juan@example.com\", \"password\": \"password123\"}'
$loginRes = curl.exe -s -X POST http://localhost:3001/auth/login -H "Content-Type: application/json" -d $loginBody
$token = ($loginRes | ConvertFrom-Json).token

Write-Host "`n--- 1. Crear Fuente de Ingreso ---"
$sourceBody = '{\"nombre\": \"Salario\", \"tipo\": \"fijo\"}'
$sourceRes = curl.exe -s -X POST http://localhost:3001/api/sources -H "Content-Type: application/json" -H "Authorization: Bearer $token" -d $sourceBody
Write-Host "Source: $sourceRes"
$sourceId = ($sourceRes | ConvertFrom-Json).id

Write-Host "`n--- 2. Crear Categoría ---"
$catBody = '{\"nombre\": \"Transporte\", \"tipo\": \"gasto\", \"color\": \"#ff0000\", \"icono\": \"🚗\"}'
$catRes = curl.exe -s -X POST http://localhost:3001/api/categories -H "Content-Type: application/json" -H "Authorization: Bearer $token" -d $catBody
Write-Host "Category: $catRes"
$catId = ($catRes | ConvertFrom-Json).id

Write-Host "`n--- 3. Crear Tipo de Transacción (con Schema) ---"
$typeBody = '{\"nombre\": \"Gasto de Vehículo\", \"schema_json\": [{\"name\": \"placa\", \"type\": \"string\", \"required\": true}, {\"name\": \"kilometraje\", \"type\": \"number\"}]}'
$typeRes = curl.exe -s -X POST http://localhost:3001/api/transaction-types -H "Content-Type: application/json" -H "Authorization: Bearer $token" -d $typeBody
Write-Host "Type: $typeRes"
$typeId = ($typeRes | ConvertFrom-Json).id

Write-Host "`n--- 4. Crear Transacción con Metadata Inválida (falta requerido) ---"
$txInvalidBody = "{\`"transaction_type_id\`": \`"$typeId\`", \`"category_id\`": \`"$catId\`", \`"monto\`": 50, \`"fecha\`": \`"2026-08-08T00:00:00.000Z\`", \`"metadata\`": {}}"
$txInvalidRes = curl.exe -s -w "\nCode: %{http_code}" -X POST http://localhost:3001/api/transactions -H "Content-Type: application/json" -H "Authorization: Bearer $token" -d $txInvalidBody
Write-Host "Tx Invalid: $txInvalidRes"

Write-Host "`n--- 5. Crear Transacción con Metadata Inválida (tipo incorrecto) ---"
$txInvalidBody2 = "{\`"transaction_type_id\`": \`"$typeId\`", \`"category_id\`": \`"$catId\`", \`"monto\`": 50, \`"fecha\`": \`"2026-08-08T00:00:00.000Z\`", \`"metadata\`": {\`"placa\`": \`"ABC-123\`", \`"kilometraje\`": \`"mucho\`"}}"
$txInvalidRes2 = curl.exe -s -w "\nCode: %{http_code}" -X POST http://localhost:3001/api/transactions -H "Content-Type: application/json" -H "Authorization: Bearer $token" -d $txInvalidBody2
Write-Host "Tx Invalid 2: $txInvalidRes2"

Write-Host "`n--- 6. Crear Transacción con Metadata Válida ---"
$txValidBody = "{\`"transaction_type_id\`": \`"$typeId\`", \`"category_id\`": \`"$catId\`", \`"income_source_id\`": \`"$sourceId\`", \`"monto\`": 50, \`"fecha\`": \`"2026-08-08T00:00:00.000Z\`", \`"metadata\`": {\`"placa\`": \`"ABC-123\`", \`"kilometraje\`": 150000}}"
$txValidRes = curl.exe -s -X POST http://localhost:3001/api/transactions -H "Content-Type: application/json" -H "Authorization: Bearer $token" -d $txValidBody
Write-Host "Tx Valid: $txValidRes"
$txId = ($txValidRes | ConvertFrom-Json).id

Write-Host "`n--- 7. Intentar Borrar Categoría en Uso ---"
$delRes = curl.exe -s -w "\nCode: %{http_code}" -X DELETE http://localhost:3001/api/categories/$catId -H "Authorization: Bearer $token"
Write-Host "Delete Category: $delRes"
