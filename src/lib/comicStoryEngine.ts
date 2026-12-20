import type { StudioProjectInput, StudioSession } from './comicStudioRepository';
import { restoreStudioSession } from './comicStudioRepository';

export interface GeneratedStory {
  seriesBible: string;
  logline: string;
  themes: string[];
  mainCharacters: Array<{
    name: string;
    role: string;
    motivation: string;
    conflict: string;
    visualIdentity: string;
  }>;
  issueOutline: Array<{
    issueNumber: number;
    title: string;
    summary: string;
    cliffhanger: string;
  }>;
}

interface StoryResponse {
  story: GeneratedStory;
  model: string;
  status: 'draft_for_creator_review';
}

export async function generateStoryOutline(
  session: StudioSession,
  input: StudioProjectInput,
): Promise<StoryResponse> {
  const currentSession = await restoreStudioSession();
  if (!currentSession || currentSession.user.id !== session.user.id) {
    throw new Error('Your creator session has expired. Please sign in again.');
  }

  const response = await fetch('/api/ai/story-outline', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${currentSession.access_token}`,
    },
    body: JSON.stringify({
      title: input.title,
      contentCategory: input.content_category,
      genre: input.genre,
      premise: input.premise,
      leadCharacter: input.lead_character,
      issueCount: Math.min(12, input.planned_issue_count),
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(typeof payload?.error === 'string' ? payload.error : 'Could not generate the story outline.');
  }
  if (!payload?.story || !Array.isArray(payload.story.issueOutline)) {
    throw new Error('The story engine returned an incomplete response.');
  }
  return payload as StoryResponse;
}
