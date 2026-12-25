export default {
  id: 2, title: 'Mock Test 2', difficulty: 60, level: 'Foundational · Workplace communication',
  situational: [
    { question: 'A colleague shares a draft containing unconfirmed customer figures shortly before a review. What should you do?', options: ['Flag the figures and verify them with the source before presenting.', 'Present them and explain that they may be incorrect.', 'Replace them with last month’s figures.', 'Remove the whole presentation without telling anyone.'], correctIndex: 0, explanation: 'Unverified information should be checked with its source before it is shared with a client.' },
    { question: 'A client requests an additional report that is not in the agreed scope. How should you respond?', options: ['Confirm the request and consult your lead about scope and timing.', 'Agree immediately and ask the team to work late.', 'Decline without asking about the need.', 'Add the report to the plan without recording it.'], correctIndex: 0, explanation: 'Acknowledge the request, then assess scope and delivery impact with the responsible lead.' },
    { question: 'You find a defect report without steps to reproduce the issue. What is the best response?', options: ['Ask the reporter for the affected version and reproduction steps.', 'Close it as invalid.', 'Assign it to a developer without context.', 'Tell the customer to submit it again next month.'], correctIndex: 0, explanation: 'Collecting version details and reproduction steps gives the team actionable context.' },
    { question: 'Two team leads assign urgent work with the same deadline. What should you do first?', options: ['Share both requests and ask them to align on priority.', 'Choose the task you prefer and ignore the other.', 'Promise both will be finished today.', 'Ask a colleague to decide without informing either lead.'], correctIndex: 0, explanation: 'Make the conflict visible so the leads can agree on the priority and revised expectations.' },
    { question: 'You will be on approved leave while a release task is in progress. What supports a smooth handoff?', options: ['Document status, owner, and next steps for the covering teammate.', 'Leave your password with the whole team.', 'Wait for someone to notice you are away.', 'Remove your name from the project board.'], correctIndex: 0, explanation: 'A concise handoff with ownership and next actions enables continuity without sharing credentials.' },
    { question: 'A teammate corrects an error you made in a shared tracker. How should you respond?', options: ['Thank them, verify the correction, and update your process.', 'Undo the change without checking.', 'Blame the teammate in the team channel.', 'Ignore the correction and keep the old value.'], correctIndex: 0, explanation: 'Acknowledge the correction and verify it professionally to prevent recurrence.' },
  ],
  readAloud: [
    'The project coordinator records each decision before distributing the meeting summary to stakeholders after each discussion.',
    'Please validate the latest customer requirements before updating the shared delivery schedule and confirm ownership.',
    'Our development team reviews reported defects and assigns clear ownership to every action during weekly reviews.',
    'A consistent handoff helps colleagues continue essential work during planned employee leave across the project lifecycle.',
  ],
  listenRepeat: [
    'The project team reviewed the schedule before the afternoon meeting.',
    'Please attach the latest notes to the customer update.',
    'Jordan will confirm the training room with the office team.',
    'We moved the review to Thursday after checking everyone’s calendar.',
  ],
  topics: [
    'Explain how you would organize several tasks that share the same deadline.',
    'When should a project team choose a short call instead of written updates?',
  ],
  grammar: [
    { type: 'Subject–verb agreement', question: 'The delivery manager ___ the weekly status report each Tuesday.', options: ['prepare', 'prepares', 'preparing', 'have prepared'], correctIndex: 1, explanation: 'The singular subject “manager” takes “prepares.”' },
    { type: 'Prepositions', question: 'Which sentence correctly describes the client conversation about the release plan?', options: ['We discussed about the release plan with the client.', 'We discussed the release plan with the client.', 'We discussed on the release plan with the client.', 'We discussed for the release plan with the client.'], correctIndex: 1, explanation: '“Discuss” is transitive and takes its object directly.' },
    { type: 'Tenses', question: 'The engineers ___ the access problem before the client called.', options: ['resolve', 'have resolve', 'had resolved', 'will resolved'], correctIndex: 2, explanation: 'Past perfect shows this completed action happened before another past event.' },
    { type: 'Error spotting', question: 'Which part contains an error? “Each analyst / submit / a weekly / progress update.”', options: ['Each analyst', 'submit', 'a weekly', 'progress update'], correctIndex: 1, explanation: '“Each analyst” is singular, so the verb should be “submits.”' },
    { type: 'Reported speech', question: 'The lead said, “I will review the estimate.” Choose the correct report.', options: ['The lead said that she would review the estimate.', 'The lead said that she will reviewed the estimate.', 'The lead said she review the estimate.', 'The lead said that she has review the estimate.'], correctIndex: 0, explanation: 'In reported speech, “will” commonly shifts to “would” after a past reporting verb.' },
    { type: 'Parallelism', question: 'Choose the sentence with parallel actions.', options: ['The role involves testing builds, documenting defects, and supporting releases.', 'The role involves testing builds, to document defects, and release support.', 'The role involves test builds, documenting defects, and to support releases.', 'The role involves testing builds, defect documents, and supporting releases.'], correctIndex: 0, explanation: 'All three activities use matching gerund forms.' },
    { type: 'Error spotting', question: 'Which part contains an error? “The client / have requested / a revised / delivery estimate.”', options: ['The client', 'have requested', 'a revised', 'delivery estimate'], correctIndex: 1, explanation: 'The singular subject “client” requires “has requested.”' },
    { type: 'Word choice', question: 'A clear handoff can ___ delays during a team member’s leave.', options: ['prevent', 'prevents', 'preventing', 'prevented'], correctIndex: 0, explanation: 'The modal “can” is followed by the base form “prevent.”' },
    { type: 'Prepositions', question: 'The analyst is responsible ___ checking the source data.', options: ['to', 'for', 'at', 'with'], correctIndex: 1, explanation: 'The standard expression is “responsible for.”' },
    { type: 'Sentence correction', question: 'Which option correctly states the review deadline for this team?', options: ['By Friday, the team will complete the review.', 'By Friday, the team will completed the review.', 'By Friday, the team completes will the review.', 'By Friday, the team will completing the review.'], correctIndex: 0, explanation: 'The future simple uses “will” followed by the base verb.' },
  ],
}
