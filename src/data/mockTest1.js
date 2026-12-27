export default {
  id: 1,
  title: 'Mock Test 1',
  difficulty: 40,
  level: 'Warm-up · Everyday workplace English',
  situational: [
    { question: 'A teammate accidentally sends you an unfinished project draft. What should you do?', options: ['Forward it to the client for early feedback.', 'Ask the teammate whether the draft is ready to share.', 'Post it in the company-wide chat.', 'Edit it without telling the author.'], correctIndex: 1, explanation: 'Confirm that the draft is approved before sharing or changing someone else’s work.' },
    { question: 'You notice a number in a client presentation may be incorrect. What is best?', options: ['Check the source and tell your manager promptly.', 'Leave it because the slides are nearly finished.', 'Guess a replacement number.', 'Remove the whole slide without discussion.'], correctIndex: 0, explanation: 'Verify figures against their source and raise the concern early.' },
    { question: 'A colleague makes a small mistake in a shared report. How can you help?', options: ['Point it out politely and offer to review it together.', 'Announce the mistake in the team meeting.', 'Ignore it even if it affects the client.', 'Make fun of the colleague.'], correctIndex: 0, explanation: 'Private, respectful coaching helps correct the issue without embarrassing a teammate.' },
    { question: 'A client asks you to add a new feature outside the agreed plan. What should you do?', options: ['Promise delivery today.', 'Clarify the request and discuss its impact with your manager.', 'Ignore the client message.', 'Ask another team to do it secretly.'], correctIndex: 1, explanation: 'Clarify the request and review scope, schedule, and approval before committing.' },
    { question: 'You are unsure how to complete a new task. What is a good first step?', options: ['Ask a teammate or lead for guidance.', 'Wait until the deadline passes.', 'Submit unfinished work as complete.', 'Copy an unrelated solution from the internet.'], correctIndex: 0, explanation: 'Asking for guidance early prevents avoidable errors and delays.' },
    { question: 'A meeting invitation conflicts with a task deadline. What should you do?', options: ['Skip the meeting without notice.', 'Tell the organizer and ask which priority comes first.', 'Stop working on both tasks.', 'Accept the meeting and miss the deadline silently.'], correctIndex: 1, explanation: 'Communicate the conflict early so the team can agree on priorities.' },
  ],
  readingComprehension: {
    passage: 'Northstar Services began a small pilot to improve how its support desk handles customer questions. The team reviewed common requests and grouped them by topic. After two weeks, a shared guide helped new employees find answers more quickly. Managers asked staff to report any unclear instructions. The pilot reduced repeated questions and gave the team more time to solve unusual problems.',
    questions: [
      { question: 'What is the passage mainly about?', options: ['A pilot that improved support work with a shared guide.', 'A plan to replace all support employees.', 'A new customer billing system.', 'A decision to stop answering unusual questions.'], correctIndex: 0, explanation: 'The passage describes a pilot using a shared guide to help the support desk work more efficiently.' },
      { question: 'What did the team do before creating the guide?', options: ['Grouped common customer requests by topic.', 'Asked customers to write instructions.', 'Hired a new manager.', 'Removed the support desk.'], correctIndex: 0, explanation: 'The team reviewed common requests and grouped them by topic.' },
      { question: 'Why were employees asked to report unclear instructions?', options: ['So the guide could be improved.', 'So the pilot could end immediately.', 'So unusual problems could be ignored.', 'So customers could manage the desk.'], correctIndex: 0, explanation: 'Staff feedback helps identify unclear parts of the shared guide.' },
      { question: 'What can be inferred about the shared guide?', options: ['It helped staff handle familiar questions and focus on less common problems.', 'It removed the need for any customer support.', 'It was written only for managers.', 'It increased repeated questions.'], correctIndex: 0, explanation: 'The guide reduced repeated questions, leaving more time for unusual problems.' },
    ],
  },
  listeningComprehension: {
    transcript: 'On Tuesday, the service desk received several questions about account access. Lina checked the support guide and found that one step was unclear. She asked her team lead to confirm the correct process. The guide was updated before the afternoon shift began. The next day, fewer customers needed help with the same issue.',
    questions: [
      { question: 'What issue led Lina to check the guide?', options: ['Questions about account access.', 'A missing meeting room.', 'A late delivery vehicle.', 'A damaged office printer.'], correctIndex: 0, explanation: 'The support desk received several questions about account access.' },
      { question: 'What did Lina discover?', options: ['One instruction in the guide was unclear.', 'The entire guide had been deleted.', 'The team lead was on leave.', 'The afternoon shift had ended.'], correctIndex: 0, explanation: 'Lina found that one step in the guide was unclear.' },
      { question: 'When was the guide updated?', options: ['Before the afternoon shift began.', 'The following week.', 'Before Tuesday started.', 'After the next monthly review.'], correctIndex: 0, explanation: 'The guide was updated before the afternoon shift began.' },
      { question: 'What happened the next day?', options: ['Fewer customers needed help with that issue.', 'The team stopped using the guide.', 'More steps became unclear.', 'Lina changed departments.'], correctIndex: 0, explanation: 'The final sentence says fewer customers needed help with the same issue.' },
    ],
  },
  spokenPrompts: [
    { prompt: 'Inform your teammate about yesterday’s meeting report and explain where they can find it.', preparationSeconds: 25, speakingSeconds: 75 },
    { prompt: 'Explain a technical issue that delayed a client demonstration and describe how your team will resolve it.', preparationSeconds: 85, speakingSeconds: 210 },
  ],
  grammar: [
    { type: 'Sentence correction', question: 'Choose the correct sentence.', options: ['The manager have a meeting at noon.', 'The manager has a meeting at noon.', 'The manager having a meeting at noon.', 'The manager are having a meeting at noon.'], correctIndex: 1, explanation: 'A singular subject takes the verb “has.”' },
    { type: 'Prepositions', question: 'Which sentence correctly describes yesterday’s schedule discussion?', options: ['We discussed about the schedule yesterday.', 'We discussed the schedule yesterday.', 'We discussed on the schedule yesterday.', 'We discussed for the schedule yesterday.'], correctIndex: 1, explanation: '“Discuss” takes a direct object; do not add “about.”' },
    { type: 'Tenses', question: 'The analyst ___ the report every Friday.', options: ['send', 'sends', 'sending', 'have sent'], correctIndex: 1, explanation: 'A singular subject in the simple present takes “sends.”' },
    { type: 'Error spotting', question: 'Which part contains an error? “Our team / meet / the client / every Monday.”', options: ['Our team', 'meet', 'the client', 'every Monday'], correctIndex: 1, explanation: 'The singular collective subject “team” takes “meets” in this sentence.' },
    { type: 'Sentence correction', question: 'Which sentence correctly describes Asha’s tracker responsibility?', options: ['She is responsible to update the tracker.', 'She is responsible for updating the tracker.', 'She is responsible update the tracker.', 'She responsible for updates the tracker.'], correctIndex: 1, explanation: 'The standard construction is “responsible for” followed by a gerund.' },
    { type: 'Tenses', question: 'Yesterday, the support team ___ the access issue.', options: ['resolve', 'resolves', 'resolved', 'has resolve'], correctIndex: 2, explanation: '“Yesterday” requires the simple past tense “resolved.”' },
    { type: 'Error spotting', question: 'Which part contains an error? “The client / have approved / our revised / project plan.”', options: ['The client', 'have approved', 'our revised', 'project plan'], correctIndex: 1, explanation: 'The singular subject “client” requires “has approved.”' },
    { type: 'Word choice', question: 'Please ___ the updated file before the meeting.', options: ['review', 'reviews', 'reviewing', 'reviewed'], correctIndex: 0, explanation: 'Use the base verb after the polite imperative “please.”' },
    { type: 'Prepositions', question: 'The team arrived ___ the office before nine.', options: ['at', 'on', 'for', 'by to'], correctIndex: 0, explanation: '“At” is used with a specific location such as an office.' },
    { type: 'Relative clauses', question: 'Choose the correct word: “Please use the support guide, ___ lists the current steps for new employees.”', options: ['who', 'which', 'where', 'whose'], correctIndex: 1, explanation: 'The comma marks extra information, so use “which” to refer to the guide.' },
  ],
}
