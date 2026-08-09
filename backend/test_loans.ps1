$baseUrl = "http://localhost:3001"
$loginData = @{ email = "jonathan@example.com"; password = "password123" }
$response = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post -Body ($loginData | ConvertTo-Json) -ContentType "application/json"
$token = $response.token
$headers = @{ Authorization = "Bearer $token" }

Write-Host "Creating Loan (Dado)..."
$loan1 = @{
  persona = "Alice"
  monto = 1000
  direccion = "dado"
  fecha_prestamo = "2026-08-01T00:00:00.000Z"
}
$created1 = Invoke-RestMethod -Uri "$baseUrl/api/loans" -Method Post -Body ($loan1 | ConvertTo-Json) -ContentType "application/json" -Headers $headers
$created1 | ConvertTo-Json | Write-Host

Write-Host "Creating Loan (Recibido)..."
$loan2 = @{
  persona = "Banco"
  monto = 5000
  direccion = "recibido"
  fecha_prestamo = "2026-08-01T00:00:00.000Z"
}
$created2 = Invoke-RestMethod -Uri "$baseUrl/api/loans" -Method Post -Body ($loan2 | ConvertTo-Json) -ContentType "application/json" -Headers $headers
$created2 | ConvertTo-Json | Write-Host

Write-Host "Fetching Reports Summary..."
$reports = Invoke-RestMethod -Uri "$baseUrl/api/reports/summary" -Headers $headers
$reports.loans | ConvertTo-Json -Depth 3 | Write-Host
