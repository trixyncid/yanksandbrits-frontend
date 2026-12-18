import {
  BellRing,
  Hourglass,
  Plus,
  Send,
  UserRoundSearch,
} from 'lucide-react'

import {
  HeroPillButton,
  HeroSpotlight,
  PageHero,
} from '../../../shared/components/page'
import { Can } from '../../auth/components/can'
import type { AllocationStage } from '../lib/allocation-status'

type StageFilter = AllocationStage | 'mine' | 'all' | ''

export function TutorAllocationHero({
  yourTurn,
  awaiting,
  needTutors,
  readyToHandOver,
  stageFilter,
  onFilter,
  onAdd,
}: {
  yourTurn: number | string
  awaiting: number | string
  needTutors: number | string
  readyToHandOver: number | string
  stageFilter: StageFilter
  onFilter: (stage: StageFilter) => void
  onAdd: () => void
}) {
  // Tapping the card that is already on clears the filter.
  const toggle = (stage: StageFilter) => onFilter(stageFilter === stage ? '' : stage)
  return (
    <PageHero
      eyebrow="Academics"
      title="Tutor Allocation"
      description="Each class goes through 3 steps: a branch manager approves it, an academic leader chooses tutors, then the counsellor hands it over to the students."
      theme="harbor"
      pattern="ribbons"
      stats={[
        {
          id: 'mine',
          label: 'Your turn',
          value: yourTurn,
          icon: BellRing,
          caption: 'Classes waiting for you',
          hint: 'Show classes waiting for you',
          active: stageFilter === 'mine',
          onSelect: () => toggle('mine'),
        },
        {
          id: 'awaiting',
          label: 'To approve',
          value: awaiting,
          icon: Hourglass,
          caption: 'Waiting for a branch manager',
          hint: 'Show classes waiting for approval',
          active: stageFilter === 'awaiting',
          onSelect: () => toggle('awaiting'),
        },
        {
          id: 'approved',
          label: 'Need tutors',
          value: needTutors,
          icon: UserRoundSearch,
          caption: 'Waiting for an academic leader',
          hint: 'Show classes that still need tutors',
          active: stageFilter === 'approved',
          onSelect: () => toggle('approved'),
        },
        {
          id: 'tutors',
          label: 'Ready to hand over',
          value: readyToHandOver,
          icon: Send,
          caption: 'Waiting for the counsellor',
          hint: 'Show classes ready to hand over',
          active: stageFilter === 'tutors',
          onSelect: () => toggle('tutors'),
        },
      ]}
      spotlight={
        <Can module="tutorAllocations" action="add">
          <HeroSpotlight
            title="Start a new class"
            description="Pick the students, sessions and weekly times."
            actions={
              <HeroPillButton icon={Plus} onClick={onAdd}>
                Add class
              </HeroPillButton>
            }
          />
        </Can>
      }
    />
  )
}
