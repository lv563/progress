import { useMemo } from 'react'
import { useProgressInput } from './useProgressInput'
import { disciplineStreak } from '@/lib/utils/yearProgress'
import { localDate } from '@/lib/utils/localDate'

/** Days in a row with at least half of the routines and due habits done. */
export function useStreak(): number {
  const input = useProgressInput()
  const today = localDate()
  return useMemo(() => disciplineStreak(input, today), [input, today])
}
