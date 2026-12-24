-- 화면용 작은 사진(긴 변 1280px)의 용량.
-- 파일은 storage_key의 ".jpg"를 ".s.jpg"로 바꾼 이름으로 같은 통에 있다.
-- null이면 작은 사진이 없는 것이고, 화면에도 큰 사진(storage_key)을 쓴다.
alter table photos
  add column small_bytes integer
  check (small_bytes is null or (small_bytes > 0 and small_bytes <= 5242880));
