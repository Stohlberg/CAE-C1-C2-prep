// Placement test content. All items are original, written in the official task formats.
// `b` is the item's difficulty on the Cambridge English Scale (≈170 = B2/C1 border,
// ≈190 = solid C1, ≈205+ = C2). Difficulties are initial estimates and will be
// recalibrated from real responses once there is data.

export type UseType = 'mc' | 'open' | 'wf' | 'kwt';

export interface UseItem {
  id: string;
  type: UseType;
  b: number;
  /** Sentence with ___ marking the gap. For KWT this is the second sentence. */
  text: string;
  /** KWT: the original sentence. */
  lead?: string;
  /** KWT: key word. WF: the stem word. */
  key?: string;
  options?: string[];
  accepted: string[];
  explain: string;
}

export const USE_TYPE_LABEL: Record<UseType, string> = {
  mc: 'Part 1 · Multiple-choice cloze',
  open: 'Part 2 · Open cloze',
  wf: 'Part 3 · Word formation',
  kwt: 'Part 4 · Key word transformation',
};

export const USE_TYPE_HELP: Record<UseType, string> = {
  mc: 'Choose the word that best fits the gap.',
  open: 'Write one word only in the gap.',
  wf: 'Use the word in capitals to form a word that fits the gap.',
  kwt: 'Complete the second sentence so it means the same as the first. Use three to six words, including the word given. Do not change the word given.',
};

export const USE_ITEMS: UseItem[] = [
  // Part 1: multiple-choice cloze
  { id: 'mc1', type: 'mc', b: 168, text: 'It never ___ my mind that the shop might be closed on a Monday.', options: ['crossed', 'passed', 'struck', 'came'], accepted: ['crossed'], explain: '"Cross your mind" is a fixed phrase. "Struck" works only as "it never struck me".' },
  { id: 'mc2', type: 'mc', b: 172, text: 'The report ___ light on the causes of the decline in bird numbers.', options: ['sheds', 'gives', 'makes', 'draws'], accepted: ['sheds'], explain: '"Shed light on" means to help explain something.' },
  { id: 'mc3', type: 'mc', b: 174, text: 'The proposal met with ___ opposition from local residents.', options: ['fierce', 'steep', 'thick', 'tall'], accepted: ['fierce'], explain: '"Fierce opposition" is a strong collocation. "Steep" goes with prices or slopes.' },
  { id: 'mc4', type: 'mc', b: 180, text: 'Prices have risen right ___ the board, from food to fuel.', options: ['across', 'over', 'throughout', 'along'], accepted: ['across'], explain: '"Across the board" means affecting everything or everyone.' },
  { id: 'mc5', type: 'mc', b: 190, text: 'The plan was rejected ___ of hand, without any real discussion.', options: ['out', 'off', 'on', 'at'], accepted: ['out'], explain: '"Out of hand" here means immediately, without considering it.' },
  { id: 'mc6', type: 'mc', b: 193, text: 'She seemed completely ___ to the fact that her colleagues were annoyed.', options: ['oblivious', 'unaware', 'ignorant', 'unconscious'], accepted: ['oblivious'], explain: 'Only "oblivious" takes "to". The others take "of".' },
  { id: 'mc7', type: 'mc', b: 196, text: 'His explanation simply doesn’t hold ___ when you look at the figures.', options: ['water', 'ground', 'fire', 'steady'], accepted: ['water'], explain: '"Hold water" means to be logical or convincing.' },
  { id: 'mc8', type: 'mc', b: 199, text: 'Her resignation came hard on the ___ of a damaging scandal.', options: ['heels', 'toes', 'tail', 'back'], accepted: ['heels'], explain: '"Hard on the heels of" means very soon after.' },
  { id: 'mc9', type: 'mc', b: 202, text: 'As a major shareholder, he has a ___ interest in the outcome of the vote.', options: ['vested', 'invested', 'vast', 'vital'], accepted: ['vested'], explain: 'A "vested interest" is a personal stake, usually financial.' },
  { id: 'mc10', type: 'mc', b: 208, text: 'Few people were ___ to the decision, which was taken behind closed doors.', options: ['privy', 'conscious', 'aware', 'knowing'], accepted: ['privy'], explain: '"Privy to" means allowed to know about something secret. The others don’t take "to".' },
  { id: 'mc11', type: 'mc', b: 211, text: 'The government has come in for ___ criticism over its handling of the crisis.', options: ['scathing', 'scalding', 'scorching', 'scolding'], accepted: ['scathing'], explain: '"Scathing criticism" is severe and scornful. The distractors look alike but don’t collocate.' },

  // Part 2: open cloze
  { id: 'op1', type: 'open', b: 170, text: '___ having lived in Paris for years, she still struggles with French bureaucracy.', accepted: ['despite'], explain: '"Despite" + -ing. ("In spite of" would need three words.)' },
  { id: 'op2', type: 'open', b: 176, text: 'The company will go bankrupt ___ it receives emergency funding.', accepted: ['unless'], explain: '"Unless" = if … not.' },
  { id: 'op3', type: 'open', b: 184, text: 'Not ___ did he forget her birthday, but he also failed to apologise.', accepted: ['only'], explain: 'Inversion after "Not only … but also".' },
  { id: 'op4', type: 'open', b: 188, text: 'I’d rather you ___ tell anyone about this just yet.', accepted: ["didn't"], explain: '"Would rather" + past tense when talking about someone else’s action now.' },
  { id: 'op5', type: 'open', b: 192, text: '___ it not been for your help, we would never have finished on time.', accepted: ['had'], explain: 'Inverted third conditional: "Had it not been for…" = If it hadn’t been for…' },
  { id: 'op6', type: 'open', b: 195, text: 'The two countries have been at ___ over fishing rights for decades.', accepted: ['odds', 'loggerheads', 'war'], explain: '"At odds (over)" = in disagreement.' },
  { id: 'op7', type: 'open', b: 200, text: 'Much ___ I admire her work, I can’t support this particular project.', accepted: ['as'], explain: '"Much as" = although (very much).' },
  { id: 'op8', type: 'open', b: 205, text: 'So ___ was the demand for tickets that the website crashed within minutes.', accepted: ['great', 'high', 'huge', 'intense'], explain: 'Inversion with "So + adjective + was …that".' },
  { id: 'op9', type: 'open', b: 212, text: 'The results were nothing ___ of remarkable.', accepted: ['short'], explain: '"Nothing short of" = absolutely, completely.' },

  // Part 3: word formation
  { id: 'wf1', type: 'wf', b: 168, key: 'IMPROVE', text: 'There has been a noticeable ___ in the quality of service.', accepted: ['improvement'], explain: 'Noun needed after "a noticeable": improvement.' },
  { id: 'wf2', type: 'wf', b: 176, key: 'RESPONSIBLE', text: 'The minister’s comments were widely seen as ___ .', accepted: ['irresponsible'], explain: 'The context is negative, so add the prefix ir-.' },
  { id: 'wf3', type: 'wf', b: 182, key: 'IMPLY', text: 'The new law has far-reaching ___ for small businesses.', accepted: ['implications'], explain: 'Plural noun: implications.' },
  { id: 'wf4', type: 'wf', b: 188, key: 'WILLING', text: 'Her ___ to compromise eventually caused the talks to collapse.', accepted: ['unwillingness'], explain: 'Negative prefix and noun suffix: un- + willing + -ness.' },
  { id: 'wf5', type: 'wf', b: 192, key: 'EFFECT', text: 'The policy has been widely criticised for its ___ in reducing traffic.', accepted: ['ineffectiveness'], explain: '"Effectivity" isn’t standard English. The noun is ineffectiveness.' },
  { id: 'wf6', type: 'wf', b: 196, key: 'ACCURATE', text: 'His account of events was riddled with ___ .', accepted: ['inaccuracies'], explain: 'Plural noun after "riddled with": inaccuracies.' },
  { id: 'wf7', type: 'wf', b: 204, key: 'ADMIT', text: 'The judge questioned the ___ of the recordings as evidence.', accepted: ['admissibility'], explain: 'admit → admissible → admissibility.' },
  { id: 'wf8', type: 'wf', b: 209, key: 'COMMIT', text: 'The spokesperson gave a characteristically ___ answer.', accepted: ['noncommittal', 'non-committal'], explain: '"Noncommittal" = not expressing a clear opinion.' },
  { id: 'wf9', type: 'wf', b: 213, key: 'RELY', text: 'The town’s economy suffered from an ___ on a single industry.', accepted: ['overreliance', 'over-reliance'], explain: 'Prefix over- + reliance. "An" signals a vowel sound.' },

  // Part 4: key word transformation
  { id: 'kw1', type: 'kwt', b: 166, lead: 'It isn’t necessary for you to bring anything.', key: 'NEED', text: 'You ___ anything.', accepted: ["don't need to bring", 'do not need to bring', "needn't bring", 'need not bring'], explain: '"Needn’t" + infinitive, or "don’t need to" + infinitive.' },
  { id: 'kw2', type: 'kwt', b: 172, lead: 'I regret not studying harder at university.', key: 'WISH', text: 'I ___ harder at university.', accepted: ['wish I had studied', "wish I'd studied", 'wish that I had studied', "wish that I'd studied"], explain: 'Regret about the past: wish + past perfect.' },
  { id: 'kw3', type: 'kwt', b: 182, lead: 'People say the painting is worth millions.', key: 'SAID', text: 'The painting ___ worth millions.', accepted: ['is said to be'], explain: 'Reporting passive: subject + is said + to-infinitive.' },
  { id: 'kw4', type: 'kwt', b: 186, lead: 'It’s unlikely that the committee will approve the proposal.', key: 'CHANCE', text: 'There is ___ approving the proposal.', accepted: ['little chance of the committee', 'not much chance of the committee', 'only a slight chance of the committee', 'a slim chance of the committee'], explain: '"Little chance of" + object + -ing keeps the meaning of "unlikely".' },
  { id: 'kw5', type: 'kwt', b: 192, lead: 'As soon as she arrived, the meeting started.', key: 'SOONER', text: 'No ___ the meeting started.', accepted: ['sooner had she arrived than'], explain: 'Inversion: No sooner had … than …' },
  { id: 'kw6', type: 'kwt', b: 196, lead: 'I didn’t realise how serious the situation was until later.', key: 'DID', text: 'Only later ___ how serious the situation was.', accepted: ['did I realise', 'did I realize', 'did I come to realise', 'did I come to realize'], explain: 'Inversion after "Only later": did + subject + verb.' },
  { id: 'kw7', type: 'kwt', b: 199, lead: 'It was wrong of you to criticise him in public.', key: 'OUGHT', text: 'You ___ him in public.', accepted: ['ought not to have criticised', "oughtn't to have criticised", 'ought not to have criticized', "oughtn't to have criticized"], explain: 'Criticism of a past action: ought not to have + past participle.' },
  { id: 'kw8', type: 'kwt', b: 204, lead: 'She was not at all surprised by the news.', key: 'LEAST', text: 'She ___ by the news.', accepted: ['was not in the least surprised', "wasn't in the least surprised", 'was not the least bit surprised', "wasn't the least bit surprised"], explain: '"Not in the least" = not at all.' },
  { id: 'kw9', type: 'kwt', b: 210, lead: 'His success is entirely due to his own hard work.', key: 'OWES', text: 'He ___ his own hard work.', accepted: ['owes his success entirely to', 'owes all his success to', 'owes his success solely to', 'owes his success wholly to', 'entirely owes his success to'], explain: '"Owe something to someone/something" = it is due to them.' },
];

// ---------------------------------------------------------------- Reading

export interface McQuestion {
  id: string;
  b: number;
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export const READING = {
  title: 'In praise of doing nothing',
  instructions: 'Read the article. For each question, choose the answer that fits best according to the text. (Part 5 style)',
  minutes: 15,
  paragraphs: [
    'There was a time, not so very long ago, when waiting was simply part of life. You waited for the bus, for the kettle, for the dentist to call your name, and in those empty minutes your mind was left to its own devices. Today those minutes have all but vanished. The moment a queue forms, out come the phones, and the gap is filled before it has had a chance to open.',
    'Few of us would mourn the loss. Boredom, after all, has a poor reputation; it is the affliction of the idle, the complaint of the child on a long car journey. Yet a growing body of research suggests that we may have been too quick to dismiss it. In one frequently cited study, participants who had first spent fifteen minutes copying numbers from a telephone directory went on to produce more inventive uses for a pair of plastic cups than those who had gone straight to the task. The tedium, it seems, had sent their minds wandering, and wandering minds stumble on things that focused ones overlook.',
    'Not everyone is persuaded. Critics point out that the effect, while real, is modest, and that the experiments rely on contrived tasks that bear little resemblance to genuine creative work. A novelist staring at a blank page is not in the same position as a student asked to think of things to do with a cup. There is also the awkward fact that boredom is closely associated with less admirable behaviour: bored people eat more, take more risks and, in at least one notorious experiment, chose to give themselves mild electric shocks rather than sit alone with their thoughts.',
    'Perhaps, then, the question is not whether boredom is good or bad, but what we do with it. Boredom is a signal, an uncomfortable nudge that tells us our current situation is not meeting our needs. Answered with a smartphone, it is silenced before it can tell us anything useful. Tolerated for a little longer, it may push us towards something more rewarding than the next notification: a half-formed idea, a conversation, or simply the realisation that we would rather be doing something else entirely.',
  ],
  questions: [
    { id: 'r1', b: 176, q: 'In the first paragraph, the writer suggests that empty moments today', options: ['are filled almost as soon as they occur.', 'have become more frustrating than in the past.', 'are spent largely in conversation with others.', 'are something most people actively look forward to.'], answer: 0, explain: '"The gap is filled before it has had a chance to open."' },
    { id: 'r2', b: 186, q: 'What does the study described in the second paragraph appear to show?', options: ['Repetitive tasks improve people’s ability to concentrate.', 'A dull activity can lead to more original thinking afterwards.', 'People prefer practical problems to abstract ones.', 'Creative people are less easily bored than others.'], answer: 1, explain: 'After the tedious copying, participants produced "more inventive uses" for the cups.' },
    { id: 'r3', b: 194, q: 'The writer mentions "a novelist staring at a blank page" in order to', options: ['illustrate how boredom helps professional writers.', 'question whether laboratory findings apply to real creativity.', 'show that creative work is more boring than people assume.', 'contrast the attitudes of writers and students.'], answer: 1, explain: 'Critics say the experiments "bear little resemblance to genuine creative work"; the novelist is the example of genuine work.' },
    { id: 'r4', b: 200, q: 'Why does the writer refer to the experiment involving electric shocks?', options: ['To show that boredom can be linked to unwise choices.', 'To suggest that research on boredom is often unethical.', 'To prove that people dislike being alone.', 'To explain why boredom makes people more creative.'], answer: 0, explain: 'It is offered as evidence of boredom’s link with "less admirable behaviour".' },
    { id: 'r5', b: 207, q: 'What is the writer’s main point in the final paragraph?', options: ['Boredom should be avoided because it is unpleasant.', 'Smartphones are the main cause of modern boredom.', 'The value of boredom depends on how we respond to it.', 'Most people already know what they would rather be doing.'], answer: 2, explain: '"The question is not whether boredom is good or bad, but what we do with it."' },
  ] as McQuestion[],
};

// ---------------------------------------------------------------- Listening

export interface ScriptLine {
  speaker: 'A' | 'B';
  text: string;
}

export interface GapQuestion {
  id: string;
  b: number;
  before: string;
  after: string;
  accepted: string[];
}

export const LISTENING = {
  minutes: 10,
  extract1: {
    title: 'Extract 1',
    intro: 'You will hear two friends, Maya and Tom, talking about a community garden project. Each recording is played twice.',
    voices: { A: 'female', B: 'male' } as const,
    script: [
      { speaker: 'A', text: 'So how’s the garden project going? Last time we spoke you were thinking of pulling out.' },
      { speaker: 'B', text: 'I was, honestly. The first few months were chaos. Everyone had their own idea of what it should be, and the meetings went on for hours without anything getting decided.' },
      { speaker: 'A', text: 'That sounds exhausting. What changed?' },
      { speaker: 'B', text: 'We stopped trying to agree on everything. Now each family looks after its own small plot, and we only meet to deal with shared things, like the water supply. It’s far less ambitious than the original plan, but it actually works.' },
      { speaker: 'A', text: 'Do you miss the bigger vision, though? You were so excited about the idea of one big shared space.' },
      { speaker: 'B', text: 'A bit. But I’ve realised that people commit to something when they can see their own results. The shared space can come later, once people trust each other. Trying to start with it was putting the cart before the horse.' },
    ] as ScriptLine[],
    questions: [
      { id: 'l1', b: 182, q: 'What was Tom’s main problem with the project at first?', options: ['Too few people were willing to help.', 'Group discussions rarely led to decisions.', 'The garden was too expensive to run.', 'He disagreed with the project’s aims.'], answer: 1, explain: '"The meetings went on for hours without anything getting decided."' },
      { id: 'l2', b: 196, q: 'How does Tom now feel about the original plan for a shared space?', options: ['He thinks it was unrealistic and should be abandoned.', 'He regrets that others rejected it.', 'He believes it could succeed at a later stage.', 'He is relieved that he no longer has to organise it.'], answer: 2, explain: '"The shared space can come later, once people trust each other."' },
    ] as McQuestion[],
  },
  extract2: {
    title: 'Extract 2',
    intro: 'You will hear a marine biologist called Helen Ward talking about her research on octopuses. Complete the sentences with a word or short phrase. (Part 2 style)',
    voices: { A: 'female' } as const,
    script: [
      { speaker: 'A', text: 'When people ask what got me interested in octopuses, I usually tell them about my first research post, which was actually studying crabs. The octopuses in the same tanks kept stealing my crabs, and I became far more interested in the thieves than in their victims.' },
      { speaker: 'A', text: 'What fascinates me most is how they solve problems. In one study, we gave octopuses a jar with a screw-top lid and a crab inside. Within a few attempts, most of them had worked out how to open it, and some could do it in under a minute.' },
      { speaker: 'A', text: 'People often assume octopuses are solitary and anti-social, and in general that’s true. But at one site off the coast of Australia, divers found dozens of them living close together, which scientists have nicknamed Octlantis. They interact, they argue, and they even appear to evict one another from their dens.' },
      { speaker: 'A', text: 'The hardest part of the work, believe it or not, is keeping them in captivity. They are brilliant escape artists. We lost one particularly determined individual through a drain no wider than a coin, which is why every tank in our lab now has a weighted lid.' },
    ] as ScriptLine[],
    gaps: [
      { id: 'l3', b: 178, before: 'Helen’s first research post involved studying', after: '.', accepted: ['crabs', 'crab'] },
      { id: 'l4', b: 186, before: 'In one experiment, octopuses had to open a jar with a', after: 'lid.', accepted: ['screw-top', 'screw top', 'screwtop'] },
      { id: 'l5', b: 194, before: 'At the Australian site, octopuses have been seen to', after: 'each other from their dens.', accepted: ['evict'] },
      { id: 'l6', b: 202, before: 'Every tank in Helen’s lab now has a', after: '.', accepted: ['weighted lid', 'weighted lids'] },
    ] as GapQuestion[],
  },
};

// ---------------------------------------------------------------- Writing

export const WRITING = {
  minutes: 30,
  words: [180, 260] as [number, number],
  task: `Your class has attended a panel discussion on how cities can reduce traffic congestion. You have made the notes below.

Ways cities could reduce congestion:
• charging drivers to enter the city centre
• improving public transport
• encouraging remote working

Some opinions expressed in the discussion:
"Charges just punish people who have no other option."
"If buses were reliable, people would use them."
"Working from home only suits some jobs."

Write an essay for your tutor discussing TWO of the ways in your notes. Explain which way would be more effective, giving reasons to support your opinion. You may use the opinions expressed in the discussion, but use your own words as far as possible.`,
  taskType: 'C1 Writing Part 1 essay',
};

// ---------------------------------------------------------------- Speaking

export const SPEAKING = {
  longTurnSeconds: 60,
  followUpSeconds: 40,
  longTurn: {
    prompt: 'Here are three ways people learn a new skill: watching online videos, taking a class with a teacher, and learning from a family member.',
    task: 'Talk about TWO of them. Why might people choose to learn in these ways, and how effective might each one be?',
  },
  followUp: 'Some people say we learn best when learning is difficult. What do you think?',
};
