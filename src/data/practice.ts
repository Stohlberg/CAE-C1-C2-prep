// Practice content in the official task formats. All texts and items are original.
// Gaps in passages are written as [1], [2] … in the text.

export type Level = 'C1' | 'C2';
export type UseKind = 'mc' | 'open' | 'wf' | 'kwt';
export type ReadKind = 'r5' | 'r8';
export type SetKind = UseKind | ReadKind;

export interface Gap {
  n: number;
  accepted: string[];
  /** Part 1: four options; `accepted[0]` is the correct one. */
  options?: string[];
  /** Part 3: the stem word in capitals. */
  stem?: string;
  explain: string;
  /** Part 1: why each wrong option doesn't fit. */
  whyNot?: string;
}

export interface ClozeSet {
  id: string;
  kind: 'mc' | 'open' | 'wf';
  level: Level;
  title: string;
  text: string;
  gaps: Gap[];
  source: 'seed' | 'ai';
}

export interface KwtItem {
  lead: string;
  key: string;
  /** Second sentence with ___ for the gap. */
  second: string;
  accepted: string[];
  explain: string;
}

export interface KwtSet {
  id: string;
  kind: 'kwt';
  level: Level;
  title: string;
  items: KwtItem[];
  source: 'seed' | 'ai';
}

export interface R5Question {
  q: string;
  options: string[];
  answer: number;
  /** Exact words from the text that prove the answer (highlighted after checking). */
  evidence?: string;
  explain: string;
}

export interface R5Set {
  id: string;
  kind: 'r5';
  level: Level;
  title: string;
  paragraphs: string[];
  questions: R5Question[];
  source: 'seed' | 'ai';
}

export interface R8Section {
  label: string; // A, B, C, D
  heading: string;
  text: string;
}

export interface R8Question {
  q: string;
  answer: string; // section label
  evidence?: string;
  explain: string;
}

export interface R8Set {
  id: string;
  kind: 'r8';
  level: Level;
  title: string;
  intro: string;
  sections: R8Section[];
  questions: R8Question[];
  source: 'seed' | 'ai';
}

export type PracticeSet = ClozeSet | KwtSet | R5Set | R8Set;

export const KIND_INFO: Record<SetKind, { part: string; name: string; paper: 'use' | 'reading'; help: string; minutes: number }> = {
  mc: { part: 'Part 1', name: 'Multiple-choice cloze', paper: 'use', minutes: 8, help: 'Choose the option that best fits each gap. Look at the words on both sides: most answers depend on collocation, fixed phrases or the preposition that follows.' },
  open: { part: 'Part 2', name: 'Open cloze', paper: 'use', minutes: 8, help: 'Write one word in each gap. Answers are usually grammar words: prepositions, articles, linkers, pronouns, auxiliaries or parts of fixed phrases.' },
  wf: { part: 'Part 3', name: 'Word formation', paper: 'use', minutes: 8, help: 'Form a word from the stem in capitals that fits each gap. Decide the word class first, then check whether the meaning needs a negative prefix or a plural.' },
  kwt: { part: 'Part 4', name: 'Key word transformation', paper: 'use', minutes: 10, help: 'Complete the second sentence so it means the same as the first, using the word given unchanged. C1: 3–6 words. C2: 3–8 words. Contractions count as two words.' },
  r5: { part: 'Part 5', name: 'Multiple choice (long text)', paper: 'reading', minutes: 15, help: 'Read the whole text first, then the questions. The answer is in the text; the wrong options usually echo words from it but change the meaning.' },
  r8: { part: 'C1 Part 8 / C2 Part 7', name: 'Multiple matching', paper: 'reading', minutes: 15, help: 'Read the questions first, then scan the sections for each idea. The wording in the text will be paraphrased, not copied.' },
};

export const SEED_SETS: PracticeSet[] = [
  // ------------------------------------------------------------ Part 1
  {
    id: 'seed-mc-c1-1', kind: 'mc', level: 'C1', source: 'seed', title: 'The four-day week',
    text: 'When a handful of companies first suggested a four-day working week, many observers [1] it off as a passing fad. Yet the results of recent trials have [2] over even the sceptics. In one large study, most participating firms reported that productivity had held [3] or even improved, while staff took fewer sick days. Supporters argue that a shorter week forces teams to cut [4] on unnecessary meetings and focus on what really matters. Critics, [5], point out that the model is far harder to apply in sectors such as healthcare, where services must be available round the [6]. Compressing five days of work into four could also take its [7] on employees’ wellbeing. Whatever the outcome, the debate has [8] up a broader question: whether the traditional working week still makes sense.',
    gaps: [
      { n: 1, options: ['wrote', 'put', 'laid', 'set'], accepted: ['wrote'], explain: '“Write something off as …” means to decide it has no value.', whyNot: '“Put off” = postpone or discourage; “laid off” = dismissed from a job; “set off” = start a journey.' },
      { n: 2, options: ['won', 'turned', 'handed', 'passed'], accepted: ['won'], explain: '“Win someone over” means to persuade them to support you.', whyNot: 'The other verbs don’t form a phrasal verb with “over” that means persuade.' },
      { n: 3, options: ['steady', 'calm', 'idle', 'flat'], accepted: ['steady'], explain: '“Hold steady” means to stay at the same level.', whyNot: '“Calm” describes people or weather, “idle” means not working, and “held flat” isn’t a set phrase.' },
      { n: 4, options: ['back', 'away', 'off', 'out'], accepted: ['back'], explain: '“Cut back on” means to reduce.', whyNot: '“Cut away”, “cut off” and “cut out” don’t take “on”.' },
      { n: 5, options: ['however', 'although', 'despite', 'whereas'], accepted: ['however'], explain: 'Between commas in the middle of a clause you need an adverb: “however”.', whyNot: '“Although” and “whereas” are conjunctions that start a clause; “despite” needs a noun after it.' },
      { n: 6, options: ['clock', 'day', 'hour', 'time'], accepted: ['clock'], explain: '“Round the clock” means all day and all night.', whyNot: 'Only “clock” completes the fixed phrase.' },
      { n: 7, options: ['toll', 'price', 'cost', 'charge'], accepted: ['toll'], explain: '“Take its toll on” means to have a harmful effect over time.', whyNot: 'You “pay a price”, but you can’t “take its price/cost/charge on” something.' },
      { n: 8, options: ['thrown', 'taken', 'made', 'given'], accepted: ['thrown'], explain: '“Throw up a question” means to cause it to be noticed or discussed.', whyNot: '“Taken up” = started doing; “made up” = invented; “given up” = stopped.' },
    ],
  },
  {
    id: 'seed-mc-c2-1', kind: 'mc', level: 'C2', source: 'seed', title: 'Slow reading',
    text: 'In an age of endless scrolling, the practice of reading slowly has become something of a [1]. Advocates of “slow reading” argue that we have [2] sight of the pleasure of losing ourselves in a text, skimming headlines rather than [3] to grips with complex arguments. The movement is not, they insist, merely an [4] in nostalgia; rather, it rests on research suggesting that deep reading fosters empathy and critical thought. Sceptics [5] issue with this reasoning, noting that the studies in question are small and that correlation does not [6] causation. Still, the idea has [7] a chord with many who feel overwhelmed by information. For them, an unhurried hour with a novel is less an indulgence than an [8] of self-preservation.',
    gaps: [
      { n: 1, options: ['rarity', 'scarcity', 'shortage', 'deficiency'], accepted: ['rarity'], explain: '“Something of a rarity” = quite unusual. “Rarity” is countable here.', whyNot: '“Scarcity”, “shortage” and “deficiency” describe a lack of supply, not something unusual.' },
      { n: 2, options: ['lost', 'missed', 'dropped', 'let'], accepted: ['lost'], explain: '“Lose sight of” = forget about something important.', whyNot: 'None of the others forms an idiom with “sight of”.' },
      { n: 3, options: ['getting', 'holding', 'taking', 'putting'], accepted: ['getting'], explain: '“Get to grips with” = start to deal with or understand.', whyNot: '“Hold”, “take” and “put” don’t combine with “to grips with”.' },
      { n: 4, options: ['exercise', 'attempt', 'effort', 'activity'], accepted: ['exercise'], explain: '“An exercise in nostalgia” = an activity that is mainly about nostalgia.', whyNot: '“Attempt” and “effort” take “at” or “to”; “activity in” isn’t idiomatic here.' },
      { n: 5, options: ['take', 'make', 'raise', 'find'], accepted: ['take'], explain: '“Take issue with” = disagree with.', whyNot: 'You can “raise an issue”, but not “raise issue with”.' },
      { n: 6, options: ['imply', 'infer', 'deduce', 'conclude'], accepted: ['imply'], explain: '“Correlation does not imply causation” is the standard phrase: a fact implies; a person infers.', whyNot: '“Infer”, “deduce” and “conclude” are things people do, not things a fact does.' },
      { n: 7, options: ['struck', 'rung', 'beaten', 'played'], accepted: ['struck'], explain: '“Strike a chord with” = cause sympathy or agreement.', whyNot: 'Only “strike” forms this idiom.' },
      { n: 8, options: ['act', 'deed', 'feat', 'move'], accepted: ['act'], explain: '“An act of self-preservation” is the usual collocation.', whyNot: '“Deed” is formal or legal, “feat” is an impressive achievement, “move” is a step in a plan.' },
    ],
  },

  // ------------------------------------------------------------ Part 2
  {
    id: 'seed-open-c1-1', kind: 'open', level: 'C1', source: 'seed', title: 'Learning a language as an adult',
    text: 'There is a widespread belief [1] adults are simply too old to learn a new language well. Research, however, paints a more nuanced picture. [2] it is true that young children tend to acquire a native-like accent more easily, adults often make faster progress in the early stages, [3] to their ability to grasp grammatical rules. What [4] seems to matter is not age itself but the amount of meaningful exposure a learner receives. Adults who immerse themselves in the language, [5] by moving abroad or by changing their media habits, frequently reach a very high level. The biggest obstacle, it turns [6], may be psychological: many adults are so afraid of making mistakes [7] they avoid speaking altogether. [8] this fear has been overcome, the door to fluency is wide open.',
    gaps: [
      { n: 1, accepted: ['that'], explain: '“A belief that …” introduces the content of the belief.' },
      { n: 2, accepted: ['while', 'whilst', 'although', 'though'], explain: 'A contrast linker joins the two halves: “While it is true that …, adults …”.' },
      { n: 3, accepted: ['thanks', 'owing', 'due'], explain: '“Thanks to / owing to / due to” + noun gives the reason.' },
      { n: 4, accepted: ['really', 'actually'], explain: 'An adverb for emphasis: “What really seems to matter …”.' },
      { n: 5, accepted: ['whether', 'either'], explain: '“Whether by … or by …” / “either by … or by …” presents two alternatives.' },
      { n: 6, accepted: ['out'], explain: '“It turns out” = it is discovered that.' },
      { n: 7, accepted: ['that'], explain: '“So + adjective + that” expresses a result.' },
      { n: 8, accepted: ['once', 'if', 'when'], explain: '“Once this fear has been overcome” = as soon as.' },
    ],
  },
  {
    id: 'seed-open-c2-1', kind: 'open', level: 'C2', source: 'seed', title: 'Urban foxes',
    text: 'Few creatures divide opinion [1] sharply as the urban fox. To some city dwellers it is a welcome reminder of the wild; to [2], it is little more than a pest that raids bins and keeps people awake at night. [3] its reputation, the fox is remarkably shy and rarely poses any threat to humans. Ecologists point out that foxes have been living alongside us for [4] longer than most people realise, having first colonised British suburbs in the 1930s. [5] is less clear is how their numbers will change in future. Some studies suggest that populations have levelled [6] in recent years, while others report local increases. [7] the case, experts agree that feeding foxes deliberately does more harm than good, [8] it encourages them to lose their natural caution.',
    gaps: [
      { n: 1, accepted: ['as'], explain: 'Comparison after a negative: “few … as sharply as”.' },
      { n: 2, accepted: ['others'], explain: '“To some …; to others …” contrasts two groups.' },
      { n: 3, accepted: ['despite', 'notwithstanding'], explain: '“Despite its reputation” = although it has that reputation.' },
      { n: 4, accepted: ['far', 'much'], explain: '“Far / much” intensifies a comparative: “far longer”.' },
      { n: 5, accepted: ['what'], explain: 'A “what”-clause as subject: “What is less clear is …”.' },
      { n: 6, accepted: ['off', 'out'], explain: '“Level off / level out” = stop rising or falling.' },
      { n: 7, accepted: ['whatever'], explain: '“Whatever the case” = regardless of which is true.' },
      { n: 8, accepted: ['as', 'since', 'because'], explain: 'A reason linker: “as it encourages them …”.' },
    ],
  },

  // ------------------------------------------------------------ Part 3
  {
    id: 'seed-wf-c1-1', kind: 'wf', level: 'C1', source: 'seed', title: 'Volunteering abroad',
    text: 'Volunteering abroad has become [1] popular among school leavers, many of whom see it as a chance to make a [2] contribution before starting university. Yet the industry has attracted [3] criticism in recent years. Some placements, it is claimed, are of [4] value to local people, and the constant [5] of new volunteers can be [6] for children in orphanages. Organisations are now being urged to be more [7] for their work and to ensure that their projects are genuinely [8].',
    gaps: [
      { n: 1, stem: 'INCREASE', accepted: ['increasingly'], explain: 'An adverb modifies the adjective “popular”.' },
      { n: 2, stem: 'MEANING', accepted: ['meaningful'], explain: 'An adjective before “contribution”, with a positive meaning.' },
      { n: 3, stem: 'CONSIDER', accepted: ['considerable'], explain: '“Considerable criticism” = a lot of criticism.' },
      { n: 4, stem: 'QUESTION', accepted: ['questionable'], explain: '“Of questionable value” = possibly not valuable.' },
      { n: 5, stem: 'ARRIVE', accepted: ['arrival'], explain: 'A noun after “the constant”: “arrival”.' },
      { n: 6, stem: 'DISRUPT', accepted: ['disruptive'], explain: 'An adjective after “be”: “disruptive”.' },
      { n: 7, stem: 'ACCOUNT', accepted: ['accountable'], explain: '“Accountable for” = responsible and able to explain.' },
      { n: 8, stem: 'SUSTAIN', accepted: ['sustainable'], explain: '“Sustainable” = able to continue in the long term.' },
    ],
  },
  {
    id: 'seed-wf-c2-1', kind: 'wf', level: 'C2', source: 'seed', title: 'The art of apology',
    text: 'Public apologies by politicians and companies have become so commonplace that many people now regard them with [1]. A well-crafted apology, psychologists argue, must acknowledge the [2] of the harm caused and avoid any hint of [3]. [4] apologies, such as “I’m sorry if anyone was offended”, are widely seen as [5], and may even [6] the injured party further. By contrast, an apology that is specific and [7] can go a long way towards restoring trust, although its [8] ultimately depends on whether words are matched by actions.',
    gaps: [
      { n: 1, stem: 'SUSPECT', accepted: ['suspicion'], explain: '“Regard with suspicion” needs a noun.' },
      { n: 2, stem: 'SEVERE', accepted: ['severity'], explain: 'Noun after “the”: “severity”.' },
      { n: 3, stem: 'JUSTIFY', accepted: ['justification', 'self-justification', 'selfjustification'], explain: '“Any hint of (self-)justification”: a noun.' },
      { n: 4, stem: 'CONDITION', accepted: ['conditional'], explain: 'Adjective before “apologies”: apologies that depend on a condition (“if …”).' },
      { n: 5, stem: 'SINCERE', accepted: ['insincere'], explain: 'Negative adjective: the example shows they are not sincere.' },
      { n: 6, stem: 'RAGE', accepted: ['enrage'], explain: 'Verb with the prefix en-: “enrage” = make very angry.' },
      { n: 7, stem: 'RESERVE', accepted: ['unreserved'], explain: '“Unreserved” = complete, without doubts or conditions.' },
      { n: 8, stem: 'EFFECT', accepted: ['effectiveness'], explain: 'Noun after “its”: “effectiveness”.' },
    ],
  },

  // ------------------------------------------------------------ Part 4
  {
    id: 'seed-kwt-c1-1', kind: 'kwt', level: 'C1', source: 'seed', title: 'Key word transformations · Set 1',
    items: [
      { lead: 'I’d prefer you not to mention this to anyone.', key: 'RATHER', second: 'I’d ___ this to anyone.', accepted: ["rather you didn't mention", 'rather you did not mention'], explain: '“Would rather” + subject + past simple, for another person’s action.' },
      { lead: 'They postponed the match because of the heavy rain.', key: 'PUT', second: 'The match ___ because of the heavy rain.', accepted: ['was put off', 'had to be put off', 'has been put off'], explain: 'Passive of the phrasal verb “put off” (= postpone).' },
      { lead: 'It’s possible that she missed the train.', key: 'MAY', second: 'She ___ the train.', accepted: ['may have missed'], explain: 'Speculation about the past: may + have + past participle.' },
      { lead: 'The film was so good that we watched it twice.', key: 'SUCH', second: 'It ___ that we watched it twice.', accepted: ['was such a good film', 'was such a great film'], explain: '“Such a + adjective + noun + that”.' },
      { lead: 'Although he was exhausted, he kept working.', key: 'SPITE', second: 'In ___ exhausted, he kept working.', accepted: ['spite of being', 'spite of feeling'], explain: '“In spite of” + -ing.' },
      { lead: 'Nobody told me the meeting had been cancelled.', key: 'INFORMED', second: 'I ___ the meeting had been cancelled.', accepted: ['was not informed that', "wasn't informed that", 'was not informed', "wasn't informed", 'had not been informed that', "hadn't been informed that"], explain: 'Passive: “I was not informed (that) …”.' },
    ],
  },
  {
    id: 'seed-kwt-c2-1', kind: 'kwt', level: 'C2', source: 'seed', title: 'Key word transformations · Set 1',
    items: [
      { lead: 'I had no idea that she was planning to resign.', key: 'INKLING', second: 'I ___ she was planning to resign.', accepted: ['had no inkling that', 'had no inkling', "didn't have an inkling that", 'did not have an inkling that', "didn't have the slightest inkling that", 'did not have the slightest inkling that'], explain: '“Have no inkling (that)” = have no idea.' },
      { lead: 'The new policy is likely to cause a lot of controversy.', key: 'BOUND', second: 'The new policy ___ a lot of controversy.', accepted: ['is bound to cause', 'is bound to provoke', 'is bound to generate', 'is bound to create'], explain: '“Be bound to” = be very likely to.' },
      { lead: 'He only realised how important the decision was years later.', key: 'DID', second: 'Not until years later ___ how important the decision was.', accepted: ['did he realise', 'did he realize', 'did he come to realise', 'did he come to realize'], explain: 'Inversion after “Not until …”.' },
      { lead: 'It doesn’t matter how hard you try, you won’t convince her.', key: 'MATTER', second: 'No ___ , you won’t convince her.', accepted: ['matter how hard you try'], explain: '“No matter how + adjective/adverb …”.' },
      { lead: 'The success of the project depends entirely on funding.', key: 'HINGES', second: 'Whether the project succeeds ___ funding.', accepted: ['hinges entirely on', 'hinges solely on', 'hinges wholly on', 'hinges completely on'], explain: '“Hinge on” = depend completely on.' },
      { lead: 'She was the last person I expected to see at the party.', key: 'LEAST', second: 'She was the ___ to see at the party.', accepted: ['person i least expected', 'one i least expected', 'person whom i least expected', 'person that i least expected'], explain: '“The person I least expected to see” = the last person I expected.' },
    ],
  },

  // ------------------------------------------------------------ Reading Part 5
  {
    id: 'seed-r5-c1-1', kind: 'r5', level: 'C1', source: 'seed', title: 'Why the songs of our youth stay with us',
    paragraphs: [
      'Ask almost anyone over the age of forty to name the music that moves them most, and the chances are they will reach for songs released when they were between about twelve and twenty-two. Psychologists call this the “reminiscence bump”, and it is one of the most robust findings in memory research. The effect is not confined to music: people also remember more personal events, books and films from late adolescence and early adulthood than from any other period of their lives.',
      'Several explanations have been put forward. One holds that the brain is simply at its most efficient during these years, laying down memories with unusual clarity. Another points to novelty. Adolescence is crowded with firsts – the first job, the first heartbreak, the first concert – and novel experiences are more likely to be encoded deeply. Yet neither account quite explains why the bump is so consistently tied to this particular window rather than, say, to the first years of parenthood, which are hardly short of novelty.',
      'A third theory has gained ground in recent years. According to this view, the bump has less to do with how memories are formed than with how we use them. Our late teens and early twenties are when we work out who we are, and the memories from this time become the raw material for the story we tell about ourselves. We return to them again and again, and each retelling strengthens them. The songs, in other words, are not remembered because they were better, but because they became woven into our sense of identity.',
      'This has practical consequences. Care homes have begun to use playlists drawn from residents’ teenage years, with striking results: people with advanced dementia who barely speak will sometimes sing along word-perfectly. Researchers are cautious about overstating the benefits, which tend to fade once the music stops. But for families who have watched a parent withdraw, even a few minutes of recognition can matter enormously.',
      'There is also a lesson for the rest of us. If identity shapes memory, then the bump may not be fixed after all. People who emigrate, change career or otherwise reinvent themselves later in life sometimes show a second, smaller bump around the time of that transition. It seems that whenever we rewrite the story of who we are, we start collecting new memories to fill its pages.',
    ],
    questions: [
      { q: 'What does the writer say about the “reminiscence bump” in the first paragraph?', options: ['It applies to a range of experiences, not only music.', 'It mainly affects people over the age of forty.', 'It was first noticed by researchers studying music.', 'It is stronger for books and films than for songs.'], answer: 0, evidence: 'The effect is not confined to music', explain: '“Not confined to music”: it also covers events, books and films. Forty is only the age of the people asked, not who is affected.' },
      { q: 'The writer mentions “the first years of parenthood” in order to', options: ['illustrate how novelty helps memories form.', 'point out a weakness in two of the explanations.', 'suggest that parents remember less than other adults.', 'compare two periods of intense brain activity.'], answer: 1, evidence: 'neither account quite explains why the bump is so consistently tied to this particular window', explain: 'Parenthood is also full of novelty, yet there’s no bump then, so the novelty and brain-efficiency explanations don’t fully work.' },
      { q: 'According to the third theory, memories from late adolescence are strong because', options: ['they are formed when the brain works most efficiently.', 'they are revisited as we build a sense of who we are.', 'the experiences involved are more emotional than later ones.', 'the music of that period tends to be of higher quality.'], answer: 1, evidence: 'We return to them again and again, and each retelling strengthens them', explain: 'The third theory is about how memories are used: retelling them as part of our identity makes them stronger. Option A is the first theory; D is rejected (“not … because they were better”).' },
      { q: 'What is the writer’s attitude to the use of music in care homes?', options: ['enthusiastic about its long-term medical value', 'doubtful that it has any real effect', 'aware of its limits but convinced it is worthwhile', 'worried that it gives families false hope'], answer: 2, evidence: 'even a few minutes of recognition can matter enormously', explain: 'The benefits “fade once the music stops” (limits), but even a few minutes “can matter enormously” (worthwhile).' },
      { q: 'What does “a second, smaller bump” in the final paragraph refer to?', options: ['a later period that produces unusually strong memories', 'a decline in memory after major changes in life', 'the memories of people who moved abroad as teenagers', 'the original bump appearing later than usual'], answer: 0, evidence: 'sometimes show a second, smaller bump around the time of that transition', explain: 'It is an extra, later period of strong memories linked to reinventing oneself, not the original bump moving.' },
      { q: 'What is the writer’s main purpose in the text?', options: ['to explain a memory effect and what it may reveal about us', 'to argue that music therapy should be used more widely', 'to criticise early theories of how memory works', 'to describe the writer’s own memories of music'], answer: 0, explain: 'The text describes the bump, weighs explanations, and draws conclusions about identity. Care homes are only one example, and the early theories are discussed, not attacked.' },
    ],
  },

  // ------------------------------------------------------------ Reading Part 8
  {
    id: 'seed-r8-c1-1', kind: 'r8', level: 'C1', source: 'seed', title: 'Learning an instrument later in life',
    intro: 'You are going to read about four people who started learning a musical instrument as adults. For each question, choose from the people (A–D). The people may be chosen more than once.',
    sections: [
      { label: 'A', heading: 'Marta, cello', text: 'I’d always assumed I had missed my chance. When my daughter started lessons, I sat in on a few and realised I was jealous. My teacher was blunt from the start: progress would be slow, and I’d have to practise even on days when I didn’t feel like it. She was right on both counts. What surprised me was how much the discipline spilled over into other areas of my life – I’m far more patient with colleagues now. I still play badly, but I no longer mind.' },
      { label: 'B', heading: 'Jonas, piano', text: 'I bought a digital piano during a long winter, mainly to fill the evenings. I tried a few apps first, but they turned learning into a game and I found myself chasing points rather than music. A real teacher made all the difference, though I put it off for months because I was embarrassed to be a beginner at my age. Now I play duets with my granddaughter, which makes every awkward lesson worth it.' },
      { label: 'C', heading: 'Priya, guitar', text: 'Learning the guitar was meant to help me relax, but at first it did the opposite. I compared myself constantly with the teenagers in online videos who seemed to master everything in a week. It was only when I joined a group class for adults that I calmed down. Hearing other people struggle with the same chords was oddly comforting. I’ve since started writing my own songs – nothing anyone will ever hear, but they’re mine.' },
      { label: 'D', heading: 'Tom, saxophone', text: 'My wife gave me a saxophone for my sixtieth birthday, as a joke, I think. I took it seriously. What nobody warns you about is the physical side: my lips ached for weeks, and my neighbours were not amused. I’ve had to accept that I’ll never be a jazz virtuoso. But I’ve played at two local events now, and the nerves beforehand make me feel more alive than anything has in years.' },
    ],
    questions: [
      { q: 'was told at the outset that learning would take a lot of effort?', answer: 'A', evidence: 'My teacher was blunt from the start', explain: 'Her teacher said progress would be slow and practice necessary.' },
      { q: 'delayed getting proper lessons because of how it would look?', answer: 'B', evidence: 'I put it off for months because I was embarrassed', explain: 'He was embarrassed to be a beginner at his age.' },
      { q: 'found comparing themselves with others online discouraging?', answer: 'C', evidence: 'I compared myself constantly with the teenagers in online videos', explain: 'The comparison made her less relaxed, not more.' },
      { q: 'mentions a physical difficulty they hadn’t expected?', answer: 'D', evidence: 'What nobody warns you about is the physical side', explain: 'His lips ached for weeks.' },
      { q: 'says learning has improved a quality they show at work?', answer: 'A', evidence: 'I’m far more patient with colleagues now', explain: 'Discipline “spilled over”: she is more patient with colleagues.' },
      { q: 'felt a technology-based approach distracted them from the real aim?', answer: 'B', evidence: 'I found myself chasing points rather than music', explain: 'The apps’ game elements took his focus away from music.' },
      { q: 'was reassured by sharing difficulties with other learners?', answer: 'C', evidence: 'Hearing other people struggle with the same chords was oddly comforting', explain: 'The group class helped her calm down.' },
      { q: 'enjoys performing in spite of feeling nervous?', answer: 'D', evidence: 'the nerves beforehand make me feel more alive', explain: 'He plays at local events and values even the nerves.' },
      { q: 'now creates music that they keep to themselves?', answer: 'C', evidence: 'nothing anyone will ever hear', explain: 'She writes songs that no one else hears.' },
      { q: 'values the instrument as a way of connecting with a relative?', answer: 'B', evidence: 'Now I play duets with my granddaughter', explain: 'Playing duets with his granddaughter makes it worthwhile.' },
    ],
  },
];

// ------------------------------------------------------------ Starter card deck

export interface SeedCard {
  front: string; // with ___
  answers: string[];
  note: string;
  tag: 'collocation' | 'preposition' | 'phrasal verb' | 'word formation' | 'grammar' | 'idiom';
}

export const SEED_CARDS: SeedCard[] = [
  { front: 'The scandal ___ a serious blow to the minister’s reputation.', answers: ['dealt'], note: 'deal a blow (to sth)', tag: 'collocation' },
  { front: 'The new report ___ light on the causes of the decline.', answers: ['sheds', 'throws', 'shed', 'threw'], note: 'shed/throw light on = help explain', tag: 'collocation' },
  { front: 'The plan was rejected out of ___.', answers: ['hand'], note: 'out of hand = immediately, without discussion', tag: 'idiom' },
  { front: 'It never ___ my mind that he might be lying.', answers: ['crossed'], note: 'cross your mind = occur to you', tag: 'idiom' },
  { front: 'The film struck a ___ with audiences across the country.', answers: ['chord'], note: 'strike a chord with = cause sympathy', tag: 'idiom' },
  { front: 'Few people were ___ to the decision.', answers: ['privy'], note: 'privy to = allowed to know (a secret)', tag: 'collocation' },
  { front: 'As a shareholder, he has a ___ interest in the outcome.', answers: ['vested'], note: 'vested interest = personal (often financial) stake', tag: 'collocation' },
  { front: 'Prices have gone up across the ___.', answers: ['board'], note: 'across the board = affecting everything', tag: 'idiom' },
  { front: 'His argument simply doesn’t hold ___.', answers: ['water'], note: 'hold water = be convincing', tag: 'idiom' },
  { front: 'The company is on the ___ of collapse.', answers: ['brink', 'verge', 'edge'], note: 'on the brink/verge of', tag: 'collocation' },
  { front: 'We need to strike a ___ between work and family life.', answers: ['balance'], note: 'strike a balance', tag: 'collocation' },
  { front: 'His victory is a ___ conclusion.', answers: ['foregone'], note: 'a foregone conclusion = certain result', tag: 'collocation' },
  { front: 'The idea has gained ___ in recent years.', answers: ['ground', 'traction', 'momentum', 'currency'], note: 'gain ground/traction = become more accepted', tag: 'collocation' },
  { front: 'The decision will have far-___ consequences.', answers: ['reaching'], note: 'far-reaching = with a wide effect', tag: 'collocation' },
  { front: 'Several experts take ___ with the report’s conclusions.', answers: ['issue'], note: 'take issue with = disagree', tag: 'collocation' },
  { front: 'The new regulations came into ___ in January.', answers: ['force', 'effect'], note: 'come into force/effect', tag: 'collocation' },
  { front: 'Let’s not jump to ___.', answers: ['conclusions'], note: 'jump to conclusions', tag: 'idiom' },
  { front: 'For once, he was at a ___ for words.', answers: ['loss'], note: 'at a loss for words', tag: 'idiom' },
  { front: 'Long-term stress can take its ___ on your health.', answers: ['toll'], note: 'take its toll on = harm gradually', tag: 'collocation' },
  { front: 'She has lost ___ of what really matters.', answers: ['sight'], note: 'lose sight of = forget about', tag: 'idiom' },

  { front: 'She seemed completely oblivious ___ the danger.', answers: ['to'], note: 'oblivious to (also: of)', tag: 'preposition' },
  { front: 'He was accused ___ lying to the committee.', answers: ['of'], note: 'accuse sb of + -ing', tag: 'preposition' },
  { front: 'Residents objected ___ the new development.', answers: ['to'], note: 'object to + noun/-ing', tag: 'preposition' },
  { front: 'She insisted ___ paying for everyone.', answers: ['on', 'upon'], note: 'insist on + -ing', tag: 'preposition' },
  { front: 'The outcome hinges ___ a single vote.', answers: ['on', 'upon'], note: 'hinge on = depend entirely on', tag: 'preposition' },
  { front: 'The prisoners were deprived ___ sleep.', answers: ['of'], note: 'deprive sb of sth', tag: 'preposition' },
  { front: 'Contrary ___ popular belief, bats are not blind.', answers: ['to'], note: 'contrary to', tag: 'preposition' },
  { front: 'She is adept ___ handling difficult clients.', answers: ['at', 'in'], note: 'adept at + -ing', tag: 'preposition' },
  { front: 'The decision was taken ___ consultation with staff.', answers: ['in'], note: 'in consultation with', tag: 'preposition' },
  { front: 'He was praised ___ his quick thinking.', answers: ['for'], note: 'praise sb for sth', tag: 'preposition' },

  { front: 'The concert was called ___ at the last minute.', answers: ['off'], note: 'call off = cancel', tag: 'phrasal verb' },
  { front: 'I can’t put ___ with this noise any longer.', answers: ['up'], note: 'put up with = tolerate', tag: 'phrasal verb' },
  { front: 'We need to cut ___ on unnecessary spending.', answers: ['back', 'down'], note: 'cut back/down on = reduce', tag: 'phrasal verb' },
  { front: 'The rumour turned ___ to be false.', answers: ['out'], note: 'turn out = prove to be', tag: 'phrasal verb' },
  { front: 'Talks broke ___ after neither side would compromise.', answers: ['down'], note: 'break down = fail', tag: 'phrasal verb' },
  { front: 'The old system will be phased ___ over two years.', answers: ['out'], note: 'phase out = gradually stop using', tag: 'phrasal verb' },
  { front: 'After rising sharply, prices have levelled ___.', answers: ['off', 'out'], note: 'level off/out = stop changing', tag: 'phrasal verb' },
  { front: 'Her persistence eventually won the committee ___.', answers: ['over', 'round'], note: 'win sb over = persuade', tag: 'phrasal verb' },
  { front: 'The debate has thrown ___ some difficult questions.', answers: ['up'], note: 'throw up = cause to be noticed', tag: 'phrasal verb' },
  { front: 'Critics wrote the project ___ as a waste of money.', answers: ['off'], note: 'write off = dismiss as worthless', tag: 'phrasal verb' },

  { front: 'The judge questioned the ___ of the evidence. (ADMIT)', answers: ['admissibility'], note: 'admit → admissible → admissibility', tag: 'word formation' },
  { front: 'Her ___ to compromise ended the talks. (WILLING)', answers: ['unwillingness'], note: 'un- + willing + -ness', tag: 'word formation' },
  { front: 'The article was riddled with ___. (ACCURATE)', answers: ['inaccuracies'], note: 'in- + accuracy, plural', tag: 'word formation' },
  { front: 'He gave a typically ___ answer. (COMMIT)', answers: ['noncommittal', 'non-committal'], note: 'not showing an opinion', tag: 'word formation' },
  { front: 'The policy was criticised for its ___. (EFFECT)', answers: ['ineffectiveness'], note: 'not “effectivity”', tag: 'word formation' },
  { front: 'The town suffers from an ___ on tourism. (RELY)', answers: ['overreliance', 'over-reliance'], note: 'over- + reliance', tag: 'word formation' },
  { front: 'Many people now regard such statements with ___. (SUSPECT)', answers: ['suspicion'], note: 'suspect → suspicion', tag: 'word formation' },
  { front: 'Nobody had grasped the ___ of the situation. (SEVERE)', answers: ['severity'], note: 'severe → severity', tag: 'word formation' },
  { front: 'She offered an ___ apology. (RESERVE)', answers: ['unreserved'], note: 'complete, without conditions', tag: 'word formation' },
  { front: 'The scheme is of ___ value. (QUESTION)', answers: ['questionable'], note: 'question → questionable', tag: 'word formation' },

  { front: 'No sooner ___ she arrived than the meeting began.', answers: ['had'], note: 'No sooner had … than …', tag: 'grammar' },
  { front: 'Not only ___ he late, but he also forgot the tickets.', answers: ['was'], note: 'inversion after “not only”', tag: 'grammar' },
  { front: '___ it not been for your help, we would have failed.', answers: ['had'], note: 'inverted third conditional', tag: 'grammar' },
  { front: 'Much ___ I admire her, I can’t agree with her here.', answers: ['as'], note: 'much as = although', tag: 'grammar' },
  { front: 'Only later ___ I realise what had happened.', answers: ['did'], note: 'inversion after “only later”', tag: 'grammar' },
  { front: 'I’d rather you ___ tell anyone yet.', answers: ["didn't"], note: 'would rather + past for another person', tag: 'grammar' },
  { front: 'It’s high time we ___ a decision.', answers: ['made', 'took', 'reached'], note: 'it’s (high) time + past simple', tag: 'grammar' },
  { front: '___ you to need any help, just call me.', answers: ['were'], note: 'Were you to … = If you were to …', tag: 'grammar' },
  { front: 'Little ___ they know what was about to happen.', answers: ['did'], note: 'inversion after “little”', tag: 'grammar' },
  { front: 'So great ___ the demand that the website crashed.', answers: ['was'], note: 'So + adjective + be + subject + that', tag: 'grammar' },
];
