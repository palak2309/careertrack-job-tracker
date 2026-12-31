import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useUpdateGrowthGoal } from '@/hooks/useCareerIntelligence'
import type { CareerGrowthGoal, CareerGrowthStatus } from '@/types/careerIntelligence'
import { validateGrowthGoalInput } from '@/utils/careerIntelligenceEngine'

interface GrowthGoalEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  goal: CareerGrowthGoal | null
  onSuccess?: (updated: CareerGrowthGoal) => void
}

function GrowthGoalEditFormInner({
  goal,
  onClose,
  onSuccess,
}: {
  goal: CareerGrowthGoal
  onClose: () => void
  onSuccess?: (updated: CareerGrowthGoal) => void
}) {
  const updateGoalMutation = useUpdateGrowthGoal()

  const [targetRole, setTargetRole] = useState(goal.targetRole)
  const [objective, setObjective] = useState(goal.objective)
  const [status, setStatus] = useState<CareerGrowthStatus>(goal.status)
  const [targetDate, setTargetDate] = useState(goal.targetDate ?? '')
  const [weeklyLearningGoal, setWeeklyLearningGoal] = useState(goal.weeklyLearningGoal ?? '')
  const [appTargetPerWeek, setAppTargetPerWeek] = useState(
    String(goal.applicationTargetPerWeek)
  )
  const [targetSkillsInput, setTargetSkillsInput] = useState(goal.targetSkills.join(', '))
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const parsedAppTarget = Number(appTargetPerWeek)
    const input = {
      targetRole: targetRole.trim(),
      objective: objective.trim(),
      status,
      targetDate: targetDate.trim() || undefined,
      weeklyLearningGoal: weeklyLearningGoal.trim() || undefined,
      applicationTargetPerWeek: Number.isFinite(parsedAppTarget) ? parsedAppTarget : -1,
      targetSkills: targetSkillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      milestones: goal.milestones,
      progressNotes: goal.progressNotes,
    }

    const validationError = validateGrowthGoalInput(input)
    if (validationError) {
      setErrorMsg(validationError)
      return
    }

    setErrorMsg(null)

    try {
      const updated = await updateGoalMutation.mutateAsync({
        id: goal.id,
        input,
      })
      onClose()
      onSuccess?.(updated)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update growth goal.')
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
      {errorMsg && (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="edit-goal-role">Target Role *</Label>
        <Input
          id="edit-goal-role"
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          placeholder="e.g. Full-Stack Engineer"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="edit-goal-objective">Career Objective *</Label>
        <Textarea
          id="edit-goal-objective"
          rows={3}
          value={objective}
          onChange={(e) => setObjective(e.target.value)}
          placeholder="Describe your target outcome and timeline..."
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="edit-goal-status">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as CareerGrowthStatus)}>
            <SelectTrigger id="edit-goal-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Not Started">Not Started</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
              <SelectItem value="Paused">Paused</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-goal-date">Target Date</Label>
          <Input
            id="edit-goal-date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-goal-apps">Applications / Week</Label>
          <Input
            id="edit-goal-apps"
            type="number"
            min={0}
            max={100}
            value={appTargetPerWeek}
            onChange={(e) => setAppTargetPerWeek(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-goal-weekly">Weekly Learning Goal</Label>
          <Input
            id="edit-goal-weekly"
            value={weeklyLearningGoal}
            onChange={(e) => setWeeklyLearningGoal(e.target.value)}
            placeholder="e.g. 6 hrs/week system design"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="edit-goal-skills">Target Skills (comma-separated)</Label>
        <Input
          id="edit-goal-skills"
          value={targetSkillsInput}
          onChange={(e) => setTargetSkillsInput(e.target.value)}
          placeholder="TypeScript, PostgreSQL, Docker"
        />
      </div>

      <DialogFooter className="pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={updateGoalMutation.isPending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={updateGoalMutation.isPending}>
          {updateGoalMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Save Goal
        </Button>
      </DialogFooter>
    </form>
  )
}

export function GrowthGoalEditDialog({
  open,
  onOpenChange,
  goal,
  onSuccess,
}: GrowthGoalEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Growth Goal</DialogTitle>
          <DialogDescription>
            Update your target role, objective, target date, and status.
          </DialogDescription>
        </DialogHeader>
        {open && goal && (
          <GrowthGoalEditFormInner
            key={`${goal.id}:${goal.updatedAt}`}
            goal={goal}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
