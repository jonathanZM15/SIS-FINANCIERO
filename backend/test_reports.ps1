$body = @{
    email = "juan@example.com"
    password = "password123"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:3001/auth/login" -Method Post -Body $body -ContentType "application/json"
$token = $response.token

Write-Host "=== TEST: Monthly Report (With Data) ==="
$monthly = Invoke-RestMethod -Uri "http://localhost:3001/api/reports/monthly?year=2026&month=8" -Method Get -Headers @{ Authorization = "Bearer $token" }
$monthly | ConvertTo-Json -Depth 5

Write-Host "=== TEST: Monthly Report (Future Month - Empty) ==="
$monthlyEmpty = Invoke-RestMethod -Uri "http://localhost:3001/api/reports/monthly?year=2026&month=12" -Method Get -Headers @{ Authorization = "Bearer $token" }
$monthlyEmpty | ConvertTo-Json -Depth 5

Write-Host "=== TEST: Monthly Report (Past Month - Empty) ==="
$monthlyPast = Invoke-RestMethod -Uri "http://localhost:3001/api/reports/monthly?year=2024&month=1" -Method Get -Headers @{ Authorization = "Bearer $token" }
$monthlyPast | ConvertTo-Json -Depth 5

Write-Host "=== TEST: Summary Report ==="
$summary = Invoke-RestMethod -Uri "http://localhost:3001/api/reports/summary" -Method Get -Headers @{ Authorization = "Bearer $token" }
$summary | ConvertTo-Json -Depth 5
