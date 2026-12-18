// Pre, Mid and Final tests an enrolled student takes during their program.
// Mirrors RETEST_KIND / RETEST_PROGRAM in api/prospects/models.py.

export type RetestKind = 'PRE' | 'MID' | 'FIN'
export type RetestProgram = 'IEL_A' | 'IEL_B' | 'SAT' | 'GEN'

export const RETEST_KIND_OPTIONS: { value: RetestKind; label: string }[] = [
  { value: 'PRE', label: 'Pre Test' },
  { value: 'MID', label: 'Mid Test' },
  { value: 'FIN', label: 'Final Test' },
]

export const RETEST_PROGRAM_OPTIONS: { value: RetestProgram; label: string }[] = [
  { value: 'IEL_A', label: 'IELTS A' },
  { value: 'IEL_B', label: 'IELTS B' },
  { value: 'SAT', label: 'SAT' },
  { value: 'GEN', label: 'General English' },
]

// The course each program's test is scored as.
export const RETEST_PROGRAM_COURSE: Record<RetestProgram, string> = {
  IEL_A: 'IEL',
  IEL_B: 'IEL',
  SAT: 'SAT',
  GEN: 'GEN',
}

export function retestKindLabel(kind: string | null | undefined): string {
  return RETEST_KIND_OPTIONS.find((option) => option.value === kind)?.label ?? ''
}

export function retestProgramLabel(program: string | null | undefined): string {
  return RETEST_PROGRAM_OPTIONS.find((option) => option.value === program)?.label ?? ''
}

/** Mid and Final tests have no fee: the student's program already covers them. */
export function isFreeRetest(kind: string | null | undefined): boolean {
  return kind === 'MID' || kind === 'FIN'
}

export const NO_FEE_PILL_CLASS =
  'inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500'
