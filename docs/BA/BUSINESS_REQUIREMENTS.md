# IELTS Grading System - Business Requirements Document (BRD)

## 📋 Document Information

| **Field** | **Details** |
|-----------|-------------|
| **Project Name** | IELTS Grading System - AI-Powered Essay Grading Platform |
| **Document Type** | Business Requirements Document |
| **Version** | 1.0 |
| **Date** | October 2025 |
| **Business Analyst** | BA Team |
| **Stakeholders** | Product Owner, Development Team, End Users (Students & Teachers) |

---

## 🎯 Executive Summary

### Purpose
Xây dựng hệ thống backend core để chấm điểm tự động bài viết IELTS Writing Task 2 sử dụng công nghệ AI (Google Gemini), cung cấp feedback chi tiết theo chuẩn IELTS quốc tế, giúp học viên cải thiện kỹ năng viết một cách hiệu quả.

### Business Goals
1. **Tự động hóa**: Giảm 80% thời gian chấm bài so với chấm thủ công
2. **Mở rộng quy mô**: Phục vụ được >1000 bài chấm/ngày
3. **Chất lượng**: Đạt độ chính xác >85% so với giáo viên IELTS
4. **Trải nghiệm**: Cung cấp kết quả trong <30 giây

### Target Users
- **Học viên IELTS**: Người tự học, luyện thi IELTS
- **Giáo viên IELTS**: Sử dụng để hỗ trợ chấm bài nhanh cho học viên
- **Trung tâm Anh ngữ**: Tích hợp vào hệ thống giảng dạy

---

## 🏢 Business Context

### Current Situation (As-Is)
**Vấn đề hiện tại**:
1. **Chi phí cao**: Thuê giáo viên chấm bài tốn kém (~50-100k/bài)
2. **Thời gian lâu**: Chờ feedback từ 24-72 giờ
3. **Không nhất quán**: Tiêu chí chấm khác nhau giữa các giáo viên
4. **Khó scale**: Không thể xử lý volume lớn trong peak season (tháng thi)
5. **Feedback chung chung**: Thiếu phân tích chi tiết từng phần của bài viết

**Quy trình hiện tại**:
```
Học viên viết bài → Gửi cho giáo viên → Chờ 24-72h → Nhận feedback → Sửa bài
                                         ↓
                              (Giáo viên phải đọc kỹ,
                               phân tích, viết feedback)
```

### Future State (To-Be)
**Giải pháp đề xuất**:
```
Học viên viết bài → Submit hệ thống → AI chấm tự động (30s)
                                              ↓
                                    Nhận feedback chi tiết
                                    Real-time streaming
                                              ↓
                                    - Điểm 4 tiêu chí IELTS
                                    - Phân tích từng đoạn
                                    - Gợi ý từ vựng nâng cao
                                    - Bài mẫu Band 8+
```

**Lợi ích**:
- ✅ Giảm chi phí 90% (từ 50k → 5k/bài)
- ✅ Thời gian phản hồi <30 giây
- ✅ Feedback nhất quán theo chuẩn IELTS
- ✅ Scale không giới hạn
- ✅ Feedback chi tiết hơn (AI có thể phân tích từng câu)

---

## 👥 Stakeholders

### Primary Stakeholders

#### 1. **Students (Học viên IELTS)**
**Needs**:
- Muốn biết band score dự kiến
- Cần feedback chi tiết để cải thiện
- Muốn kết quả nhanh
- Cần gợi ý từ vựng/ngữ pháp học thuật

**Pain Points**:
- Không biết điểm yếu của mình ở đâu
- Feedback chung chung, không cụ thể
- Chờ lâu mới có kết quả
- Chi phí chấm bài cao

#### 2. **Teachers (Giáo viên IELTS)**
**Needs**:
- Tool hỗ trợ chấm bài nhanh
- Có thể edit/adjust điểm AI đưa ra
- Quản lý tiến độ học viên
- Assign bài tập theo lớp

**Pain Points**:
- Tốn nhiều thời gian chấm bài
- Khó theo dõi nhiều học viên cùng lúc
- Phải viết feedback lặp đi lặp lại

#### 3. **Educational Centers (Trung tâm)**
**Needs**:
- Giảm chi phí vận hành
- Tăng số lượng học viên có thể phục vụ
- Tracking & analytics
- White-label solution

### Secondary Stakeholders
- **Development Team**: Build & maintain system
- **Product Owner**: Define features & priorities
- **QA Team**: Ensure quality & accuracy

---

## 📊 Business Requirements

### BR-1: Essay Submission & Validation

**Requirement ID**: BR-1  
**Priority**: CRITICAL  
**Category**: Core Feature

**Business Need**:  
Học viên cần submit bài viết để được chấm điểm. Hệ thống phải validate input để đảm bảo chất lượng.

**Acceptance Criteria**:
1. Học viên có thể nhập/paste bài viết vào hệ thống
2. Hệ thống validate:
   - Tối thiểu 250 từ (chuẩn IELTS Writing Task 2)
   - Tối đa 1000 từ (tránh abuse)
   - Có đề bài (prompt) kèm theo
3. Hiển thị word count real-time khi nhập
4. Thông báo lỗi rõ ràng nếu không đạt yêu cầu
5. Lưu lại lịch sử các bài đã submit

**Business Rules**:
- BR-1.1: Mỗi user có thể submit không giới hạn bài (free tier: 5 bài/tháng)
- BR-1.2: Bài viết phải là tiếng Anh (detect language)
- BR-1.3: Không chấp nhận bài trùng lặp 100% (plagiarism check - future)

---

### BR-2: AI-Powered Grading (4 Criteria)

**Requirement ID**: BR-2  
**Priority**: CRITICAL  
**Category**: Core Feature

**Business Need**:  
Chấm điểm chính xác theo 4 tiêu chí IELTS để học viên biết được năng lực thực tế.

**4 Tiêu Chí IELTS Writing Task 2**:

#### 2.1 Task Response (TR) - 25% weight
**Định nghĩa**: Đánh giá mức độ trả lời đúng yêu cầu đề bài

**Các yếu tố đánh giá**:
- Có trả lời đầy đủ tất cả parts của câu hỏi không?
- Có position/opinion rõ ràng không? (nếu đề yêu cầu)
- Có phát triển ideas với examples/evidence không?
- Có relevant với topic không?

**Band Descriptors** (Simplified):
- **Band 9**: Fully addresses all parts, well-developed ideas with examples
- **Band 7**: Addresses all parts, clear position, relevant ideas
- **Band 5**: Addresses task only partially, unclear position
- **Band 3**: Does not adequately address any part

**Business Logic**:
```
IF bài viết không đề cập đến tất cả yêu cầu → Max Band 6
IF có opinion nhưng không develop → Max Band 6
IF có develop ideas + examples → Band 7+
```

#### 2.2 Coherence & Cohesion (CC) - 25% weight
**Định nghĩa**: Đánh giá tính mạch lạc và liên kết của bài viết

**Các yếu tố đánh giá**:
- Có paragraphing logic không? (intro, body 1, body 2, conclusion)
- Có sử dụng linking words/phrases đúng cách không?
- Ideas có flow tự nhiên không?
- Có referencing (pronouns) đúng không?

**Linking words examples**:
- Contrast: However, Nevertheless, On the other hand
- Addition: Moreover, Furthermore, In addition
- Result: Therefore, Consequently, As a result
- Example: For instance, For example

**Business Logic**:
```
IF thiếu paragraph structure → Max Band 5
IF overuse linking words → Max Band 6
IF skillful use, no lapse → Band 8-9
```

#### 2.3 Lexical Resource (LR) - 25% weight
**Định nghĩa**: Đánh giá vốn từ vựng và cách sử dụng

**Các yếu tố đánh giá**:
- Có range of vocabulary (đa dạng từ) không?
- Có sử dụng less common/academic words không?
- Có collocations tự nhiên không?
- Có lỗi spelling/word form không?

**Examples**:
- Basic (Band 5): "children", "important", "good"
- Advanced (Band 7+): "youngsters", "crucial", "beneficial", "foster cognitive development"

**Business Logic**:
```
IF chỉ dùng common words → Max Band 6
IF có less common words nhưng không chính xác → Band 6
IF flexible use, rare errors → Band 8+
```

#### 2.4 Grammatical Range & Accuracy (GRA) - 25% weight
**Định nghĩa**: Đánh giá cấu trúc ngữ pháp và độ chính xác

**Các yếu tố đánh giá**:
- Có variety of sentence structures không? (simple, compound, complex)
- Có sử dụng tenses đúng không?
- Có lỗi ngữ pháp nào ảnh hưởng meaning không?
- Có punctuation đúng không?

**Sentence structures**:
- Simple: "Schools educate children."
- Compound: "Schools educate children, and parents guide them."
- Complex: "Although schools educate children, parents play a crucial role."

**Business Logic**:
```
IF chỉ simple sentences → Max Band 5
IF mix structures nhưng nhiều lỗi → Band 6
IF complex structures, rare errors → Band 8+
```

**Overall Band Score Calculation**:
```
Overall = (TR + CC + LR + GRA) / 4
Round to nearest 0.5 (IELTS standard)

Example:
TR: 7.0, CC: 7.5, LR: 7.0, GRA: 7.5
Overall = 29.0 / 4 = 7.25 → Round to 7.5
```

**Acceptance Criteria**:
1. Hệ thống trả về điểm cho cả 4 tiêu chí
2. Overall band score được tính chính xác (round 0.5)
3. Mỗi tiêu chí có feedback chi tiết (Vietnamese)
4. Accuracy >85% so với giáo viên IELTS (validate bằng test set)

---

### BR-3: Segment-Based Feedback

**Requirement ID**: BR-3  
**Priority**: HIGH  
**Category**: Core Feature

**Business Need**:  
Học viên cần biết cụ thể phần nào của bài viết cần cải thiện, không chỉ feedback chung chung.

**Segment Types**:

#### 3.1 Introduction (Mở bài)
**Phân tích**:
- Hook/Background có hấp dẫn không?
- Có paraphrase đề bài không?
- Có thesis statement rõ ràng không?

**Feedback Example**:
```
✅ Good: Bạn đã paraphrase tốt đề bài
❌ Issue: Thesis statement chưa rõ position của bạn
💡 Suggestion: Thêm câu "I believe that..." để làm rõ quan điểm
```

#### 3.2 Body Paragraphs (Thân bài)
**Phân tích**:
- Topic sentence có relevant không?
- Có supporting ideas + examples không?
- Có concluding sentence không?

**Structure mẫu**:
```
Topic Sentence → Explanation → Example → Concluding Sentence
```

#### 3.3 Conclusion (Kết bài)
**Phân tích**:
- Có summarize main points không?
- Có restate position không?
- Có introduce new ideas không? (không nên có)

**Acceptance Criteria**:
1. Tự động detect các segments (intro, body, conclusion)
2. Mỗi segment có feedback riêng
3. Highlight specific issues với line number
4. Provide rewrite suggestions

---

### BR-4: Real-Time Streaming Feedback

**Requirement ID**: BR-4  
**Priority**: HIGH  
**Category**: UX Enhancement

**Business Need**:  
Học viên muốn thấy tiến trình chấm bài (như ChatGPT), tạo cảm giác engaging hơn là chờ 30s không có gì.

**User Experience**:
```
[Submitting...] → [Analyzing Task Response...] → [Checking Grammar...] 
→ [Generating Feedback...] → [Complete! ✓]
```

**Technical Implementation**:
- Sử dụng Server-Sent Events (SSE)
- Stream từng phần feedback khi AI generate
- Show progress bar (0-100%)

**Event Flow**:
```
1. feed_start → "Bắt đầu chấm Task Response"
2. CHAIN_OF_THOUGHT → Hiển thị quá trình phân tích của AI
3. SCORING → Hiển thị điểm
4. FEEDBACK → Hiển thị nhận xét tiếng Việt
5. feed_complete → Hoàn thành tiêu chí này
... (repeat cho 4 criteria)
```

**Acceptance Criteria**:
1. User thấy progress real-time
2. Không bị timeout (>30s)
3. Có fallback nếu connection bị drop
4. Mobile-friendly (works on 3G)

---

### BR-5: Paraphrase & Vocabulary Enhancement

**Requirement ID**: BR-5  
**Priority**: MEDIUM  
**Category**: Learning Enhancement

**Business Need**:  
Học viên muốn học cách improve vocabulary từ bài viết của chính mình.

**Features**:

#### 5.1 Detect Common Words
Identify từ quá phổ thông trong bài viết:
- "children" → "youngsters", "offspring"
- "important" → "crucial", "vital", "significant"
- "good" → "beneficial", "advantageous"

#### 5.2 Suggest Academic Alternatives
Mỗi suggestion bao gồm:
- **Word**: youngsters
- **Meaning**: young people
- **Example**: "Youngsters today face unprecedented challenges"
- **Band Level**: 7.0
- **Collocation**: "modern youngsters", "today's youngsters"

#### 5.3 Context-Aware Suggestions
```
Original: "Children should study at home"
Suggestion: "Youngsters should receive homeschooling"
Explanation: "receive homeschooling" là collocation tự nhiên hơn "study at home"
```

**Acceptance Criteria**:
1. Highlight ít nhất 10 words có thể improve
2. Mỗi word có 2-3 alternatives
3. Show examples trong context
4. Indicate band level của từ đề xuất

---

### BR-6: WebSocket Notifications

**Requirement ID**: BR-6  
**Priority**: MEDIUM  
**Category**: Real-Time Communication

**Business Need**:  
User có thể rời khỏi trang và quay lại, vẫn nhận được notification khi chấm xong.

**Scenarios**:

#### 6.1 Multi-Tab Support
User mở nhiều tab, tất cả đều nhận notification khi có update.

#### 6.2 Background Processing
User submit bài, đóng browser, mở lại sau 2 phút → See completed result.

#### 6.3 Push Notification (Future)
Mobile app nhận push notification khi grading complete.

**Technical Flow**:
```
User Submit → Background Worker Process → Publish to Redis Pub/Sub
                                                  ↓
                                           SignalR Hub
                                                  ↓
                                      Broadcast to WebSocket clients
```

**Acceptance Criteria**:
1. User subscribe to essay ID via WebSocket
2. Receive updates: "processing", "50% complete", "100% done"
3. Auto-reconnect nếu connection drop
4. Unsubscribe khi user leave page

---

### BR-7: Teacher Management Features (Future Phase)

**Requirement ID**: BR-7  
**Priority**: LOW (Phase 2)  
**Category**: Teacher Tools

**Business Need**:  
Giáo viên cần tools để manage học viên và adjust AI results.

**Features**:

#### 7.1 Class Management
- Create classes (e.g., "IELTS 7.0 - Morning Class")
- Add students to class
- Assign essays (homework)

#### 7.2 Edit AI Scores
- View AI-generated score
- Adjust if not accurate
- Add teacher's comment
- Regenerate feedback

#### 7.3 Progress Tracking
- View student's improvement over time
- Identify common mistakes
- Generate reports

**Acceptance Criteria** (Phase 2):
1. Teacher can create unlimited classes
2. Can assign essays with deadline
3. Can override AI scores with justification
4. Dashboard shows class analytics

---

## 🔄 Business Processes

### Process 1: Student Essay Submission Flow

```mermaid
sequenceDiagram
    participant S as Student
    participant UI as Web UI
    participant API as API Backend
    participant Q as Kafka Queue
    participant BG as Background Worker
    participant AI as Gemini AI
    participant DB as Database
    participant WS as WebSocket

    S->>UI: Paste essay + prompt
    UI->>UI: Count words (client-side)
    UI-->>S: Show word count
    S->>UI: Click "Submit"
    UI->>API: POST /api/v1/essays
    API->>API: Validate (250+ words)
    API->>DB: Save essay (status: pending)
    API->>Q: Publish EssaySubmittedEvent
    API-->>UI: Return essayId
    UI-->>S: "Đang chấm bài..." + progress bar
    
    BG->>Q: Consume event
    BG->>DB: Update status → in_progress
    BG->>AI: Call Gemini API (stream mode)
    
    loop For each criteria (TR, CC, LR, GRA)
        AI-->>BG: Stream feedback chunks
        BG->>WS: Broadcast progress update
        WS-->>UI: Update UI real-time
    end
    
    BG->>DB: Save final result (status: completed)
    BG->>WS: Broadcast "Completed"
    WS-->>UI: Show final result
    UI-->>S: Display scores + feedback
```

**Business Rules**:
1. Validation phải diễn ra ở cả client và server
2. User phải thấy feedback trong <30 giây
3. Nếu AI service down, return error message rõ ràng
4. Lưu essay ngay cả khi chưa chấm xong (để user có thể query)

---

### Process 2: Teacher Review & Edit Flow (Phase 2)

```mermaid
sequenceDiagram
    participant T as Teacher
    participant UI as Teacher Dashboard
    participant API as API Backend
    participant DB as Database
    
    T->>UI: View student's essay
    UI->>API: GET /api/v1/essays/{id}
    API->>DB: Fetch essay + AI result
    API-->>UI: Return data
    UI-->>T: Show essay + AI scores
    
    T->>UI: Edit score (TR: 7.0 → 7.5)
    T->>UI: Add comment "Good improvement on examples"
    UI->>API: PATCH /api/v1/grading/{id}/teacher-review
    API->>DB: Update scores + add teacher comment
    API->>DB: Create audit log (who changed, when)
    API-->>UI: Success
    UI-->>T: "Saved successfully"
```

**Business Rules**:
1. Chỉ teacher mới được edit scores
2. Phải log lại ai edit, khi nào
3. Student nhìn thấy both AI score & teacher's adjusted score
4. Teacher comment xuất hiện riêng, không ghi đè AI feedback

---

## 📏 Business Rules Summary

### Validation Rules

| Rule ID | Description | Example |
|---------|-------------|---------|
| VAL-001 | Essay min 250 words | "Your essay has 180 words. Minimum is 250." |
| VAL-002 | Essay max 1000 words | "Your essay has 1050 words. Maximum is 1000." |
| VAL-003 | Prompt required | "Please provide the essay prompt/question." |
| VAL-004 | English language only | "Essay must be in English." (detect by language) |
| VAL-005 | No duplicate submission | "This essay was already submitted 5 minutes ago." |

### Scoring Rules

| Rule ID | Description | Logic |
|---------|-------------|-------|
| SCO-001 | Band score range: 0-9 | Any score outside rejected |
| SCO-002 | Round to 0.5 | 7.25 → 7.5, 7.74 → 7.5, 7.75 → 8.0 |
| SCO-003 | Overall = avg of 4 criteria | (TR+CC+LR+GRA)/4 |
| SCO-004 | Min score = 0, Max = 9 | Cannot exceed range |

### Rate Limiting Rules

| Rule ID | Description | Limit |
|---------|-------------|-------|
| RATE-001 | Free tier | 5 essays/month |
| RATE-002 | Student tier | Unlimited |
| RATE-003 | API rate limit | 100 requests/minute per IP |
| RATE-004 | Concurrent grading | Max 10 essays processing at same time per user |

---

## 🎯 Success Metrics (KPIs)

### Operational Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Processing Time** | <30s per essay | Avg time from submit to complete |
| **System Uptime** | >99.5% | Monitored 24/7 |
| **Concurrent Users** | Support 1000+ | Load testing |
| **Essays/Day** | >1000 | Daily volume |

### Quality Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Accuracy** | >85% correlation with human graders | A/B testing with IELTS teachers |
| **User Satisfaction** | >4.5/5 stars | User feedback surveys |
| **Feedback Quality** | >80% find it helpful | Survey after each grading |

### Business Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Cost per Essay** | <5,000 VND | AI API cost + infrastructure |
| **User Retention** | >60% return users | Monthly active users |
| **Conversion Rate** | >20% free → paid | Subscription conversion |

---

## 🚫 Out of Scope (Phase 1)

| Feature | Reason | Future Phase? |
|---------|--------|---------------|
| User Authentication | Focus on core grading first | Phase 2 |
| Payment Integration | Business model TBD | Phase 2 |
| IELTS Writing Task 1 | Different structure, needs separate logic | Phase 3 |
| Speaking/Listening/Reading | Completely different domain | Not planned |
| Mobile App | Web-first approach | Phase 3 |
| Plagiarism Detection | Requires external service integration | Phase 2 |
| Handwriting Recognition | Complex OCR, low accuracy | Phase 2 (VIP tier) |
| Multi-language Support | Focus on Vietnamese learners first | Phase 3 |

---

## 📅 Business Timeline

### Phase 1 (MVP - 3 months)
**Goal**: Core grading functionality
- ✅ Essay submission
- ✅ AI grading (4 criteria)
- ✅ Segment feedback
- ✅ Real-time streaming
- ✅ Basic WebSocket notifications

**Success Criteria**: 
- 100 beta users successfully using system
- >80% satisfaction rate
- <30s processing time achieved

### Phase 2 (Teacher Tools - 2 months)
**Goal**: Teacher-facing features
- Class management
- Edit AI scores
- Assign homework
- Progress tracking

**Success Criteria**:
- 10 teachers onboarded
- 500 students using via teacher assignments

### Phase 3 (Scale & Optimize - 2 months)
**Goal**: Production-ready
- Performance optimization
- Advanced analytics
- Mobile responsive
- Handwriting OCR (VIP)

**Success Criteria**:
- 1000+ essays/day
- 99.9% uptime
- Profitable unit economics

---

## 💰 Business Model (Future)

### Pricing Tiers

| Tier | Price | Features | Target Users |
|------|-------|----------|--------------|
| **Free** | 0đ | 5 essays/month, basic feedback | Trial users |
| **Student** | 74k/month | Unlimited essays, full feedback, paraphrase | Self-learners |
| **Teacher** | 124k/month | Student features + class mgmt + edit scores | Teachers with <50 students |
| **VIP** | 299k/month | All features + handwriting OCR + priority support | Teachers/Centers |

### Revenue Projections (Example)

**Assumptions**:
- 1000 users after 6 months
- 20% conversion to Student tier
- 5% conversion to Teacher tier

**Monthly Revenue**:
- Student: 200 users × 74k = 14.8M VND
- Teacher: 50 users × 124k = 6.2M VND
- **Total**: ~21M VND/month (~$900 USD)

**Costs**:
- AI API: ~5M VND/month (1000 essays/day × 5k/essay)
- Infrastructure: ~2M VND/month (AWS/Azure)
- **Net**: ~14M VND/month profit

---

## ⚠️ Risks & Mitigation

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| **AI inaccuracy** | High | Medium | Validate with test set, allow teacher override |
| **Gemini API downtime** | High | Low | Implement retry logic, fallback to cached responses |
| **Slow processing (>30s)** | Medium | Medium | Optimize prompts, use streaming, scale workers |
| **High AI costs** | Medium | Medium | Cache similar essays, optimize token usage |
| **User privacy concerns** | High | Low | Encrypt essays, clear data retention policy |
| **Competitor enters market** | Medium | High | Focus on quality & UX, build moat with teacher features |

---

## 📚 Appendix

### Glossary

| Term | Definition |
|------|------------|
| **Band Score** | IELTS scoring system from 0-9 (increments of 0.5) |
| **Task Response** | One of 4 IELTS criteria, measures how well the question is answered |
| **Coherence** | Logical flow of ideas |
| **Cohesion** | Use of linking words to connect ideas |
| **Lexical Resource** | Vocabulary range and accuracy |
| **Collocation** | Words that naturally go together (e.g., "make a decision") |
| **SSE** | Server-Sent Events, for real-time streaming |
| **Segment** | A part of the essay (intro, body, conclusion) |

### References

1. IELTS Official Band Descriptors: https://ielts.org/
2. [IELTS Science - Reference Website](https://ieltsscience.fun/)
3. Google Gemini API Documentation: https://ai.google.dev/

---

**Next Document**: [Use Case Analysis](./USE_CASES.md)

