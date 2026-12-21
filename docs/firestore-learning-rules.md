# CodeSnack 학습 기능 Firestore Rules

이 규칙은 새로 추가한 `learningCourses`와 `learningCourseProgress` 컬렉션을 위한 규칙 조각입니다.

## 적용 전 주의

현재 프로젝트에서 사용하는 다음과 같은 포괄 규칙이 남아 있으면 이 규칙은 보안을 강화하지 못합니다.

```javascript
match /{document=**} {
  allow read, write: if request.auth != null;
}
```

Firestore 권한은 일치하는 규칙 중 하나라도 허용하면 접근을 허용합니다. 따라서 위 포괄 규칙을 제거하거나, 기존 컬렉션별 규칙으로 대체해야 아래 제한이 실제로 적용됩니다. 기존 회원가입·역할 변경·학생 연동·과제 제출 기능의 권한도 함께 검토한 후 배포하세요.

## 학습 컬렉션 규칙

아래 함수와 match 블록을 기존 `service cloud.firestore` / `match /databases/{database}/documents` 내부에 병합하세요.

```javascript
function signedIn() {
  return request.auth != null;
}

function userPath(uid) {
  return /databases/$(database)/documents/users/$(uid);
}

function hasUser(uid) {
  return exists(userPath(uid));
}

function isTeacher() {
  return signedIn()
    && hasUser(request.auth.uid)
    && get(userPath(request.auth.uid)).data.role == 'teacher';
}

function isStudent() {
  return signedIn()
    && hasUser(request.auth.uid)
    && get(userPath(request.auth.uid)).data.role == 'student';
}

match /learningCourses/{courseId} {
  // 선생님은 본인 학급의 과정, 학생은 연동 학급의 공개 과정만 읽습니다.
  allow read: if signedIn()
    && hasUser(request.auth.uid)
    && (
      (
        isTeacher()
        && resource.data.teacherId == request.auth.uid
        && resource.data.classCode == get(userPath(request.auth.uid)).data.classCode
      )
      ||
      (
        isStudent()
        && resource.data.classCode == get(userPath(request.auth.uid)).data.teacherCode
        && resource.data.published == true
      )
    );

  allow create: if isTeacher()
    && request.resource.data.teacherId == request.auth.uid
    && request.resource.data.classCode == get(userPath(request.auth.uid)).data.classCode
    && request.resource.data.published is bool
    && request.resource.data.lessons is list
    && request.resource.data.lessons.size() > 0;

  allow update: if isTeacher()
    && resource.data.teacherId == request.auth.uid
    && resource.data.classCode == get(userPath(request.auth.uid)).data.classCode
    && request.resource.data.teacherId == resource.data.teacherId
    && request.resource.data.classCode == resource.data.classCode;

  allow delete: if isTeacher()
    && resource.data.teacherId == request.auth.uid
    && resource.data.classCode == get(userPath(request.auth.uid)).data.classCode;
}

match /learningCourseProgress/{progressId} {
  allow read: if signedIn()
    && hasUser(request.auth.uid)
    && (
      (
        isStudent()
        && resource.data.studentId == request.auth.uid
      )
      ||
      (
        isTeacher()
        && resource.data.teacherId == request.auth.uid
        && resource.data.classCode == get(userPath(request.auth.uid)).data.classCode
      )
    );

  allow create, update: if isStudent()
    && request.resource.data.studentId == request.auth.uid
    && request.resource.data.courseId is string
    && request.resource.data.completedLessonIds is list
    && exists(/databases/$(database)/documents/learningCourses/$(request.resource.data.courseId))
    && get(/databases/$(database)/documents/learningCourses/$(request.resource.data.courseId)).data.published == true
    && get(/databases/$(database)/documents/learningCourses/$(request.resource.data.courseId)).data.classCode
      == get(userPath(request.auth.uid)).data.teacherCode
    && request.resource.data.teacherId
      == get(/databases/$(database)/documents/learningCourses/$(request.resource.data.courseId)).data.teacherId
    && request.resource.data.classCode
      == get(userPath(request.auth.uid)).data.teacherCode;

  allow delete: if false;
}
```

## 앱에서 사용하는 쿼리

- 선생님: `teacherId == 로그인 UID` 및 `classCode == 내 학급 코드`
- 학생: `classCode == 연동된 선생님 코드` 및 `published == true`
- 진도: 학생은 `studentId == 로그인 UID`, 선생님은 `teacherId == 로그인 UID` 및 `classCode == 내 학급 코드`

복합 조건 조회에 Firestore 복합 인덱스가 필요하다는 오류가 나오면 Firebase 콘솔에서 오류 메시지가 제공하는 인덱스 생성 링크를 사용하세요.

## 기존 기능 관련

이 문서는 새 학습 컬렉션에 대한 규칙만 설명합니다. 기존 `users`, `assignments`, `submissions`, `user_quizzes`, `learningMaterials`, `learningSettings` 규칙을 대체하지 않습니다. 특히 기존 가입 흐름에서 클라이언트가 역할을 지정하고, 과제 승인 시 선생님이 학생 XP를 변경하는 구조는 별도 서버 검증 또는 규칙 재설계가 필요합니다.
