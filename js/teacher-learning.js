/* CodeSnack teacher-managed learning materials */
(() => {
  'use strict';
  const LANGS = {python:'Python',javascript:'JavaScript',cpp:'C++',java:'Java',csharp:'C#'};
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const db = () => window.firebaseDb;
  const col = name => window.collection(db(), name);
  const doc = (name,id) => window.doc(db(), name, id);
  let materials = [];
  let settings = {};

  function ensurePanel() {
    const tutorial = document.getElementById('view-tutorial');
    if (!tutorial || document.getElementById('teacherLearningPanel')) return;
    const hero = document.getElementById('tutorialHeroHeading');
    if (!hero) return;
    hero.insertAdjacentHTML('afterend', '<section id="teacherLearningPanel" class="my-5 space-y-4" aria-live="polite"></section>');
  }

  function panel() { ensurePanel(); return document.getElementById('teacherLearningPanel'); }

  function renderTeacher() {
    const root = panel();
    if (!root || currentUser?.role !== 'teacher') return;
    const toggles = Object.entries(LANGS).map(([key,name]) => `
      <label class="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-sm">
        <span>${name} 기본 강의</span>
        <input type="checkbox" ${settings.defaultVisibility?.[key] !== false ? 'checked' : ''} onchange="setDefaultLessonVisibility('${key}',this.checked)">
      </label>`).join('');
    root.innerHTML = `
      <div class="rounded-2xl border border-violet-300/60 bg-violet-50/70 dark:bg-violet-950/20 p-4 md:p-5 space-y-3">
        <div><p class="text-xs font-bold tracking-widest text-violet-600">TEACHER LEARNING CONTROL</p><h2 class="text-lg font-extrabold text-slate-900 dark:text-white">학습 콘텐츠 관리</h2><p class="text-sm text-slate-600 dark:text-slate-300">연동된 학생에게 보여줄 기본 강의와 추가 학습자료를 관리합니다.</p></div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
          <section class="min-w-0 rounded-xl border border-violet-200/80 dark:border-violet-900 bg-white/50 dark:bg-slate-900/30 p-3">
            <h3 class="font-bold text-sm mb-2">기본 강의 공개 설정</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">${toggles}</div>
          </section>
          <form onsubmit="createTeacherMaterial(event)" class="min-w-0 space-y-2 rounded-xl border border-violet-200/80 dark:border-violet-900 bg-white/50 dark:bg-slate-900/30 p-3">
            <h3 class="font-bold text-sm">새 학습자료 추가</h3>
            <input id="teacherMaterialTitle" required maxlength="100" placeholder="자료 제목" class="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-sm">
            <select id="teacherMaterialLanguage" class="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-sm"><option value="python">Python</option><option value="javascript">JavaScript</option><option value="cpp">C++</option><option value="java">Java</option><option value="csharp">C#</option></select>
            <textarea id="teacherMaterialBody" required maxlength="5000" rows="3" placeholder="학습 설명을 입력하세요." class="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-sm"></textarea>
            <textarea id="teacherMaterialCode" maxlength="10000" rows="4" placeholder="예제 코드 (선택)" spellcheck="false" class="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-950 text-emerald-300 p-3 text-sm font-mono"></textarea>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="flex items-center gap-2 text-sm"><input id="teacherMaterialPublished" type="checkbox" checked> 저장 후 학생에게 공개</label>
              <button class="rounded-lg bg-violet-600 px-4 py-2 text-white text-sm font-bold" type="submit">학습자료 등록</button>
            </div>
          </form>
        </div>
        <div class="border-t border-violet-200 dark:border-violet-900 pt-3"><h3 class="font-bold text-sm mb-2">내가 등록한 학습자료</h3><div id="teacherMaterialList" class="space-y-2"></div></div>
      </div>`;
    renderTeacherMaterialList();
  }

  function renderTeacherMaterialList() {
    const box = document.getElementById('teacherMaterialList');
    if (!box) return;
    const mine = materials.filter(x => x.teacherId === currentUser?.uid);
    box.innerHTML = mine.length ? mine.map(m => `
      <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 flex flex-wrap items-center justify-between gap-2">
        <div><b class="text-sm">${esc(m.title)}</b><p class="text-xs text-slate-500">${LANGS[m.language] || esc(m.language)} · ${m.published ? '공개 중' : '비공개'}</p></div>
        <div class="flex gap-2"><button type="button" onclick="toggleTeacherMaterial('${m.id}',${!m.published})" class="rounded-lg border px-3 py-2 text-xs">${m.published ? '비공개로 전환' : '공개하기'}</button><button type="button" onclick="deleteTeacherMaterial('${m.id}')" class="rounded-lg border border-rose-300 px-3 py-2 text-xs text-rose-600">삭제</button></div>
      </div>`).join('') : '<p class="text-sm text-slate-500">아직 등록한 자료가 없습니다.</p>';
  }

  async function loadTeacherMaterials() {
    if (!currentUser || !db()) return;
    try {
      const [mSnap,snap] = await Promise.all([
        window.getDocs(col('learningMaterials')),
        window.getDoc(doc('learningSettings', currentUser.role === 'teacher' ? currentUser.classCode : currentUser.teacherCode || '__none__'))
      ]);
      materials = [];
      mSnap.forEach(d => materials.push({id:d.id,...d.data()}));
      settings = snap.exists() ? snap.data() : {};
      if (currentUser.role === 'teacher') renderTeacher();
      else renderStudent();
    } catch (err) {
      console.error('학습자료 로드 오류:', err);
      const root = panel();
      if (root) root.innerHTML = '<p class="rounded-xl border border-rose-300 p-4 text-sm text-rose-600">학습자료를 불러오지 못했습니다. Firestore 규칙을 확인해 주세요.</p>';
    }
  }

  function renderStudent() {
    const root = panel();
    if (!root || currentUser?.role !== 'student' || !currentUser.teacherCode) { if(root) root.innerHTML=''; return; }
    const visible = settings.defaultVisibility || {};
    const hiddenLangs = Object.keys(LANGS).filter(k => visible[k] === false);
    const own = materials.filter(m => m.classCode === currentUser.teacherCode && m.published === true);
    root.innerHTML = `
      <div class="rounded-2xl border border-sky-300/60 bg-sky-50/70 dark:bg-sky-950/20 p-5 space-y-3">
        <div><p class="text-xs font-bold tracking-widest text-sky-600">YOUR CLASSROOM</p><h2 class="text-lg font-extrabold text-slate-900 dark:text-white">선생님 학습자료</h2><p class="text-sm text-slate-600 dark:text-slate-300">연동된 선생님이 공개한 학습자료입니다.</p></div>
        <div id="linkedTeacherMaterials" class="space-y-3">${own.length ? own.map(m => `
          <article class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2">
            <div class="flex items-center justify-between gap-2"><h3 class="font-bold">${esc(m.title)}</h3><span class="text-xs text-slate-500">${LANGS[m.language] || esc(m.language)}</span></div>
            <p class="text-sm whitespace-pre-wrap">${esc(m.body)}</p>
            ${m.code ? `<pre class="overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-emerald-300">${esc(m.code)}</pre><button type="button" onclick="openTeacherMaterialCode('${m.id}')" class="rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white">스낵 스튜디오에서 실행</button>` : ''}
          </article>`).join('') : '<p class="text-sm text-slate-500">아직 공개된 학습자료가 없습니다.</p>'}</div>
        ${hiddenLangs.length ? `<p class="text-xs text-slate-500">선생님이 숨긴 기본 강의: ${hiddenLangs.map(k=>LANGS[k]).join(', ')}</p>` : ''}
      </div>`;
    // 선생님이 숨긴 언어의 기본 강의 탭을 비활성화합니다.
    document.querySelectorAll('.lang-btn').forEach(btn => {
      const lang = btn.dataset.lang;
      const hidden = visible[lang] === false;
      btn.classList.toggle('opacity-40', hidden);
      btn.title = hidden ? '선생님이 비공개로 설정한 강의입니다.' : '';
      btn.disabled = hidden;
    });
    if (visible[currentLang] === false) {
      const first = Object.keys(LANGS).find(k => visible[k] !== false);
      if (first) setLanguage(first);
    }
  }

  window.setDefaultLessonVisibility = async (language, isVisible) => {
    if (currentUser?.role !== 'teacher') return;
    try {
      settings = {...settings, teacherId:currentUser.uid, classCode:currentUser.classCode, defaultVisibility:{...(settings.defaultVisibility||{}),[language]:isVisible}};
      await window.setDoc(doc('learningSettings',currentUser.classCode),settings,{merge:true});
      showToast(isVisible ? LANGS[language]+' 기본 강의를 공개했어요.' : LANGS[language]+' 기본 강의를 숨겼어요.','success');
    } catch(err) { showToast('설정 저장 실패: '+err.message,'error'); }
  };

  window.createTeacherMaterial = async event => {
    event.preventDefault();
    if (currentUser?.role !== 'teacher' || !currentUser.classCode) return;
    const title=document.getElementById('teacherMaterialTitle').value.trim();
    const body=document.getElementById('teacherMaterialBody').value.trim();
    const code=document.getElementById('teacherMaterialCode').value;
    const language=document.getElementById('teacherMaterialLanguage').value;
    const published=document.getElementById('teacherMaterialPublished').checked;
    if(!title||!body)return;
    try {
      const ref=await window.addDoc(col('learningMaterials'),{teacherId:currentUser.uid,teacherName:currentUser.nickname,classCode:currentUser.classCode,title,body,code,language,published,createdAt:new Date().toISOString()});
      materials.push({id:ref.id,teacherId:currentUser.uid,teacherName:currentUser.nickname,classCode:currentUser.classCode,title,body,code,language,published});
      document.getElementById('teacherMaterialTitle').value='';
      document.getElementById('teacherMaterialBody').value='';
      document.getElementById('teacherMaterialCode').value='';
      renderTeacherMaterialList();
      showToast('학습자료를 등록했어요.','success');
    } catch(err) { showToast('학습자료 등록 실패: '+err.message,'error'); }
  };

  window.toggleTeacherMaterial = async (id,published) => {
    const item=materials.find(m=>m.id===id);
    if(currentUser?.role!=='teacher'||!item||item.teacherId!==currentUser.uid)return;
    try { await window.updateDoc(doc('learningMaterials',id),{published}); item.published=published; renderTeacherMaterialList(); showToast('공개 설정을 변경했어요.','success'); }
    catch(err){showToast('변경 실패: '+err.message,'error');}
  };

  window.deleteTeacherMaterial = async id => {
    const item=materials.find(m=>m.id===id);
    if(currentUser?.role!=='teacher'||!item||item.teacherId!==currentUser.uid)return;
    if(!confirm('이 학습자료를 삭제할까요?'))return;
    try { await window.deleteDoc(doc('learningMaterials',id)); materials=materials.filter(m=>m.id!==id); renderTeacherMaterialList(); showToast('학습자료를 삭제했어요.','success'); }
    catch(err){showToast('삭제 실패: '+err.message,'error');}
  };

  window.openTeacherMaterialCode = id => {
    const item=materials.find(m=>m.id===id);
    if(!item?.code)return;
    openStudioSnippet('teacher_lesson.'+studioLanguageExtension(item.language),item.code);
    switchTab('vscode');
  };

  window.refreshTeacherLearning = () => {
    ensurePanel();
    if (!currentUser || !['teacher','student'].includes(currentUser.role)) {
      const root=panel(); if(root)root.innerHTML='';
      document.querySelectorAll('.lang-btn').forEach(btn=>{btn.disabled=false;btn.classList.remove('opacity-40');btn.title='';});
      return;
    }
    loadTeacherMaterials();
  };
  document.addEventListener('codesnack:ready',()=>window.refreshTeacherLearning());
})();
