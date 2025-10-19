# IELTS Grading System - Use Case Analysis

## 📋 Document Information

| **Field** | **Details** |
|-----------|-------------|
| **Document Type** | Use Case Specification |
| **Version** | 1.0 |
| **Date** | October 2025 |

---

## 👥 Actors

### Primary Actors
1. **Student** - Người học IELTS, nộp bài để được chấm
2. **Teacher** - Giáo viên, xem và edit kết quả chấm (Phase 2)
3. **System Administrator** - Quản trị hệ thống (Phase 2)

### Secondary Actors
1. **Gemini AI Service** - External AI service để chấm bài
2. **Background Worker** - Internal service xử lý chấm bài async
3. **Notification Service** - Gửi thông báo real-time

---

## 📊 Use Case Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    IELTS Grading System                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│   Student                                                    │
│      │                                                       │
│      ├──► UC-01: Submit Essay                               │
│      │                                                       │
│      ├──► UC-02: View Essay Status                          │
│      │                                                       │
│      ├──► UC-03: View Grading Results                       │
│      │         ↑                                             │
│      │         │ <<include>>                                │
│      │         ├── UC-03a: View Overall Scores              │
│      │         ├── UC-03b: View Detailed Feedback           │
│      │         ├── UC-03c: View Segment Analysis            │
│      │         └── UC-03d: View Paraphrase Suggestions      │
│      │                                                       │
│      ├──► UC-04: Stream Real-time Feedback                  │
│      │                                                       │
│      └──► UC-05: List My Essays                             │
│                                                              │
│   Background Worker                                          │
│      │                                                       │
│      └──► UC-06: Process Essay Grading                      │
│                  ↑                                           │
│                  │ <<include>>                               │
│                  ├── UC-06a: Detect Segments                │
│                  ├── UC-06b: Analyze Task Response          │
│                  ├── UC-06c: Analyze Coherence & Cohesion   │
│                  ├── UC-06d: Analyze Lexical Resource       │
│                  ├── UC-06e: Analyze Grammar                │
│                  ├── UC-06f: Generate Paraphrase Suggestions│
│                  └── UC-06g: Calculate Overall Score        │
│                                                              │
│   Teacher (Phase 2)                                          │
│      │                                                       │
│      ├──► UC-07: View Student Essays                        │
│      │                                                       │
│      ├──► UC-08: Edit AI Scores                             │
│      │                                                       │
│      └──► UC-09: Add Teacher Comments                       │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 📝 Use Case Specifications

### UC-01: Submit Essay

**ID**: UC-01  
**Name**: Submit Essay for Grading  
**Actor**: Student  
**Priority**: CRITICAL  
**Preconditions**: None  
**Postconditions**: Essay saved, grading process started

#### Main Flow
1. Student navigates to essay submission page
2. System displays essay submission form with:
   - Prompt/Question input field
   - Essay text area
   - Word counter (live update)
3. Student enters essay prompt (required)
4. Student types/pastes essay content
5. System validates word count in real-time:
   - Displays current word count
   - Shows min requirement (250 words)
   - Enables/disables submit button based on count
6. Student clicks "Submit for Grading"
7. System validates input:
   - ✓ Prompt not empty
   - ✓ Essay >= 250 words
   - ✓ Essay <= 1000 words
8. System saves essay to database (status: pending)
9. System publishes EssaySubmittedEvent to Kafka
10. System returns essayId and redirects to results page
11. System displays "Grading in progress..." message

**Alternative Flows**:

**A1: Word count < 250**
- 7a. System shows validation error: "Bài viết phải có ít nhất 250 từ (hiện tại: {count} từ)"
- 7b. Submit button remains disabled
- 7c. Use case continues at step 4

**A2: Word count > 1000**
- 7a. System shows validation error: "Bài viết không được vượt quá 1000 từ (hiện tại: {count} từ)"
- 7b. Use case continues at step 4

**A3: Prompt empty**
- 7a. System shows validation error: "Vui lòng nhập đề bài (prompt)"
- 7b. Use case continues at step 3

**Exception Flows**:

**E1: System error during save**
- 8a. System logs error
- 8b. System displays error message: "Có lỗi xảy ra, vui lòng thử lại"
- 8c. Use case ends

**E2: Kafka publishing failed**
- 9a. System logs error
- 9b. Essay remains in "pending" status
- 9c. Background worker will retry from queue
- 9d. Use case continues (user sees "pending" status)

#### Business Rules
- **BR-001**: Essay must be between 250-1000 words
- **BR-002**: Prompt must not be empty
- **BR-003**: Essay must be detected as English language (future)
- **BR-004**: Rate limit: Max 5 submissions per hour per user (free tier)

#### UI Mockup
```
┌───────────────────────────────────────────────────────┐
│  Submit Your Essay                                     │
├───────────────────────────────────────────────────────┤
│                                                        │
│  Essay Prompt/Question *                              │
│  ┌──────────────────────────────────────────────────┐│
│  │ Some people believe that children should be...   ││
│  └──────────────────────────────────────────────────┘│
│                                                        │
│  Your Essay *                                          │
│  ┌──────────────────────────────────────────────────┐│
│  │ In modern society, there is an ongoing debate... ││
│  │                                                   ││
│  │                                                   ││
│  │                                                   ││
│  │                                                   ││
│  └──────────────────────────────────────────────────┘│
│                                                        │
│  Word Count: 342 / 250 minimum ✓                      │
│                                                        │
│  [      Submit for Grading      ]                     │
│                                                        │
└───────────────────────────────────────────────────────┘
```

---

### UC-02: View Essay Status

**ID**: UC-02  
**Name**: View Essay Grading Status  
**Actor**: Student  
**Priority**: HIGH  
**Preconditions**: Essay has been submitted (UC-01)  
**Postconditions**: User sees current grading status

#### Main Flow
1. Student navigates to results page with essayId
2. System retrieves essay from database
3. System checks essay status:
   - **pending**: "Đang chờ xử lý..."
   - **in_progress**: "Đang chấm bài... {progress}%"
   - **completed**: Shows full results (go to UC-03)
   - **failed**: "Có lỗi xảy ra, vui lòng thử lại"
4. If status is "in_progress":
   - System subscribes to WebSocket for updates
   - System displays progress bar
   - System shows current step (e.g., "Analyzing Task Response...")
5. System receives real-time updates via WebSocket
6. System updates UI with new progress
7. When status changes to "completed":
   - System navigates to UC-03 (View Results)

**Alternative Flows**:

**A1: Essay not found**
- 2a. System displays "Không tìm thấy bài viết"
- 2b. Use case ends

**A2: WebSocket connection failed**
- 4a. System falls back to polling (refresh every 5s)
- 4b. Use case continues

**Exception Flows**:

**E1: Grading failed**
- 3a. System displays error message with reason
- 3b. System offers "Retry" button
- 3c. Use case ends

#### UI Mockup
```
┌───────────────────────────────────────────────────────┐
│  Grading in Progress                                   │
├───────────────────────────────────────────────────────┤
│                                                        │
│  ⏳ Đang chấm bài của bạn...                           │
│                                                        │
│  [████████████████░░░░░░░░░░] 65%                     │
│                                                        │
│  Current Step: Analyzing Coherence & Cohesion         │
│                                                        │
│  Estimated time remaining: 10 seconds                  │
│                                                        │
└───────────────────────────────────────────────────────┘
```

---

### UC-03: View Grading Results

**ID**: UC-03  
**Name**: View Complete Grading Results  
**Actor**: Student  
**Priority**: CRITICAL  
**Preconditions**: Essay grading completed (status: completed)  
**Postconditions**: User sees full grading results

#### Main Flow
1. Student navigates to results page (or redirected from UC-02)
2. System retrieves essay and grading results from database
3. System displays overall band scores:
   - Task Response: X.X
   - Coherence & Cohesion: X.X
   - Lexical Resource: X.X
   - Grammatical Range & Accuracy: X.X
   - **Overall Band Score: X.X**
4. System displays detailed feedback for each criterion
5. System displays segment-by-segment analysis
6. System displays paraphrase suggestions
7. Student can:
   - Expand/collapse each section
   - Copy feedback to clipboard
   - Download results as PDF (future)
   - Submit new essay

**Included Use Cases**:
- UC-03a: View Overall Scores
- UC-03b: View Detailed Feedback
- UC-03c: View Segment Analysis
- UC-03d: View Paraphrase Suggestions

#### UI Mockup
```
┌───────────────────────────────────────────────────────┐
│  Essay Grading Results                        [PDF ⬇] │
├───────────────────────────────────────────────────────┤
│                                                        │
│  ┌──────────────────────────────────────────────────┐│
│  │   Overall Band Score: 7.5                        ││
│  │                                                   ││
│  │   Task Response:              7.5  [▓▓▓▓▓▓▓░░]   ││
│  │   Coherence & Cohesion:       8.0  [▓▓▓▓▓▓▓▓░]   ││
│  │   Lexical Resource:           7.0  [▓▓▓▓▓▓▓░░]   ││
│  │   Grammatical Range & Accuracy: 7.5 [▓▓▓▓▓▓▓░░]  ││
│  └──────────────────────────────────────────────────┘│
│                                                        │
│  📝 Detailed Feedback                                  │
│  ┌──────────────────────────────────────────────────┐│
│  │ ▼ Task Response (Band 7.5)                       ││
│  │   **Nhận xét**: Bài viết đã trả lời đầy đủ...   ││
│  │   **Cách cải thiện**: Bạn có thể thêm...         ││
│  │                                                   ││
│  │ ▼ Coherence & Cohesion (Band 8.0)                ││
│  │   **Nhận xét**: Bài viết có cấu trúc rõ ràng... ││
│  │   ...                                             ││
│  └──────────────────────────────────────────────────┘│
│                                                        │
│  📄 Segment Analysis                                   │
│  ┌──────────────────────────────────────────────────┐│
│  │ ▼ Introduction (Good)                             ││
│  │   - Paraphrase tốt                                ││
│  │   - Thesis statement rõ ràng                      ││
│  │                                                   ││
│  │ ▼ Body Paragraph 1 (Very Good)                   ││
│  │   - Topic sentence relevant                       ││
│  │   - Strong examples                               ││
│  └──────────────────────────────────────────────────┘│
│                                                        │
│  💡 Vocabulary Enhancement                             │
│  ┌──────────────────────────────────────────────────┐│
│  │ "children" → "youngsters" (Band 7)                ││
│  │   Context: "...children should be taught..."      ││
│  │   Example: "Youngsters today face challenges"    ││
│  │                                                   ││
│  │ "important" → "crucial" (Band 7)                  ││
│  │   ...                                             ││
│  └──────────────────────────────────────────────────┘│
│                                                        │
│  [Submit Another Essay]                                │
│                                                        │
└───────────────────────────────────────────────────────┘
```

---

### UC-03a: View Overall Scores

**ID**: UC-03a  
**Name**: View Overall Band Scores  
**Actor**: Student  
**Priority**: CRITICAL  
**Preconditions**: Called from UC-03  
**Postconditions**: User sees 4 criterion scores + overall

#### Main Flow
1. System displays score summary card at top of page
2. For each criterion, display:
   - Criterion name (in Vietnamese)
   - Band score (X.X format)
   - Visual bar chart representation
3. Display calculated overall band score (prominent)
4. Use color coding:
   - 8.0-9.0: Green (Excellent)
   - 7.0-7.5: Blue (Good)
   - 6.0-6.5: Yellow (Satisfactory)
   - <6.0: Orange (Needs improvement)

---

### UC-03b: View Detailed Feedback

**ID**: UC-03b  
**Name**: View Criterion-by-Criterion Feedback  
**Actor**: Student  
**Priority**: CRITICAL  
**Preconditions**: Called from UC-03  
**Postconditions**: User reads detailed feedback

#### Main Flow
1. System displays 4 expandable sections (accordion)
2. Each section contains:
   - **Chain of Thought**: Quá trình phân tích của AI (collapsible)
   - **Score Content**: Band descriptor (e.g., "Band 7.5" or "Good")
   - **Feedback Content**: Nhận xét chi tiết bằng tiếng Việt
3. Feedback structure:
   ```
   **Nhận xét**
   [Detailed analysis in Vietnamese]
   
   **Điểm mạnh**
   - Strength 1
   - Strength 2
   
   **Cần cải thiện**
   - Issue 1
   - Issue 2
   
   **Cách cải thiện**
   - Suggestion 1 with example
   - Suggestion 2 with example
   ```

---

### UC-03c: View Segment Analysis

**ID**: UC-03c  
**Name**: View Segment-by-Segment Feedback  
**Actor**: Student  
**Priority**: HIGH  
**Preconditions**: Called from UC-03  
**Postconditions**: User sees feedback for each paragraph

#### Main Flow
1. System identifies segments from essay:
   - Introduction (1 paragraph)
   - Body Paragraph 1
   - Body Paragraph 2
   - (Optional) Body Paragraph 3
   - Conclusion (1 paragraph)
2. For each segment, display:
   - Segment title & type
   - Original text excerpt
   - Specific feedback for that segment
   - Rating (Good / Satisfactory / Needs Improvement)
3. Highlight specific issues inline:
   - Grammar errors (red underline)
   - Vocabulary suggestions (blue underline)
   - Unclear sentences (yellow highlight)

---

### UC-03d: View Paraphrase Suggestions

**ID**: UC-03d  
**Name**: View Vocabulary Enhancement Suggestions  
**Actor**: Student  
**Priority**: MEDIUM  
**Preconditions**: Called from UC-03  
**Postconditions**: User learns better vocabulary

#### Main Flow
1. System displays list of identified common words
2. For each word:
   - Show original word/phrase
   - Show context where it appears
   - Provide 2-3 alternative suggestions
   - Each suggestion includes:
     * Alternative word
     * Meaning
     * Example sentence
     * Band level indicator (6.0, 7.0, 8.0+)
     * Usage notes (collocation, formality)
3. User can click on suggestion to see more examples
4. User can copy suggestion to clipboard

---

### UC-04: Stream Real-time Feedback

**ID**: UC-04  
**Name**: Receive Real-time Streaming Feedback  
**Actor**: Student  
**Priority**: HIGH  
**Preconditions**: Essay submitted, grading in progress  
**Postconditions**: User sees feedback as it's generated

#### Main Flow
1. Student stays on results page after submission
2. System establishes SSE connection to `/api/v1/grading/{essayId}/stream`
3. System receives streaming events:
   - `feed_start`: "Starting analysis of Task Response..."
   - `CHAIN_OF_THOUGHT`: AI thinking process (optional display)
   - `SCORING`: Band score revealed
   - `FEEDBACK`: Detailed feedback appears
   - `feed_complete`: "Task Response analysis complete ✓"
4. System updates UI incrementally as events arrive
5. Repeat for all 4 criteria
6. System receives `segment_feed_start` for each paragraph
7. System displays segment feedback incrementally
8. When all events complete, system shows "Grading Complete ✓"

**Event Flow Example**:
```
[0s]  feed_start: Task Response
[2s]  CHAIN_OF_THOUGHT: "The essay addresses both views..."
[5s]  SCORING: "Band 7.5"
[7s]  FEEDBACK: "**Nhận xét**: Bài viết..."
[8s]  feed_complete: Task Response ✓

[8s]  feed_start: Coherence & Cohesion
[10s] CHAIN_OF_THOUGHT: "The essay uses linking words..."
...
[25s] All criteria complete
[26s] segment_feed_start: Introduction
...
[30s] Complete ✓
```

**Alternative Flows**:

**A1: SSE connection failed**
- 2a. System falls back to polling
- 2b. Refresh every 5 seconds
- 2c. Show progress spinner
- 2d. Use case continues

**A2: Connection timeout**
- 4a. System displays "Connection lost, retrying..."
- 4b. System attempts reconnection (3 retries)
- 4c. If all retries fail, fall back to polling

---

### UC-05: List My Essays

**ID**: UC-05  
**Name**: View List of Submitted Essays  
**Actor**: Student  
**Priority**: MEDIUM  
**Preconditions**: User has submitted at least one essay  
**Postconditions**: User sees their essay history

#### Main Flow
1. Student navigates to "My Essays" page
2. System retrieves essays for current user from database
3. System displays essay list with:
   - Essay ID (short)
   - Prompt (first 100 chars)
   - Submission date
   - Status (pending / in_progress / completed / failed)
   - Overall band score (if completed)
4. System implements pagination (20 per page)
5. System allows filtering:
   - By status
   - By date range
   - By score range
6. Student can click on essay to view details (go to UC-03)

#### UI Mockup
```
┌───────────────────────────────────────────────────────┐
│  My Essays                                    [Filter▼]│
├───────────────────────────────────────────────────────┤
│                                                        │
│  ┌──────────────────────────────────────────────────┐│
│  │ 📝 Some people believe that children...          ││
│  │    Oct 11, 2025 • Completed • Band 7.5           ││
│  │    [View Results →]                               ││
│  └──────────────────────────────────────────────────┘│
│                                                        │
│  ┌──────────────────────────────────────────────────┐│
│  │ 📝 Some argue that technology has made...        ││
│  │    Oct 10, 2025 • Completed • Band 7.0           ││
│  │    [View Results →]                               ││
│  └──────────────────────────────────────────────────┘│
│                                                        │
│  ┌──────────────────────────────────────────────────┐│
│  │ 📝 In many countries, people are moving...       ││
│  │    Oct 9, 2025 • Failed ⚠                        ││
│  │    [Retry]                                        ││
│  └──────────────────────────────────────────────────┘│
│                                                        │
│  [1] 2 3 4 ... 10                                      │
│                                                        │
└───────────────────────────────────────────────────────┘
```

---

### UC-06: Process Essay Grading (Background)

**ID**: UC-06  
**Name**: Process Essay Grading (Background Worker)  
**Actor**: Background Worker Service  
**Priority**: CRITICAL  
**Preconditions**: Essay submitted to Kafka queue  
**Postconditions**: Grading results saved to database

#### Main Flow
1. Background Worker consumes EssaySubmittedEvent from Kafka
2. Worker retrieves essay from database by ID
3. Worker updates essay status to "in_progress"
4. Worker publishes status update via Redis Pub/Sub
5. Worker calls UC-06a: Detect Segments
6. For each criterion (TR, CC, LR, GRA):
   - Worker calls Gemini AI with custom prompt
   - Worker receives streaming response
   - Worker publishes streaming events to Redis
   - Worker parses AI response:
     * Extract chain of thought
     * Extract score
     * Extract feedback
   - Worker saves feedback to database
7. Worker calls UC-06f: Generate Paraphrase Suggestions
8. Worker calls UC-06g: Calculate Overall Score
9. Worker updates essay status to "completed"
10. Worker publishes GradingCompletedEvent
11. Worker sends notification via SignalR

**Included Use Cases**:
- UC-06a: Detect Segments
- UC-06b: Analyze Task Response
- UC-06c: Analyze Coherence & Cohesion
- UC-06d: Analyze Lexical Resource
- UC-06e: Analyze Grammar
- UC-06f: Generate Paraphrase Suggestions
- UC-06g: Calculate Overall Score

**Alternative Flows**:

**A1: Kafka message processing failed**
- 1a. Worker logs error
- 1b. Worker sends message to dead letter queue
- 1c. Use case ends

**A2: Essay not found in database**
- 2a. Worker logs error (data inconsistency)
- 2b. Worker sends alert to admin
- 2c. Use case ends

**Exception Flows**:

**E1: Gemini AI timeout**
- 6a. Worker retries 3 times with exponential backoff
- 6b. If all retries fail:
  - Worker updates status to "failed"
  - Worker logs error details
  - Worker sends notification to user
- 6c. Use case ends

**E2: AI response parsing failed**
- 6a. Worker logs raw response
- 6b. Worker uses fallback scores (6.0 for all)
- 6c. Worker adds note: "Automated scoring unavailable"
- 6d. Use case continues

**E3: Database save failed**
- 9a. Worker retries 3 times
- 9b. If failed, log error and keep message in queue
- 9c. Message will be reprocessed on next worker restart

#### Detailed Sub-Flows

---

### UC-06a: Detect Segments

**ID**: UC-06a  
**Name**: Detect Essay Segments  
**Actor**: Background Worker  
**Priority**: CRITICAL

#### Algorithm
1. Split essay by double newline (`\n\n`) or paragraph breaks
2. Identify segments:
   - **First paragraph**: Introduction
   - **Last paragraph**: Conclusion
   - **Middle paragraphs**: Body paragraphs
3. Extract:
   - Segment order (1, 2, 3...)
   - Segment type (intro, body, conclusion)
   - Segment content (text)
4. Return list of segments

**Example**:
```
Input Essay:
"In modern society... [paragraph 1]

Schools can be considered... [paragraph 2]

However, parents play... [paragraph 3]

In conclusion... [paragraph 4]"

Output:
[
  {order: 1, type: "introduction", content: "In modern society..."},
  {order: 2, type: "body", content: "Schools can be considered..."},
  {order: 3, type: "body", content: "However, parents play..."},
  {order: 4, type: "conclusion", content: "In conclusion..."}
]
```

---

### UC-06b: Analyze Task Response

**ID**: UC-06b  
**Name**: Analyze Task Response Criterion  
**Actor**: Background Worker  
**Priority**: CRITICAL

#### Main Flow
1. Worker constructs prompt for Gemini:
   ```
   You are an IELTS examiner. Analyze the following essay for Task Response.
   
   Essay Prompt: {prompt}
   Essay: {essay_text}
   
   Evaluate based on:
   - Does it address all parts of the question?
   - Is there a clear position?
   - Are ideas well-developed with examples?
   
   Provide:
   1. Chain of thought (analysis process)
   2. Band score (0-9, increments of 0.5)
   3. Detailed feedback in Vietnamese
   ```

2. Worker calls Gemini API (streaming mode)
3. Worker receives response in chunks:
   ```json
   {"type": "chain_of_thought", "content": "The essay addresses..."}
   {"type": "score", "content": "Band 7.5"}
   {"type": "feedback", "content": "**Nhận xét**: Bài viết đã..."}
   ```

4. Worker parses and publishes each chunk via SSE
5. Worker saves complete feedback to database

**Similar flows for**:
- UC-06c: Coherence & Cohesion (different prompt)
- UC-06d: Lexical Resource (different prompt)
- UC-06e: Grammar (different prompt)

---

### UC-06f: Generate Paraphrase Suggestions

**ID**: UC-06f  
**Name**: Generate Vocabulary Enhancement Suggestions  
**Actor**: Background Worker  
**Priority**: MEDIUM

#### Main Flow
1. Worker identifies common/basic words in essay:
   - Use pre-defined list of common words
   - Detect repetition (same word used >3 times)
2. For each identified word:
   - Extract surrounding context (±10 words)
   - Call Gemini API:
     ```
     Suggest 3 academic alternatives for "{word}" in this context:
     "{context}"
     
     For each suggestion provide:
     - Word
     - Meaning
     - Example sentence
     - IELTS band level (6, 7, 8, or 9)
     ```
3. Worker parses response
4. Worker saves suggestions to database
5. Worker limits to top 10 suggestions (most impactful)

---

### UC-06g: Calculate Overall Score

**ID**: UC-06g  
**Name**: Calculate Overall Band Score  
**Actor**: Background Worker  
**Priority**: CRITICAL

#### Algorithm
1. Retrieve 4 criterion scores from database:
   - task_response_score
   - coherence_cohesion_score
   - lexical_resource_score
   - grammar_score
2. Calculate average:
   ```
   sum = tr + cc + lr + gra
   average = sum / 4
   ```
3. Round to nearest 0.5:
   ```
   if decimal < 0.25: round down to nearest 0
   if decimal >= 0.25 and < 0.75: round to 0.5
   if decimal >= 0.75: round up to next integer
   
   Example:
   7.24 → 7.0
   7.25 → 7.5
   7.74 → 7.5
   7.75 → 8.0
   ```
4. Save overall_band_score to database
5. Return overall score

---

### UC-07: View Student Essays (Teacher - Phase 2)

**ID**: UC-07  
**Name**: View Student Essays (Teacher Dashboard)  
**Actor**: Teacher  
**Priority**: MEDIUM (Phase 2)  
**Preconditions**: Teacher logged in, has students assigned  
**Postconditions**: Teacher views student essays

#### Main Flow
1. Teacher navigates to "My Students" dashboard
2. System displays list of classes
3. Teacher selects a class
4. System displays list of students in class
5. Teacher selects a student
6. System displays all essays submitted by that student
7. Teacher clicks on essay to view details (similar to UC-03)
8. Teacher can:
   - View AI-generated feedback
   - Edit scores (go to UC-08)
   - Add comments (go to UC-09)

---

### UC-08: Edit AI Scores (Teacher - Phase 2)

**ID**: UC-08  
**Name**: Edit AI-Generated Scores  
**Actor**: Teacher  
**Priority**: MEDIUM (Phase 2)  
**Preconditions**: Teacher viewing essay (UC-07)  
**Postconditions**: Scores updated with teacher's adjustments

#### Main Flow
1. Teacher clicks "Edit Scores" button
2. System displays editable score form:
   - Current AI scores (read-only display)
   - Editable fields for teacher's scores
3. Teacher adjusts scores (e.g., TR: 7.0 → 7.5)
4. System validates:
   - All scores between 0-9
   - Scores in 0.5 increments
5. Teacher enters justification (required)
6. Teacher clicks "Save"
7. System saves:
   - Original AI scores (preserved)
   - Teacher's adjusted scores
   - Justification note
   - Timestamp & teacher ID
8. System recalculates overall score
9. System creates audit log entry
10. System displays "Scores updated successfully"

**Business Rules**:
- Original AI scores must never be overwritten
- Teacher adjustments tracked in audit log
- Student sees both AI and teacher scores (if teacher edited)

---

### UC-09: Add Teacher Comments (Phase 2)

**ID**: UC-09  
**Name**: Add Teacher's Personal Comments  
**Actor**: Teacher  
**Priority**: MEDIUM (Phase 2)  
**Preconditions**: Teacher viewing essay (UC-07)  
**Postconditions**: Teacher's comments saved

#### Main Flow
1. Teacher scrolls to "Teacher's Comments" section
2. Teacher types custom feedback
3. Teacher can format text (bold, italic, bullet points)
4. Teacher can @mention specific issues in essay
5. Teacher clicks "Save Comment"
6. System saves comment with:
   - Teacher ID
   - Timestamp
   - Comment text
7. System sends notification to student
8. Student sees teacher's comment below AI feedback

---

## 📊 Use Case Priority Matrix

| Priority | Use Case | Must Have for MVP? | Phase |
|----------|----------|-------------------|-------|
| CRITICAL | UC-01: Submit Essay | ✅ Yes | 1 |
| CRITICAL | UC-02: View Status | ✅ Yes | 1 |
| CRITICAL | UC-03: View Results | ✅ Yes | 1 |
| CRITICAL | UC-06: Process Grading | ✅ Yes | 1 |
| HIGH | UC-04: Stream Feedback | ⚠️ Nice to have | 1 |
| MEDIUM | UC-05: List Essays | ⚠️ Nice to have | 1 |
| MEDIUM | UC-07: Teacher View | ❌ No | 2 |
| MEDIUM | UC-08: Edit Scores | ❌ No | 2 |
| MEDIUM | UC-09: Teacher Comments | ❌ No | 2 |

---

## 🔗 Use Case Dependencies

```
UC-01 (Submit)
  │
  ├──> UC-02 (View Status)
  │      │
  │      └──> UC-03 (View Results)
  │             ├──> UC-03a (Overall Scores)
  │             ├──> UC-03b (Detailed Feedback)
  │             ├──> UC-03c (Segment Analysis)
  │             └──> UC-03d (Paraphrase)
  │
  └──> UC-06 (Process Grading)
         ├──> UC-06a (Detect Segments)
         ├──> UC-06b (Task Response)
         ├──> UC-06c (Coherence)
         ├──> UC-06d (Lexical)
         ├──> UC-06e (Grammar)
         ├──> UC-06f (Paraphrase)
         └──> UC-06g (Calculate Score)

UC-04 (Stream) runs parallel to UC-02 & UC-06

UC-05 (List Essays) is independent

UC-07 (Teacher) → UC-08 (Edit) + UC-09 (Comment)
```

---

**Next Document**: [Functional Requirements](./FUNCTIONAL_REQUIREMENTS.md)

