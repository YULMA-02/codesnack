
// CodeSnack - ai-tutor.js

// ==========================================
// 1. AI 튜터 질문 전송
// ==========================================

async function handleAiChatSubmit(e) {
    e.preventDefault();

    const input = document.getElementById('aiQuestionInput');
    const question = input.value.trim();

    if (!question) return;

    // 사용자 메시지 출력
    appendChatMessage("user", question);

    input.value = "";
    resizeChatComposer(input);

    // AI 로딩 메시지
    const loadingMsgId = appendChatMessage(
        "ai",
        "AI 튜터가 답변을 생성하고 있습니다...",
        true
    );

    // 프로그래밍 언어 이름
    const langNames = {
        python: 'Python',
        javascript: 'JavaScript',
        cpp: 'C++',
        java: 'Java',
        csharp: 'C#'
    };

    // Cloudflare Worker API 주소
    const apiUrl =
        "https://codesnack-ai.a56369805.workers.dev/";

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                question: question,
                language: langNames[currentLang] || 'Python'
            })
        });

        const data = await response.json();

        // API 오류 확인
        if (!response.ok || data.error) {
            throw new Error(
                data.error?.message ||
                `서버 오류 (HTTP ${response.status})`
            );
        }

        // Gemini 답변 추출
        const aiReply = data.candidates
            ?.map(candidate =>
                candidate.content?.parts
                    ?.map(part => part.text || '')
                    .join('')
            )
            .filter(Boolean)
            .join('\n');

        if (aiReply) {
            updateChatMessage(loadingMsgId, aiReply);
        } else {
            updateChatMessage(
                loadingMsgId,
                "답변을 생성하지 못했습니다. 다시 질문해 주세요."
            );
        }

    } catch (err) {
        console.error("CodeSnack AI 오류:", err);

        updateChatMessage(
            loadingMsgId,
            `⚠️ AI 연결 오류: ${err.message}`
        );
    }
}


// ==========================================
// 2. 빠른 질문 전송
// ==========================================

function sendQuickQuestion(promptText) {
    document.getElementById('aiQuestionInput').value = promptText;

    handleAiChatSubmit(new Event('submit'));
}


// ==========================================
// 3. 채팅 메시지 카운터
// ==========================================

let csChatMessageCounter = 0;


// ==========================================
// 4. 입력창 크기 자동 조절
// ==========================================

function resizeChatComposer(field) {
    if (!field) return;

    field.style.height = 'auto';
    field.style.height = Math.min(field.scrollHeight, 132) + 'px';
}


// ==========================================
// 5. Enter 키 전송 기능
// ==========================================

function handleChatComposerKeydown(event) {
    if (
        event.key === 'Enter' &&
        !event.shiftKey &&
        !event.isComposing
    ) {
        event.preventDefault();

        document.getElementById('csChatForm')?.requestSubmit();
    }
}


// ==========================================
// 6. HTML 특수문자 이스케이프
// ==========================================

function csChatEscape(text) {
    return String(text ?? '').replace(
        /[&<>"']/g,
        c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c])
    );
}


// ==========================================
// 7. AI 답변 서식 처리
// ==========================================

function csChatFormat(text) {
    const codeBlocks = [];

    let safe = csChatEscape(text);

    // 코드 블록 처리
    safe = safe.replace(
        /```([a-zA-Z0-9+#._-]*)\s*\n([\s\S]*?)```/g,
        (_full, language, code) => {

            const placeholder =
                'CSCHATCODEPLACEHOLDER' +
                codeBlocks.length +
                'END';

            codeBlocks.push(`
                <div class="cs-chat-code-block">
                    <div class="cs-chat-code-head">
                        <span>
                            <i class="fa-solid fa-code"
                               aria-hidden="true"></i>
                            ${language || 'code'}
                        </span>
                    </div>
                    <pre><code>${code.replace(/^\n+|\n+$/g, '')}</code></pre>
                </div>
            `);

            return placeholder;
        }
    );

    // 굵은 글씨 처리
    safe = safe.replace(
        /\*\*([^*\n]+)\*\*/g,
        '<strong>$1</strong>'
    );

    // 인라인 코드 처리
    safe = safe.replace(
        /`([^`\n]+)`/g,
        '<code class="cs-chat-inline-code">$1</code>'
    );

    // 줄바꿈 처리
    safe = safe.replace(/\n/g, '<br>');

    // 코드 블록 복원
    safe = safe.replace(
        /CSCHATCODEPLACEHOLDER(\d+)END/g,
        (_full, i) => codeBlocks[Number(i)] || ''
    );

    return safe;
}


// ==========================================
// 8. 채팅 메시지 추가
// ==========================================

function appendChatMessage(sender, text, isLoading = false) {
    const container = document.getElementById('aiChatMessages');
    const empty = document.getElementById('csChatEmpty');

    if (empty) {
        empty.classList.add('hidden');
    }

    const isAi = sender === 'ai';

    const msg = document.createElement('div');

    msg.id = 'cs-chat-msg-' + (++csChatMessageCounter);

    msg.className =
        'cs-chat-message ' +
        (isAi
            ? 'cs-chat-message-ai'
            : 'cs-chat-message-user');

    msg.innerHTML = `
        <div class="cs-chat-message-avatar" aria-hidden="true">
            ${isAi ? 'AI' : '나'}
        </div>

        <div class="cs-chat-message-main">
            <div class="cs-chat-message-meta">
                ${isAi ? 'CodeSnack AI' : '나'}
            </div>

            <div class="cs-chat-bubble"></div>
        </div>
    `;

    const bubble = msg.querySelector('.cs-chat-bubble');

    if (isLoading) {

        bubble.classList.add('cs-chat-loading');

        bubble.innerHTML = `
            <span class="cs-chat-loading-dot"></span>
            <span class="cs-chat-loading-dot"></span>
            <span class="cs-chat-loading-dot"></span>
            <span class="cs-chat-loading-copy">
                답변을 작성하고 있어요...
            </span>
        `;

    } else if (isAi) {

        bubble.innerHTML = csChatFormat(text);

    } else {

        bubble.textContent = String(text ?? '');

    }

    container.appendChild(msg);

    container.scrollTop = container.scrollHeight;

    return msg.id;
}


// ==========================================
// 9. 기존 메시지 업데이트
// ==========================================

function updateChatMessage(msgId, newText) {
    const bubble = document
        .getElementById(msgId)
        ?.querySelector('.cs-chat-bubble');

    if (bubble) {
        bubble.classList.remove('cs-chat-loading');

        bubble.innerHTML = csChatFormat(newText);
    }

    const container = document.getElementById('aiChatMessages');

    if (container) {
        container.scrollTop = container.scrollHeight;
    }
}


// ==========================================
// 10. 채팅 기록 초기화
// ==========================================

function clearChatHistory() {
    const container = document.getElementById('aiChatMessages');

    if (!container) return;

    container.querySelectorAll('.cs-chat-message')
        .forEach(el => el.remove());

    const empty = document.getElementById('csChatEmpty');

    if (empty) {
        empty.classList.remove('hidden');
    }

    const input = document.getElementById('aiQuestionInput');

    if (input) {
        input.value = '';
        resizeChatComposer(input);
    }

    showToast('새 대화를 시작했어요.', 'info');
}
