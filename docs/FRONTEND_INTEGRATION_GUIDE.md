# IELTS Grading System - Frontend Integration Guide

## 📋 Tổng Quan

Hướng dẫn chi tiết để tích hợp Frontend với IELTS Grading API. API hỗ trợ chấm điểm tự động bài viết IELTS Writing Task 2 với 4 tiêu chí chuẩn.

**Base URL**: `http://localhost:5001` (Development)  
**API Version**: v1  
**Content Type**: `multipart/form-data` (file upload)

## 🚀 Quick Start

### 1. Endpoint Chính - Gửi Bài Làm

```http
POST /api/demo/grade-essay
Content-Type: multipart/form-data
```

**Request Body:**

```javascript
const formData = new FormData();
formData.append(
  "Prompt",
  "Some people believe that children should be taught by their parents..."
);
formData.append("EssayFile", fileInput.files[0]); // File .txt
formData.append("Language", "Vietnamese"); // hoặc 'English'
formData.append("IncludeSegmentAnalysis", "true");
formData.append("IncludeVocabularySuggestions", "true");
formData.append("IncludeDetailedLexicalAnalysis", "false");
formData.append("IncludeDetailedGrammarAnalysis", "false");
formData.append("IncludeDetailedTaskResponseAnalysis", "false");
formData.append("IncludeDetailedCoherenceAnalysis", "false");
formData.append("SentencesPerChunk", "5");
```

**Response (200 OK):**

```json
{
  "scores": {
    "taskResponse": 7.5,
    "coherenceCohesion": 8.0,
    "lexicalResource": 7.0,
    "grammarAccuracy": 7.5,
    "overall": 7.5
  },
  "feedbacks": [
    {
      "criteria": "task-response",
      "title": "Task Response",
      "chainOfThought": "The essay addresses both views...",
      "score": "Band 7.5",
      "feedback": "**Nhận xét**: Bài viết đã trả lời đầy đủ..."
    }
  ],
  "segmentAnalysis": [...],
  "vocabularySuggestions": [...],
  "processingTime": "15.2s"
}
```

## 📝 Chi Tiết API Endpoints

### 1. **Grade Essay (Full Analysis)**

**Endpoint:** `POST /api/demo/grade-essay`

**Mô tả:** Chấm điểm toàn bộ bài viết theo 4 tiêu chí IELTS

**Request Parameters:**

| Parameter                             | Type    | Required | Description                                       |
| ------------------------------------- | ------- | -------- | ------------------------------------------------- |
| `Prompt`                              | string  | ✅       | Đề bài IELTS                                      |
| `EssayFile`                           | file    | ✅       | File .txt chứa bài viết                           |
| `Language`                            | enum    | ❌       | `Vietnamese` hoặc `English` (default: Vietnamese) |
| `IncludeSegmentAnalysis`              | boolean | ❌       | Phân tích từng đoạn (default: true)               |
| `IncludeVocabularySuggestions`        | boolean | ❌       | Gợi ý từ vựng (default: true)                     |
| `IncludeDetailedLexicalAnalysis`      | boolean | ❌       | Phân tích từ vựng chi tiết (default: false)       |
| `IncludeDetailedGrammarAnalysis`      | boolean | ❌       | Phân tích ngữ pháp chi tiết (default: false)      |
| `IncludeDetailedTaskResponseAnalysis` | boolean | ❌       | Phân tích Task Response chi tiết (default: false) |
| `IncludeDetailedCoherenceAnalysis`    | boolean | ❌       | Phân tích Coherence chi tiết (default: false)     |
| `SentencesPerChunk`                   | integer | ❌       | Số câu xử lý mỗi chunk (default: 5)               |

### 2. **Grade Essay V2 (Enhanced)**

**Endpoint:** `POST /api/demo/grade-essay-v2`

**Mô tả:** Phiên bản nâng cao với position mapping và cấu trúc phân cấp

**Response Format V2:**

```json
{
  "overall": {
    "scores": { ... },
    "stats": {
      "totalIssues": 12,
      "criticalIssues": 3,
      "improvementAreas": 4
    }
  },
  "criteria": {
    "taskResponse": { ... },
    "coherenceCohesion": { ... },
    "lexicalResource": { ... },
    "grammarAccuracy": { ... }
  },
  "segments": [...],
  "vocabulary": [...],
  "processingTime": "18.5s"
}
```

### 3. **Analyze Specific Criteria**

**Endpoint:** `POST /api/demo/analyze-criteria/{criteria}`

**Mô tả:** Phân tích một tiêu chí cụ thể

**Criteria Values:**

- `task response`
- `coherence & cohesion`
- `lexical resource`
- `grammatical range & accuracy`

**Request:**

```javascript
const formData = new FormData();
formData.append("Prompt", prompt);
formData.append("EssayFile", file);
formData.append("Language", "Vietnamese");
```

### 4. **Detailed Analysis Endpoints**

**Lexical Resource Detail:**

```http
POST /api/demo/analyze-lexical-detail
```

**Grammar Detail:**

```http
POST /api/demo/analyze-grammar-detail
```

**Task Response Detail:**

```http
POST /api/demo/analyze-task-response-detail
```

**Coherence Detail:**

```http
POST /api/demo/analyze-coherence-detail
```

### 5. **Vocabulary Suggestions**

**Endpoint:** `POST /api/demo/suggest-vocabulary`

**Request:**

```javascript
const formData = new FormData();
formData.append("Prompt", prompt);
formData.append("EssayFile", file);
formData.append("Language", "Vietnamese");
formData.append("Limit", "5"); // Số gợi ý
```

## 💻 Frontend Implementation Examples

### 1. **React/Next.js Implementation**

```typescript
// services/writing.ts
export interface GradeEssayRequest {
  prompt: string;
  essayFile: File;
  language: "Vietnamese" | "English";
  includeSegmentAnalysis?: boolean;
  includeVocabularySuggestions?: boolean;
  includeDetailedLexicalAnalysis?: boolean;
  includeDetailedGrammarAnalysis?: boolean;
  includeDetailedTaskResponseAnalysis?: boolean;
  includeDetailedCoherenceAnalysis?: boolean;
  sentencesPerChunk?: number;
}

export interface GradingResponse {
  scores: {
    taskResponse: number;
    coherenceCohesion: number;
    lexicalResource: number;
    grammarAccuracy: number;
    overall: number;
  };
  feedbacks: Array<{
    criteria: string;
    title: string;
    chainOfThought: string;
    score: string;
    feedback: string;
  }>;
  segmentAnalysis?: Array<any>;
  vocabularySuggestions?: Array<any>;
  processingTime: string;
}

export const gradeEssay = async (
  request: GradeEssayRequest
): Promise<GradingResponse> => {
  const formData = new FormData();
  formData.append("Prompt", request.prompt);
  formData.append("EssayFile", request.essayFile);
  formData.append("Language", request.language);
  formData.append(
    "IncludeSegmentAnalysis",
    String(request.includeSegmentAnalysis ?? true)
  );
  formData.append(
    "IncludeVocabularySuggestions",
    String(request.includeVocabularySuggestions ?? true)
  );
  formData.append(
    "IncludeDetailedLexicalAnalysis",
    String(request.includeDetailedLexicalAnalysis ?? false)
  );
  formData.append(
    "IncludeDetailedGrammarAnalysis",
    String(request.includeDetailedGrammarAnalysis ?? false)
  );
  formData.append(
    "IncludeDetailedTaskResponseAnalysis",
    String(request.includeDetailedTaskResponseAnalysis ?? false)
  );
  formData.append(
    "IncludeDetailedCoherenceAnalysis",
    String(request.includeDetailedCoherenceAnalysis ?? false)
  );
  formData.append("SentencesPerChunk", String(request.sentencesPerChunk ?? 5));

  const response = await fetch("http://localhost:5001/api/demo/grade-essay", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to grade essay");
  }

  return response.json();
};
```

### 2. **React Component Example**

```tsx
// components/WritingPracticeForm.tsx
import React, { useState } from "react";
import {
  gradeEssay,
  type GradeEssayRequest,
  type GradingResponse,
} from "../services/writing";

export const WritingPracticeForm: React.FC = () => {
  const [prompt, setPrompt] = useState("");
  const [essayFile, setEssayFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<"Vietnamese" | "English">(
    "Vietnamese"
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GradingResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === "text/plain") {
      setEssayFile(file);
    } else {
      setError("Please select a .txt file");
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!essayFile) {
      setError("Please select an essay file");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const request: GradeEssayRequest = {
        prompt,
        essayFile,
        language,
        includeSegmentAnalysis: true,
        includeVocabularySuggestions: true,
        includeDetailedLexicalAnalysis: false,
        includeDetailedGrammarAnalysis: false,
        includeDetailedTaskResponseAnalysis: false,
        includeDetailedCoherenceAnalysis: false,
        sentencesPerChunk: 5,
      };

      const response = await gradeEssay(request);
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium mb-2">
            IELTS Prompt (Đề bài)
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full p-3 border rounded-lg"
            rows={4}
            placeholder="Enter the IELTS essay prompt..."
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Essay File (.txt)
          </label>
          <input
            type="file"
            accept=".txt"
            onChange={handleFileChange}
            className="w-full p-3 border rounded-lg"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Feedback Language
          </label>
          <select
            value={language}
            onChange={(e) =>
              setLanguage(e.target.value as "Vietnamese" | "English")
            }
            className="w-full p-3 border rounded-lg"
          >
            <option value="Vietnamese">Vietnamese</option>
            <option value="English">English</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Grading Essay..." : "Grade Essay"}
        </button>
      </form>

      {error && (
        <div className="mt-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Grading Results</h2>

          {/* Scores */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <div className="text-center p-4 bg-blue-50 rounded">
              <div className="text-2xl font-bold text-blue-600">
                {result.scores.overall}
              </div>
              <div className="text-sm text-gray-600">Overall</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded">
              <div className="text-xl font-bold text-green-600">
                {result.scores.taskResponse}
              </div>
              <div className="text-sm text-gray-600">Task Response</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded">
              <div className="text-xl font-bold text-purple-600">
                {result.scores.coherenceCohesion}
              </div>
              <div className="text-sm text-gray-600">Coherence</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded">
              <div className="text-xl font-bold text-orange-600">
                {result.scores.lexicalResource}
              </div>
              <div className="text-sm text-gray-600">Lexical</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded">
              <div className="text-xl font-bold text-red-600">
                {result.scores.grammarAccuracy}
              </div>
              <div className="text-sm text-gray-600">Grammar</div>
            </div>
          </div>

          {/* Feedbacks */}
          <div className="space-y-4">
            {result.feedbacks.map((feedback, index) => (
              <div key={index} className="border rounded-lg p-4">
                <h3 className="font-bold text-lg mb-2">
                  {feedback.title} - {feedback.score}
                </h3>
                <div className="mb-3">
                  <h4 className="font-semibold text-sm text-gray-600 mb-1">
                    Chain of Thought:
                  </h4>
                  <p className="text-sm text-gray-700">
                    {feedback.chainOfThought}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-gray-600 mb-1">
                    Feedback:
                  </h4>
                  <div
                    className="text-sm"
                    dangerouslySetInnerHTML={{ __html: feedback.feedback }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 text-sm text-gray-500">
            Processing time: {result.processingTime}
          </div>
        </div>
      )}
    </div>
  );
};
```

### 3. **Vue.js Implementation**

```vue
<!-- components/WritingPractice.vue -->
<template>
  <div class="max-w-4xl mx-auto p-6">
    <form @submit.prevent="handleSubmit" class="space-y-6">
      <div>
        <label class="block text-sm font-medium mb-2">
          IELTS Prompt (Đề bài)
        </label>
        <textarea
          v-model="prompt"
          class="w-full p-3 border rounded-lg"
          rows="4"
          placeholder="Enter the IELTS essay prompt..."
          required
        />
      </div>

      <div>
        <label class="block text-sm font-medium mb-2">
          Essay File (.txt)
        </label>
        <input
          type="file"
          accept=".txt"
          @change="handleFileChange"
          class="w-full p-3 border rounded-lg"
          required
        />
      </div>

      <div>
        <label class="block text-sm font-medium mb-2">
          Feedback Language
        </label>
        <select v-model="language" class="w-full p-3 border rounded-lg">
          <option value="Vietnamese">Vietnamese</option>
          <option value="English">English</option>
        </select>
      </div>

      <button
        type="submit"
        :disabled="loading"
        class="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:opacity-50"
      >
        {{ loading ? "Grading Essay..." : "Grade Essay" }}
      </button>
    </form>

    <div
      v-if="error"
      class="mt-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded"
    >
      {{ error }}
    </div>

    <div v-if="result" class="mt-8">
      <h2 class="text-2xl font-bold mb-4">Grading Results</h2>

      <!-- Scores Display -->
      <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div class="text-center p-4 bg-blue-50 rounded">
          <div class="text-2xl font-bold text-blue-600">
            {{ result.scores.overall }}
          </div>
          <div class="text-sm text-gray-600">Overall</div>
        </div>
        <!-- Other scores... -->
      </div>

      <!-- Feedbacks -->
      <div class="space-y-4">
        <div
          v-for="(feedback, index) in result.feedbacks"
          :key="index"
          class="border rounded-lg p-4"
        >
          <h3 class="font-bold text-lg mb-2">
            {{ feedback.title }} - {{ feedback.score }}
          </h3>
          <div class="mb-3">
            <h4 class="font-semibold text-sm text-gray-600 mb-1">
              Chain of Thought:
            </h4>
            <p class="text-sm text-gray-700">{{ feedback.chainOfThought }}</p>
          </div>
          <div>
            <h4 class="font-semibold text-sm text-gray-600 mb-1">Feedback:</h4>
            <div class="text-sm" v-html="feedback.feedback"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

const prompt = ref("");
const essayFile = ref<File | null>(null);
const language = ref<"Vietnamese" | "English">("Vietnamese");
const loading = ref(false);
const result = ref<any>(null);
const error = ref<string | null>(null);

const handleFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file && file.type === "text/plain") {
    essayFile.value = file;
  } else {
    error.value = "Please select a .txt file";
  }
};

const handleSubmit = async () => {
  if (!essayFile.value) {
    error.value = "Please select an essay file";
    return;
  }

  loading.value = true;
  error.value = null;

  try {
    const formData = new FormData();
    formData.append("Prompt", prompt.value);
    formData.append("EssayFile", essayFile.value);
    formData.append("Language", language.value);
    formData.append("IncludeSegmentAnalysis", "true");
    formData.append("IncludeVocabularySuggestions", "true");

    const response = await fetch("http://localhost:5001/api/demo/grade-essay", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Failed to grade essay");
    }

    result.value = await response.json();
  } catch (err) {
    error.value = err instanceof Error ? err.message : "An error occurred";
  } finally {
    loading.value = false;
  }
};
</script>
```

## 🔧 Error Handling

### Common Error Responses

```json
{
  "error": "ValidationError",
  "message": "Essay must be at least 250 words",
  "details": {
    "wordCount": 180,
    "minRequired": 250
  },
  "traceId": "0HMQ8VQJQJQJQ"
}
```

### Error Types

| Error Type        | Description             | Solution                      |
| ----------------- | ----------------------- | ----------------------------- |
| `ValidationError` | Input validation failed | Check file format and content |
| `GradingError`    | AI processing failed    | Retry or contact support      |
| `FileError`       | File upload issue       | Check file size and format    |
| `TimeoutError`    | Request timeout         | Increase timeout or retry     |

## 📊 Response Data Structures

### GradingResponse Interface

```typescript
interface GradingResponse {
  scores: {
    taskResponse: number; // 0-9
    coherenceCohesion: number; // 0-9
    lexicalResource: number; // 0-9
    grammarAccuracy: number; // 0-9
    overall: number; // 0-9
  };
  feedbacks: Array<{
    criteria: string;
    title: string;
    chainOfThought: string;
    score: string;
    feedback: string;
  }>;
  segmentAnalysis?: Array<{
    segmentType: string;
    content: string;
    quality: string;
    analysis: string;
    strengths: string[];
    issues: string[];
    suggestions: string[];
  }>;
  vocabularySuggestions?: Array<{
    originalWord: string;
    context: string;
    alternatives: Array<{
      word: string;
      meaning: string;
      example: string;
      bandLevel: string;
      collocations: string[];
    }>;
    explanation: string;
  }>;
  processingTime: string;
}
```

## 🚀 Advanced Features

### 1. **Real-time Progress (Future)**

```javascript
// WebSocket connection for real-time updates
const connection = new WebSocket(
  "ws://localhost:5001/hubs/grading-notifications"
);

connection.onmessage = (event) => {
  const update = JSON.parse(event.data);
  console.log("Grading progress:", update.progress);
};
```

### 2. **Batch Processing**

```javascript
// Upload multiple essays
const batchGrade = async (essays) => {
  const promises = essays.map((essay) => gradeEssay(essay));
  return Promise.all(promises);
};
```

### 3. **Caching Results**

```javascript
// Cache results in localStorage
const cacheKey = `grading_${essayHash}`;
const cached = localStorage.getItem(cacheKey);
if (cached) {
  return JSON.parse(cached);
}

// Store result
localStorage.setItem(cacheKey, JSON.stringify(result));
```

## 🔒 Security Considerations

1. **File Validation**: Always validate file type and size
2. **Content Sanitization**: Sanitize user input before display
3. **Rate Limiting**: Implement client-side rate limiting
4. **Error Handling**: Don't expose sensitive error details

## 📱 Mobile Considerations

1. **File Upload**: Use appropriate file picker for mobile
2. **Responsive Design**: Ensure UI works on small screens
3. **Touch Interactions**: Optimize for touch interfaces
4. **Offline Support**: Consider offline capabilities

## 🧪 Testing

### Unit Tests Example

```javascript
// tests/writing.test.js
import { gradeEssay } from "../services/writing";

describe("Writing Service", () => {
  test("should grade essay successfully", async () => {
    const mockFile = new File(["test essay content"], "essay.txt", {
      type: "text/plain",
    });

    const request = {
      prompt: "Test prompt",
      essayFile: mockFile,
      language: "Vietnamese",
    };

    const result = await gradeEssay(request);

    expect(result.scores.overall).toBeGreaterThan(0);
    expect(result.feedbacks).toHaveLength(4);
  });
});
```

## 📚 Additional Resources

- [API Documentation](./API_DESIGN.md)
- [System Architecture](./SYSTEM_ARCHITECTURE.md)
- [Domain Design](./DOMAIN_DESIGN.md)
- [Demo API Swagger](http://localhost:5001) (when running)

## 🆘 Support

Nếu gặp vấn đề trong quá trình tích hợp:

1. **Check API Status**: `GET /health`
2. **View Logs**: Check server logs for detailed errors
3. **Test with Swagger**: Use Swagger UI for testing
4. **Contact Support**: Tạo issue với thông tin chi tiết

---

**Version**: 1.0  
**Last Updated**: January 2025  
**Compatible with**: IELTS Grading API v1.0+
