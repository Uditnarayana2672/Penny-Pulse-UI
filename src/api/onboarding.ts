import { api } from '@/lib/apiClient'
import type {
  CategoryTemplatesOut,
  MeOut,
  OnboardingCompleteIn,
  OnboardingCompleteOut,
  PreviewBudgetIn,
  PreviewBudgetOut,
} from '@/types/api'

/** Identity and onboarding state. Answers exactly one question — has onboarding run —
 *  because the bootstrap is atomic and there is no partial state to describe. */
export function getMe(signal?: AbortSignal): Promise<MeOut> {
  return api.get<MeOut>('/me', signal)
}

/** The seed set, served from the database so it can be corrected without an app release. */
export function getCategoryTemplates(signal?: AbortSignal): Promise<CategoryTemplatesOut> {
  return api.get<CategoryTemplatesOut>('/onboarding/category-templates', signal)
}

/** A POST that writes nothing. Safe to call on every edit, which is what lets the budget
 *  screen show real numbers before anything is saved. */
export function previewBudget(body: PreviewBudgetIn): Promise<PreviewBudgetOut> {
  return api.post<PreviewBudgetOut>('/onboarding/preview-budget', body)
}

/** The only write in onboarding. One transaction: profile, categories, accounts, the first
 *  period and its limits, or none of it. Replaying it with the same ids returns 200 and the
 *  existing state rather than duplicating anything. */
export function completeOnboarding(
  body: OnboardingCompleteIn,
): Promise<OnboardingCompleteOut> {
  return api.post<OnboardingCompleteOut>('/onboarding/complete', body)
}
