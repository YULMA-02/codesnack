/* CodeSnack teacher learning workspace — teacher UI only. */
(() => {
  'use strict';
  const icon = name => '<i class="fa-solid fa-'+name+'" aria-hidden="true"></i>';
  const formIds = ['courseSourceType','courseBaseLanguage','courseCustomLanguage','courseTitle','courseDescription','courseLessonTitle','courseLessonBody','courseLessonCode','coursePublished','addLessonCourse','addLessonTitle','addLessonBody','addLessonCode'];
  const panels = ['courses','create','add','progress','materials','visibility'];

  window.renderTeacherDocs = function(root, ctx) {
    const {LANGS,esc,settings,courses,teacherProgressRows,currentUser,langOptions}=ctx;
    const own=courses.filter(c=>c.teacherId===currentUser.uid);
    const owner=currentUser.uid+'|'+(currentUser.classCode||'');
    // Keep both editors intact when navigating or refreshing the same teacher's data.
    const previous=root.dataset.studioOwner===owner;
    const draft={};
    if(previous) for(const id of formIds){
      const field=root.querySelector('#'+id);
      if(field)draft[id]=field.type==='checkbox'?field.checked:field.value;
    }
    let active=previous&&panels.includes(root.dataset.studioActive)?root.dataset.studioActive:'courses';
    const searchText=previous?(root.querySelector('#teacherCourseSearch')?.value||''):'';
    root.className='teacher-studio';
    root.dataset.studioOwner=owner;

    const totalLessons=own.reduce((sum,c)=>sum+(c.lessons||[]).length,0);
    const publishedCount=own.filter(c=>c.published===true).length;
    const ownIds=new Set(own.map(c=>c.id));
    const studentCount=new Set(teacherProgressRows.filter(p=>ownIds.has(p.courseId)&&p.studentId).map(p=>p.studentId)).size;
    const lessonLanguage=c=>LANGS[c.language||c.baseLanguage]||'';
    const courseType=c=>c.sourceType==='builtin'?'기본 강의 확장':'독립 강의';
    const courseMeta=c=>[lessonLanguage(c),courseType(c),(c.lessons||[]).length+'개 단원'].filter(Boolean).join(' · ');
    const nav=(target,glyph,label,count='')=>`<button type="button" data-studio-nav="${target}" aria-controls="ts-${target}">${icon(glyph)}<span class="ts-nav-text">${label}</span>${count!==''?'<span class="ts-nav-count">'+count+'</span>':''}</button>`;
    const header=(title,description,actions='')=>`<div class="ts-panel-heading"><div><h2 tabindex="-1">${title}</h2><p>${description}</p></div>${actions}</div>`;
    const button=(target,glyph,label,kind='')=>`<button class="ts-button ${kind}" type="button" data-studio-nav="${target}">${icon(glyph)} ${label}</button>`;
    const metric=(glyph,label,value,suffix)=>`<div class="ts-metric"><span>${icon(glyph)} ${label}</span><div><strong>${value}</strong><small>${suffix}</small></div></div>`;
    const empty=(glyph,title,description,action='')=>`<div class="ts-empty"><span class="ts-empty-icon">${icon(glyph)}</span><h3>${title}</h3><p>${description}</p>${action}</div>`;
    const cards=own.length?own.map(c=>`
      <article class="ts-course-card" data-course-search="${esc((c.title||'')+' '+(c.description||'')+' '+courseMeta(c))}">
        <div class="ts-card-top">
          <span class="ts-course-language">${icon('code')} ${esc(lessonLanguage(c)||'코딩')}</span>
          <span class="ts-status ${c.published?'is-published':''}">${icon(c.published?'globe':'lock')} ${c.published?'공개 중':'비공개'}</span>
        </div>
        <h3>${esc(c.title)}</h3>
        <p class="ts-course-description">${esc(c.description||'강의 소개가 아직 등록되지 않았습니다.')}</p>
        <p class="ts-course-meta">${esc(courseType(c))}<span>·</span>${(c.lessons||[]).length}개 단원</p>
        <div class="ts-course-actions">
          <button type="button" class="ts-button ts-accent-outline" data-add-to-course="${esc(c.id)}">${icon('plus')} 단원 추가</button>
          <button type="button" class="ts-button" data-toggle-course="${esc(c.id)}" data-published="${!c.published}">${c.published?'비공개로 전환':'학생에게 공개'}</button>
          <button type="button" class="ts-button ts-danger" data-delete-course="${esc(c.id)}">${icon('trash-can')} 삭제</button>
        </div>
      </article>`).join(''):empty('book-open','아직 만든 강의가 없어요.','기본 강의를 확장하거나 직접 새로운 강의를 만들어 보세요.',button('create','plus','첫 강의 만들기','ts-primary'));
    const progress=own.length?own.map(c=>{
      const rows=teacherProgressRows.filter(p=>p.courseId===c.id);
      const total=(c.lessons||[]).length;
      const avg=rows.length&&total?Math.round(rows.reduce((s,p)=>s+Math.min((p.completedLessonIds||[]).length,total),0)/(rows.length*total)*100):0;
      return `<article class="ts-progress-item"><div class="ts-progress-top"><div><h3>${esc(c.title)}</h3><p>${rows.length}명 학습 기록 · ${total}개 단원</p></div><strong>${avg}%</strong></div><div class="ts-progress-track" role="progressbar" aria-label="${esc(c.title)} 평균 완료율" aria-valuenow="${avg}" aria-valuemin="0" aria-valuemax="100"><i style="width:${avg}%"></i></div>${!rows.length?'<p class="ts-progress-note">아직 학생의 학습 기록이 없습니다.</p>':''}</article>`;
    }).join(''):empty('chart-line','표시할 학습 현황이 없어요.','강의를 만들면 과정별 학생 진도를 확인할 수 있습니다.');
    const codeEditor=(id,rows,languageId='')=>`<div class="ts-code-editor"><div class="ts-code-bar">${icon('code')} <span ${languageId?'id="'+languageId+'"':''}>${languageId?'Python':'예제 코드'}</span></div><textarea id="${id}" class="ts-code-input" rows="${rows}" maxlength="10000" placeholder="예제 코드를 입력하세요." spellcheck="false"></textarea></div>`;
    root.innerHTML=`
      <div class="ts-masthead">
        <div>
          <p class="ts-kicker"><span></span> 선생님 전용</p>
          <h1>수업 및 학습 관리</h1>
          <p class="ts-intro-text">강의 제작부터 학생의 학습 현황까지 한곳에서 관리하세요.</p>
        </div>
        <div class="ts-class-box">
          <span>${icon('users')} 내 클래스 코드</span>
          <strong>${esc(currentUser.classCode||'미발급')}</strong>
          <p>${esc(currentUser.nickname||'선생님')}</p>
        </div>
      </div>
      <div class="ts-layout">
        <aside class="ts-sidebar">
          <div class="ts-sidebar-heading">${icon('graduation-cap')} <b>학습 관리 메뉴</b></div>
          <nav aria-label="선생님 학습 관리 메뉴">
            <div class="ts-nav-group">
              <p>강의 관리</p>
              ${nav('courses','book-open','내 강의',own.length)}
              ${nav('create','plus','새 강의 만들기')}
              ${nav('add','list-check','단원 추가')}
            </div>
            <div class="ts-nav-group">
              <p>수업 운영</p>
              ${nav('progress','chart-line','학생 학습 현황')}
              ${nav('materials','folder-open','기존 학습자료')}
              ${nav('visibility','sliders','학생 화면 설정')}
            </div>
          </nav>
        </aside>
        <div class="ts-content">
          <div class="ts-panel" id="ts-courses" data-studio-panel="courses">
            ${header('내 강의','직접 제작한 강의를 확인하고 공개 여부와 단원을 관리하세요.',button('create','plus','새 강의 만들기','ts-primary'))}
            <div class="ts-metrics">
              ${metric('book-open','전체 강의',own.length,'개')}
              ${metric('globe','공개 중',publishedCount,'개')}
              ${metric('list-check','전체 단원',totalLessons,'개')}
            </div>
            <div class="ts-list-head"><h3>강의 목록 <span>${own.length}개</span></h3><label class="ts-search">${icon('magnifying-glass')}<input id="teacherCourseSearch" type="search" aria-label="내 강의 검색" placeholder="강의 제목, 소개, 언어 검색"></label></div>
            <div class="ts-course-list">${cards}</div>
            <div id="ts-search-empty" hidden>${empty('magnifying-glass','검색 결과가 없어요.','다른 검색어로 찾아보세요.')}</div>
          </div>
          <div class="ts-panel" id="ts-create" data-studio-panel="create" hidden>
            ${header('새 강의 만들기','강의 기본 정보와 첫 번째 단원을 입력하세요.',button('courses','arrow-left','강의 목록'))}
            <form id="ts-create-form" class="ts-form">
              <div class="ts-form-block">
                <h3>${icon('book')} 강의 기본 정보</h3>
                <div class="ts-form-fields">
                  <div class="ts-field-pair">
                    <div class="ts-field"><label for="courseSourceType">강의 제작 방식</label><select id="courseSourceType"><option value="builtin">기존 기본 강의 확장</option><option value="custom">독립 강의 새로 제작</option></select></div>
                    <div id="courseBuiltinFields" class="ts-field"><label for="courseBaseLanguage">확장할 기본 강의</label><select id="courseBaseLanguage">${langOptions()}</select></div>
                    <div id="courseCustomFields" class="ts-field hidden"><label for="courseCustomLanguage">프로그래밍 언어</label><select id="courseCustomLanguage">${langOptions()}</select></div>
                  </div>
                  <div class="ts-field"><label for="courseTitle">강의 이름 <span class="ts-required">*</span></label><input id="courseTitle" maxlength="100" placeholder="예: Python 실전 프로젝트" required></div>
                  <div class="ts-field"><label for="courseDescription">강의 소개 <span class="ts-optional">(선택)</span></label><textarea id="courseDescription" rows="3" maxlength="1000" placeholder="이 과정에서 배우게 될 내용을 소개하세요."></textarea></div>
                </div>
              </div>
              <div class="ts-form-block">
                <h3>${icon('file-code')} 첫 번째 학습 단원</h3>
                <div class="ts-form-fields">
                  <div class="ts-field"><label for="courseLessonTitle">단원 제목 <span class="ts-required">*</span></label><input id="courseLessonTitle" maxlength="100" placeholder="예: 변수와 자료형" required></div>
                  <div class="ts-field"><label for="courseLessonBody">학습 내용 <span class="ts-required">*</span></label><textarea id="courseLessonBody" rows="6" maxlength="5000" placeholder="학습 목표, 개념 설명, 실습 내용을 입력하세요." required></textarea></div>
                  <div class="ts-field"><label for="courseLessonCode">예제 코드 <span class="ts-optional">(선택)</span></label>${codeEditor('courseLessonCode',5,'ts-code-language')}</div>
                </div>
              </div>
              <div class="ts-form-footer">
                <label class="ts-publish"><input id="coursePublished" type="checkbox" checked><span><b>저장 후 학생에게 공개</b><small>클래스에 연동된 학생에게 표시합니다.</small></span></label>
                <button class="ts-button ts-primary ts-submit" type="submit">${icon('check')} 강의 만들기</button>
              </div>
            </form>
          </div>
          <div class="ts-panel" id="ts-add" data-studio-panel="add" hidden>
            ${header('기존 강의에 단원 추가','강의 과정을 선택하고 새로운 학습 내용을 작성하세요.',button('courses','arrow-left','강의 목록'))}
            <form id="ts-add-form" class="ts-form">
              ${!own.length?'<div class="ts-info">'+icon('circle-info')+' 먼저 새 강의를 만들어 주세요. '+button('create','plus','강의 만들기','ts-accent-outline')+'</div>':''}
              <div class="ts-form-block">
                <h3>${icon('book-open')} 대상 강의</h3><div class="ts-form-fields"><div class="ts-field"><label for="addLessonCourse">강의 과정 <span class="ts-required">*</span></label><select id="addLessonCourse" required><option value="">강의를 선택하세요</option>${own.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.title)+'</option>').join('')}</select></div></div>
              </div>
              <div class="ts-form-block">
                <h3>${icon('file-code')} 단원 내용</h3>
                <div class="ts-form-fields">
                  <div class="ts-field"><label for="addLessonTitle">단원 제목 <span class="ts-required">*</span></label><input id="addLessonTitle" maxlength="100" placeholder="단원 제목" required></div>
                  <div class="ts-field"><label for="addLessonBody">학습 내용 <span class="ts-required">*</span></label><textarea id="addLessonBody" rows="6" maxlength="5000" placeholder="개념 설명과 학습 내용을 입력하세요." required></textarea></div>
                  <div class="ts-field"><label for="addLessonCode">예제 코드 <span class="ts-optional">(선택)</span></label>${codeEditor('addLessonCode',5)}</div>
                </div>
              </div>
              <div class="ts-form-footer ts-add-footer"><button class="ts-button ts-primary ts-submit" type="submit" ${!own.length?'disabled':''}>${icon('plus')} 단원 추가</button></div>
            </form>
          </div>
          <div class="ts-panel" id="ts-progress" data-studio-panel="progress" hidden>
            ${header('학생 학습 현황','학습 진도 기록을 저장한 학생을 기준으로 집계합니다.')}
            <div class="ts-metrics ts-progress-metrics">
              ${metric('users','학습 기록이 있는 학생',studentCount,'명')}
              ${metric('book-open','전체 강의',own.length,'개')}
            </div>
            <div class="ts-progress-caption">강의별 평균 완료율</div><div class="ts-progress-list">${progress}</div>
          </div>
          <div class="ts-panel" id="ts-materials" data-studio-panel="materials" hidden>
            ${header('기존 학습자료','이전에 등록한 학습자료와 공개 상태를 관리하세요.')}
            <div id="teacherMaterialList" class="ts-material-list"></div>
          </div>
          <div class="ts-panel" id="ts-visibility" data-studio-panel="visibility" hidden>
            ${header('학생 화면 설정','내 클래스 학생에게 표시할 학습 콘텐츠를 설정하세요.')}
            <div class="ts-settings-card">
              <h3>${icon('book-open')} 기본 튜토리얼</h3>
              <label class="ts-toggle"><span><b>학생에게 기본 튜토리얼 표시</b><small>끄면 연동 학생 화면에서 공통 기본 튜토리얼이 숨겨집니다. 직접 제작한 강의에는 영향을 주지 않습니다.</small></span><input type="checkbox" id="ts-tutorial-visibility" ${settings.showBuiltinTutorials!==false?'checked':''}></label>
            </div>
            <p class="ts-settings-note">${icon('circle-info')} 이 설정은 학생 화면에만 적용됩니다. 선생님 화면에는 기본 튜토리얼이 표시되지 않습니다.</p>
          </div>
        </div>
      </div>`;
    const $=id=>root.querySelector('#'+id);
    for(const [id,value] of Object.entries(draft)){
      const field=$(id);
      if(!field)continue;
      if(field.type==='checkbox')field.checked=value;
      else if(field.tagName!=='SELECT'||[...field.options].some(o=>o.value===value))field.value=value;
    }
    const syncLanguage=()=>{
      const builtin=$('courseSourceType').value==='builtin';
      $('courseBuiltinFields').classList.toggle('hidden',!builtin);
      $('courseCustomFields').classList.toggle('hidden',builtin);
      const lang=builtin?$('courseBaseLanguage').value:$('courseCustomLanguage').value;
      $('ts-code-language').textContent=LANGS[lang]||'코드';
      $('courseLessonCode').placeholder=({python:"print('Hello, Python!')",javascript:"console.log('Hello, JavaScript!');",cpp:'// C++ 예제 코드',java:'// Java 예제 코드',csharp:'// C# 예제 코드'})[lang]||'예제 코드를 입력하세요.';
    };
    $('courseSourceType').addEventListener('change',()=>{window.updateCourseTypeFields();syncLanguage();});
    ['courseBaseLanguage','courseCustomLanguage'].forEach(id=>$(id).addEventListener('change',syncLanguage));
    syncLanguage();
    const setActive=(next,move=false)=>{
      if(!panels.includes(next))return;
      active=next;root.dataset.studioActive=next;
      root.querySelectorAll('[data-studio-panel]').forEach(p=>{p.hidden=p.dataset.studioPanel!==next;});
      root.querySelectorAll('.ts-sidebar [data-studio-nav]').forEach(b=>{
        const selected=b.dataset.studioNav===next;
        b.classList.toggle('is-active',selected);
        if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
      });
      if(move){
        const target=$('ts-'+next);
        target?.querySelector('h2')?.focus({preventScroll:true});
        const rect=target?.getBoundingClientRect();
        if(rect&&(rect.top<120||rect.top>window.innerHeight-100)){
          target.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
        }
      }
    };
    root.querySelectorAll('[data-studio-nav]').forEach(b=>b.addEventListener('click',()=>setActive(b.dataset.studioNav,true)));
    root.querySelectorAll('[data-add-to-course]').forEach(b=>b.addEventListener('click',()=>{
      $('addLessonCourse').value=b.dataset.addToCourse;
      setActive('add',true);
    }));
    setActive(active);
    const runSubmit=(form,handler)=>form.addEventListener('submit',async e=>{
      e.preventDefault();const btn=form.querySelector('[type=submit]');
      if(btn.disabled)return;
      btn.disabled=true;form.setAttribute('aria-busy','true');
      try{await handler(e);}finally{btn.disabled=false;form.removeAttribute('aria-busy');}
    });
    runSubmit($('ts-create-form'),window.createTeacherCourse);
    runSubmit($('ts-add-form'),window.addTeacherCourseLesson);
    const toggle=$('ts-tutorial-visibility');
    toggle.addEventListener('change',async()=>{toggle.disabled=true;try{await window.setDefaultTutorialVisibility(toggle.checked);}finally{toggle.disabled=false;}});
    root.querySelectorAll('[data-toggle-course]').forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;try{await window.toggleTeacherCourse(b.dataset.toggleCourse,b.dataset.published==='true');}finally{b.disabled=false;}}));
    root.querySelectorAll('[data-delete-course]').forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;try{await window.deleteTeacherCourse(b.dataset.deleteCourse);}finally{b.disabled=false;}}));
    const search=$('teacherCourseSearch');
    const filter=()=>{
      const q=search.value.trim().toLocaleLowerCase();
      const items=[...root.querySelectorAll('[data-course-search]')];
      items.forEach(card=>card.hidden=!card.dataset.courseSearch.toLocaleLowerCase().includes(q));
      $('ts-search-empty').hidden=!q||!items.length||items.some(card=>!card.hidden);
      if(items.length)root.querySelector('.ts-course-list').hidden=!!q&&items.every(card=>card.hidden);
    };
    search.value=searchText;search.addEventListener('input',filter);filter();
    window.renderTeacherMaterialList?.();
  };

  /* Student learning uses the same CodeSnack workspace design as teachers.
     The existing built-in tutorial DOM remains in pages/tutorial.html, intact. */
  window.renderStudentDocs = function(root, ctx) {
    const {esc,courses,materials,progressByCourse,currentUser,showBuiltinTutorials=true}=ctx;
    const view=document.getElementById('view-tutorial');
    if(!view)return;
    const linked=!!currentUser.teacherCode;
    const ownCourses=linked?courses.filter(c=>c.classCode===currentUser.teacherCode&&c.published===true):[];
    const ownMaterials=linked?materials.filter(m=>m.classCode===currentUser.teacherCode&&m.published===true):[];
    const builtin=showBuiltinTutorials!==false;
    const owner=currentUser.uid+'|'+(currentUser.teacherCode||'');
    const available=[];
    if(linked)available.push('courses');
    if(ownMaterials.length)available.push('materials');
    if(builtin)available.push('builtin');
    // An unlinked student always has the original default tutorial.
    if(!available.length)available.push('builtin');
    const previous=root.dataset.studentOwner===owner;
    let active=previous&&available.includes(root.dataset.studentTab)?root.dataset.studentTab:available[0];
    root.className='student-learning-shell';
    root.dataset.studentOwner=owner;
    const nav=(target,glyph,label,count,control)=>`<button type="button" data-student-nav="${target}" aria-controls="${control}">${icon(glyph)}<span>${label}</span>${count!==undefined?'<span class="ss-nav-count">'+count+'</span>':''}</button>`;
    const courseHTML=ownCourses.length?ownCourses.map(c=>{
      const lessons=c.lessons||[];
      const done=new Set(progressByCourse[c.id]?.completedLessonIds||[]);
      const pct=lessons.length?Math.round(lessons.filter(l=>done.has(l.id)).length/lessons.length*100):0;
      return `<article class="ss-course-card">
        <div class="ss-course-summary">
          <div><h3>${esc(c.title)}</h3><p>${esc(c.description||'선생님이 등록한 학습 과정입니다.')}</p></div>
          <strong>${pct}%</strong>
        </div>
        <div class="ss-course-progress" role="progressbar" aria-label="${esc(c.title)} 학습 완료율" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
        <div class="ss-lesson-list">${lessons.length?lessons.map((l,i)=>`
          <section class="ss-lesson">
            <div class="ss-lesson-heading"><h4>${String(i+1).padStart(2,'0')} · ${esc(l.title)}</h4>
              <button type="button" class="ss-button ${done.has(l.id)?'ss-completed':'ss-primary'}" data-mark-course="${esc(c.id)}" data-mark-lesson="${esc(l.id)}" data-mark-done="${!done.has(l.id)}">${icon(done.has(l.id)?'check':'circle-check')} ${done.has(l.id)?'완료 취소':'학습 완료'}</button>
            </div>
            <p class="ss-lesson-body">${esc(l.body||'')}</p>
            ${l.code?`<div class="ss-code-box"><div class="ss-code-toolbar"><b>${icon('code')} 예제 코드</b><button type="button" class="ss-run-button" data-run-course="${esc(c.id)}" data-run-lesson="${esc(l.id)}">${icon('play')} 스튜디오에서 실행 ↗</button></div><pre><code>${esc(l.code)}</code></pre></div>`:''}
          </section>`).join(''):'<p class="ss-empty-inline">등록된 단원이 없습니다.</p>'}</div>
      </article>`;
    }).join(''):'<div class="ss-empty"><span>'+icon('book-open')+'</span><p>아직 공개된 강의가 없습니다.</p></div>';
    const materialHTML=ownMaterials.map(m=>`
      <article class="ss-material-card">
        <h3>${esc(m.title)}</h3><p class="ss-lesson-body">${esc(m.body||'')}</p>
        ${m.code?`<div class="ss-code-box"><div class="ss-code-toolbar"><b>${icon('code')} 예제 코드</b><button type="button" class="ss-run-button" data-run-material="${esc(m.id)}">${icon('play')} 스튜디오에서 실행 ↗</button></div><pre><code>${esc(m.code)}</code></pre></div>`:''}
      </article>`).join('');
    root.innerHTML=`
      <div class="ss-fallback-heading">
        <div><p class="ss-kicker"><span></span> 학생 학습 공간</p><h1>학습하기</h1></div>
        ${linked?`<div class="ss-class-box"><span>${icon('users')} 연동 클래스</span><strong>${esc(currentUser.teacherCode)}</strong></div>`:''}
      </div>
      <aside class="ss-sidebar">
        <div class="ss-sidebar-heading">${icon('graduation-cap')} <b>학습 메뉴</b></div>
        <nav aria-label="학생 학습 메뉴">
          ${linked?nav('courses','book-open','선생님 강의',ownCourses.length,'ss-courses'):''}
          ${ownMaterials.length?nav('materials','folder-open','추가 학습자료',ownMaterials.length,'ss-materials'):''}
          ${builtin?nav('builtin','code','기본 튜토리얼',undefined,'studentBuiltinTutorialPanel'):''}
        </nav>
      </aside>
      <div class="ss-content" hidden>
        ${linked?`<div class="ss-panel" id="ss-courses" data-student-panel="courses" hidden>
          <div class="ss-panel-heading"><h2 tabindex="-1">선생님이 공개한 강의</h2><p>선생님이 등록한 강의와 학습자료를 확인할 수 있습니다.</p></div>
          <div class="ss-course-list">${courseHTML}</div>
        </div>`:''}
        ${ownMaterials.length?`<div class="ss-panel" id="ss-materials" data-student-panel="materials" hidden>
          <div class="ss-panel-heading"><h2 tabindex="-1">추가 학습자료</h2></div><div class="ss-course-list">${materialHTML}</div>
        </div>`:''}
      </div>`;
    // The built-in tutorial and introduction are siblings of the dynamic panel,
    // not moved or duplicated. CSS switches their visibility only in student mode.
    view.classList.add('student-workspace-ready');
    const setActive=(next,move=false)=>{
      if(!available.includes(next))return;
      active=next;
      root.dataset.studentTab=next;
      view.dataset.studentLearningTab=next;
      root.querySelectorAll('[data-student-panel]').forEach(p=>{p.hidden=p.dataset.studentPanel!==next;});
      root.querySelector('.ss-content').hidden=next==='builtin';
      root.querySelectorAll('[data-student-nav]').forEach(b=>{
        const selected=b.dataset.studentNav===next;
        b.classList.toggle('is-active',selected);
        if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
      });
      if(move){
        const target=next==='builtin'?document.getElementById('studentBuiltinTutorialPanel'):root.querySelector('#ss-'+next);
        const heading=next==='builtin'?document.getElementById('tutorialSidebarTitle'):target?.querySelector('h2');
        if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}
        const rect=target?.getBoundingClientRect();
        if(rect&&(rect.top<120||rect.top>window.innerHeight-100)){
          target.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
        }
      }
    };
    root.querySelectorAll('[data-student-nav]').forEach(b=>b.addEventListener('click',()=>setActive(b.dataset.studentNav,true)));
    root.querySelectorAll('[data-mark-course]').forEach(b=>b.addEventListener('click',async()=>{
      if(b.disabled)return;
      b.disabled=true;
      try{await window.markTeacherCourseLesson(b.dataset.markCourse,b.dataset.markLesson,b.dataset.markDone==='true');}
      finally{b.disabled=false;}
    }));
    root.querySelectorAll('[data-run-course]').forEach(b=>b.addEventListener('click',()=>window.openTeacherCourseCode(b.dataset.runCourse,b.dataset.runLesson)));
    root.querySelectorAll('[data-run-material]').forEach(b=>b.addEventListener('click',()=>window.openTeacherMaterialCode(b.dataset.runMaterial)));
    setActive(active);
    // Explicit language changes on the student's learning page show the associated
    // original tutorial, if the teacher has permitted it.
    window.showStudentBuiltinTutorial=()=>{
      if(currentUser.role==='student'&&root.isConnected&&root.classList.contains('student-learning-shell')&&view.classList.contains('student-workspace-ready')&&!view.classList.contains('hidden')&&builtin)setActive('builtin');
    };
  };

  window.copyStudentRule = function(number) {
    const rule=(window.codesnackStudentRules||[]).find(x=>x.n===number);
    if(!rule)return;
    const text='['+rule.n+'] '+rule.title+'\nDON\'T: '+rule.bad+' — '+rule.badText+'\nDO: '+rule.good+' — '+rule.goodText+'\n'+rule.caption;
    if(navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(()=>showToast('규칙 예시를 복사했어요.','success')).catch(()=>showToast('복사 권한을 확인해 주세요.','error'));
    else showToast('이 브라우저에서는 복사를 지원하지 않습니다.','error');
  };


})();