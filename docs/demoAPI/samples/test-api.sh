#!/bin/bash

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

