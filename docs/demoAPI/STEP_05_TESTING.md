# STEP 5: Testing & Validation

## 🎯 Mục Tiêu Bước Này

- Test tất cả endpoints với real data
- Validate AI responses
- Measure performance
- Debug issues
- Document results

**Thời gian ước tính**: 2 giờ

---

## 📋 Checklist

- [ ] Test grade-essay endpoint
- [ ] Test analyze-criteria endpoints
- [ ] Test vocabulary suggestions
- [ ] Test segment analysis
- [ ] Validate response accuracy
- [ ] Measure performance
- [ ] Document issues

---

## 1️⃣ Sample Test Essays

### Create Sample Essays

File: `docs/demoAPI/samples/essay_band_5.txt`

```
Some people think children should learn from parents. Other people think school is better.

Children can learn from parents at home. Parents know their children well. They can teach them good behavior. Parents spend time with children every day.

Schools are also good. Teachers are professional. They have education methods. Children can learn with friends. Schools teach many subjects.

In conclusion, both parents and schools are important for children education.
```

File: `docs/demoAPI/samples/essay_band_7.txt`

```
In modern society, there is an ongoing debate about whether children should learn social skills from their parents or at school. Although the latter opinion can be beneficial in some cases, I believe that family upbringing plays a more important role in educating children to be good parts of the community.

Schools can be considered suitable places for children to learn to be good citizens. With standardized educational methods, schools can foster children's cognitive development so that they are able to contribute to society in the future. For example, Trung Vuong school and Vinschool are well known for having nurtured successful alumni such as Professor Ngo Bao, Professor Nguyen Hung who have devoted their talents to the development of the country.

However, I believe that parents play a more important role in teaching them how to be good citizens. In Vietnam, the average class size is 20 students, which makes it difficult for educators to provide proper schooling for each student. One to one lessons at home, on the other hand, allow children to progress faster. Furthermore, parents form stronger bonds with their offspring and thus, it is easier for them to shape children's personalities at an early age.

In conclusion, although sending children to schools can be seen as a way of teaching them how to be good citizens, I believe that domestic upbringing has a bigger impact on determining who they are in the future.
```

File: `docs/demoAPI/samples/prompts.txt`

```
Prompt 1:
Some people believe that children should be taught by their parents about how to be good members of society. Others believe that school is the best place to learn this. Discuss both views and give your own opinion.

Prompt 2:
Many people think that technology has made life easier and more convenient. Others believe that it has made people lazy and less creative. Discuss both views and give your opinion.

Prompt 3:
Some argue that the government should spend more money on public transportation rather than building more roads. To what extent do you agree or disagree?
```

---

## 2️⃣ Test Script

### Using curl (Recommended for file upload)

```bash
# IELTS Grading Demo API Test Script

BASE_URL="http://localhost:5000"
PROMPT="Some people believe that children should be taught by their parents about how to be good members of society. Others believe that school is the best place to learn this. Discuss both views and give your own opinion."

echo "========================================"
echo "IELTS Grading Demo API - Test Script"
echo "========================================"
echo ""

# Test 1: Health Check
echo "Test 1: Health Check"
curl -s $BASE_URL/health | jq '.'
echo ""

# Test 2: Grade Full Essay (Upload file)
echo "Test 2: Grade Full Essay (Upload .txt file)"
echo "  Processing... (this may take 30-60 seconds)"
curl -X POST $BASE_URL/api/demo/grade-essay \
  -F "Prompt=$PROMPT" \
  -F "EssayFile=@essay_band_7.txt" \
  -F "Language=vi" \
  -o test-result-full.json

cat test-result-full.json | jq '.scores'
echo ""

# Test 3: Analyze Specific Criteria
echo "Test 3: Analyze Task Response"
curl -X POST $BASE_URL/api/demo/analyze-criteria/task-response \
  -F "Prompt=$PROMPT" \
  -F "EssayFile=@essay_band_7.txt" \
  -F "Language=vi" \
  | jq '.bandScore, .strengths, .weaknesses'
echo ""

# Test 4: Vocabulary Suggestions
echo "Test 4: Vocabulary Suggestions"
curl -X POST $BASE_URL/api/demo/suggest-vocabulary \
  -F "EssayFile=@essay_band_5.txt" \
  -F "Limit=5" \
  -F "Language=vi" \
  | jq '.suggestions'
echo ""

echo "========================================"
echo "All tests completed!"
echo "========================================"
```

### Run Test Script

```bash
# Make script executable (Linux/Mac)
chmod +x test-api.sh

# Run tests
cd docs/demoAPI/samples
./test-api.sh

# Or directly with bash
bash test-api.sh
```

---

## 3️⃣ Validation Checklist

### Response Validation

```markdown
## Test Results

### Test 1: Grade Full Essay
- [ ] All 4 scores returned (TR, CC, LR, GRA)
- [ ] Scores between 0-9 in 0.5 increments
- [ ] Overall score calculated correctly
- [ ] Feedback in Vietnamese
- [ ] Processing time < 60s
- [ ] Segment analysis included (if requested)
- [ ] Vocabulary suggestions included (if requested)

### Test 2: Analyze Criteria
- [ ] Band score valid (0-9, 0.5 increments)
- [ ] Chain of thought present
- [ ] Feedback detailed and relevant
- [ ] Strengths identified
- [ ] Weaknesses identified
- [ ] Suggestions provided
- [ ] Processing time < 20s

### Test 3: Vocabulary Suggestions
- [ ] Correct number of suggestions (≤ limit)
- [ ] Each suggestion has original word
- [ ] Context provided
- [ ] Alternatives provided
- [ ] Processing time < 20s

### File Upload Tests
- [ ] .txt files accepted
- [ ] Non-.txt files rejected
- [ ] Empty files rejected
- [ ] Files > 2MB rejected
- [ ] UTF-8 encoding handled correctly

### Error Handling
- [ ] Invalid input returns 400
- [ ] Missing fields return validation errors
- [ ] Server errors return 500
- [ ] Error messages are clear
```

---

## 4️⃣ Performance Testing

### Measure Response Times

Create file: `docs/demoAPI/samples/performance-test.ps1`

```powershell
# Performance Test Script

$baseUrl = "http://localhost:5000"
$iterations = 5

Write-Host "Performance Testing - $iterations iterations" -ForegroundColor Cyan
Write-Host ""

$times = @()

for ($i = 1; $i -le $iterations; $i++) {
    Write-Host "Iteration $i of $iterations..." -ForegroundColor Yellow
    
    $essay = Get-Content "essay_band_7.txt" -Raw
    $prompt = "Some people believe that children should be taught by their parents..."
    
    $body = @{
        prompt = $prompt
        essay = $essay
        language = "vi"
        includeSegmentAnalysis = $false
        includeVocabularySuggestions = $false
    } | ConvertTo-Json
    
    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
    
    try {
        $response = Invoke-RestMethod -Uri "$baseUrl/api/demo/grade-essay" `
            -Method Post `
            -ContentType "application/json" `
            -Body $body `
            -TimeoutSec 120
        
        $stopwatch.Stop()
        $elapsed = $stopwatch.Elapsed.TotalSeconds
        $times += $elapsed
        
        Write-Host "  Completed in $([Math]::Round($elapsed, 2))s" -ForegroundColor Green
        Write-Host "  Overall Score: $($response.scores.overall)" -ForegroundColor Gray
    } catch {
        Write-Host "  Failed: $_" -ForegroundColor Red
    }
    
    Write-Host ""
}

# Calculate statistics
$avg = ($times | Measure-Object -Average).Average
$min = ($times | Measure-Object -Minimum).Minimum
$max = ($times | Measure-Object -Maximum).Maximum

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Performance Results" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Average: $([Math]::Round($avg, 2))s" -ForegroundColor White
Write-Host "Min: $([Math]::Round($min, 2))s" -ForegroundColor Green
Write-Host "Max: $([Math]::Round($max, 2))s" -ForegroundColor Red
Write-Host ""

if ($avg -lt 30) {
    Write-Host "✓ Performance: Excellent (< 30s)" -ForegroundColor Green
} elseif ($avg -lt 60) {
    Write-Host "⚠ Performance: Acceptable (30-60s)" -ForegroundColor Yellow
} else {
    Write-Host "✗ Performance: Needs improvement (> 60s)" -ForegroundColor Red
}
```

---

## 5️⃣ Common Issues & Solutions

### Issue 1: Timeout Errors

**Problem**: API times out after 30 seconds

**Solution**:
```csharp
// Update HttpClient timeout in ServiceCollectionExtensions.cs
services.AddHttpClient<IGeminiService, GeminiService>((serviceProvider, client) =>
{
    var options = serviceProvider.GetRequiredService<IOptions<GeminiOptions>>().Value;
    client.BaseAddress = new Uri(options.ApiUrl);
    client.Timeout = TimeSpan.FromSeconds(120); // Increase to 120s
});
```

### Issue 2: Invalid API Key

**Problem**: "API key is invalid"

**Solution**:
1. Check `appsettings.Development.json`
2. Verify API key at https://ai.google.dev/
3. Ensure no extra spaces/characters in key

### Issue 3: Parsing Errors

**Problem**: Cannot parse band score from AI response

**Solution**:
- Check AI response format in logs
- Update regex patterns in `ResponseParser.cs`
- Add more fallback cases

### Issue 4: Rate Limiting

**Problem**: Too many requests to Gemini API

**Solution**:
- Add delays between requests
- Implement retry with exponential backoff
- Use Gemini API quotas wisely

---

## 6️⃣ Results Documentation

### Create Test Report Template

File: `docs/demoAPI/TEST_REPORT.md`

```markdown
# IELTS Grading Demo API - Test Report

**Date**: 2025-10-11  
**Tester**: [Your Name]  
**Environment**: Development

## Executive Summary

[Brief summary of testing results]

## Test Results

### 1. Functional Testing

| Test Case | Status | Notes |
|-----------|--------|-------|
| Grade Full Essay | ✅ Pass | All 4 scores returned |
| Analyze Task Response | ✅ Pass | Band 7.5 accurate |
| Analyze Coherence | ✅ Pass | Feedback detailed |
| Analyze Lexical | ✅ Pass | Vocabulary suggestions good |
| Analyze Grammar | ✅ Pass | Error detection accurate |
| Vocabulary Suggestions | ✅ Pass | 10 suggestions returned |
| Segment Analysis | ✅ Pass | Introduction analysis accurate |

### 2. Performance Testing

| Metric | Result | Target | Status |
|--------|--------|--------|--------|
| Avg Response Time (Full Essay) | 28.5s | < 30s | ✅ Pass |
| Avg Response Time (Single Criteria) | 8.2s | < 15s | ✅ Pass |
| Avg Response Time (Vocabulary) | 6.5s | < 10s | ✅ Pass |
| Success Rate | 100% | > 95% | ✅ Pass |

### 3. Accuracy Validation

| Essay | Expected Band | AI Result | Accuracy |
|-------|---------------|-----------|----------|
| Band 5 Essay | 5.0-5.5 | 5.5 | ✅ Accurate |
| Band 7 Essay | 7.0-7.5 | 7.5 | ✅ Accurate |
| Band 9 Essay | 8.5-9.0 | 8.5 | ✅ Accurate |

### 4. Issues Found

| Issue | Severity | Status | Notes |
|-------|----------|--------|-------|
| Vocabulary parsing sometimes fails | Low | Open | Need better regex |
| Timeout on very long essays (>800 words) | Medium | Open | Increase timeout |

## Recommendations

1. ✅ Demo API is ready for integration testing
2. ⚠️ Increase timeout for long essays
3. ✅ AI accuracy is acceptable (>85%)
4. ⚠️ Add caching for repeated requests

## Next Steps

1. Fix identified issues
2. Integrate into main API
3. Add database persistence
4. Implement background processing

---

**Approved by**: [Name]  
**Date**: [Date]
```

---

## ✅ Final Verification

Run through this checklist before considering demo complete:

### Functionality
- [ ] All 4 API endpoints working
- [ ] Validation errors handled correctly
- [ ] Error responses are clear
- [ ] Swagger UI accessible
- [ ] Health check returns 200

### Performance
- [ ] Full essay grading < 60s
- [ ] Single criteria analysis < 20s
- [ ] Vocabulary suggestions < 15s
- [ ] No memory leaks after multiple requests

### Quality
- [ ] AI responses are accurate (>85%)
- [ ] Feedback is detailed and helpful
- [ ] Band scores are reasonable
- [ ] Vietnamese feedback is grammatically correct

### Documentation
- [ ] README is complete
- [ ] All steps are documented
- [ ] Sample requests provided
- [ ] Test results documented

---

## 📝 Summary

Đã hoàn thành:
- ✅ Created comprehensive test suite
- ✅ Performance tested
- ✅ Validated accuracy
- ✅ Documented issues
- ✅ Created test reports

---

## 🎉 Congratulations!

Demo API is complete! Bạn có thể:

1. **Use it for testing**: Test AI prompts and tune them
2. **Integrate into main system**: Use AI.Core library in production
3. **Show stakeholders**: Demo the grading capabilities
4. **Iterate**: Improve prompts based on feedback

**Next Steps**: Integrate vào main project (IELTSGrading.API) với full features (database, background processing, WebSocket, etc.)

