# IELTS Grading System - Functional Requirements Specification

## 📋 Document Information

| **Field** | **Details** |
|-----------|-------------|
| **Document Type** | Functional Requirements Specification (FRS) |
| **Version** | 1.0 |
| **Date** | October 2025 |

---

## 🎯 Purpose

Document này mô tả chi tiết tất cả các chức năng (functional requirements) mà hệ thống IELTS Grading System cần phải có để đáp ứng các business requirements đã định nghĩa.

---

## 📦 Feature Modules

### Module 1: Essay Management

#### FR-1.1: Essay Submission
**Priority**: CRITICAL  
**Related BR**: BR-1

**Description**:  
Hệ thống phải cho phép người dùng submit bài viết IELTS Writing Task 2 để được chấm điểm.

**Functional Details**:

1. **Input Fields**:
   - `prompt` (string, required): Đề bài IELTS
     - Min length: 20 characters
     - Max length: 1000 characters
   - `essayText` (string, required): Nội dung bài viết
     - Min words: 250
     - Max words: 1000
     - Max length: 5000 characters
   - `userId` (string, required): ID của người submit

2. **Real-time Word Count**:
   - System must count words as user types
   - Display: "Word Count: {current} / 250 minimum"
   - Update every 500ms (debounce)
   - Algorithm: Split by whitespace, count non-empty strings

3. **Validation Rules**:
   | Rule | Condition | Error Message |
   |------|-----------|---------------|
   | VAL-001 | `prompt` is empty | "Vui lòng nhập đề bài (prompt)" |
   | VAL-002 | `essayText` word count < 250 | "Bài viết phải có ít nhất 250 từ (hiện tại: {count} từ)" |
   | VAL-003 | `essayText` word count > 1000 | "Bài viết không được vượt quá 1000 từ (hiện tại: {count} từ)" |
   | VAL-004 | `essayText` contains excessive non-English chars | "Bài viết phải được viết bằng tiếng Anh" |

4. **Submission Process**:
   ```
   Step 1: Validate input (client-side)
   Step 2: Send POST /api/v1/essays
   Step 3: Server validates again
   Step 4: Generate unique essayId (GUID)
   Step 5: Save to database (status: pending)
   Step 6: Publish to Kafka topic "essay-submitted"
   Step 7: Return essayId to client
   Step 8: Redirect to results page
   ```

5. **Response Format**:
   ```json
   {
     "essayId": "c3414397-0114-49b8-bf11-de6e0f8f9527",
     "status": "pending",
     "submittedAt": "2025-10-11T10:30:00Z",
     "estimatedCompletionTime": 30
   }
   ```

6. **Error Handling**:
   - 400 Bad Request: Validation errors
   - 429 Too Many Requests: Rate limit exceeded
   - 500 Internal Server Error: System error
   - 503 Service Unavailable: System overload

**Acceptance Criteria**:
- ✅ User can paste essay into text area
- ✅ Word count updates in real-time
- ✅ Submit button disabled if validation fails
- ✅ Clear error messages shown for each validation rule
- ✅ Essay saved to database within 1 second
- ✅ User redirected to results page after submission

---

#### FR-1.2: Essay Retrieval
**Priority**: HIGH  
**Related UC**: UC-02, UC-03

**Description**:  
Hệ thống phải cho phép truy xuất thông tin bài viết đã submit.

**Functional Details**:

1. **Get Essay by ID**:
   - Endpoint: `GET /api/v1/essays/{essayId}`
   - Returns:
     ```json
     {
       "essayId": "...",
       "prompt": "...",
       "content": "...",
       "wordCount": 342,
       "status": "completed",
       "userId": "...",
       "submittedAt": "2025-10-11T10:30:00Z",
       "gradingStartedAt": "2025-10-11T10:30:05Z",
       "gradingCompletedAt": "2025-10-11T10:30:28Z"
     }
     ```

2. **Get Essay Status**:
   - Endpoint: `GET /api/v1/essays/{essayId}/status`
   - Returns:
     ```json
     {
       "essayId": "...",
       "status": "in_progress",
       "progress": 65,
       "currentStep": "Analyzing Coherence & Cohesion",
       "startedAt": "2025-10-11T10:30:05Z",
       "estimatedTimeRemaining": 10
     }
     ```

3. **List User Essays**:
   - Endpoint: `GET /api/v1/essays?userId={userId}&page=1&pageSize=20`
   - Query Parameters:
     - `userId` (required)
     - `status` (optional): pending, in_progress, completed, failed
     - `page` (default: 1)
     - `pageSize` (default: 20, max: 100)
     - `sortBy` (default: submittedAt)
     - `sortOrder` (default: desc)
   - Returns:
     ```json
     {
       "items": [...],
       "totalCount": 45,
       "page": 1,
       "pageSize": 20,
       "totalPages": 3
     }
     ```

**Acceptance Criteria**:
- ✅ Essay retrieval completes within 500ms
- ✅ 404 returned if essay not found
- ✅ List endpoint supports pagination
- ✅ List endpoint supports filtering by status
- ✅ Results sorted by submission time (newest first) by default

---

#### FR-1.3: Essay Status Tracking
**Priority**: HIGH  
**Related UC**: UC-02

**Description**:  
Hệ thống phải theo dõi và cập nhật trạng thái của essay trong quá trình xử lý.

**Functional Details**:

1. **Status Lifecycle**:
   ```
   pending → in_progress → completed
                ↓
              failed
   ```

2. **Status Definitions**:
   | Status | Description | Triggers |
   |--------|-------------|----------|
   | `pending` | Waiting to be processed | After submission |
   | `in_progress` | Being graded by AI | Worker picks up from queue |
   | `completed` | Grading finished successfully | All 4 criteria scored |
   | `failed` | Error occurred during grading | AI timeout, parsing error |

3. **Progress Tracking**:
   - When status = `in_progress`, track:
     - `progress`: 0-100 (percentage)
     - `currentStep`: Current operation description
   - Progress calculation:
     ```
     Segment detection: 0-10%
     Task Response: 10-30%
     Coherence & Cohesion: 30-50%
     Lexical Resource: 50-70%
     Grammar: 70-90%
     Paraphrase suggestions: 90-95%
     Finalization: 95-100%
     ```

4. **Status Updates**:
   - Update database on every status change
   - Publish status change event to Redis Pub/Sub
   - Broadcast to WebSocket clients subscribed to that essay

**Acceptance Criteria**:
- ✅ Status transitions follow defined lifecycle
- ✅ Progress updates at least every 5 seconds during processing
- ✅ Failed status includes error message
- ✅ Completed status includes completion timestamp

---

### Module 2: AI Grading Engine

#### FR-2.1: Task Response Analysis
**Priority**: CRITICAL  
**Related BR**: BR-2.1

**Description**:  
Hệ thống phải phân tích và chấm điểm Task Response theo tiêu chuẩn IELTS.

**Functional Details**:

1. **Analysis Criteria**:
   - Address all parts of the question
   - Present clear position (if required by prompt)
   - Develop ideas with relevant examples
   - Stay on topic throughout

2. **AI Prompt Template**:
   ```
   You are an experienced IELTS examiner. Analyze this essay for Task Response.
   
   Essay Question: {prompt}
   Essay: {essayText}
   
   Evaluate based on:
   1. Does the essay address all parts of the question?
   2. Is there a clear and consistent position?
   3. Are main ideas extended and supported with examples?
   4. Is the essay relevant throughout?
   
   Provide your response in the following format:
   
   **Chain of Thought**
   [Your analysis process here]
   
   **Band Score**
   Band X.X (where X.X is between 0.0 and 9.0, increments of 0.5)
   
   **Feedback (in Vietnamese)**
   **Nhận xét**
   [Detailed analysis]
   
   **Điểm mạnh**
   - [Strength 1]
   - [Strength 2]
   
   **Cần cải thiện**
   - [Issue 1]
   - [Issue 2]
   
   **Cách cải thiện**
   - [Suggestion 1 with example]
   - [Suggestion 2 with example]
   ```

3. **Response Parsing**:
   - Extract band score using regex: `/Band\s+(\d+\.?\d*)/i`
   - Extract sections by markdown headers: `**Chain of Thought**`, `**Band Score**`, `**Feedback**`
   - Validate band score is between 0-9 and in 0.5 increments

4. **Scoring Logic**:
   ```
   IF essay doesn't address all parts → Max Band 6.0
   IF no clear position (when required) → Max Band 6.0
   IF ideas not developed with examples → Max Band 6.5
   IF all criteria met excellently → Band 8.0-9.0
   ```

5. **Fallback Handling**:
   - If AI returns invalid format → Score 6.0 (default)
   - If AI times out → Retry 3 times, then fail
   - If AI returns non-English feedback → Use English, translate later

**Acceptance Criteria**:
- ✅ Band score between 0-9 in 0.5 increments
- ✅ Feedback in Vietnamese (minimum 200 words)
- ✅ Includes chain of thought, score, and detailed feedback
- ✅ Processing time < 10 seconds
- ✅ >85% correlation with human graders (validated against test set)

---

#### FR-2.2: Coherence & Cohesion Analysis
**Priority**: CRITICAL  
**Related BR**: BR-2.2

**Description**:  
Phân tích cấu trúc bài viết, paragraph organization, và linking words usage.

**Functional Details**:

1. **Analysis Criteria**:
   - Paragraph structure (intro, body, conclusion)
   - Use of cohesive devices (linking words)
   - Logical progression of ideas
   - Referencing (pronouns, determiners)

2. **Paragraph Structure Check**:
   ```python
   paragraphs = essay.split("\n\n")
   
   IF len(paragraphs) < 3:
       issue = "Missing clear paragraph structure"
       max_score = 5.0
   
   IF first_paragraph doesn't contain thesis:
       issue = "Intro lacks clear thesis statement"
       deduct = 0.5
   ```

3. **Linking Words Detection**:
   - Identify linking words: however, moreover, furthermore, etc.
   - Check if used correctly (not overused, not underused)
   - Check variety (using different types)
   
   ```
   Linking word categories:
   - Contrast: however, nevertheless, on the other hand
   - Addition: moreover, furthermore, in addition
   - Result: therefore, consequently, as a result
   - Example: for instance, for example
   ```

4. **Cohesion Scoring**:
   ```
   Base score = 5.0
   
   + Has clear paragraphs: +1.0
   + Good linking words variety: +0.5
   + Correct referencing: +0.5
   + Logical flow: +1.0
   - Overuse linking words: -0.5
   - Unclear references: -0.5
   
   Final score = Round to 0.5
   ```

**Acceptance Criteria**:
- ✅ Detects paragraph structure issues
- ✅ Identifies linking word usage patterns
- ✅ Provides specific examples from essay
- ✅ Suggests improvements with examples

---

#### FR-2.3: Lexical Resource Analysis
**Priority**: CRITICAL  
**Related BR**: BR-2.3

**Description**:  
Đánh giá vốn từ vựng, collocation, và spelling accuracy.

**Functional Details**:

1. **Vocabulary Range Analysis**:
   - Count unique words vs total words (lexical density)
   - Identify academic vocabulary usage
   - Detect repetition of common words

   ```
   Lexical Density = Unique Words / Total Words
   
   < 0.3: Basic vocabulary (Band 5-6)
   0.3-0.5: Good range (Band 6-7)
   > 0.5: Wide range (Band 7-8)
   ```

2. **Academic Vocabulary Detection**:
   - Use Academic Word List (AWL) as reference
   - Count AWL words used
   - Compare with band level expectations:
     ```
     Band 5: <5 AWL words
     Band 6: 5-10 AWL words
     Band 7: 10-20 AWL words
     Band 8+: >20 AWL words
     ```

3. **Collocation Check**:
   - Identify common collocations
   - Flag unnatural combinations
   - Suggest natural alternatives
   
   Example:
   ```
   ❌ "do a mistake" → ✅ "make a mistake"
   ❌ "strong rain" → ✅ "heavy rain"
   ```

4. **Spelling & Word Form**:
   - Check spelling errors (use dictionary)
   - Check word form errors (noun/verb/adjective)
   - Minor errors don't significantly reduce score
   - Frequent errors or errors affecting meaning: -1.0 to -2.0

**Acceptance Criteria**:
- ✅ Accurately counts unique vocabulary
- ✅ Identifies academic words
- ✅ Detects spelling errors
- ✅ Suggests better vocabulary choices
- ✅ Provides band-appropriate alternatives

---

#### FR-2.4: Grammar Analysis
**Priority**: CRITICAL  
**Related BR**: BR-2.4

**Description**:  
Phân tích cấu trúc ngữ pháp, sentence variety, và accuracy.

**Functional Details**:

1. **Sentence Structure Analysis**:
   - Identify sentence types:
     * Simple: Subject + Verb + Object
     * Compound: Independent clause + Conjunction + Independent clause
     * Complex: Dependent clause + Independent clause
   
   ```
   Sentence variety score:
   Only simple sentences → Max Band 5
   Mix of simple & compound → Band 6
   Mix of all types → Band 7+
   ```

2. **Grammar Error Detection**:
   - Subject-verb agreement
   - Tense consistency
   - Article usage (a/an/the)
   - Preposition usage
   - Pronoun reference
   
   Example issues:
   ```
   ❌ "Children is important" → ✅ "Children are important"
   ❌ "He go to school" → ✅ "He goes to school"
   ```

3. **Error Impact Assessment**:
   | Error Type | Impact on Score |
   |------------|----------------|
   | Minor (doesn't affect meaning) | -0.0 to -0.5 |
   | Noticeable (slightly unclear) | -0.5 to -1.0 |
   | Serious (meaning unclear) | -1.0 to -2.0 |

4. **Scoring Logic**:
   ```
   Base score = 9.0
   
   For each error:
     IF minor → -0.0 to -0.5
     IF noticeable → -0.5 to -1.0
     IF serious → -1.0 to -2.0
   
   Adjust for sentence variety:
     IF only simple → Max 5.0
     IF limited variety → Max 6.5
   
   Final score = Max(0, adjusted_score)
   Round to 0.5
   ```

**Acceptance Criteria**:
- ✅ Detects common grammar errors
- ✅ Evaluates sentence structure variety
- ✅ Provides clear explanations for errors
- ✅ Suggests corrections
- ✅ Distinguishes minor vs serious errors

---

#### FR-2.5: Overall Band Score Calculation
**Priority**: CRITICAL  
**Related BR**: BR-2, UC-06g

**Description**:  
Tính toán overall band score từ 4 tiêu chí.

**Functional Details**:

1. **Calculation Formula**:
   ```
   Overall Score = (TR + CC + LR + GRA) / 4
   ```

2. **Rounding Rules** (IELTS Standard):
   ```
   Decimal portion:
   - 0.00 to 0.24 → Round down to nearest 0.0
   - 0.25 to 0.74 → Round to 0.5
   - 0.75 to 0.99 → Round up to next integer
   
   Examples:
   7.00 → 7.0
   7.12 → 7.0
   7.24 → 7.0
   7.25 → 7.5
   7.50 → 7.5
   7.74 → 7.5
   7.75 → 8.0
   7.87 → 8.0
   ```

3. **Implementation**:
   ```csharp
   public static decimal CalculateOverallScore(
       decimal tr, decimal cc, decimal lr, decimal gra)
   {
       decimal sum = tr + cc + lr + gra;
       decimal average = sum / 4;
       
       // Round to nearest 0.5
       decimal rounded = Math.Round(average * 2, MidpointRounding.AwayFromZero) / 2;
       
       return rounded;
   }
   ```

**Acceptance Criteria**:
- ✅ Correctly averages 4 scores
- ✅ Rounds to nearest 0.5 following IELTS rules
- ✅ Validated against 100+ test cases
- ✅ Result between 0.0 and 9.0

---

### Module 3: Segment Analysis

#### FR-3.1: Segment Detection
**Priority**: HIGH  
**Related UC**: UC-06a

**Description**:  
Tự động phát hiện và phân loại các đoạn văn trong bài viết.

**Functional Details**:

1. **Paragraph Splitting**:
   ```
   Split essay by:
   - Double newline (\n\n)
   - Carriage return + newline (\r\n\r\n)
   - Two or more consecutive line breaks
   ```

2. **Segment Classification**:
   | Position | Type | Criteria |
   |----------|------|----------|
   | First | Introduction | First paragraph |
   | Last | Conclusion | Last paragraph |
   | Middle | Body Paragraph | Between intro & conclusion |

3. **Segment Metadata**:
   ```json
   {
     "segmentId": "seg-1",
     "order": 1,
     "type": "introduction",
     "content": "In modern society...",
     "wordCount": 85,
     "sentenceCount": 4
   }
   ```

4. **Edge Cases**:
   - If only 1 paragraph → Treat as "full essay" (no segmentation)
   - If only 2 paragraphs → First = intro, Second = body+conclusion
   - If >4 paragraphs → First = intro, Last = conclusion, Rest = body

**Acceptance Criteria**:
- ✅ Correctly splits by paragraph breaks
- ✅ Identifies intro, body, conclusion
- ✅ Handles essays with 1-5+ paragraphs
- ✅ Preserves original formatting

---

#### FR-3.2: Introduction Analysis
**Priority**: HIGH  
**Related BR**: BR-3

**Description**:  
Phân tích đoạn mở bài theo cấu trúc IELTS.

**Functional Details**:

1. **Introduction Components**:
   - **Hook/Background**: Opening sentence(s) to engage reader
   - **Paraphrase**: Restatement of the essay question
   - **Thesis Statement**: Writer's position/opinion

2. **Paraphrase Detection**:
   - Compare intro với prompt
   - Check if key concepts are rephrased (not copied)
   - Algorithm:
     ```
     similarity = Calculate word overlap between prompt & intro
     
     IF similarity > 80% → "Too similar to prompt"
     IF similarity 50-80% → "Good paraphrase"
     IF similarity < 50% → "May not address prompt"
     ```

3. **Thesis Statement Check**:
   - Look for opinion markers: "I believe", "In my opinion", "This essay will discuss"
   - Check clarity: Is the position clear?
   - Check relevance: Does it answer the question?

4. **Feedback Template**:
   ```
   **Introduction Analysis**
   
   ✅ Strengths:
   - Good paraphrase of the question
   - Clear thesis statement
   
   ⚠️ Issues:
   - Hook could be more engaging
   
   💡 Suggestion:
   Instead of copying the question, rephrase using:
   "In contemporary society, there is an ongoing debate about..."
   ```

**Acceptance Criteria**:
- ✅ Identifies whether paraphrase exists
- ✅ Checks thesis statement clarity
- ✅ Provides specific improvement suggestions
- ✅ Gives score: Good / Satisfactory / Needs Improvement

---

#### FR-3.3: Body Paragraph Analysis
**Priority**: HIGH  
**Related BR**: BR-3

**Description**:  
Phân tích từng đoạn thân bài theo cấu trúc PEEL/TEEL.

**Functional Details**:

1. **Body Paragraph Structure** (TEEL):
   - **T**opic Sentence: Main idea of paragraph
   - **E**xplanation: Develop the main idea
   - **E**xample: Support with evidence/example
   - **L**ink: Connect back to thesis or transition to next paragraph

2. **Topic Sentence Relevance**:
   - Check if first sentence states main idea
   - Check if relevant to essay question
   - Check if supports thesis
   
   Example:
   ```
   ✅ Good: "Schools can be considered suitable places for children to learn citizenship."
   ❌ Weak: "There are many things to consider." (vague)
   ```

3. **Supporting Details Check**:
   - Does paragraph develop the main idea?
   - Are there specific examples?
   - Are examples relevant?
   
   Scoring:
   ```
   Topic sentence + Explanation + Example + Link → Good
   Topic sentence + Explanation + Example → Satisfactory
   Topic sentence + Explanation → Needs Improvement
   Only topic sentence → Poor
   ```

4. **Cohesion Within Paragraph**:
   - Check for linking words within paragraph
   - Check if ideas flow logically
   - Check if pronouns/references are clear

**Acceptance Criteria**:
- ✅ Identifies topic sentence
- ✅ Checks for supporting details
- ✅ Evaluates examples quality
- ✅ Provides specific feedback per paragraph
- ✅ Highlights strong/weak areas

---

#### FR-3.4: Conclusion Analysis
**Priority**: HIGH  
**Related BR**: BR-3

**Description**:  
Phân tích đoạn kết luận.

**Functional Details**:

1. **Conclusion Components**:
   - **Summary**: Restate main points
   - **Restate Thesis**: Reaffirm position
   - **Final Thought**: (Optional) Broader implication

2. **Common Issues Check**:
   - ❌ Introduces new ideas (shouldn't happen)
   - ❌ Too short (<2 sentences)
   - ❌ Just repeats intro word-for-word
   - ❌ No clear restatement of position

3. **Quality Assessment**:
   ```
   Excellent: Summarizes + Restates + Adds insight
   Good: Summarizes + Restates position
   Satisfactory: Only restates position
   Weak: Too brief or introduces new ideas
   ```

4. **Feedback Example**:
   ```
   **Conclusion Analysis**
   
   ✅ Strengths:
   - Effectively restates your position
   - Summarizes main points
   
   ⚠️ Issues:
   - Introduces new idea (not in body) about "technology"
   
   💡 Suggestion:
   Remove new ideas from conclusion. Instead, focus on:
   "In conclusion, while schools provide educational foundation, 
   parental guidance plays a more crucial role in shaping children's 
   character and values, making it the more effective approach."
   ```

**Acceptance Criteria**:
- ✅ Checks if main points summarized
- ✅ Checks if thesis restated
- ✅ Detects new ideas (flags as issue)
- ✅ Evaluates length (should be 2-4 sentences)

---

### Module 4: Vocabulary Enhancement

#### FR-4.1: Common Word Detection
**Priority**: MEDIUM  
**Related BR**: BR-5

**Description**:  
Phát hiện từ vựng phổ thông có thể thay thế bằng từ học thuật.

**Functional Details**:

1. **Common Words List** (Pre-defined):
   ```javascript
   const commonWords = {
     "children": ["youngsters", "offspring", "juveniles"],
     "important": ["crucial", "vital", "significant", "essential"],
     "good": ["beneficial", "advantageous", "positive"],
     "bad": ["detrimental", "adverse", "negative"],
     "big": ["substantial", "considerable", "significant"],
     "small": ["minor", "minimal", "negligible"],
     "many": ["numerous", "a multitude of", "countless"],
     "think": ["believe", "consider", "contend"],
     "show": ["demonstrate", "illustrate", "reveal"],
     "use": ["utilize", "employ", "apply"]
   }
   ```

2. **Detection Algorithm**:
   ```
   For each sentence in essay:
     For each word in sentence:
       IF word in commonWords list:
         Extract context (±5 words)
         Add to suggestions list
   
   Limit to top 10 most impactful suggestions
   ```

3. **Repetition Detection**:
   ```
   Count word frequency
   
   IF word appears >3 times:
     Flag as "overused"
     Priority = HIGH for suggestion
   ```

4. **Suggestion Priority**:
   | Priority | Criteria |
   |----------|----------|
   | HIGH | Used >3 times OR very basic word (children, good, bad) |
   | MEDIUM | Used 2-3 times |
   | LOW | Used once but has better alternative |

**Acceptance Criteria**:
- ✅ Detects all common words from predefined list
- ✅ Identifies overused words (>3 times)
- ✅ Prioritizes suggestions by impact
- ✅ Limits to top 10 suggestions
- ✅ Provides context for each suggestion

---

#### FR-4.2: Academic Alternative Suggestions
**Priority**: MEDIUM  
**Related BR**: BR-5

**Description**:  
Đề xuất từ vựng học thuật thay thế, kèm meaning, example, và band level.

**Functional Details**:

1. **Suggestion Structure**:
   ```json
   {
     "originalWord": "children",
     "context": "...children should be taught by their parents...",
     "suggestions": [
       {
         "word": "youngsters",
         "meaning": "young people, especially teenagers",
         "example": "Youngsters today face unprecedented technological challenges",
         "bandLevel": 7.0,
         "collocation": ["modern youngsters", "today's youngsters"],
         "usage": "More formal than 'children', suitable for academic writing"
       },
       {
         "word": "offspring",
         "meaning": "a person's child or children",
         "example": "Parents have a responsibility to guide their offspring",
         "bandLevel": 7.5,
         "collocation": ["one's offspring", "nurture offspring"],
         "usage": "Very formal, emphasizes parent-child relationship"
       },
       {
         "word": "juveniles",
         "meaning": "young people below the age of adulthood",
         "example": "The program aims to educate juveniles about civic responsibility",
         "bandLevel": 8.0,
         "collocation": ["juvenile behavior", "juvenile education"],
         "usage": "Formal, often used in legal/academic contexts"
       }
     ],
     "explanation": "Using varied vocabulary like 'youngsters' or 'offspring' demonstrates lexical range and helps you achieve Band 7+. Avoid repeating 'children' throughout the essay."
   }
   ```

2. **Band Level Assignment**:
   ```
   Band 5-6: Basic academic (e.g., "kids" → "children")
   Band 7: Common academic (e.g., "children" → "youngsters")
   Band 7.5-8: Advanced academic (e.g., "children" → "offspring")
   Band 8.5-9: Sophisticated (e.g., "children" → "juveniles")
   ```

3. **Contextual Appropriateness**:
   - Check if suggestion fits the context
   - Example:
     ```
     Context: "children play in the park"
     ✅ "youngsters play in the park" (natural)
     ❌ "offspring play in the park" (too formal for this context)
     ```

4. **AI-Generated Suggestions**:
   - If word not in predefined list, call AI:
     ```
     Prompt: "Suggest 3 academic alternatives for '{word}' in this context: '{context}'. 
     For each, provide meaning, example, and IELTS band level."
     ```

**Acceptance Criteria**:
- ✅ Each suggestion includes word, meaning, example, band level
- ✅ Suggestions are contextually appropriate
- ✅ Band levels accurately represent difficulty
- ✅ Examples demonstrate correct usage
- ✅ Collocations provided when applicable

---

### Module 5: Real-Time Communication

#### FR-5.1: Server-Sent Events (SSE) Streaming
**Priority**: HIGH  
**Related UC**: UC-04

**Description**:  
Stream kết quả chấm bài real-time cho client sử dụng SSE.

**Functional Details**:

1. **SSE Endpoint**:
   - URL: `GET /api/v1/grading/{essayId}/stream`
   - Headers:
     ```
     Content-Type: text/event-stream
     Cache-Control: no-cache
     Connection: keep-alive
     ```

2. **Event Format**:
   ```
   event: {eventType}
   data: {jsonData}
   
   ```
   (Empty line to separate events)

3. **Event Types**:
   | Event Type | Description | Data Format |
   |------------|-------------|-------------|
   | `feed_start` | Bắt đầu feedback cho 1 tiêu chí | `{"feedId":"29","feedTitle":"Task Response","criteria":"task-response"}` |
   | `CHAIN_OF_THOUGHT` | Quá trình phân tích của AI | `{"content":"The essay addresses...","reused":false}` |
   | `SCORING` | Điểm số | `{"content":"Band 7.5","reused":false}` |
   | `FEEDBACK` | Nhận xét chi tiết | `{"content":"**Nhận xét**\n...","reused":false}` |
   | `feed_complete` | Hoàn thành 1 tiêu chí | `{"feedId":"29","status":"success","feedback":[...]}` |
   | `segment_feed_start` | Bắt đầu phân tích segment | `{"feedId":"10","segmentOrder":1,"segmentType":"introduction"}` |
   | `segment_feed_complete` | Hoàn thành segment | `{"feedId":"10","status":"success"}` |
   | `[DONE]` | Kết thúc stream | `data: [DONE]` |

4. **Streaming Flow**:
   ```
   Client connects → SSE stream opens
   
   For each criteria (TR, CC, LR, GRA):
     Send: feed_start
     Send: CHAIN_OF_THOUGHT (multiple chunks)
     Send: CHAIN_OF_THOUGHT [DONE]
     Send: SCORING
     Send: SCORING [DONE]
     Send: FEEDBACK
     Send: FEEDBACK [DONE]
     Send: feed_complete
   
   For each segment:
     Send: segment_feed_start
     Send: CHAIN_OF_THOUGHT + SCORING + FEEDBACK
     Send: segment_feed_complete
   
   Send: [DONE]
   Close stream
   ```

5. **Error Handling**:
   - If connection drops: Client should reconnect
   - If grading fails: Send error event
     ```
     event: error
     data: {"error":"AI service timeout","message":"Vui lòng thử lại"}
     ```

6. **Timeout**:
   - Keep-alive: Send comment every 30s if no data
     ```
     : keep-alive
     
     ```
   - Max connection time: 5 minutes
   - If exceeds: Close connection, client falls back to polling

**Acceptance Criteria**:
- ✅ SSE connection established within 1 second
- ✅ Events streamed in correct order
- ✅ Client receives updates as they're generated
- ✅ Connection remains stable for entire grading process
- ✅ Graceful handling of connection drops
- ✅ Works on major browsers (Chrome, Firefox, Safari)

---

#### FR-5.2: WebSocket Notifications (SignalR)
**Priority**: MEDIUM  
**Related UC**: UC-02, BR-6

**Description**:  
Gửi thông báo real-time về trạng thái chấm bài qua WebSocket.

**Functional Details**:

1. **SignalR Hub**:
   - URL: `wss://api.ieltsgrading.com/hubs/grading-notifications`
   - Protocol: WebSocket with fallback to Long Polling

2. **Hub Methods** (Server → Client):
   ```csharp
   // Grading progress update
   ReceiveGradingUpdate(GradingUpdateDto update)
   
   // Grading completed notification
   GradingCompleted(GradingResultDto result)
   
   // Error notification
   GradingFailed(ErrorDto error)
   ```

3. **Hub Methods** (Client → Server):
   ```csharp
   // Subscribe to essay updates
   Task SubscribeToEssay(string essayId)
   
   // Unsubscribe
   Task UnsubscribeFromEssay(string essayId)
   ```

4. **Connection Flow**:
   ```javascript
   // Client-side example
   const connection = new signalR.HubConnectionBuilder()
     .withUrl("/hubs/grading-notifications")
     .build();
   
   await connection.start();
   await connection.invoke("SubscribeToEssay", essayId);
   
   connection.on("ReceiveGradingUpdate", (update) => {
     console.log(`Progress: ${update.progress}%`);
     updateUI(update);
   });
   
   connection.on("GradingCompleted", (result) => {
     console.log("Completed!", result.overallScore);
     redirectToResults();
   });
   ```

5. **Update Frequency**:
   - Send update every 5 seconds during processing
   - Send immediately on status change
   - Send immediately on completion

6. **Scalability**:
   - Use Redis backplane for multi-server scenario
   - Group connections by essayId
   - Auto-cleanup disconnected clients

**Acceptance Criteria**:
- ✅ Client can connect to WebSocket hub
- ✅ Subscribe/unsubscribe works correctly
- ✅ Receives updates in real-time
- ✅ Handles reconnection automatically
- ✅ Works across multiple browser tabs
- ✅ Scales to 1000+ concurrent connections

---

### Module 6: Data Persistence

#### FR-6.1: Essay Storage (MongoDB)
**Priority**: CRITICAL

**Description**:  
Lưu trữ essays và grading results trong MongoDB.

**Functional Details**:

1. **Essay Collection Schema**:
   ```json
   {
     "_id": "c3414397-0114-49b8-bf11-de6e0f8f9527",
     "prompt": "Some people believe...",
     "content": "In modern society...",
     "wordCount": 342,
     "userId": "user-123",
     "status": "completed",
     "submittedAt": "2025-10-11T10:30:00Z",
     "gradingStartedAt": "2025-10-11T10:30:05Z",
     "gradingCompletedAt": "2025-10-11T10:30:28Z",
     "metadata": {
       "ipAddress": "192.168.1.1",
       "userAgent": "Mozilla/5.0...",
       "language": "vi"
     }
   }
   ```

2. **GradingResult Collection Schema**:
   ```json
   {
     "_id": "result-123",
     "essayId": "c3414397-0114-49b8-bf11-de6e0f8f9527",
     "scores": {
       "taskResponse": 7.5,
       "coherenceCohesion": 8.0,
       "lexicalResource": 7.0,
       "grammarAccuracy": 7.5,
       "overall": 7.5
     },
     "feedbacks": [...],
     "segmentFeedbacks": [...],
     "paraphraseSuggestions": [...],
     "modelAnswer": "...",
     "createdAt": "2025-10-11T10:30:28Z"
   }
   ```

3. **Indexes**:
   ```javascript
   // Essay collection
   db.essays.createIndex({ "userId": 1, "submittedAt": -1 })
   db.essays.createIndex({ "status": 1 })
   db.essays.createIndex({ "submittedAt": -1 })
   
   // GradingResult collection
   db.gradingResults.createIndex({ "essayId": 1 }, { unique: true })
   db.gradingResults.createIndex({ "scores.overall": 1 })
   ```

4. **Data Retention**:
   - Keep all data indefinitely (for now)
   - Future: Archive essays older than 2 years
   - Future: Delete failed/abandoned essays after 7 days

**Acceptance Criteria**:
- ✅ Data persisted reliably
- ✅ Queries return results in <100ms
- ✅ Indexes optimize common queries
- ✅ Schema validates on insert

---

#### FR-6.2: Caching (Redis)
**Priority**: HIGH

**Description**:  
Cache frequently accessed data để giảm database load.

**Functional Details**:

1. **Cache Strategy**:
   | Data Type | Cache? | TTL |
   |-----------|--------|-----|
   | Essay (by ID) | Yes | 1 hour |
   | Grading Result (by essayId) | Yes | No expiry (invalidate on update) |
   | User essay list | Yes | 5 minutes |
   | Common words list | Yes | 24 hours |

2. **Cache Keys**:
   ```
   essay:{essayId}
   grading:{essayId}
   user:essays:{userId}
   common:words
   ```

3. **Cache-Aside Pattern**:
   ```csharp
   public async Task<Essay> GetEssayByIdAsync(string essayId)
   {
       // Try cache first
       var cached = await _cache.GetAsync<Essay>($"essay:{essayId}");
       if (cached != null)
           return cached;
       
       // Cache miss - get from database
       var essay = await _repository.GetByIdAsync(essayId);
       
       // Store in cache
       await _cache.SetAsync($"essay:{essayId}", essay, TimeSpan.FromHours(1));
       
       return essay;
   }
   ```

4. **Cache Invalidation**:
   - On essay update: Delete cache key
   - On grading complete: Delete old progress cache
   - On user essay list change: Delete user list cache

**Acceptance Criteria**:
- ✅ Cache hit ratio >80%
- ✅ Response time reduced by >50% for cached data
- ✅ Cache automatically expires per TTL
- ✅ Cache invalidated correctly on updates

---

## 🔐 Non-Functional Requirements

### NFR-1: Performance

| Requirement | Target | Measurement |
|-------------|--------|-------------|
| Essay submission response time | <1s | p95 |
| Grading completion time | <30s | p95 |
| API response time | <500ms | p95 |
| SSE streaming latency | <100ms | Average |
| WebSocket message latency | <50ms | Average |
| Database query time | <100ms | p95 |
| Concurrent users supported | 1000+ | Load testing |

### NFR-2: Reliability

| Requirement | Target |
|-------------|--------|
| System uptime | >99.5% |
| Data durability | 99.999999% |
| Error rate | <0.1% |
| Auto-recovery on failure | <5 minutes |

### NFR-3: Scalability

| Requirement | Target |
|-------------|--------|
| Essays processed per day | >10,000 |
| Concurrent grading jobs | >100 |
| Database size support | >100GB |
| Horizontal scaling | Auto-scale based on load |

### NFR-4: Security

| Requirement | Implementation |
|-------------|----------------|
| Data encryption at rest | AES-256 |
| Data encryption in transit | TLS 1.3 |
| API authentication | JWT (Phase 2) |
| Rate limiting | 100 req/min per IP |
| Input sanitization | Validate all inputs |

### NFR-5: Maintainability

| Requirement | Implementation |
|-------------|----------------|
| Code coverage | >80% |
| Logging | Structured logging (Serilog) |
| Monitoring | Health checks, metrics |
| Documentation | API docs (OpenAPI/Swagger) |
| Code quality | SonarQube analysis |

---

## 📊 Acceptance Testing Checklist

### ✅ Core Features

- [ ] User can submit essay with valid input
- [ ] System validates word count correctly
- [ ] Essay saved to database within 1 second
- [ ] Grading process starts automatically
- [ ] User sees real-time progress updates
- [ ] All 4 criteria scored correctly
- [ ] Overall band score calculated correctly
- [ ] Feedback displayed in Vietnamese
- [ ] Segment analysis provided for each paragraph
- [ ] Paraphrase suggestions generated
- [ ] Results page displays all information
- [ ] User can view list of their essays
- [ ] SSE streaming works without errors
- [ ] WebSocket notifications delivered
- [ ] System handles errors gracefully

### ✅ Performance

- [ ] Essay submission completes in <1s
- [ ] Grading completes in <30s for 300-word essay
- [ ] API responses in <500ms
- [ ] System handles 100 concurrent users
- [ ] Database queries optimized (<100ms)

### ✅ Quality

- [ ] AI grading >85% correlation with human graders
- [ ] Feedback quality rated >4/5 by users
- [ ] No major bugs in production
- [ ] System uptime >99% during testing period

---

**Next Document**: [Technical Specifications](./TECHNICAL_SPECIFICATIONS.md)

