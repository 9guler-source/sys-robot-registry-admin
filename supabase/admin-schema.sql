-- members 테이블에 컬럼 추가
ALTER TABLE robot_registry.members
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active'
  CHECK (status IN ('active', 'suspended', 'deleted'));

ALTER TABLE robot_registry.members
  ADD COLUMN IF NOT EXISTS suspended_until TIMESTAMPTZ;

ALTER TABLE robot_registry.members
  ADD COLUMN IF NOT EXISTS suspended_reason TEXT;

-- boards 테이블에 컬럼 추가
ALTER TABLE robot_registry.boards
  ADD COLUMN IF NOT EXISTS is_write_disabled BOOLEAN DEFAULT false;

ALTER TABLE robot_registry.boards
  ADD COLUMN IF NOT EXISTS disabled_reason TEXT;

-- 관리자 로그 테이블
CREATE TABLE IF NOT EXISTS robot_registry.admin_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action       TEXT NOT NULL,
  target_type  TEXT NOT NULL CHECK (target_type IN ('member','post','board')),
  target_id    TEXT NOT NULL,
  detail       TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

GRANT ALL ON robot_registry.admin_logs TO service_role;
