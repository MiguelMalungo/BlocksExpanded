/* ═══════════════════════════════════════════════════════════════
   BLOCKS — poems by Miguel Ferraz Guedes, in book order.
   Each poem: { title    — one word, given for this edition,
                face     — the portrait the ink forms for it: the name
                           of a picture in the faces folder,
                sentence — the poem distilled to one sentence; this is
                           what the site shows,
                lines    — the poem exactly as printed in the book
                           (kept for reference, not shown),
                words    — word → expansion notes from the first
                           edition of the site (kept, not shown) }
   ═══════════════════════════════════════════════════════════════ */
const POEMS = [
{ title:"sail",
  face:"woman-sun",
  sentence:"Sail beyond truth and you will find love.",
  lines:["AND SAIL AN OCEAN OF YOUTH","PUSHING BELOW AS ABOVE","MY JOURNEY´S EFFORTS FOUND TRUTH","AND PASSING TRUTH I FOUND LOVE"],
  words:{
    sail:"To sail is to entrust your weight to the invisible. The wind was never yours; the yielding was.",
    ocean:"Youth is water without a far shore. One does not cross it — one becomes, slowly, the crossing.",
    below:"As above, so below: every stroke beneath the surface moves a star. The deep and the sky keep one anothers secrets.",
    truth:"Truth is a harbour, not a home. The soul anchors there only long enough to remember it was made for open water.",
    love:"Beyond truth there is a further country. Love is what truth becomes when it stops needing to be right."
  }},
{ title:"actions",
  face:"youth-cables",
  sentence:"Only actions make my energy real; the rest is pretending.",
  lines:["MY ACTIONS MATERIALIZING","THE ENERGY MY BEING'S SENDING","OTHERWISE ALL BECOMES NOTHING","I'M JUST ACTING ON PRETENDING"],
  words:{
    actions:"An action is a prayer that consented to take on a body. What we do is the visible remainder of what we are.",
    materializing:"Spirit condenses like breath on cold glass. Look around you: the room is furnished with your old intentions.",
    energy:"The being transmits without ceasing, in a frequency older than speech. The body is honest even when the mouth is not.",
    nothing:"Energy unlived does not wait; it returns to the silence it came from. Nothing is the shape of a gift refused.",
    pretending:"To pretend is to move without being moved — gesture emptied of soul. The world forgives it, and forgets it."
  }},
{ title:"truths",
  face:"elder-sun",
  sentence:"We invent coherence, call it truths, and go on knowing nothing.",
  lines:["WE CALL IT TRUTHS AND INVENT","COHERENCE WITHIN A RING","PHILOSOPHIZING, IMAGINING…","TO KNOW, NOT KNOWING A THING"],
  words:{
    truths:"We say truths as if the infinite could be counted. Each truth is a lantern carried into a night that does not end.",
    invent:"All knowing is a making. The mind does not discover the world; it composes one it can bear to live in.",
    coherence:"Coherence is the circle we draw so the mystery has somewhere to sit. Outside the line, everything continues, vast and unoffended.",
    ring:"Every philosophy is a ring: perfect, closed, and small enough to slip off the finger of the real.",
    knowing:"The summit of knowledge is a clear view of its own foothills. To know that one does not know — this is where wisdom draws its first breath."
  }},
{ title:"play",
  face:"boy-fair",
  sentence:"Life is too serious to be taken as anything but play.",
  lines:["THE CREATION COSMIC CYCLE","I CHOOSE TO JOIN IN EACH DAY","LIFE IS A SERIOUS MATTER","I SHOULD TAKE IT AS PURE PLAY"],
  words:{
    creation:"Creation did not happen; it is happening. The wheel turns through you this very moment, asking nothing but attendance.",
    choose:"Each dawn the universe extends the same silent invitation. Joining is the one vow that must be renewed daily.",
    serious:"Only the sacred can bear to be played with. We are never more solemn than a child utterly lost in a game.",
    play:"Play is attention set free of fear. The stars, if you watch them long enough, are clearly playing.",
    day:"A day is creation in miniature — dawn, world, dusk, dissolution. You are given thousands, and each one is the whole."
  }},
{ title:"heaven",
  face:"woman-reach",
  sentence:"I want this earth too much to ever arrive in heaven.",
  lines:["HOW WILL I ARRIVE IN HEAVEN","THAT EXPECTED DAY AND SUCH","THAT I NEVER STOP TO SIN","ON THIS EARTH I WANT SO MUCH"],
  words:{
    heaven:"A paradise that requires the death of this world is a strange gratitude. Perhaps heaven is the name we give to earth, seen rightly.",
    arrive:"Arrival presumes distance. But what if the destination has been underfoot the whole time, patient as ground?",
    sin:"Here sin is only hunger wearing a stern name — the refusal to stop loving what was given to be loved.",
    earth:"The earth is the one scripture written in a language the body already speaks. To want it deeply is a way of reading.",
    want:"Desire is the soul leaning toward the world. Even the mystics, at the end, speak of longing — they only enlarge its object."
  }},
{ title:"sprout",
  face:"girl-sun",
  sentence:"Bury the points you've made and let each moment sprout a new you.",
  lines:["BURY ALL THE POINTS YOU'VE MADE","AND SPROUT A NEW POINT OF VIEW","EXPRESSING ALONG THIS JOURNEY","AT EACH MOMENT A NEW YOU"],
  words:{
    bury:"What is buried is not lost but planted. The dark does to our certainties what soil does to seed — undoes them into life.",
    points:"An argument won is a stone in the hand. Set it down; the hand was made for other things.",
    sprout:"The new perspective never resembles the seed it rose from. Growth is a series of faithful betrayals.",
    journey:"Expression is not the diary of the journey — it is the walking itself. The soul moves forward by uttering.",
    moment:"At each moment, a new you: the self is not a statue but a river's habit of holding shape. The old selves are not dead; they are depth."
  }},
{ title:"prism",
  face:"eye-woman",
  sentence:"The world is light through my prism, as wide as my vision.",
  lines:["AS THE LIGHT SOURCE STRIKES MY PRISM","I PROJECT MY WORLD AND MOMENTS","CREATING KALEIDOSCOPICALLY","AS WIDE AS MY VISION OPENS"],
  words:{
    light:"One light, endlessly divided. We do not each carry a different sun; we each bend the same one differently, and call the bending a life.",
    prism:"You have never seen the world — only what your prism makes of it. The work of a lifetime is the polishing of the glass.",
    project:"What you call the world is a projection with the seams hidden. The screen is out there; the source of the image never is.",
    kaleidoscopically:"Turn the soul one degree and the whole pattern re-flowers. Despair is often only a kaleidoscope no one has turned in years.",
    vision:"The world arrives exactly as wide as the eye consents to open. Wonder is an aperture, and it is adjustable."
  }},
{ title:"cat",
  face:"cats-leap",
  sentence:"My cat needs no name, no stories and no philosophy to be fulfilled.",
  lines:["MY CAT NEVER TOLD HIS NAME","OUR STORIES FOR HIM DO NOT MATTER","NOT KNOWING MATHS OR PHILOSOPHY","HE FULFILLS HIMSELF WAY BETTER"],
  words:{
    cat:"The cat is a small monk who took no vows and keeps them all. His silence is not absence of speech but freedom from it.",
    name:"A name is a net woven of sound. He watched us cast it, and stepped aside, and has been himself ever since.",
    stories:"We digest time by telling it. The cat simply lives it — no narrative, no residue, no ghost of yesterday at his bowl.",
    philosophy:"Philosophy is the long road back to a gate the animal never left. He sleeps in the sun on the near side of every question.",
    fulfills:"Fulfilment without doctrine: to wake, to stretch, to be entirely spent in being. What we seek in books, he is."
  }},
{ title:"ego",
  face:"man-sun",
  sentence:"The ego takes you far and leaves you there alone.",
  lines:["THIS NEED FOR THE UPPER HAND","LIKE A DOG GUARDING THE BONE.","DEAR EGO YOU TOOK ME THIS FAR","BUT YOU LEFT ME HERE!.. ALONE"],
  words:{
    hand:"The upper hand exists only while another hand is beneath it. Every victory of this kind is a rope tying victor to vanquished.",
    dog:"The guarding dog can neither eat nor leave. Vigilance is a hunger that feeds on the one who keeps it.",
    bone:"Look long at what you defend. Most bones were bare years ago; the growling goes on out of loyalty to an old fear.",
    ego:"The ego is a ferryman — faithful across the first waters, useless on the far shore. Pay him with thanks, and walk on.",
    alone:"Every height taken by force has the same weather: clear, far-seeing, and empty of company. The summit teaches what the climb concealed."
  }},
{ title:"story",
  face:"woman-cables",
  sentence:"Don't get attached to your truths: you are a story telling machine.",
  lines:["DON'T GET TOO ATTACHED TO TRUTHS","OR WHAT YOU BELIEVE YOU'VE SEEN","NEVER FORGET WHAT YOU ARE","A STORY TELLING MACHINE"],
  words:{
    attached:"Hold your truths as the tree holds its leaves — fully, and ready for autumn.",
    seen:"Between the eye and the memory stands a scribe with his own intentions. What you believe you saw is his manuscript, not the world's.",
    forget:"The mind's oldest enchantment is forgetting that it enchants. The story that says 'this is not a story' — beware that one most.",
    story:"You are not deceived by your stories; you are woven of them. Freedom is not the end of the weaving but a lighter hand on the loom.",
    machine:"A machine that knows itself a machine has already broken the mechanism. That knowing is the small god in the works."
  }},
{ title:"coin",
  face:"woman-branches",
  sentence:"Toss a coin and, before it lands, your heart already knows.",
  lines:["PLACE THE TWO OPTIONS SIDE BY SIDE","A PREFERENCE IS CLEAR AND TRANSPIRES","IF NOT TOSS A COIN AND BEFORE LANDING","YOU'LL KNOW WHAT YOUR HEART DESIRES"],
  words:{
    options:"The mind lays out its two roads and measures; the heart left long ago down one of them. Deliberation is often only the sound of catching up.",
    preference:"Preference transpires — it rises through the skin of reasoning like water through stone. You rarely decide; mostly, you overhear.",
    coin:"The coin is not an oracle. It is a mirror thrown into the air, and in its half-second of falling, the soul admits what it wants.",
    landing:"All the important things are known mid-air. The landing merely notarizes them.",
    heart:"The heart's desire is older than the dilemma. All rituals of choosing exist so that, for one unguarded instant, you may hear yourself."
  }},
{ title:"search",
  face:"man-branches",
  sentence:"Fountains, mantras, church and science are all one inner search.",
  lines:["SAME I THAT THROWS COINS IN FOUNTAINS","SINGS MANTRAS AND KNEELS IN CHURCH","GETS AMAZED BY ARTS AND SCIENCE","ROAMS THE WORLD IN INNER SEARCH"],
  words:{
    fountains:"A coin in a fountain: hope given weight and let go into water. The smallest currency of the infinite.",
    mantras:"Mantra, hymn, theorem — dialects of one homesickness. The soul sings in whatever language the door is open.",
    church:"He kneels not because he is certain but because kneeling is a way of listening with the whole body.",
    science:"Amazement is the common altar of laboratory and cathedral. Where it is lost, both become furniture.",
    search:"The search is inward and yet demands the whole earth. We travel ten thousand miles to arrive at a room in ourselves that was always unlocked."
  }},
{ title:"garden",
  face:"woman-roots",
  sentence:"Keep weeding opinions from your garden until the inner voice speaks.",
  lines:["IM WEEDING ALL THOSE OPINIONS","GROWN IN MY GARDEN OF CHOICE","TELLING ME OF GOODS AND EVILS","SHUTTING OFF MY INNER VOICE"],
  words:{
    weeding:"To weed is to choose what may drink the light. A soul, like a garden, is defined less by what it grows than by what it removes.",
    opinions:"Opinions arrive on every wind and root where attention falls. Left untended, the mind becomes a field of confident strangers.",
    garden:"The garden of choice: everything growing there was planted by someone who once held your attention. Walk it slowly. Recognize the seeds.",
    evils:"Good-and-evil is the loudest crop and the least nourishing. It flowers quickly, seeds everywhere, and feeds no one.",
    voice:"The inner voice does not shout, having nothing to sell. Silence is not its absence but the clearing where it finally steps out."
  }},
{ title:"dreaming",
  face:"man-young",
  sentence:"Am I the dreamer of a god, or the dream of a goddess?",
  lines:["LIVING. DREAMING. THINKING. WONDERING","WHAT AM I?  WHAT IS TO BE?","DO I IMAGINE A GOD?","OR THE GODDESS IS DREAMING ME?"],
  words:{
    living:"Four verbs and no possessions — the honest inventory of a human being. Everything else is luggage.",
    dreaming:"Dreaming is the hinge of the riddle: the one act you perform that may also be performing you.",
    wondering:"Wonder is the only question that survives its answers. It does not seek to close; it seeks to widen.",
    imagine:"If you imagine a god, the imagining itself is real — a flame is not disproven by pointing at the lamp.",
    goddess:"Perhaps you are not the dreamer but the dream — thought tenderly by something vast. This is not a fear. It is the feeling of being held."
  }},
{ title:"moon",
  face:"elder-braids",
  sentence:"Describe future bliss in the present tense and craft it accepting what is.",
  lines:["THE MOON OFFERED ME THIS TASK","SEE A FUTURE WORLD OF BLISS","DESCRIBE IT IN PRESENT TENSE","CRAFT IT ACCEPTING WHAT IS"],
  words:{
    moon:"The moon gives the assignments the sun is too bright to see. She governs the tides, and the imagination, which is also a tide.",
    task:"Vision is not a gift but a labour. The moon writes the brief; the hands must keep the vigil.",
    bliss:"A world of bliss is easy to dream and difficult to conjugate. The discipline is not in the dreaming but in the tense.",
    present:"Say 'it will be' and the soul reclines; say 'it is' and the soul reports for work. The future is built only by those who speak of it in the present.",
    accepting:"Craft from acceptance, not against it. What-is is the only clay actually in your hands; the rest is weather."
  }},
{ title:"love",
  face:"woman-crown",
  sentence:"Complete love is love loving itself: unspoken, so forget I said so.",
  lines:["FOR A LOVE COMPLETE AND TOTAL","LOVE LOVING ITSELF SHOULD OCCUR","THE LOVER LOVING IN THE LOVED ONE","THE LOVER THAT LOVES HIM OR HER","AND BOTH BE LOVING IN THEMSELVES","THE LOVER THEIR LOVERS LOVE","AND SINCE LOVE STRIKES UNSPOKEN","I'LL FORGET ALL THE ABOVE"],
  words:{
    love:"The word repeats until it wears through meaning into being — a mantra disguised as a definition, a wheel turning toward stillness.",
    complete:"Complete love is a single current wearing three names: the one who loves, the one who is loved, and the loving that needs neither.",
    lover:"Lover and beloved are the two banks of one river. The river does not choose between them; it is their conversation.",
    themselves:"That each should also love in themselves — this is the clause the mystics whisper and the wounded skip. No one can pour from a vessel they despise.",
    unspoken:"Love strikes unspoken, as lightning precedes its thunder. All theology of the heart is written afterwards, in the scorched grass.",
    forget:"Having built the ladder rung by rung, the poem kicks it away. What love remembers, the mind was never told."
  }},
{ title:"source",
  face:"boy-branches",
  sentence:"Creativity is a source never sealed, so unbolt perception and the answers appear.",
  lines:["CREATIVITY IS ALWAYS THERE","THE SOURCE WILL NEVER BE SEALED","UNBOLT THE DOORS OF PERCEPTION","AND ANSWERS WILL BE REVEALED"],
  words:{
    creativity:"Creativity is not a visitor to be summoned but a spring already running beneath the house. The task is not invocation; it is excavation.",
    source:"The source cannot be sealed — only paved over by habit. Beneath the daily street, the water goes on singing.",
    unbolt:"The bolts have familiar names: hurry, certainty, the belief that today has already been seen. Slide them back slowly.",
    perception:"Perception is a doorway that spends its life pretending to be a wall. Blake knew: cleanse it, and the infinite stands where the furniture was.",
    answers:"Answers are not manufactured; they are revealed — already present in the room, waiting only for the door to learn its true vocation."
  }},
{ title:"alive",
  face:"elder-halo",
  sentence:"Be so alive that life still shines in death.",
  lines:["LIFE FOR ME IS SUCH A LOVE","MY LOVE FOR LIFE I MUST SHOUT","WELL ALIVE WHEN DEATH MAY COME","IN DEATH ITSELF LIFE SHINES OUT"],
  words:{
    life:"To declare life a love affair — not a trial, not a task — is the most defiant philosophy there is, and the least defended.",
    shout:"Some gratitudes must be shouted, because whispering them would be a kind of theft. Joy, too, has its obligations.",
    alive:"To be well alive when death arrives — not to outrun the visitor, but to be found at home, the lamps lit, the table set.",
    death:"Death is given no argument here; it is given a lantern. What was loved with the whole heart continues to emit.",
    shines:"Light does not negotiate with darkness; it simply exceeds it. So does a life that was fully loved while it was had."
  }},
{ title:"sailor",
  face:"elder-frost",
  sentence:"The Portuguese sailor dreams a future past where mankind is freed at last.",
  lines:["YES I'M A SAILOR!.. PORTUGUESE!","I DREAM OF THE FUTURE PAST","WHERE BY THE SEAS SALTY BREEZE","MANKIND WILL BE FREED AT LAST"],
  words:{
    sailor:"To be a sailor and Portuguese is to inherit the horizon as a family heirloom — and saudade, the compass that points at what is gone.",
    portuguese:"A people who once mapped the edges of the earth, and, finding them, turned to the harder cartography: the interior.",
    future:"The 'future past' is Pessoa's dream folded in half — a promise made centuries ago that is still travelling toward us, like light from a dead star that has not stopped arriving.",
    breeze:"Salt on the wind is the oldest scent of departure. Every freedom in history was first smelled from a harbour.",
    freed:"The Fifth Empire, spoken softly: an empire of no territory, whose only conquest is the end of conquest itself."
  }},
{ title:"road",
  face:"man-branches",
  sentence:"With no why and little load, we walk into the unknown together as one.",
  lines:["THE UNIVERSE NEVER ASKS WHY","AVOID BRINGING TOO MUCH LOAD","LETS MARCH TILL THE UNKNOWN… TOGETHER","WE ARE ALL ONE UP THIS ROAD"],
  words:{
    universe:"The universe keeps no office of explanations. It blossoms and burns without footnotes. Its silence is not a withholding; it is the whole answer, unabridged.",
    why:"'Why' is a lovely human lantern that the stars have never needed. Carry it, but carry it lightly.",
    load:"Pack for the walking, not for the remembering. Most of what weighs us is provision for arguments already ended.",
    unknown:"The unknown is not the hazard of the road — it is the road, and its destination, and the reason for walking at all.",
    together:"'Together' is the one provision that grows lighter the more of it you carry."
  }},
{ title:"freedom",
  face:"youth-cables",
  sentence:"I crave no power, only the freedom to speak truth to it.",
  lines:["I DO CRAVE ANY POWER","JUST FREEDOM SO ME AND YOU","MAY SPEAK TO THE ONES IN POWER","ABOUT WHAT WE THINK ITS TRUE"],
  words:{
    power:"Power over others is a hunger that eats its holder. The other power — to stand and speak — feeds everyone it touches.",
    freedom:"Freedom asks for so little here: not thrones, only an open channel between the small voice and the high tower.",
    speak:"Speech turned toward power is the heartbeat of any republic; when it stops, the body remains, but the person is gone.",
    true:"To say what we think is true — holding it firmly enough to speak, loosely enough to be corrected — is the whole art of the citizen."
  }},
{ title:"change",
  face:"elder-sun",
  sentence:"Change is the only constant; when lightning strikes, begin again.",
  lines:["THE ONLY CONSTANT IS CHANGE","OLD WAYS MAY NOT BE THE BEST","IF LIGHTNING FATE STRIKES THIS EASTER","REHASH IT ALL IN THE WEST"],
  words:{
    constant:"Heraclitus said it by the river and it has not stopped being true: the only pillar of the house is its rebuilding.",
    change:"Change is not the interruption of the pattern. Change is the loom.",
    lightning:"Fate arrives like lightning — unannounced, precise, and strangely clarifying. What it burns was often already dry.",
    easter:"Easter: the calendar's yearly whisper that tombs are thresholds and endings are staging grounds.",
    west:"Struck in the east of your life, begin again in the west. It is the same sun; it has merely taught you a second way to stand in it."
  }},
{ title:"unexpected",
  face:"eye-woman",
  sentence:"The unexpected quickens the heart and proves the impossible can happen.",
  lines:["UNEXPECTED THINGS DO HAPPEN","WHICH ALWAYS RAISE THE HEARTS BEATINGS","REMINDS US OF POSSIBILITIES","AND OF IMPOSSIBLE MEETINGS"],
  words:{
    unexpected:"The unexpected is the world reminding us that the script has margins, and that something is always writing in them.",
    heart:"The quickened heartbeat is not fear malfunctioning — it is attention arriving with all its bells rung at once.",
    possibilities:"Possibility is a faculty, like sight. Surprise is how the universe keeps it from going blind.",
    impossible:"Impossible meetings: the ones no probability permits and every doorway allows. Most lives carry at least one, kept like a relic.",
    happen:"Things happen — uncaused, uncurated, undeserved. This is the poem's quiet heresy, and its deepest comfort."
  }},
{ title:"people",
  face:"elder-braids",
  sentence:"Finding your people is easy, but treat them as if bound for eternity.",
  lines:["IT'S NOT HARD TO FIND YOUR PEOPLE","BUT TO FEEL AND TREAT THEM RIGHT","LIKE YOU ARE BOUND FOR ETERNITY","AND YES… THERE'S LOVE AT FIRST SIGHT"],
  words:{
    people:"Your people are scattered through the world like water underground — common, hidden, findable. The desert is not in the finding but in the keeping.",
    treat:"Feeling is love's weather; treatment is its architecture. Only one of them shelters anyone.",
    eternity:"Treat them as though bound to you for eternity — not because it is certain, but because that measure makes the present tell the truth.",
    sight:"Love at first sight exists because the soul reads faster than the mind. Recognition is memory from a book we do not remember opening."
  }},
{ title:"rest",
  face:"woman-branches",
  sentence:"Think less, rest the mind, and visions come to light.",
  lines:["DON'T YOU THINK TOO MUCH MY FRIEND","AND REST THE MIND GOLDEN BRIGHT","ALLOWING IDEAS AND VISIONS","TO BE REVEALED… COME TO LIGHT!"],
  words:{
    think:"Thought is a good servant that dreams of the throne. Some days the kingdom is saved by giving it the day off.",
    rest:"Rest is not the absence of work but the opening of the harbour. What is coming to you cannot dock in a storm.",
    golden:"The mind at rest is not extinguished but burnished — a lamp between uses, gathering its light.",
    visions:"Ideas do not come when called; they come when there is somewhere to sit. Stillness is the hospitality of the mind.",
    light:"Revelation is shy. It waits for the noise to end, then enters like dawn: without effort, without argument, everywhere at once."
  }},
{ title:"illusion",
  face:"man-young",
  sentence:"I sleep well in this illusion, dreamed and watched over by the goddess.",
  lines:["I SLEEP WELL IN THIS ILLUSION","THE GODDESS DREAMS ME TO BE","WELL ALIVE INSIDE OF HER","AND SHE WATCHES OVER ME"],
  words:{
    sleep:"To sleep well inside an illusion, one must first forgive it for being one. He has; he calls it a cradle, and the night agrees.",
    illusion:"If every worldview is a dream, then choose the dream that lets you rest. This is not surrender — it is the wisdom of the tired and the trusting.",
    goddess:"To be dreamed by the goddess is to exist as an act of tenderness rather than an accident of dust. The universe as a mother who has not looked away.",
    alive:"Alive inside of her — inhabitant and inhabited at once, a flame kept in cupped hands that are also made of flame.",
    watches:"To be watched over is the first prayer we learn and the last we relinquish. The poem grants it nightly, and asks for nothing in return."
  }},
{ title:"actor",
  face:"man-sun",
  sentence:"Control your acting, or the actor will control you.",
  lines:["TO HAVE CONTROL OF YOUR ACTING","AN AMAZING THING TO DO","IT CAN HAPPEN THAT THE ACTOR","WILL TAKE OVER, CONTROLS YOU!"],
  words:{
    control:"To govern one's own performance is mastery; to be governed by it is the quietest of captivities, applauded nightly.",
    acting:"We all perform — the question is whether the costume still unbuttons, and whether you remember the room where you left your face.",
    actor:"The actor who takes over is the mask that has learned to breathe. It is fed by every eye that watches, and it is always hungry.",
    you:"The 'you' beneath the role is patient but not immortal. Visit it often, or one day the mirror will show only the understudy."
  }},
{ title:"light",
  face:"woman-sun",
  sentence:"God does not talk or write; her emanating light keeps me alive.",
  lines:["I DONT BELIEVE GOD CAN TALK","AND IM SURE THAT HE DONT WRITE","JUST THAT WHAT KEEPS ME ALIVE","IS HER EMANATING LIGHT"],
  words:{
    god:"A god who neither speaks nor writes has retired from persuasion and kept only presence — which needs no grammar, and casts no doubt.",
    talk:"Speech must divide the world into words. The divine, if it is anything, arrives whole — and so has nothing it could say.",
    alive:"What keeps you alive was never an argument. Notice how the poem abandons theology at the exact line where the pulse begins.",
    emanating:"Emanation: the giving that does not choose recipients — a fire that addresses no one and warms whatever stands near.",
    light:"Mid-poem, He becomes Her — because light has no gender, only warmth, and the heart reaches for whichever word is nearest the flame."
  }},
{ title:"king",
  face:"elder-frost",
  sentence:"Rule yourself as a king, firm and fair, and know when to let go.",
  lines:["DECIDE AS KING. FIRM AND FAIR","FREE… IMMERSED IN NATURES FLOW","YOU WILL HONOR YOUR COMMITMENTS","YOU WILL KNOW WHEN TO LET GO"],
  words:{
    king:"Decide as king — sovereign not of others but of the murmuring parliament within. Most thrones are lost in that chamber first.",
    fair:"Firmness without fairness is a fist; fairness without firmness is fog. The crown is worn between them, on a narrow road.",
    flow:"The true king rules as the riverbed rules the river — by yielding in exactly the right places, for centuries.",
    commitments:"A promise kept is a decision proving it was not a mood. Honour is simply memory with a spine.",
    go:"Knowing when to let go is the last art of sovereignty. Even kingdoms are seasons; the wise king bows to autumn."
  }},
{ title:"woman",
  face:"woman-reach",
  sentence:"Woman carries her thorn unseen, past death, to where we are all born.",
  lines:["WOMAN: A LOVING SAPTIAL DREAMING BEING","THAT CARRIES CROSSES","WITH AN UNCONFESSED MADDENING THORN","SWEET SUFFERING","TAKEN TO A BLACK PLACE… MAN UNSEING,","WHERE DEATH FLIES BY,","THERE WHERE BOYS AND GIRLS COME BORN"],
  words:{
    woman:"The poem reaches for a definition and builds an altar instead. Some words are larger than the language that carries them.",
    crosses:"The crosses are plural: inherited, assigned, chosen, concealed. The carrying is invisible chiefly because it never pauses.",
    thorn:"The unconfessed thorn: a pain that keeps its own counsel and yet governs. What is never spoken still writes the laws.",
    suffering:"'Sweet suffering' — the oxymoron mothers understand in the body and philosophy circles forever without landing.",
    born:"The black place man does not see is also the gate through which everyone entered. Every birth is a return from a country only she has visited."
  }},
{ title:"heresy",
  face:"youth-cables",
  sentence:"Heresy cuts our chains and turns slaves of fantasy into gods of imagination.",
  lines:["BY WHIPLASHES OF HERESY","THEY CUTTED THE CHAINS OF PERCEPTION","WHERE NO LONGER SLAVES OF FANTASY","BUT GODS OF MAGINATION"],
  words:{
    heresy:"Every liberation was heresy first. What the temple calls a whip, the chained call a key.",
    chains:"Chains of perception: worn so long they were mistaken for bone. The first cut hurts like losing a limb that was never yours.",
    slaves:"The slave of fantasy dreams dreams manufactured elsewhere. The difference between fantasy and imagination is authorship.",
    gods:"Gods of imagination — sovereigns of no one, authors of their own inner weather. It is the only divinity on offer, and it is sufficient.",
    fantasy:"Fantasy happens to you, like rain. Imagination is something you do, like sowing. One waters nothing; the other feeds the world."
  }},
{ title:"winds",
  face:"woman-roots",
  sentence:"There are no bad winds for those who flow with events.",
  lines:["LIKE THERE ARE NEVER BAD WINDS","AND YOU KNOW WHERE YOU SHOULD GO","NOT TRYING TO LEAD EVENTS","BUT BEING ONE WITH THEIR FLOW"],
  words:{
    winds:"There are no bad winds — only sails unadjusted. The wind is never a verdict; it is only ever an instruction in a language of pressure.",
    know:"This knowing is not a map but a keel: silent, submerged, working entirely by balance, correcting without argument.",
    lead:"To lead events is to drag the river by its own water. It goes where it goes; your strength was meant for steering, not for hauling.",
    flow:"Union with the flow is not surrender of the will but its refinement — the difference between the oar that fights and the oar that converses."
  }},
{ title:"thinking",
  face:"woman-cables",
  sentence:"I think, therefore something may exist that is thinking me.",
  lines:["I THINK THEREFORE SOMETHING MIGHT","EXIST AND BE THINKING ME","THEN I KNOW I AM WHILE THINKING","ME AND ALL AROUND TO BE"],
  words:{
    think:"Descartes entered this door and locked himself in a single certain room. The poem enters the same door and walks out into the garden.",
    exist:"Perhaps you are a thought — sustained, elaborate, beloved. A thought does not suffer for being thought; it simply is, brilliantly.",
    know:"The certainty here is generous: I am — and so is all this, the room, the rain, the reader. Existence shared is existence proven.",
    around:"To think the world into presence is a lighthouse duty. Attention is the tax we pay for a coastline; pay it gladly."
  }},
{ title:"surf",
  face:"boy-fair",
  sentence:"Stop swimming so hard and surf, for life is perfect with its mistakes.",
  lines:["A FULL FORMED SONG IN A DREAM","SPONTANEOUS DANCE THAT RELEASES","VERY ORDINARY MOMENTS","MAKE FOR GREAT CREATIVE PIECES","NOT READY? HAS ONE MISTAKE?","IT MIGHT BE PERFECT WITH FIVE","SWIMMING TOO HARD TYRES… SINKS","BETTER SURF THE WAVE OF LIFE"],
  words:{
    song:"Songs arrive whole in dreams to remind the waking craftsman who the senior partner is. We do not write them; we take dictation.",
    ordinary:"The ordinary moment is the eternal one in work clothes. Every masterpiece is a Tuesday that someone finally saw.",
    mistake:"One flaw disqualifies nothing. Five, borne honestly, begin to be a signature — the crack where the maker shows through.",
    perfect:"Perfect with five mistakes: perfection re-understood as character rather than purity. The old bowl, mended in gold, worth more for its breaking.",
    surf:"The swimmer fights the sea and tires; the surfer borrows it and flies. Grace is not the reward of effort but of timing."
  }},
{ title:"maps",
  face:"woman-branches",
  sentence:"Love is on no maps, so wait for the goddess to show you.",
  lines:["WHEN YOU'RE TRYING TO FIND LOVE","MAPS WON'T TELL YOU WHERE IT IS","YOU WAIT FOR THE GODDESS WILL","TO SHOW YOU WHEN SHE WELL PLEASE"],
  words:{
    love:"Love is the one country that redraws its borders when surveyed. It cannot be found by looking — only recognized upon arrival.",
    maps:"Maps serve what holds still. Love migrates, leaving only a trail visible in hindsight, like a comet's — bright, and behind you.",
    wait:"The waiting is not idleness. It is the slow work of becoming findable.",
    goddess:"Love keeps the goddess's calendar, not yours. She is never punctual; she is something better — exact."
  }},
{ title:"autobiography",
  face:"elder-sun",
  sentence:"What you suppose I am is your autobiography; still, I like to hear it.",
  lines:["IT'S YOUR AUTOBIOGRAPHY","STILL I LIKE TO HEAR YOU. MAN..","IN YOUR OWN WAY AND LIKE, LIKING","THAT WHAT YOU SUPPOSE I AM"],
  words:{
    autobiography:"Whatever anyone tells you, they are telling you themselves. Every anecdote is a self-portrait with the signature hidden.",
    hear:"To go on listening gladly inside another's self-mythology — this is friendship in its patient, unadvertised form.",
    way:"The manner is the message. What is said repeats what a hundred others have said; how it is said has never happened before.",
    suppose:"What you suppose I am belongs to you, not to me — and yet I lean in. There is tenderness in being invented by a friend."
  }},
{ title:"better",
  face:"elder-braids",
  sentence:"Instead of damning her, improving myself may help her turn out better.",
  lines:["YES THAT ONE I KNOW HER WELL","SHES DAMNED LIKE THE WORST EVER","BUT MAYBE IMPROVING MYSELF","WOULD HELP HER TO TURN OUT BETTER"],
  words:{
    know:"To know her well — the world, a woman, life itself — is to have earned the full right of complaint, and to lay it down unused.",
    damned:"To call her damned is the easy verdict. The poem turns the lamp around and examines the judge.",
    improving:"To improve oneself as a gift to another — influence practiced as gardening rather than sculpture: patient, invisible, and real.",
    better:"The world turns out better in the neighbourhood of better souls. Not a doctrine of everything; a devotion for each day."
  }},
{ title:"forces",
  face:"man-sun",
  sentence:"Mysterious forces are driving this by a masterplan only the devil knows.",
  lines:["THERE ARE MYSTERIOUS FORCES","DRIVING WHERE THIS WHOLE THING GOES","ACCORDING TO GODS MASTERPLAN","AND THE DEVIL ONLY KNOWS"],
  words:{
    forces:"Mysterious forces: the honest name for everything that happens without consulting us — which is nearly everything, and mostly for the best.",
    driving:"Something drives. The poem does not resent the passenger seat; it only notes, with a smile, whose hands are absent from the wheel.",
    masterplan:"A masterplan authored in one office and understood in another — the oldest arrangement in the universe, and the least explained.",
    devil:"'The devil only knows' — where theology exhales into folk wisdom. Even mystery, it turns out, keeps a sense of humour."
  }},
{ title:"muse",
  face:"woman-sun",
  sentence:"Make room for your muse, but never try to own her.",
  lines:["MAKE ROOM IN YOUR HOUSE FOR YOUR MUSE","THEN LET HER INSPIRE YOU… CHILL!","DON'T TRY TO OWN HER… YOU'LL LOOSE HER","AND ALL SHE COULD MAKE YOU FEEL"],
  words:{
    room:"The muse asks first for architecture: an hour swept clean, a chair by the window, a silence with her name on it. Inspiration is mostly hospitality.",
    muse:"She is a guest, never staff. She arrives where there is room and vanishes at the first sound of a lock.",
    chill:"Stillness is technical advice. Nothing creative can breathe in a clenched hand — the grip is the one weather she cannot survive.",
    own:"Ownership is how muses, lovers, and springtimes are lost. Some presences can only be hosted, never held.",
    feel:"What she could make you feel is the true wage of the work. The poems themselves are only the receipts, kept for the memory of her visits."
  }},
{ title:"palette",
  face:"child-curls",
  sentence:"Life is a moving painting we tune from our palette of experiences.",
  lines:["FROM THIS PALETTE OF EXPERIENCES","AND THE TONES WE'VE BEEN CREATING","WE TUNE TO MAKE THIS UNIQUE","LIFE JUST LIKE A MOVING PAINTING"],
  words:{
    palette:"Experience is pigment, never verdict. The darkest years grind down into precisely the shadows a deep painting needs.",
    tones:"You have been mixing tones all your life, mostly unawares. What the world calls your character is the residue of ten thousand unnoticed choices of colour.",
    tune:"A life is kept like an instrument, not built like a monument — by small tunings, daily, toward a pitch only you can hear.",
    painting:"A moving painting never dries. This is its hardship and its absolution: the wet edge is always open, and the brush is always in your hand."
  }},
{ title:"channel",
  face:"man-young",
  sentence:"The universe is always transmitting; set your channel and see the patterns.",
  lines:["THE UNIVERSE IS ALWAYS TRANSMITTING","SET YOUR CHANNEL WITH INTENTION","SIT IN NATURE, RUN IN CROWDS","THERES PATTERNS IN EACH DIMENSION"],
  words:{
    transmitting:"The broadcast has never once paused; only the receivers sleep. What we call emptiness is a frequency we stopped tuning.",
    channel:"Intention is the dial, attention the antenna. Between them they decide, hour by hour, which of the possible worlds you will inhabit.",
    nature:"Sit in nature, run in crowds — the same signal on two frequencies. The forest and the multitude are one voice, differently pitched.",
    patterns:"The universe rhymes across every scale — shell and galaxy, breath and tide. Noticing the rhyme is where science and prayer are still the same act."
  }},
{ title:"part",
  face:"elder-halo",
  sentence:"All our philosophies and theologies hold only a tiny part of God.",
  lines:["FROM ALL YOUR PHILOSOPHIES","YOUR THEOLOGIES AND ART","EVERYTHING YOU THINK IS GOD","IS OF GOD A TINY PART"],
  words:{
    philosophies:"Philosophies are nets lowered into the deep. What they raise is real; what they miss is the ocean.",
    theologies:"Theology maps a country that annexes every map. The cartographers are holy; the borders are always already gone.",
    god:"Whatever you think God is — that thought is a window, and the light through it is true, and the sky it opens onto is not the window.",
    part:"A tiny part: not a rebuke but a scale. The drop is genuinely the sea; it is simply not the whole of it, and need not be."
  }},
{ title:"beauty",
  face:"eye-woman",
  sentence:"If beauty is in the eye, love has blinded mine.",
  lines:["IF BEAUTY IS IN THE GAZERS EYE","THEN IM BLINDLY STUNNING AS SUCH","THAT I DON'T KNOW IF YOU'RE BEAUTIFUL","BECAUSE I LOVE YOU TOO MUCH"],
  words:{
    beauty:"Beauty in the gazer's eye — the proverb everyone repeats; the poem carries it faithfully to its luminous collapse.",
    eye:"The loving eye is a compromised witness and refuses all recusal. Its testimony is worthless to the court and precious to the soul.",
    beautiful:"Whether you are beautiful has become unanswerable at this distance — love has broken the measurement by perfecting the instrument.",
    love:"To love too much to judge: the only aesthetic verdict worth being disqualified by."
  }},
{ title:"faith",
  face:"man-branches",
  sentence:"Act your faith: the god you believe in may be what covers God.",
  lines:["MORE THAN IN YOUR GOD BELIEVE","THE FAITH YOU ARE AND YOU ACT","MAYBE THE GOD YOU HAVE FAITH IN","COVERS THE GOD GOD'S IN FACT"],
  words:{
    believe:"Belief is a noun kept in the house; faith is a verb that leaves with you each morning. The poem asks for the one with footprints.",
    faith:"Faith not as a list of statements but as a way of standing in the wind. Creeds describe the tree; the roots do not read them.",
    covers:"The god you have faith in may stand before the God there is, the way a portrait stands before a window. Reverence the portrait; open the window.",
    fact:"Behind every image of the divine, something un-imaged breathes. The poem bows toward it and wisely declines to paint."
  }},
{ title:"merge",
  face:"elder-frost",
  sentence:"May I reach the merge of the best futures and the best left behind.",
  lines:["MAY GOD ALLOW ME TO REACH","SUCH PLACE IM TRYING TO FIND","THE MERGE OF THE BEST OF FUTURES","WITH ALL THE BEST LEFT BEHIND"],
  words:{
    reach:"A prayer for coordinates: the meridian where going forward and coming home cease to be opposite directions.",
    merge:"The merge — a progress that does not demand forgetting, roots that do not forbid the sky. Rare country; worth the whole journey.",
    futures:"The futures stay plural until the heart chooses. Choice is the ceremony by which one of them receives a door and a key.",
    behind:"What was best in the past is not luggage to retrieve but a vintage to blend — the old light, decanted into the new wine."
  }},
{ title:"fate",
  face:"woman-reach",
  sentence:"To embrace fate is to become all that surrounds me, without losing myself.",
  lines:["EMBRACED MY FATE… RESURRECTED!","CRYSTAL CLEAR I COULD FORESEE","THAT DAY I'LL BELONG TO THAT OTHER","WHICH IS ALL THAT SURROUNDS ME","HUMANS, ANIMALS AND PLANTS","EVEN THE STARS AND THE SEA","YES… I WILL NOT LOOSE MYSELF…","FROM THAT OTHER I WILL BE"],
  words:{
    fate:"Fate resisted is a wall; fate embraced is a road. Nothing about the path changed — only the walker stopped bleeding against it.",
    resurrected:"Resurrection without a tomb: it is simply the morning a person stops opposing their own life, and the light gets in everywhere at once.",
    other:"'That Other' — all that is not you, which is to say, the rest of your body: forests, strangers, tides, the patient stars.",
    surrounds:"What surrounds you is not scenery. It is the greater self, standing very still so as not to startle you before the recognition.",
    myself:"To dissolve into the whole and remain — the drop does not lose its shine for joining the wave. Union is not erasure; it is address."
  }},
{ title:"leaves",
  face:"girl-sun",
  sentence:"Let us restart as two vibrating leaves, listening with our whole bodies.",
  lines:["LET'S RESTART THE CONVERSATION","AS TWO PAIRED VIBRATING LEAVES","LISTENING WITH OUR WHOLE BODIES","SUSPENDING THE DISBELIEFS"],
  words:{
    restart:"Every bond carries a hidden door marked 'again'. Humility is the hand that finds the handle first.",
    leaves:"Two leaves of one branch do not debate the wind; they tremble in it together. This is the amendment proposed for human speech.",
    listening:"To listen with the whole body — the ears are only the doorway; the true reception happens in the chest, the breath, the stillness of the hands.",
    disbeliefs:"We suspend disbelief for every theatre and rarely for each other. The poem asks for the same courtesy the stage receives: enter, and believe a while."
  }},
{ title:"real",
  face:"boy-branches",
  sentence:"What matters is not to have lived but to live and feel something real.",
  lines:["DOESN'T MATTER TO HAVE LIVED","MATTERS TO LIVE… AND TO FEEL…","SOMETHING IS DIFFERENT OUTSIDE","THEN YOU'RE LIVING… SOMETHING REAL!"],
  words:{
    lived:"'To have lived' is an archive — honourable, ordered, cold. The poem votes for the open window over the shelf.",
    live:"Living conjugates only in the present. All the other tenses are quotation, and the soul can hear the difference.",
    feel:"Feeling is the watermark of the genuine. A day that passed unfelt was not owned but only leased, and the lease has quietly ended.",
    outside:"When something changes outside — in the room, in another's face — the inner work has stopped being philosophy and become weather.",
    real:"The real is known by its footprints: it alters what it touches. All else is commentary, however beautifully produced."
  }},
{ title:"avatar",
  face:"cats-leap",
  sentence:"Everyone is you under another avatar; love them by loving yourself as you are.",
  lines:["LEARN THAT EVERYONE ELSE IS YOU","UNDER A DIFFERENT AVATAR","LEARN TO LOVE EVERYONE ELSE","BY LOVING YOURSELF! …AS YOU ARE"],
  words:{
    everyone:"Everyone else is you, delayed or advanced by circumstance — the same traveller issued different weather.",
    avatar:"The avatars differ; the animating breath is one. Cruelty to a stranger is a letter that always finds its way home.",
    love:"To love all beings by way of loving yourself is not vanity but plumbing: nothing flows outward from a sealed spring.",
    are:"'As you are' — three words that turn self-love from a renovation into a homecoming. The door was never locked; you were only away."
  }},
{ title:"vagabond",
  face:"man-sun",
  sentence:"Call me vagabond, for my god asks no proofs and is in everything that moves.",
  lines:["AM NOT POLITE! IM NOT RUDE!","I´M NEITHER STUPID NOR SMART","JUST A PRODUCT OF THE MEDIUM","WHERE I'VE BEEN RAISED FROM THE START","CALL ME CRAZY, VAGABOND…","A CHRISTIAN, BUDDHIST WHAT NOT","MONARCH, ANARCHO DEMOCRAT","A MIX OF THE GOOD THOSE GOT","OR CALL ME BLASPHEMOUS DEVIL","FOR THE PREACHINGS I DON'T HEAR","I DON'T BELIEVE IN THAT GOD","THAT YOU BARGAIN WITH ON FEAR","WHAT I BELIEVE IS NOT DEFINED","DOES NOT DEMAND ME FOR PROOFS","THE WORLD STANDS IN ITS ETERNITY","IT'S IN EVERYTHING THAT MOVES"],
  words:{
    medium:"A product of the medium: before judging the fish, taste the water. Every soul swims in a sea it did not choose and mostly cannot see.",
    vagabond:"Vagabond — the insult accepted as a passport. He keeps no fixed address, least of all for his opinions.",
    mix:"A mix of the good each faith carried: he eats at every table and kneels at none — syncretism not as confusion but as gratitude.",
    bargain:"A god bargained with on fear is a lock; a god beyond bargaining is a horizon. He declines the transaction, not the mystery.",
    proofs:"What demands no proofs issues no threats. A faith that can survive without evidence can also survive without enemies.",
    moves:"Divinity relocated: not enthroned above the world but circulating through it — in everything that moves, taking attendance by aliveness."
  }},
{ title:"void",
  face:"woman-branches",
  sentence:"Love can fill you at will, yet only the void is real.",
  lines:["LOVE IS THE ULTIMATE ANSWER","AND CAN FILL YOU UP AT WILL","MAY YOU ONE DAY COME TO SEE","THAT ONLY THE VOID IS REAL"],
  words:{
    love:"Love as the final answer — given first, so that the void arriving afterwards reads as depth, not as loss.",
    fill:"Only the open vessel can be filled at will. The emptiness we flee is the very qualification for the grace we ask.",
    void:"'Only the void is real' — the still floor beneath all furniture of form. The mystics of every coast report the same sea.",
    real:"The void is not love's contradiction but its stage — the silence that lets the music mean, the space that lets the embrace close."
  }},
{ title:"altruisms",
  face:"woman-crown",
  sentence:"Most of my altruisms were domination dressed as helping.",
  lines:["FOR MOST OF MY ALTRUISMS","HAD GESTURES OF DOMINATION","OBSTRUCTED ON OTHERS LIVING","DESTRUCTIVE HELPING SENSATION"],
  words:{
    altruisms:"An honest audit of generosity, by lamplight: how much of the giving was governance in a gentler robe?",
    domination:"Help that must be accepted is a quiet conquest. Some hands extended in aid are also, imperceptibly, taking hold.",
    obstructed:"One can stand in another's light while sincerely believing one is holding their umbrella. Love checks its own shadow.",
    helping:"When helping becomes a sensation the helper savours, the helped have become ingredients. True aid tastes of nothing; it simply nourishes elsewhere."
  }},
{ title:"artist",
  face:"woman-cables",
  sentence:"The artist tries to show what we already know but cannot see.",
  lines:["THE ARTIST CAN NOT CONTAIN IT","AND GOES ON TRYING TO SHOW","THAT WHAT WE STILL CANNOT SEE","ALTHOUGH WE ALREADY KNOW"],
  words:{
    artist:"The artist is a fissure in the wall between the known and the sayable. The light was always pressing; the crack merely consented.",
    contain:"What cannot be contained is not ambition but surplus — the soul's excess spilling past the rim of the person.",
    show:"To show, not to tell: art is addressed to the eye that has not yet caught up with the heart, and it waits there patiently.",
    know:"We already know — this is the secret. Art does not inform; it reminds. Every gallery is a memory palace for the species, every canvas a string tied round the world's finger."
  }},
{ title:"clouds",
  face:"boy-fair",
  sentence:"Watch the clouds and stars until they wash away desires and eternalize the hour.",
  lines:["WATCH THE CLOUDS. THE STARS. THE SEA","THEIR COURSES AND HIGHEST POWER","WASH AWAY DUSTY DESIRES","AND ETERNALIZE THE HOUR"],
  words:{
    clouds:"Clouds are the sky thinking aloud. To watch them is to audit eternity's slowest lecture, and to pass simply by staying.",
    stars:"Starlight keeps appointments made before your lineage had names. Fidelity, it turns out, is the oldest thing visible.",
    desires:"Dusty desires — wants so long unexamined they have become furniture. The great rhythms rinse them the way rain rinses a window no one remembered was dirty.",
    eternalize:"To eternalize the hour is not to lengthen it but to deepen it. Eternity does not run along time; it runs down into it, like a root."
  }},
{ title:"unhide",
  face:"girl-sun",
  sentence:"I don't transmit light; sometimes I unhide the light in you.",
  lines:["YOU SAY THAT I TRANSMIT LIGHT","BUT THAT IS NOT WHAT I DO","I ONLY, SOMETIMES, JUST MIGHT","UNHIDE THE LIGHT THERE'S IN YOU"],
  words:{
    transmit:"To transmit would make him the source; he declines the elevation. The purest teachers are mirrors that have learned discretion.",
    light:"The light was in you all along, behind whatever the years stacked in front of it. Nothing needs to be given — only uncovered.",
    sometimes:"'Only, sometimes, just might' — three hedges laid down in a row: humility building its little fence around a miracle.",
    unhide:"To unhide: the gentlest of all verbs of love. No light changes hands; a curtain is drawn back, and the room discovers it was never dark."
  }},
{ title:"sun",
  face:"elder-sun",
  sentence:"Just someone among trillions of stars, and still the only sun.",
  lines:["NOT A COLOR IN NO BOX","LIKE SO MANY… JUST SOMEONE.","LIKE THERE ARE TRILLIONS OF STARS","AND THERE IS ONLY ONE SUN"],
  words:{
    color:"Not a colour in a box: the soul declines the crayon set's theory of identity — pre-named, wax-fixed, arranged for sale.",
    someone:"'Just someone' — the modest crown. To be unrepeatable requires no spectacle; existence already saw to it.",
    stars:"Trillions of stars, each magnificent, each impossibly far. Number is grandeur's currency, but it cannot buy warmth.",
    sun:"The sun is not the greatest star; it is the near one. All love is astronomy resolved the same way — not by ranking, but by proximity."
  }},
{ title:"puzzle",
  face:"boy-branches",
  sentence:"Circumstances are only puzzle pieces for an image you must imagine and create.",
  lines:["CIRCUMSTANCES ARE JUST THERE","PUZZLE PIECES FOR YOUR FATE","THE FINAL IMAGE!? WHO KNOWS..","IMAGINE IT! CREATE"],
  words:{
    circumstances:"Circumstances lie on the table, face up, unbossed and unbossing. They are inventory, not instruction.",
    puzzle:"A puzzle with no picture on the box — maddening, until the day you understand that the missing picture is you.",
    image:"Not even fate has seen the final image. It waits on your sketch, patient as an empty frame in a house of finished walls.",
    create:"The poem's last word is not a wish but a commission. Imagination drafts; creation signs; the universe, quietly, countersigns."
  }},
{ title:"depths",
  face:"man-young",
  sentence:"The depths of reality open where human and divine interplay.",
  lines:["TO GET INTO THE DEPTHS OF REALITY","BY NAVIGATING THE WAY","BETWEEN HUMAN AND DIVINE","FINDING WHERE THESE INTERPLAY"],
  words:{
    depths:"Reality keeps its depths for the unhurried. The surface is all it shows to speed; slowness is the only diving bell.",
    navigating:"Between the human and the divine runs no bridge but a strait — narrow, weathered, and it must be sailed again each morning.",
    divine:"The divine is not upstairs. It is inshore — wherever the human runs deeper than its name, its role, its little raft of plans.",
    interplay:"Where the two currents meet and braid — that is the dwelling place. Not human, not divine, but the conversation between them, going on forever, in you."
  }},
{ title:"art",
  face:"woman-roots",
  sentence:"Led by sensitivity and heart, a whole life becomes one work of art.",
  lines:["LED BY REFINED SENSITIVITY","THE ATTUNED CHOOSING OF THE HEART","OUR WHOLE LIFE AS SELF EXPRESSION","A SINGULAR WORK OF ART"],
  words:{
    sensitivity:"Sensitivity refined is the artist's instrument turned upon the days themselves. To feel precisely is already a moral act.",
    heart:"The attuned heart chooses as a tuning fork answers a note — instantly, involuntarily, and only to what is true.",
    expression:"A whole life as expression: the medium becomes everything touched — the meal, the apology, the way a door is closed at night.",
    art:"One work per soul, unsigned until the end, exhibited continuously whether we mean it or not. The reviews are written in the faces around us."
  }},
{ title:"second",
  face:"elder-frost",
  sentence:"When your heart says no, imagine it's your second life and don't repeat it.",
  lines:["WHEN YOU'RE ABOUT TO FUCK UP","AND YOUR HEART SAYS \"THAT'S NOT IT!\"","IMAGINE IT'S YOUR SECOND LIFE","AND DO NOT REPEAT THAT SHIT"],
  words:{
    heart:"The heart's 'that's not it' arrives before all reasons, the way smoke precedes the naming of fire. It is not an argument; it is an alarm.",
    second:"The second-life meditation: borrow the eyes of a future self who already grieves this choice, and look through them now, while it is still cheap.",
    imagine:"Imagination as conscience — the rehearsal room where errors are allowed to die young, before they cost anyone the actual evening.",
    repeat:"Most wreckage is a repetition. The heart keeps the original recording, and winces first, and is almost never wrong."
  }},
{ title:"moment",
  face:"child-curls",
  sentence:"Every moment is sufficient, and what we call evolution is continuous creation.",
  lines:["EVERY MOMENT IS SUFFICIENT","OUTSIDE OUR MINDS FABRICATION","ALL THAT WE CALLED EVOLUTION","AS A CONTINUOUS CREATION"],
  words:{
    moment:"Sufficient: the moment lacks nothing and never has. Scarcity is a rumour the mind circulates to keep itself employed.",
    fabrication:"The mind fabricates insufficiency with the diligence of a mill — but step outside its gates, and the evening is complete, and always was.",
    evolution:"What we named evolution — that long grinding of improvements — re-seen in better light: not repair, but composition.",
    creation:"Creation did not conclude; it continues. The universe is not being maintained but being composed — and this measure of the music is you."
  }},
{ title:"measure",
  face:"cats-leap",
  sentence:"Unless I merge with you, I measure what you do, never what you are.",
  lines:["IF I DO NOT MERGE WITH YOU","I CAN ONLY GET AS FAR","AS TO MEASURE WHAT YOU DO","NEVER REACHING WHAT YOU ARE"],
  words:{
    merge:"Merging is the tariff of true knowledge. All understanding kept at a distance is surveillance, however affectionate.",
    measure:"Measurement is love's consolation prize — exact figures on a soul one declined to enter.",
    reaching:"What a person is cannot be reached by watching, only by dwelling. Some truths grant no visas to observers; one must emigrate.",
    are:"Doing is public; being is by invitation. The whole poem is an acceptance letter, signed in advance."
  }},
{ title:"empire",
  face:"man-branches",
  sentence:"The Fifth Empire, the last, is a kingdom of love immune to dominance.",
  lines:["THE 5TH AND THE LAST EMPIRE","KINGDOM OF SURROUNDING LOVE","IMMUNE TO THE PESTS OF DOMINANCE","HUMAN RACE RISING ABOVE"],
  words:{
    empire:"The Fifth Empire — Vieira's prophecy, Pessoa's fever — arriving here without armies: the last empire conquers nothing, because it is made of embrace.",
    kingdom:"A kingdom of surrounding love holds no borders, and so cannot fall. What has no walls cannot be breached; what claims nothing cannot be robbed.",
    dominance:"Dominance was the termite in every previous throne — the appetite that built the palaces and hollowed them. Immunity to it is the whole revolution.",
    rising:"The species' next territory appears on no map. It is altitude of conduct — measured not in miles gained but in gentleness sustained."
  }},
{ title:"patience",
  face:"elder-braids",
  sentence:"You can't force greatness; patience invites the sublime.",
  lines:["ACCEPT THE NATURAL RHYTHMS","WE HAVE NO CONTROL OVER TIME","CAN'T FORCE GREATNESS TO HAPPEN","PATIENCE INVITES THE SUBLIME"],
  words:{
    rhythms:"The natural rhythms take no requests. Wisdom is the art of dancing beautifully to a drummer one did not hire and cannot see.",
    time:"Over time we govern nothing but our attendance. To be present is the entire jurisdiction of a human life.",
    force:"Greatness forced is scaffolding painted gold — it gleams in photographs and holds no weight in weather.",
    patience:"Patience is not waiting; it is hospitality sustained. A door kept open, a lamp kept lit, a self kept ready.",
    sublime:"The sublime keeps its own calendar and has never once been early or late. It comes where it is not grasped at — like sleep, like grace, like doves."
  }},
{ title:"ecstatic",
  face:"woman-sun",
  sentence:"The ecstatic carries you beyond the stars, to somewhere deep inside you.",
  lines:["THE ECSTATIC IS ANIMALISTIC","ANSWERS WILL EMERGE… YOU KNEW!","TAKES YOU OUT BEYOND THE STARS","SOMEWHERE DEEP INSIDE OF YOU"],
  words:{
    ecstatic:"Ecstasy is older than language — the body's native liturgy. The intellect may attend, but only as a guest, and it must remove its shoes.",
    animalistic:"The animal in us never doubted it was alive. Ecstasy is remembrance performed by the whole hide — thought finally outvoted by blood.",
    answers:"In ecstasy the answers surface that interrogation never reached — 'you knew!' — they were not missing, only waiting for the guards to sleep.",
    stars:"Beyond the stars and deep within turn out to be one address. Every mystic returns with the same impossible map.",
    inside:"The longest journey runs inward. The explorers of that country all report the same paradox: the further in, the wider it becomes."
  }},
{ title:"vibrating",
  face:"youth-cables",
  sentence:"Tempering our opposites, rising to meet vibrates higher than winning.",
  lines:["TEMPERING OUR OPPOSITE FLUXES","WE FEEL… AS THE WORLD KEEPS SPINNING","THE ENERGY OF RISING TO MEET","VIBRATING HIGHER THAN WINNING"],
  words:{
    tempering:"Steel and music are made the same way: heat, tension, and the refusal to break. So are souls; the forge is discreetly called a life.",
    fluxes:"Your contradictions are not flaws in the design; they are the alternating current. What flows in one direction only can light very little.",
    meet:"To rise to meet — not to defeat. When the opponent becomes the counterpart, the contest becomes a dance, and both dancers ascend.",
    winning:"To vibrate higher than winning: victory is a plateau, resonance a climb without summit. One ends with a trophy; the other does not end."
  }},
{ title:"river",
  face:"elder-halo",
  sentence:"The Fifth Empire awaits where beauty, goodness and truth grow in all hearts.",
  lines:["IN EVERY HEARTS SILENT CALLS","AS BEAUTY, GOODNESS , TRUTH, GROWS","FIFTH EMPIRE AWAITS US ALL,","WHERE OUR FREEDOM RIVER FLOWS"],
  words:{
    hearts:"In every heart the same silent call, unorganized and unanimous — a congregation that has never met, praying in one direction.",
    beauty:"Beauty, goodness, truth: the old trinity of the Greeks, planted here not as statuary but as seed — and the poem says it is already growing.",
    empire:"The Fifth Empire, once more, as the book closes its circle: not a nation to be founded but a season of the species, forecast by its hearts.",
    river:"A river of freedom is not crossed, not dammed, not owned — only joined. The book ends at the water's edge, and the water is moving, and it knows the way."
  }}
];
