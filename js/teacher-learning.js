/* CodeSnack learning classroom: built-in extensions + independent teacher courses */
(() => {
  'use strict';
  const LANGS={python:'Python',javascript:'JavaScript',cpp:'C++',java:'Java',csharp:'C#'};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const db=()=>window.firebaseDb;
  const col=n=>window.collection(db(),n);
  const doc=(n,id)=>window.doc(db(),n,id);
  let materials=[],settings={},courses=[],progressByCourse={},teacherProgressRows=[];
  let requestNo=0;

  function ensurePanel(){
    const view=document.getElementById('view-tutorial');
    if(!view||document.getElementById('teacherLearningPanel'))return;
    const hero=document.getElementById('tutorialHeroHeading');
    if(hero)hero.insertAdjacentHTML('afterend','<section id="teacherLearningPanel" class="my-5 space-y-4" aria-live="polite"></section>');
  }
  const panel=()=>{ensurePanel();return document.getElementById('teacherLearningPanel');};
  const langOptions=()=>Object.entries(LANGS).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
  const field='w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm';

  function renderTeacher(){
    const root=panel();if(!root||currentUser?.role!=='teacher')return;
    if(window.renderTeacherDocs){window.renderTeacherDocs(root,{LANGS,esc,settings,courses,teacherProgressRows,currentUser,langOptions});return;}
    const toggles=Object.entries(LANGS).map(([k,v])=>'<label class="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-sm"><span>'+v+' 기본 강의</span><input type="checkbox" '+(settings.defaultVisibility?.[k]!==false?'checked':'')+' onchange="setDefaultLessonVisibility(\''+k+'\',this.checked)"></label>').join('');
    const own=courses.filter(c=>c.teacherId===currentUser.uid);
    root.innerHTML=`
      <div class="rounded-2xl border border-violet-300/60 bg-violet-50/70 dark:bg-violet-950/20 p-4 md:p-5 space-y-4">
        <header><p class="text-xs font-bold tracking-widest text-violet-600">TEACHER LEARNING STUDIO</p><h2 class="text-xl font-extrabold">수업 및 학습 콘텐츠 관리</h2><p class="text-sm text-slate-600 dark:text-slate-300 mt-1">기본 강의를 확장하거나 독립적인 수업 과정을 직접 제작할 수 있습니다.</p></header>
        <div class="grid grid-cols-1 xl:grid-cols-2 gap-3">
          <section class="rounded-xl border border-violet-200 dark:border-violet-900 bg-white/60 dark:bg-slate-900/40 p-3 space-y-2"><h3 class="font-bold text-sm">기본 강의 공개 설정</h3><div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${toggles}</div></section>
          <form onsubmit="createTeacherCourse(event)" class="rounded-xl border border-violet-200 dark:border-violet-900 bg-white/60 dark:bg-slate-900/40 p-3 space-y-2">
            <h3 class="font-bold text-sm">새 강의 과정 만들기</h3>
            <select id="courseSourceType" class="${field}" onchange="updateCourseTypeFields()"><option value="builtin">기존 기본 강의 확장</option><option value="custom">독립 강의 새로 제작</option></select>
            <div id="courseBuiltinFields"><label class="text-xs font-semibold">확장할 기본 강의</label><select id="courseBaseLanguage" class="${field}">${langOptions()}</select></div><div id="courseCustomFields" class="hidden"><label class="text-xs font-semibold">강의 프로그래밍 언어</label><select id="courseCustomLanguage" class="${field}">${langOptions()}</select></div>
            <input id="courseTitle" class="${field}" maxlength="100" placeholder="강의 과정 이름 (예: Python 실전 프로젝트)" required>
            <textarea id="courseDescription" class="${field}" rows="2" maxlength="1000" placeholder="이 과정에서 배우게 될 내용을 소개하세요."></textarea>
            <div class="border-t border-slate-200 dark:border-slate-700 pt-2 space-y-2"><p class="text-xs font-bold text-violet-600">첫 번째 학습 단원</p>
              <input id="courseLessonTitle" class="${field}" maxlength="100" placeholder="단원 제목" required>
              <textarea id="courseLessonBody" class="${field}" rows="3" maxlength="5000" placeholder="개념 설명과 학습 내용을 입력하세요." required></textarea>
              <textarea id="courseLessonCode" class="${field} font-mono bg-slate-950 text-emerald-300" rows="4" maxlength="10000" placeholder="예제 코드 (선택)" spellcheck="false"></textarea>
            </div>
            <label class="flex items-center gap-2 text-sm"><input id="coursePublished" type="checkbox" checked> 저장 후 연동 학생에게 공개</label>
            <button class="rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm px-4 py-2.5" type="submit">강의 과정 만들기</button>
          </form>
        </div>
        <section class="rounded-xl border border-violet-200 dark:border-violet-900 bg-white/60 dark:bg-slate-900/40 p-3 space-y-3">
          <div class="flex items-center justify-between gap-2"><h3 class="font-bold text-sm">내 강의 과정 <span class="text-slate-400">(${own.length})</span></h3><span class="text-xs text-slate-500">과정별 공개 설정</span></div>
          <div class="space-y-2">${own.length?own.map(c=>`
            <article class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 space-y-2">
              <div class="flex flex-wrap items-start justify-between gap-2"><div><b class="text-sm">${esc(c.title)}</b><p class="text-xs text-slate-500 mt-1">${c.sourceType==='builtin'?'기본 강의 확장 · '+(LANGS[c.baseLanguage]||''):'독립 강의'} · ${(c.lessons||[]).length}개 단원</p></div><span class="text-xs font-bold ${c.published?'text-emerald-600':'text-slate-500'}">${c.published?'공개 중':'비공개'}</span></div>
              <p class="text-xs text-slate-500">${esc(c.description||'강의 소개가 없습니다.')}</p>
              <div class="flex flex-wrap gap-2"><button type="button" onclick="toggleTeacherCourse('${c.id}',${!c.published})" class="rounded-lg border px-3 py-2 text-xs">${c.published?'비공개로 전환':'학생에게 공개'}</button><button type="button" onclick="deleteTeacherCourse('${c.id}')" class="rounded-lg border border-rose-300 text-rose-600 px-3 py-2 text-xs">과정 삭제</button></div>
            </article>`).join(''):'<p class="text-sm text-slate-500">아직 만든 강의 과정이 없습니다.</p>'}</div>
        </section>
        <section class="rounded-xl border border-violet-200 dark:border-violet-900 bg-white/60 dark:bg-slate-900/40 p-3 space-y-2">
          <h3 class="font-bold text-sm">학생 학습 현황</h3>
          <p class="text-xs text-slate-500">학습을 시작해 진도 기록을 저장한 학생 기준입니다.</p>
          <div class="space-y-2">${own.length?own.map(c=>{const rows=teacherProgressRows.filter(p=>p.courseId===c.id);const total=(c.lessons||[]).length;const avg=rows.length&&total?Math.round(rows.reduce((sum,p)=>sum+Math.min((p.completedLessonIds||[]).length,total),0)/(rows.length*total)*100):0;return '<div class="rounded-lg border border-slate-200 dark:border-slate-700 p-3"><div class="flex justify-between gap-2"><b class="text-sm">'+esc(c.title)+'</b><span class="text-xs text-slate-500">'+rows.length+'명 기록</span></div><div class="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"><div class="h-full bg-violet-500 rounded-full" style="width:'+avg+'%"></div></div><p class="text-xs text-slate-500 mt-1">기록이 있는 학생의 평균 완료율 '+avg+'%</p></div>';}).join(''):'<p class="text-sm text-slate-500">강의를 만든 뒤 학생이 학습을 시작하면 현황이 표시됩니다.</p>'}</div>
        </section>
        <form onsubmit="addTeacherCourseLesson(event)" class="rounded-xl border border-violet-200 dark:border-violet-900 bg-white/60 dark:bg-slate-900/40 p-3 space-y-2">
          <h3 class="font-bold text-sm">기존 과정에 단원 추가</h3>
          <select id="addLessonCourse" class="${field}" required><option value="">강의 과정을 선택하세요</option>${own.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.title)+'</option>').join('')}</select>
          <input id="addLessonTitle" class="${field}" maxlength="100" placeholder="단원 제목" required>
          <textarea id="addLessonBody" class="${field}" rows="3" maxlength="5000" placeholder="학습 설명" required></textarea>
          <textarea id="addLessonCode" class="${field} font-mono bg-slate-950 text-emerald-300" rows="4" maxlength="10000" placeholder="예제 코드 (선택)"></textarea>
          <button class="rounded-xl bg-slate-900 dark:bg-violet-600 text-white font-bold text-sm px-4 py-2.5" type="submit">단원 추가</button>
        </form>
        <section class="border-t border-violet-200 dark:border-violet-900 pt-3"><h3 class="font-bold text-sm mb-2">기존 학습자료</h3><div id="teacherMaterialList" class="space-y-2"></div></section>
      </div>`;
    renderTeacherMaterialList();
  }

  function renderTeacherMaterialList(){
    const box=document.getElementById('teacherMaterialList');if(!box)return;
    const mine=materials.filter(x=>x.teacherId===currentUser?.uid);
    box.innerHTML=mine.length?mine.map(m=>'<div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex flex-wrap items-center justify-between gap-2"><div><b class="text-sm">'+esc(m.title)+'</b><p class="text-xs text-slate-500">'+(LANGS[m.language]||esc(m.language))+' · '+(m.published?'공개 중':'비공개')+'</p></div><div class="flex gap-2"><button type="button" onclick="toggleTeacherMaterial(\''+m.id+'\','+(!m.published)+')" class="rounded-lg border px-3 py-2 text-xs">'+(m.published?'비공개로 전환':'공개하기')+'</button><button type="button" onclick="deleteTeacherMaterial(\''+m.id+'\')" class="rounded-lg border border-rose-300 px-3 py-2 text-xs text-rose-600">삭제</button></div></div>').join(''):'<p class="text-sm text-slate-500">기존 방식으로 등록한 자료가 없습니다.</p>';
  }

  window.renderTeacherMaterialList = renderTeacherMaterialList;

  async function load(){
    const uid=currentUser?.uid;if(!uid||!db())return;
    const seq=++requestNo;
    try{
      const code=currentUser.role==='teacher'?currentUser.classCode:currentUser.teacherCode;
      if(!code){
        materials=[];courses=[];settings={};progressByCourse={};teacherProgressRows=[];
        if(currentUser.role==='teacher')renderTeacher();else renderStudent();
        return;
      }
      // Firestore Rules는 쿼리 결과를 사후 필터링하지 않습니다.
      // 조회 조건 자체에 소유자/공개 범위를 포함합니다.
      const materialQuery=currentUser.role==='teacher'
        ?window.query(col('learningMaterials'),window.where('teacherId','==',uid),window.where('classCode','==',code))
        :window.query(col('learningMaterials'),window.where('classCode','==',code),window.where('published','==',true));
      const courseQuery=currentUser.role==='teacher'
        ?window.query(col('learningCourses'),window.where('teacherId','==',uid),window.where('classCode','==',code))
        :window.query(col('learningCourses'),window.where('classCode','==',code),window.where('published','==',true));
      const progressQuery=currentUser.role==='teacher'
        ?window.query(col('learningCourseProgress'),window.where('teacherId','==',uid),window.where('classCode','==',code))
        :window.query(col('learningCourseProgress'),window.where('studentId','==',uid));
      const [mSnap,sSnap,cSnap,pSnap]=await Promise.all([
        window.getDocs(materialQuery),
        window.getDoc(doc('learningSettings',code)),
        window.getDocs(courseQuery),
        window.getDocs(progressQuery)
      ]);
      if(seq!==requestNo)return;
      materials=[];mSnap?.forEach(d=>materials.push({id:d.id,...d.data()}));
      settings=sSnap?.exists()?sSnap.data():{};
      courses=[];cSnap?.forEach(d=>courses.push({id:d.id,...d.data()}));
      progressByCourse={};teacherProgressRows=[];pSnap?.forEach(d=>{const x=d.data();if(currentUser.role==='student')progressByCourse[x.courseId]=x;else teacherProgressRows.push(x);});
      if(currentUser.role==='teacher')renderTeacher();else renderStudent();
    }catch(err){
      console.error('학습 교실 로드 오류:',err);
      const root=panel();
      const detail=err?.code==='permission-denied'?'Firestore 보안 규칙에서 읽기가 거부되었습니다.':err?.code==='failed-precondition'?'Firestore 복합 인덱스가 필요합니다.':err?.message||'알 수 없는 오류';
      if(root)root.innerHTML='<div class="rounded-xl border border-rose-300 p-4 text-sm text-rose-700"><b>학습 과정을 불러오지 못했습니다.</b><p class="mt-1">오류 코드: '+esc(err?.code||'unknown')+'</p><p class="mt-1">'+esc(detail)+'</p><p class="mt-2 text-xs">개발자 도구(F12) 콘솔에도 상세 오류가 기록됩니다.</p></div>';
    }
  }

  function renderStudent(){
    const root=panel();if(!root||currentUser?.role!=='student'||!currentUser.teacherCode){if(root)root.innerHTML='';return;}
    const visible=settings.defaultVisibility||{};
    const hidden=Object.keys(LANGS).filter(k=>visible[k]===false);
    const ownCourses=courses.filter(c=>c.classCode===currentUser.teacherCode&&c.published===true);
    const ownMaterials=materials.filter(m=>m.classCode===currentUser.teacherCode&&m.published===true);
    root.innerHTML=`
      <div class="rounded-2xl border border-sky-300/60 bg-sky-50/70 dark:bg-sky-950/20 p-4 md:p-5 space-y-4">
        <header><p class="text-xs font-bold tracking-widest text-sky-600">YOUR LEARNING CLASSROOM</p><h2 class="text-xl font-extrabold">선생님 학습 교실</h2><p class="text-sm text-slate-600 dark:text-slate-300">선생님이 공개한 강의와 학습자료를 순서대로 학습할 수 있습니다.</p></header>
        ${ownCourses.length?ownCourses.map(c=>{
          const done=new Set(progressByCourse[c.id]?.completedLessonIds||[]);
          const lessons=c.lessons||[];
          const count=lessons.filter(l=>done.has(l.id)).length;
          const pct=lessons.length?Math.round(count/lessons.length*100):0;
          return '<article class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-4 space-y-3"><div class="flex flex-wrap items-center justify-between gap-2"><div><h3 class="font-extrabold">'+esc(c.title)+'</h3><p class="text-xs text-slate-500 mt-1">'+(c.sourceType==='builtin'?'기본 강의 확장 · '+esc(LANGS[c.baseLanguage]||''):'독립 강의')+'</p></div><b class="text-sm text-sky-600">'+pct+'% 완료</b></div><p class="text-sm text-slate-600 dark:text-slate-300">'+esc(c.description||'')+'</p><div class="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"><div class="h-full rounded-full bg-sky-500" style="width:'+pct+'%"></div></div><div class="space-y-2">'+(lessons.length?lessons.map((l,i)=>'<div class="rounded-lg border border-slate-200 dark:border-slate-800 p-3"><div class="flex items-start gap-2"><span class="text-xs text-slate-400 pt-0.5">'+String(i+1).padStart(2,'0')+'</span><div class="min-w-0 flex-1"><b class="text-sm">'+esc(l.title)+'</b><p class="text-xs text-slate-500 mt-1 whitespace-pre-wrap">'+esc(l.body)+'</p>'+(l.code?'<pre class="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-emerald-300">'+esc(l.code)+'</pre><button type="button" onclick="openTeacherCourseCode(\''+c.id+'\',\''+l.id+'\')" class="mt-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white">스튜디오에서 실행</button>':'')+'<div class="mt-2"><button type="button" onclick="markTeacherCourseLesson(\''+c.id+'\',\''+l.id+'\','+(!done.has(l.id))+')" class="rounded-lg border px-3 py-2 text-xs '+(done.has(l.id)?'border-emerald-300 text-emerald-700':'border-sky-300 text-sky-700')+'">'+(done.has(l.id)?'✓ 학습 완료 · 완료 취소':'학습 완료로 표시')+'</button></div></div></div></div>').join(''):'<p class="text-xs text-slate-500">아직 등록된 단원이 없습니다.</p>')+'</div></article>';
        }).join(''):'<p class="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">아직 공개된 강의 과정이 없습니다.</p>'}
        <section class="border-t border-sky-200 dark:border-sky-900 pt-3"><h3 class="font-bold text-sm mb-2">추가 학습자료</h3>${ownMaterials.length?ownMaterials.map(m=>'<article class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 space-y-2"><div class="flex justify-between gap-2"><b class="text-sm">'+esc(m.title)+'</b><span class="text-xs text-slate-500">'+esc(LANGS[m.language]||m.language)+'</span></div><p class="text-sm whitespace-pre-wrap">'+esc(m.body)+'</p>'+(m.code?'<pre class="overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-emerald-300">'+esc(m.code)+'</pre><button type="button" onclick="openTeacherMaterialCode(\''+m.id+'\')" class="rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white">스낵 스튜디오에서 실행</button>':'')+'</article>').join(''):'<p class="text-xs text-slate-500">추가 자료가 없습니다.</p>'}</section>
        ${hidden.length?'<p class="text-xs text-slate-500">선생님이 숨긴 기본 강의: '+hidden.map(k=>LANGS[k]).join(', ')+'</p>':''}
      </div>`;
    document.querySelectorAll('.lang-btn').forEach(btn=>{const k=btn.dataset.lang;const off=visible[k]===false;btn.classList.toggle('opacity-40',off);btn.title=off?'선생님이 비공개로 설정한 강의입니다.':'';btn.disabled=off;});
    if(visible[currentLang]===false){const first=Object.keys(LANGS).find(k=>visible[k]!==false);if(first&&typeof setLanguage==='function')setLanguage(first);}
  }

  window.updateCourseTypeFields=()=>{const type=document.getElementById('courseSourceType')?.value;const box=document.getElementById('courseBuiltinFields');if(box)box.classList.toggle('hidden',type!=='builtin');const custom=document.getElementById('courseCustomFields');if(custom)custom.classList.toggle('hidden',type!=='custom');const title=document.getElementById('courseTitle');if(title&&type==='builtin'&&!title.value)title.value=(LANGS[document.getElementById('courseBaseLanguage')?.value]||'기본')+' 심화 학습';};
  window.setDefaultLessonVisibility=async(language,isVisible)=>{
    if(currentUser?.role!=='teacher'||!currentUser.classCode)return;
    try{settings={...settings,teacherId:currentUser.uid,classCode:currentUser.classCode,defaultVisibility:{...(settings.defaultVisibility||{}),[language]:isVisible}};await window.setDoc(doc('learningSettings',currentUser.classCode),settings,{merge:true});showToast(isVisible?LANGS[language]+' 기본 강의를 공개했어요.':LANGS[language]+' 기본 강의를 숨겼어요.','success');}
    catch(e){showToast('설정 저장 실패: '+e.message,'error');}
  };
  window.createTeacherCourse=async e=>{
    e.preventDefault();if(currentUser?.role!=='teacher'||!currentUser.classCode)return;
    const type=document.getElementById('courseSourceType').value,baseLanguage=type==='builtin'?document.getElementById('courseBaseLanguage').value:document.getElementById('courseCustomLanguage').value;
    const title=document.getElementById('courseTitle').value.trim(),description=document.getElementById('courseDescription').value.trim();
    const lessonTitle=document.getElementById('courseLessonTitle').value.trim(),body=document.getElementById('courseLessonBody').value.trim(),code=document.getElementById('courseLessonCode').value;
    if(!title||!lessonTitle||!body)return;
    const now=new Date().toISOString();
    try{
      await window.addDoc(col('learningCourses'),{teacherId:currentUser.uid,teacherName:currentUser.nickname||'',classCode:currentUser.classCode,title,description,sourceType:type,baseLanguage:type==='builtin'?baseLanguage:null,language:type==='builtin'?baseLanguage:baseLanguage,published:document.getElementById('coursePublished').checked,lessons:[{id:'lesson_'+Date.now(),title:lessonTitle,body,code,order:0,createdAt:now}],createdAt:now,updatedAt:now});
      showToast('강의 과정이 만들어졌어요.','success');await load();
    }catch(err){showToast('강의 생성 실패: '+err.message,'error');}
  };
  window.addTeacherCourseLesson=async e=>{
    e.preventDefault();const id=document.getElementById('addLessonCourse').value;const course=courses.find(c=>c.id===id);
    if(currentUser?.role!=='teacher'||!course||course.teacherId!==currentUser.uid)return;
    const title=document.getElementById('addLessonTitle').value.trim(),body=document.getElementById('addLessonBody').value.trim(),code=document.getElementById('addLessonCode').value;
    if(!title||!body)return;
    try{const lessons=[...(course.lessons||[]),{id:'lesson_'+Date.now(),title,body,code,order:(course.lessons||[]).length,createdAt:new Date().toISOString()}];await window.updateDoc(doc('learningCourses',id),{lessons,updatedAt:new Date().toISOString()});course.lessons=lessons;renderTeacher();showToast('단원을 추가했어요.','success');}
    catch(err){showToast('단원 추가 실패: '+err.message,'error');}
  };
  window.toggleTeacherCourse=async(id,published)=>{const c=courses.find(x=>x.id===id);if(currentUser?.role!=='teacher'||!c||c.teacherId!==currentUser.uid)return;try{await window.updateDoc(doc('learningCourses',id),{published,updatedAt:new Date().toISOString()});c.published=published;renderTeacher();showToast('강의 공개 설정을 변경했어요.','success');}catch(e){showToast('변경 실패: '+e.message,'error');}};
  window.deleteTeacherCourse=async id=>{const c=courses.find(x=>x.id===id);if(currentUser?.role!=='teacher'||!c||c.teacherId!==currentUser.uid||!confirm('이 강의 과정을 삭제할까요? 학생의 저장된 진도 기록도 더 이상 이 과정에 표시되지 않습니다.'))return;try{await window.deleteDoc(doc('learningCourses',id));courses=courses.filter(x=>x.id!==id);renderTeacher();showToast('강의 과정을 삭제했어요.','success');}catch(e){showToast('삭제 실패: '+e.message,'error');}};
  window.markTeacherCourseLesson=async(courseId,lessonId,done)=>{
    if(currentUser?.role!=='student')return;const c=courses.find(x=>x.id===courseId);if(!c||!c.published||c.classCode!==currentUser.teacherCode)return;
    const old=progressByCourse[courseId]||{studentId:currentUser.uid,courseId,completedLessonIds:[]};
    const ids=new Set(old.completedLessonIds||[]);done?ids.add(lessonId):ids.delete(lessonId);
    const data={studentId:currentUser.uid,courseId,teacherId:c.teacherId,classCode:c.classCode,completedLessonIds:[...ids],updatedAt:new Date().toISOString()};
    try{await window.setDoc(doc('learningCourseProgress',courseId+'_'+currentUser.uid),data,{merge:true});progressByCourse[courseId]=data;renderStudent();}catch(e){showToast('학습 진도 저장 실패: '+e.message,'error');}
  };
  window.openTeacherCourseCode=(courseId,lessonId)=>{const c=courses.find(x=>x.id===courseId),l=c?.lessons?.find(x=>x.id===lessonId);if(!l?.code)return;openStudioSnippet('course_lesson.'+studioLanguageExtension(c.language||c.baseLanguage||'python'),l.code);switchTab('vscode');};
  window.createTeacherMaterial=async e=>{
    e.preventDefault();if(currentUser?.role!=='teacher'||!currentUser.classCode)return;
    const title=document.getElementById('teacherMaterialTitle')?.value.trim(),body=document.getElementById('teacherMaterialBody')?.value.trim(),code=document.getElementById('teacherMaterialCode')?.value,language=document.getElementById('teacherMaterialLanguage')?.value,published=document.getElementById('teacherMaterialPublished')?.checked;
    if(!title||!body)return;
    try{const ref=await window.addDoc(col('learningMaterials'),{teacherId:currentUser.uid,teacherName:currentUser.nickname||'',classCode:currentUser.classCode,title,body,code,language,published,createdAt:new Date().toISOString()});materials.push({id:ref.id,teacherId:currentUser.uid,title,body,code,language,published});document.getElementById('teacherMaterialTitle').value='';document.getElementById('teacherMaterialBody').value='';document.getElementById('teacherMaterialCode').value='';renderTeacherMaterialList();showToast('학습자료를 등록했어요.','success');}
    catch(err){showToast('학습자료 등록 실패: '+err.message,'error');}
  };
  window.toggleTeacherMaterial=async(id,published)=>{const m=materials.find(x=>x.id===id);if(currentUser?.role!=='teacher'||!m||m.teacherId!==currentUser.uid)return;try{await window.updateDoc(doc('learningMaterials',id),{published});m.published=published;renderTeacherMaterialList();}catch(e){showToast('변경 실패: '+e.message,'error');}};
  window.deleteTeacherMaterial=async id=>{const m=materials.find(x=>x.id===id);if(currentUser?.role!=='teacher'||!m||m.teacherId!==currentUser.uid||!confirm('학습자료를 삭제할까요?'))return;try{await window.deleteDoc(doc('learningMaterials',id));materials=materials.filter(x=>x.id!==id);renderTeacherMaterialList();}catch(e){showToast('삭제 실패: '+e.message,'error');}};
  window.openTeacherMaterialCode=id=>{const m=materials.find(x=>x.id===id);if(m?.code){openStudioSnippet('teacher_lesson.'+studioLanguageExtension(m.language),m.code);switchTab('vscode');}};
  window.refreshTeacherLearning=()=>{
    ensurePanel();document.getElementById('view-tutorial')?.classList.toggle('teacher-learning-active',currentUser?.role==='teacher');if(!currentUser||!['teacher','student'].includes(currentUser.role)){const root=panel();if(root)root.innerHTML='';document.querySelectorAll('.lang-btn').forEach(b=>{b.disabled=false;b.classList.remove('opacity-40');b.title='';});requestNo++;return;}load();
  };
  document.addEventListener('codesnack:ready',()=>window.refreshTeacherLearning());
})();