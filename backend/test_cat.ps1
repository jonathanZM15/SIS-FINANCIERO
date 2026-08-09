$baseUrl = "http://localhost:3001"
$loginData = @{ email = "jonathan@example.com"; password = "password123" }
$response = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post -Body ($loginData | ConvertTo-Json) -ContentType "application/json"
$token = $response.token
$headers = @{ Authorization = "Bearer $token" }

Write-Host "Categories:"
$categories = Invoke-RestMethod -Uri "$baseUrl/api/categories" -Headers $headers
$categories | ConvertTo-Json -Depth 3 | Write-Host
