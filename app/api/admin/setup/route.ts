import { NextResponse } from 'next/server'
import { adminClient } from '@/lib/supabase'

/** 실제 SELECT로 컬럼 존재 여부 확인 */
async function checkColumn(table: string, column: string): Promise<boolean> {
  const { error } = await adminClient
    .from(table)
    .select(column)
    .limit(1)
  return !error
}

/** 실제 SELECT로 테이블 존재 여부 확인 */
async function checkTable(table: string): Promise<boolean> {
  const { error } = await adminClient
    .from(table)
    .select('id')
    .limit(1)
  return !error
}

export async function GET() {
  const [
    memberStatus,
    memberSuspendedUntil,
    memberSuspendedReason,
    boardDisabled,
    boardReason,
    adminLogs,
  ] = await Promise.all([
    checkColumn('members', 'status'),
    checkColumn('members', 'suspended_until'),
    checkColumn('members', 'suspended_reason'),
    checkColumn('boards', 'is_write_disabled'),
    checkColumn('boards', 'disabled_reason'),
    checkTable('admin_logs'),
  ])

  const ready =
    memberStatus &&
    memberSuspendedUntil &&
    memberSuspendedReason &&
    boardDisabled &&
    boardReason &&
    adminLogs

  return NextResponse.json({
    members: {
      status: memberStatus,
      suspended_until: memberSuspendedUntil,
      suspended_reason: memberSuspendedReason,
    },
    boards: {
      is_write_disabled: boardDisabled,
      disabled_reason: boardReason,
    },
    admin_logs: adminLogs,
    ready,
    ...(ready ? {} : {
      action: 'Supabase SQL Editor에서 supabase/admin-schema.sql 실행 필요',
    }),
  })
}
