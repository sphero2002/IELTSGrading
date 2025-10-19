# Demo API - Quick Start Guide

## 🚀 Chạy Demo API

### 1. Cấu hình API Key

Mở file `IELTSGrading.API.Demo/appsettings.Development.json` và thay thế `YOUR_GEMINI_API_KEY_HERE` bằng API key thật:

```json
{
  "Gemini": {
    "ApiKeys": [
      "AIzaSy..."  // Thay bằng API key của bạn
    ]
  }
}
```

**Lấy API Key:**
- Truy cập: https://ai.google.dev/
- Đăng nhập với Google account
- Tạo API key mới
- Copy và paste vào config

### 2. Chạy API

```bash
cd IELTSGrading.API.Demo
dotnet run
```

API sẽ chạy tại:
- **HTTP**: http://localhost:5000
- **HTTPS**: https://localhost:5001
- **Swagger UI**: http://localhost:5000 (root)

### 3. Test với Swagger UI

1. Mở trình duyệt: http://localhost:5000
2. Chọn endpoint muốn test (ví dụ: POST /api/demo/grade-essay)
3. Click "Try it out"
4. Upload file essay từ folder `samples/` (ví dụ: `essay_band_7.txt`)
5. Điền Prompt (đề bài) - có thể copy từ `prompts.txt`
6. Chọn Language: `vi` hoặc `en`
7. Click "Execute"

### 4. Test với cURL (Windows PowerShell)

```powershell
# Test health check
curl http://localhost:5000/health

# Grade full essay
curl -X POST http://localhost:5000/api/demo/grade-essay `
  -F "Prompt=Some people believe that children should be taught by their parents about how to be good members of society. Others believe that school is the best place to learn this. Discuss both views and give your own opinion." `
  -F "EssayFile=@essay_band_7.txt" `
  -F "Language=vi"

# Analyze specific criteria
curl -X POST http://localhost:5000/api/demo/analyze-criteria/task-response `
  -F "Prompt=Some people believe..." `
  -F "EssayFile=@essay_band_7.txt" `
  -F "Language=vi"

# Suggest vocabulary
curl -X POST http://localhost:5000/api/demo/suggest-vocabulary `
  -F "EssayFile=@essay_band_5.txt" `
  -F "Limit=10" `
  -F "Language=vi"
```

### 5. Test với HTTP File (VS Code REST Client)

Nếu dùng VS Code với extension "REST Client", tạo file `test.http`:

```http
### Health Check
GET http://localhost:5000/health

###

### Grade Full Essay
POST http://localhost:5000/api/demo/grade-essay
Content-Type: multipart/form-data; boundary=----Boundary

------Boundary
Content-Disposition: form-data; name="Prompt"

Some people believe that children should be taught by their parents about how to be good members of society. Others believe that school is the best place to learn this. Discuss both views and give your own opinion.
------Boundary
Content-Disposition: form-data; name="EssayFile"; filename="essay_band_7.txt"
Content-Type: text/plain

In modern society, there is an ongoing debate about whether children should learn social skills from their parents or at school. Although the latter opinion can be beneficial in some cases, I believe that family upbringing plays a more important role in educating children to be good parts of the community.

Schools can be considered suitable places for children to learn to be good citizens...
------Boundary
Content-Disposition: form-data; name="Language"

vi
------Boundary--
```

## 📋 Các Endpoint Available

| Endpoint | Method | Mô tả | Response Time |
|----------|--------|-------|---------------|
| `/health` | GET | Health check | < 1s |
| `/api/demo/grade-essay` | POST | Chấm toàn bộ bài (4 criteria) | 30-60s |
| `/api/demo/analyze-criteria/{type}` | POST | Chấm 1 tiêu chí cụ thể | 10-20s |
| `/api/demo/suggest-vocabulary` | POST | Gợi ý từ vựng Band 7+ | 10-15s |

## 🎯 Expected Results

### Grade Essay Response:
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
      "chainOfThought": "Phân tích...",
      "score": "Band 7.5",
      "feedback": "Bài viết trả lời đầy đủ câu hỏi..."
    }
  ],
  "processingTime": "35.2s"
}
```

## ⚠️ Lưu Ý

1. **API Key**: Phải có API key hợp lệ mới chạy được
2. **File Upload**: Chỉ chấp nhận file `.txt`, max 2MB
3. **Response Time**: Tùy vào độ dài bài viết, có thể mất 30-90 giây
4. **Rate Limit**: Gemini free tier có giới hạn requests/phút
5. **Language**: Hỗ trợ feedback bằng tiếng Việt (`vi`) hoặc English (`en`)

## 🐛 Troubleshooting

### Lỗi: "At least one Gemini API Key is required"
→ Chưa config API key trong `appsettings.Development.json`

### Lỗi: "Only .txt files are allowed"
→ Upload đúng file .txt, không phải .doc/.pdf

### Lỗi: 429 Too Many Requests
→ Quá nhiều requests, đợi 1 phút rồi thử lại

### Lỗi: Timeout
→ Bài viết quá dài, tăng timeout trong config hoặc rút ngắn essay

## 📊 Test với Sample Essays

Folder `samples/` có sẵn các bài mẫu:

- `essay_band_5.txt` - Bài viết Band 5 (grammar đơn giản, vocabulary hạn chế)
- `essay_band_7.txt` - Bài viết Band 7 (cấu trúc tốt, từ vựng academic)

Dùng để test xem AI có chấm chính xác không.

## 🎉 Thành Công!

Nếu tất cả đều chạy OK, bạn có thể:
1. ✅ Test AI grading accuracy
2. ✅ Tune prompts để cải thiện quality
3. ✅ Integrate vào main system
4. ✅ Demo cho stakeholders

---

**Need Help?** Check logs trong console hoặc xem file hướng dẫn chi tiết trong `docs/demoAPI/`

