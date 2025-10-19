# IELTS Grading System - Tổng Quan Dự Án

## 📋 Mô Tả Dự Án

IELTS Grading System là một hệ thống backend chuyên nghiệp phục vụ chấm điểm tự động bài viết IELTS Writing Task 2 sử dụng công nghệ AI (Google Gemini). Hệ thống được xây dựng trên nền tảng .NET 9 với kiến trúc Clean Architecture.

**Website tham khảo**: [IELTS Science](https://ieltsscience.fun/result-task-2-3/c3414397-0114-49b8-bf11-de6e0f8f9527/)

## 🎯 Mục Tiêu Chính

### 1. **Chấm Điểm Tự Động Theo Chuẩn IELTS**
Hệ thống tự động đánh giá bài viết theo 4 tiêu chí chính của IELTS Writing Task 2:

| Tiêu Chí | Mô Tả | Band Score |
|----------|-------|------------|
| **Task Response (TR)** | Đánh giá mức độ trả lời đúng trọng tâm đề bài, phát triển ý và ví dụ hợp lý | 0-9 |
| **Coherence & Cohesion (CC)** | Kiểm tra tính mạch lạc, liên kết logic giữa các câu/đoạn, sử dụng từ nối phù hợp | 0-9 |
| **Lexical Resource (LR)** | Đánh giá vốn từ, collocation, mức độ học thuật và khả năng paraphrase | 0-9 |
| **Grammatical Range & Accuracy (GRA)** | Kiểm tra độ chính xác và đa dạng cấu trúc ngữ pháp | 0-9 |

**Overall Band Score**: Trung bình của 4 tiêu chí trên.

### 2. **Feedback Chi Tiết Theo Segment**
- Phân tích từng phần của bài viết (Introduction, Body Paragraphs, Conclusion)
- Đánh giá Topic Sentence Relevance
- Phát hiện lỗi ngữ pháp và từ vựng
- Đề xuất cải thiện cụ thể

### 3. **Real-time Streaming Response**
- Hiển thị kết quả chấm điểm theo thời gian thực (như ChatGPT)
- Sử dụng Server-Sent Events (SSE) để stream feedback
- WebSocket để thông báo trạng thái xử lý

## 🏗️ Kiến Trúc Tổng Quan

```
┌─────────────────────────────────────────────────────────────┐
│                         Client Layer                         │
│              (Web/Mobile App - Not in scope)                 │
└──────────────────┬──────────────────────────────────────────┘
                   │
         ┌─────────┴─────────┐
         │                   │
    REST API            WebSocket
         │                   │
┌────────▼───────────────────▼─────────────────────────────────┐
│                      IELTSGrading.API                         │
│  • Essay Submission Endpoints                                 │
│  • SSE Streaming Endpoints                                    │
│  • WebSocket Hub (SignalR)                                    │
│  • Result Query Endpoints                                     │
└────────┬──────────────────────────────────────────────────────┘
         │
┌────────▼───────────────────────────────────────────────────┐
│               IELTSGrading.Application                      │
│  • Use Cases (Submit Essay, Get Results, etc.)              │
│  • DTOs & Mappers                                            │
│  • Validation Rules                                          │
│  • Business Logic Orchestration                              │
└────────┬───────────────────────────────────────────────────┘
         │
    ┌────┴────┐
    │         │
┌───▼──┐  ┌──▼──────────────────────────────────────────────┐
│ Core │  │         Background Services                      │
│Domain│  │  • AI Grading Worker (Hosted Service)            │
│Models│  │  • Message Queue Consumer (Kafka)                │
└───┬──┘  │  • Notification Publisher                        │
    │     └──┬────────────────────────────────────────────────┘
    │        │
┌───▼────────▼──────────────────────────────────────────────┐
│              Infrastructure Layer                          │
│  • MongoDB: Essay Storage, Results                         │
│  • PostgreSQL: User Data, Metadata                         │
│  • Redis: Caching, Session                                 │
│  • Kafka: Event Streaming                                  │
│  • Gemini AI: Grading Engine                               │
└────────────────────────────────────────────────────────────┘
```

## 🔄 Luồng Nghiệp Vụ Chính

### 1️⃣ **Submit Essay Flow**
```
User → API → Validate Input → Save to DB → Publish to Kafka
                                                ↓
                              Background Worker picks up task
                                                ↓
                              Call Gemini AI for grading
                                                ↓
                              Stream results via SSE/WebSocket
                                                ↓
                              Save final results to DB
```

### 2️⃣ **AI Grading Process**
```
Essay → Segment Detection → Analyze Each Segment → Generate Feedback
           ↓                        ↓                      ↓
    [Intro, Body1,           [TR, CC, LR, GRA]      [Chain of Thought]
     Body2, Conclusion]                                    ↓
                                                    [Scoring per criteria]
                                                           ↓
                                                    [Final Feedback in Vietnamese]
                                                           ↓
                                                    [Paraphrase Suggestions]
                                                           ↓
                                                    [Model Answer Generation]
```

### 3️⃣ **Real-time Notification Flow**
```
Background Worker → Redis Pub/Sub → SignalR Hub → WebSocket → Client
                         ↓
                  Update progress state
```

## 🎨 Tính Năng Chi Tiết

### ✅ **Core Features (MVP)**
1. **Essay Submission**
   - Input: Prompt (đề bài) + Essay Text
   - Validation: Word count (min 250), format check
   - Storage: MongoDB for essay content

2. **AI-Powered Grading**
   - Integration với Google Gemini API
   - Chấm theo 4 tiêu chí IELTS
   - Sinh feedback chi tiết từng segment
   
3. **Real-time Streaming**
   - SSE endpoint for streaming feedback events
   - Event types: `feed_start`, `CHAIN_OF_THOUGHT`, `SCORING`, `FEEDBACK`, `feed_complete`
   
4. **Result Retrieval**
   - Query by Essay ID
   - Get detailed breakdown per criteria
   - View segment-level feedback

5. **Paraphrase Suggestions**
   - Detect common vocabulary
   - Suggest academic alternatives
   - Provide usage examples

### 🚀 **Advanced Features (Future)**
1. **Model Answer Generation**
   - Generate Band 8+ essay based on user's ideas
   - Maintain original argument structure

2. **Batch Processing**
   - Upload multiple essays
   - Queue management

3. **Teacher Dashboard**
   - Edit scores manually
   - Regenerate feedback
   - Class management

4. **Analytics & Insights**
   - Track improvement over time
   - Common mistakes identification
   - Personalized learning path

## 🛠️ Tech Stack

### **Backend**
- **.NET 9** - Framework chính
- **C# 13** - Ngôn ngữ
- **ASP.NET Core** - Web API
- **SignalR** - WebSocket support
- **MediatR** - CQRS pattern
- **FluentValidation** - Input validation

### **Data Storage**
- **MongoDB** - Document storage cho essays & results
- **PostgreSQL** - Relational data (users, metadata)
- **Redis** - Caching & pub/sub

### **Messaging & Events**
- **Apache Kafka** - Event streaming & async processing
- **Redis Pub/Sub** - Real-time notifications

### **AI Integration**
- **Google Gemini API** - AI grading engine
- **Prompt Engineering** - Custom prompts cho từng criteria

### **Infrastructure**
- **Docker** - Containerization
- **Docker Compose** - Local development
- **Serilog** - Structured logging
- **Health Checks** - Monitoring

## 📊 Phạm Vi Dự Án (Scope)

### ✅ **In Scope**
- Backend API cho IELTS Writing Task 2
- AI grading với 4 tiêu chí
- Real-time feedback streaming
- Background processing với Kafka
- WebSocket notifications
- Database design & implementation
- Integration với Gemini AI

### ❌ **Out of Scope (Phase 1)**
- Frontend application
- User authentication & authorization
- Payment processing
- Mobile app
- IELTS Speaking/Listening/Reading
- Hand-written essay recognition

## 📈 Success Metrics

1. **Accuracy**: >85% correlation với điểm chấm bởi giáo viên IELTS
2. **Performance**: Chấm 1 bài trong <30s
3. **Availability**: 99.5% uptime
4. **Scalability**: Xử lý >100 concurrent requests

## 🔗 Tài Liệu Liên Quan

- [System Architecture](./SYSTEM_ARCHITECTURE.md)
- [Domain Design](./DOMAIN_DESIGN.md)
- [API Design](./API_DESIGN.md)
- [AI Integration](./AI_INTEGRATION.md)
- [Data Models](./DATA_MODELS.md)
- [Implementation Plan](./IMPLEMENTATION_PLAN.md)
- [Technical Specifications](./TECHNICAL_SPECIFICATIONS.md)

---

**Version**: 1.0  
**Last Updated**: October 2025  
**Author**: Development Team

