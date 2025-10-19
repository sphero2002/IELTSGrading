# Demo API - IELTS Grading System

## 🎯 Mục Tiêu

Tạo **demo API nhanh** để test các chức năng AI chấm bài IELTS trước khi implement full system. Demo này tập trung vào:

1. ✅ **Chấm điểm tự động** - Gọi Gemini AI để chấm 4 tiêu chí IELTS
2. ✅ **Phân tích chi tiết** - Feedback từng tiêu chí (TR, CC, LR, GRA)
3. ✅ **Gợi ý cải thiện** - Chữa bài, sửa lỗi ngữ pháp
4. ✅ **Nâng cao từ vựng** - Đề xuất từ học thuật thay thế
5. ✅ **Phân tích segment** - Phân tích từng đoạn (intro, body, conclusion)

## 🏗️ Kiến Trúc Demo

```
┌─────────────────────────────────────────┐
│           Demo API Layer                 │
│     (ASP.NET Core Web API)               │
├─────────────────────────────────────────┤
│                                          │
│  POST /api/demo/grade-essay              │
│       (multipart/form-data - .txt file)  │
│  POST /api/demo/analyze-criteria/{type}  │
│  POST /api/demo/suggest-vocabulary       │
│                                          │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│       AI.Core Library (GENERIC)          │
│    (Reusable Gemini Client)              │
├─────────────────────────────────────────┤
│                                          │
│  • IGeminiClient (generic interface)     │
│  • GeminiClient (HTTP + retry + rotate) │
│  • Auto JSON schema generation           │
│  • GenerateContentAsync<T>()             │
│                                          │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│       Google Gemini API                  │
│     (gemini-1.5-pro-latest)              │
└─────────────────────────────────────────┘
```

**Đặc điểm:**
- ✅ **File Upload**: Input là file .txt thay vì string
- ✅ **Generic AI Core**: Không chứa business logic IELTS
- ✅ **Auto Schema**: Tự động generate JSON schema từ type T
- ✅ **API Key Rotation**: Tự động xoay vòng khi gặp 429

## 📁 Cấu Trúc Thư Mục

```
IELTSGradingSystem/
├── IELTSGrading.API.Demo/              # Demo API Project
│   ├── Controllers/
│   │   └── DemoGradingController.cs    # File upload endpoints
│   ├── Helpers/
│   │   └── FileHelper.cs               # Read .txt files
│   ├── Models/
│   │   ├── Requests/                   # All use IFormFile
│   │   │   ├── GradeEssayRequest.cs
│   │   │   ├── AnalyzeCriteriaRequest.cs
│   │   │   └── SuggestVocabularyRequest.cs
│   │   ├── Responses/
│   │   │   ├── GradingResponse.cs
│   │   │   └── ErrorResponse.cs
│   │   └── CriteriaResult.cs           # DTO for Gemini JSON
│   ├── Middleware/
│   │   └── ExceptionHandlingMiddleware.cs
│   ├── appsettings.json
│   └── Program.cs
│
├── IELTSGrading.AI.Core/               # Generic AI Core (Reusable)
│   ├── Services/
│   │   ├── IGeminiClient.cs            # Generic interface
│   │   └── GeminiClient.cs             # HTTP + retry + rotate
│   ├── Models/
│   │   ├── GeminiRequest.cs            # Gemini API DTOs
│   │   ├── GeminiResponse.cs
│   │   └── GeminiGenerationConfig.cs
│   ├── Configuration/
│   │   └── GeminiOptions.cs            # Simple config
│   └── Extensions/
│       ├── ServiceCollectionExtensions.cs
│       └── StringExtensions.cs
│
└── docs/demoAPI/                       # Documentation
    ├── README.md                       # This file
    ├── STEP_01_SETUP.md               # Setup project
    ├── STEP_02_DATA_STRUCTURES.md     # Design models (file upload)
    ├── STEP_03_AI_CORE.md             # Generic Gemini client
    ├── STEP_04_API_ENDPOINTS.md       # API with file upload
    └── STEP_05_TESTING.md             # Testing guide
```

## 🚀 Quick Start

### Prerequisites
- .NET 9 SDK
- Google Gemini API Key ([Get it here](https://ai.google.dev/))
- Visual Studio 2022 / VS Code / Rider

### Step-by-Step Guide

Làm theo thứ tự các bước:

1. **[STEP 1: Setup Project](./STEP_01_SETUP.md)**
   - Tạo project Demo API
   - Tạo AI.Core library
   - Cài đặt dependencies
   - Config Gemini API key

2. **[STEP 2: Data Structures](./STEP_02_DATA_STRUCTURES.md)**
   - Design Request/Response models (File Upload)
   - Design DTOs
   - FileHelper for reading .txt files

3. **[STEP 3: AI Core](./STEP_03_AI_CORE.md)**
   - Implement Generic GeminiClient
   - Auto JSON schema generation
   - API key rotation & retry
   - NO business logic

4. **[STEP 4: API Endpoints](./STEP_04_API_ENDPOINTS.md)**
   - Implement endpoints với file upload
   - Multipart/form-data handling
   - Build prompts dynamically
   - Error handling

5. **[STEP 5: Testing](./STEP_05_TESTING.md)**
   - Test với sample essays
   - Validate responses
   - Performance testing

## 🎯 Demo API Endpoints

### 1. Grade Full Essay (Upload .txt file)
```bash
curl -X POST http://localhost:5000/api/demo/grade-essay \
  -F "Prompt=Some people believe that children should be taught..." \
  -F "EssayFile=@essay.txt" \
  -F "Language=vi"
```

**Response:**
```json
{
  "scores": {
    "taskResponse": 7.5,
    "coherenceCohesion": 8.0,
    "lexicalResource": 7.0,
    "grammarAccuracy": 7.5,
    "overall": 7.5
  },
  "feedbacks": [...],
  "processingTime": "12.5s"
}
```

### 2. Analyze Specific Criteria
```bash
curl -X POST http://localhost:5000/api/demo/analyze-criteria/task-response \
  -F "Prompt=Some people believe..." \
  -F "EssayFile=@essay.txt" \
  -F "Language=vi"
```

### 3. Suggest Vocabulary
```bash
curl -X POST http://localhost:5000/api/demo/suggest-vocabulary \
  -F "EssayFile=@essay.txt" \
  -F "Limit=10" \
  -F "Language=vi"
```

## ⏱️ Timeline Ước Tính

| Step | Thời gian | Công việc |
|------|-----------|-----------|
| Step 1 | 1 giờ | Setup projects, install packages |
| Step 2 | 1.5 giờ | Design data structures (file upload) |
| Step 3 | 3 giờ | Implement Generic AI core |
| Step 4 | 3 giờ | Implement API endpoints (file upload) |
| Step 5 | 2 giờ | Testing & debugging |
| **Total** | **~10.5 giờ** | **1-2 ngày làm việc** |

## 📦 Dependencies

### IELTSGrading.API.Demo
```xml
<PackageReference Include="Microsoft.AspNetCore.OpenApi" Version="9.0.0" />
<PackageReference Include="Swashbuckle.AspNetCore" Version="6.6.2" />
```

### IELTSGrading.AI.Core
```xml
<!-- NO external packages needed - sử dụng built-in HttpClient -->
<PackageReference Include="Microsoft.Extensions.Http" Version="9.0.0" />
<PackageReference Include="Microsoft.Extensions.Options" Version="9.0.0" />
```

## 🎓 Sample Essays for Testing

```
docs/demoAPI/samples/
├── essay_band_5.txt
├── essay_band_7.txt
├── essay_band_9.txt
└── prompts.txt
```

## 🔑 Environment Variables

```bash
# appsettings.Development.json
{
  "Gemini": {
    "ApiKey": "YOUR_GEMINI_API_KEY",
    "Model": "gemini-1.5-pro-latest",
    "Temperature": 0.7,
    "MaxTokens": 4096,
    "Timeout": 30
  }
}
```

## ✅ Success Criteria

Demo hoàn thành khi:
- ✅ API chạy được và trả về kết quả
- ✅ Gemini AI response chính xác
- ✅ Parse được scores và feedback
- ✅ Test với ít nhất 3 bài viết khác band score
- ✅ Response time < 30 giây
- ✅ Error handling hoạt động

## 🚫 Out of Scope (Demo)

Những gì KHÔNG cần làm trong demo:
- ❌ Database (lưu in-memory hoặc không lưu)
- ❌ Authentication/Authorization
- ❌ Background processing (Kafka)
- ❌ WebSocket/SSE streaming
- ❌ Caching (Redis)
- ❌ Rate limiting
- ❌ Logging chi tiết
- ❌ Unit tests (có thể làm sau)

## 📝 Notes

- **Focus on speed**: Mục tiêu là test AI nhanh, không cần perfect
- **Hardcode OK**: Có thể hardcode một số config trong demo
- **No persistence**: Không cần lưu database, chỉ return response
- **Simple error handling**: Catch exception và return error message
- **AI.Core reusable**: Phần AI.Core phải viết clean để dùng lại sau

## 🔗 Next Steps

Sau khi demo xong:
1. Review AI response quality
2. Tune prompts để cải thiện accuracy
3. Measure response time
4. Integrate vào main system (IELTSGrading.API)
5. Add background processing
6. Add database persistence

---

**Bắt đầu**: [STEP 1 - Setup Project](./STEP_01_SETUP.md) →

