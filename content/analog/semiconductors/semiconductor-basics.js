/* Lesson: Semiconductor basics (Analog → Semiconductor devices). */
EL.lesson({
  id: 'semiconductor-basics',
  subcategory: 'semiconductors',
  title: 'Semiconductors: silicon, holes and doping',
  summary: 'Why silicon is neither a conductor nor an insulator — and how a pinch of impurity turns it into N-type or P-type material.',
  level: 'beginner',
  minutes: 35,
  objectives: [
    'Explain the difference between conductors, insulators and semiconductors in terms of how tightly atoms hold their outer electrons',
    'Describe the covalent-bond crystal of silicon and how heat creates electron–hole pairs',
    'Explain what a hole is and why it behaves like a positive charge',
    'Distinguish intrinsic from extrinsic material and describe N-type and P-type doping',
    'Identify majority and minority carriers and estimate their numbers with $n \\cdot p = n_i^2$',
    'Tell drift current from diffusion current',
  ],
  references: [
    { book: 'grob', where: 'Chapter 27, section 27-1 Semiconductor Materials' },
    { book: 'floyd', where: 'Chapter 16, section 16-1 Introduction to Semiconductors' },
    { book: 'scherz', where: 'Chapter 2, Theory (2.6 Insulators, Conductors, and Semiconductors); Chapter 4, Semiconductors (4.1 Semiconductor Technology)' },
  ],
  tags: ['semiconductor', 'silicon', 'hole', 'doping', 'n-type', 'p-type', 'carriers'],
  blocks: [
    { type: 'text', md:
      'Every diode, transistor and chip in this course is made from a material that is, on its own, a rather poor conductor: **silicon**. To see why that is useful rather than a problem, start with what makes anything conduct (the lesson on [conductors and insulators](#lesson-conductors-and-insulators) covers metals and insulators more fully).\n\n' +
      'A material conducts when it has **charges that are free to move**. In a metal such as copper, each atom lets go of its outermost electron, so the metal is flooded with free electrons — roughly one per atom. In an insulator such as glass or plastic every outer electron is locked into a chemical bond; a modest voltage cannot pry any loose, so practically no current flows.\n\n' +
      'A [[semiconductor]] sits in between. Its outer electrons are held in bonds too, but not so tightly that the ordinary heat of a room cannot shake a few of them loose. And — this is the key — we can **choose** how many free charges it has by adding tiny, controlled amounts of impurity.' },
    { type: 'table', caption: 'Typical resistivity at room temperature (how strongly a 1 m cube of the material opposes current). Note the huge range — and that silicon covers much of it depending on how it is doped.',
      head: ['Material', 'Resistivity (Ω·m)', 'Class'],
      rows: [
        ['Copper', '≈ 1.7 × 10⁻⁸', 'conductor'],
        ['Heavily doped silicon', '≈ 10⁻⁵ to 10⁻³', 'semiconductor'],
        ['Lightly doped silicon', '≈ 0.01 to 1', 'semiconductor'],
        ['Pure (intrinsic) silicon', '≈ 2 × 10³', 'semiconductor'],
        ['Glass', '≈ 10¹⁰ to 10¹⁴', 'insulator'],
      ] },

    { type: 'text', md:
      '## The silicon crystal\n\n' +
      'A silicon atom has **four** outer (valence) electrons. In a crystal each atom sits at the center of four neighbors and shares one of its electrons with each of them. Every shared pair is a [[covalent bond]]: two electrons that belong to both atoms at once. With four bonds, each atom has a share in eight electrons, which is a very stable arrangement. Germanium, the other classic semiconductor, has the same four-electron structure.\n\n' +
      'At absolute zero every electron is in a bond and the crystal is a perfect insulator. At room temperature the atoms vibrate, and now and then a bond electron gains enough energy to break free. It leaves an empty place behind in the bond.' },
    { type: 'sim', id: 'silicon-lattice', params: { mode: 'pure', temp: 300 }, title: 'Inside pure silicon',
      caption: 'Each line between atoms is a bond holding two electrons. Watch bonds break: every free electron leaves a hole behind. Raise the temperature and pairs appear much more often; lower it and the crystal goes quiet. (Pair numbers are exaggerated so you can see them — in real silicon at room temperature there is only about one pair for every 5 × 10¹² atoms.)' },

    { type: 'text', md:
      '## Holes: the missing electron that moves\n\n' +
      'The empty place in a broken bond is called a [[hole]]. It is not a particle — it is an *absence* — but it behaves remarkably like one. An electron in a neighboring bond can slip sideways into the gap without needing much energy. When it does, the gap has moved to where that electron came from. Repeat this and the hole wanders through the crystal, one bond at a time.\n\n' +
      'Because the hole is a place where an electron (negative) is missing, the region around it has a net **positive** charge. A hole therefore drifts *toward* a negative terminal, just as a positive charge would. So a semiconductor has **two** kinds of carrier: free electrons (negative) and holes (positive).\n\n' +
      'When a free electron meets a hole it can drop back into the bond. Both carriers disappear and the energy is given off as heat (or, in some materials, light). This is [[recombination]]. In steady state, generation and recombination balance.' },
    { type: 'callout', kind: 'note', title: 'An everyday picture', md:
      'Think of a row of cars in a traffic jam with one empty space. Each time a car moves forward into the gap, the gap moves one place **backward**. The cars only move one space each, but the gap travels the whole length of the queue. Hole current is like watching the gap.' },

    { type: 'text', md:
      '## Intrinsic silicon\n\n' +
      'Silicon with no impurities is called [[intrinsic semiconductor|intrinsic]]. Every free electron came from a broken bond, so free electrons and holes always come in equal numbers. Their common density is called the intrinsic carrier density $n_i$.' },
    { type: 'formula', tex: 'n = p = n_i', caption: 'Intrinsic material: one hole for every free electron.',
      where: [['n', 'density of free electrons, per cm³'], ['p', 'density of holes, per cm³'], ['n_i', 'intrinsic carrier density — about $1 \\times 10^{10}$ per cm³ for silicon at 300 K']] },
    { type: 'text', md:
      'That sounds like a lot, but a cubic centimeter of silicon contains about $5 \\times 10^{22}$ atoms. So at room temperature only about **one atom in 5 × 10¹²** has a broken bond. That is why pure silicon conducts so poorly.\n\n' +
      '$n_i$ rises **very steeply** with temperature — for silicon it roughly doubles for every 9–10 °C of warming. More carriers means *less* resistance, the opposite of a metal. Semiconductors have a **negative temperature coefficient** of resistance, which is how a thermistor works — and why hot transistors can conduct more than you intended. Germanium has weaker bonds, so it has well over a thousand times more free carriers than silicon at the same temperature, and leaks correspondingly more: that is a big reason silicon took over.' },
    { type: 'check', question: { type: 'tf',
      q: 'In a piece of pure (intrinsic) silicon at room temperature, the number of holes equals the number of free electrons.',
      answer: true,
      explain: 'In intrinsic material every carrier comes from a broken bond, and every broken bond makes exactly one free electron and one hole. So $n = p = n_i$.' } },

    { type: 'text', md:
      '## Doping: choosing the carriers\n\n' +
      '[[Doping]] means adding a tiny, precisely controlled amount of a different element to the crystal. The impurity atoms take the place of silicon atoms in the lattice. Two kinds are used.\n\n' +
      '**N-type.** Add an element with **five** valence electrons — phosphorus, arsenic or antimony. Four of its electrons form bonds with the neighbors; the fifth has no bond to join and is so loosely held that room temperature frees it almost at once. Each impurity atom *donates* one free electron, so it is called a [[donor]]. Having lost an electron, the donor becomes a **fixed positive ion** locked in the lattice.\n\n' +
      '**P-type.** Add an element with **three** valence electrons — boron, gallium or indium. It can complete only three of its four bonds; the fourth is missing an electron, which is a hole. A neighboring electron soon hops in to fill it, so the hole moves off into the crystal and the impurity, now holding an extra electron, becomes a **fixed negative ion**. Each such atom *accepts* an electron, so it is called an [[acceptor]].' },
    { type: 'sim', id: 'silicon-lattice', params: { mode: 'n', temp: 300 }, title: 'Doped silicon',
      caption: 'Start with N-type: each phosphorus donor (P) frees its fifth electron and stays behind as a fixed + ion. Switch to P-type and each boron acceptor (B) grabs an electron, creating a hole and becoming a fixed − ion. Cool the crystal right down to see the carriers freeze back onto their impurity atoms.' },
    { type: 'compare', items: [
      { title: 'N-type silicon', md:
        '* Doped with **donors** (5 valence electrons: P, As, Sb)\n' +
        '* Fixed ions are **positive**\n' +
        '* **Majority carriers: free electrons**\n' +
        '* Minority carriers: holes (from thermal pairs)\n' +
        '* Still electrically **neutral** overall' },
      { title: 'P-type silicon', md:
        '* Doped with **acceptors** (3 valence electrons: B, Ga, In)\n' +
        '* Fixed ions are **negative**\n' +
        '* **Majority carriers: holes**\n' +
        '* Minority carriers: free electrons (from thermal pairs)\n' +
        '* Still electrically **neutral** overall' },
    ] },
    { type: 'callout', kind: 'warning', title: 'N-type is not negatively charged', md:
      'A very common mistake. Every donor atom that releases an electron becomes a positive ion, so the extra electrons are exactly balanced by the ions. A doped crystal has **no net charge** — “N” and “P” describe which carrier is in the majority, not the overall charge.' },

    { type: 'text', md:
      '## Majority and minority carriers\n\n' +
      'Doped material is called **extrinsic**: its carriers come mainly from the impurities. In N-type silicon the free electrons from the donors are the [[majority carrier|majority carriers]]. Thermal pairs still form, so there are a few holes too — the **minority carriers**. Something surprising happens to them: the flood of extra electrons makes it much more likely that any hole meets an electron and recombines, so there are *fewer* holes than in pure silicon. The two densities are tied together by a simple rule:' },
    { type: 'formula', tex: 'n \\cdot p = n_i^2', caption: 'Mass-action law: valid in thermal equilibrium, doped or not.',
      where: [['n', 'free-electron density, per cm³'], ['p', 'hole density, per cm³'], ['n_i', 'intrinsic carrier density, per cm³']] },
    { type: 'text', md:
      'When the donor density $N_D$ is much larger than $n_i$ (the usual case), nearly every donor gives one electron, so $n \\approx N_D$ and $p = n_i^2 / N_D$. For P-type with acceptor density $N_A$: $p \\approx N_A$ and $n = n_i^2 / N_A$.' },
    { type: 'example', title: 'How many minority carriers?',
      problem: 'A silicon wafer is doped with $N_D = 2 \\times 10^{15}$ phosphorus atoms per cm³. Take $n_i = 1 \\times 10^{10}$ per cm³. Find the electron and hole densities, and compare the electron density with pure silicon.',
      steps: [
        'Phosphorus is a donor, so this is N-type and nearly every donor is ionized: $n \\approx N_D = 2 \\times 10^{15}$ per cm³.',
        'Mass-action law: $p = n_i^2 / n = (10^{10})^2 / (2 \\times 10^{15}) = 10^{20} / (2 \\times 10^{15}) = 5 \\times 10^{4}$ per cm³.',
        'Compared with pure silicon, the free electrons went up by a factor $2 \\times 10^{15} / 10^{10} = 2 \\times 10^{5}$ — so the conductivity rises by roughly that much.',
        'Yet the dopant is only $2 \\times 10^{15} / 5 \\times 10^{22}$ ≈ 1 atom in 25 million.',
      ],
      answer: '$n \\approx 2 \\times 10^{15}$ cm⁻³ (majority), $p = 5 \\times 10^{4}$ cm⁻³ (minority).' },
    { type: 'keys', calc: 'sq(1e10)/2e15', title: 'On the calculator: $p = n_i^2 / N_D$',
      caption: 'These powers of ten are not metric prefixes, so enter each with the EXP key (1 EXP 10, 2 EXP 15) and the calculator treats it as one number; the display reads 50000, which is $5 \\times 10^4$.' },
    { type: 'check', question: { type: 'mcq',
      q: 'Which impurity would you add to pure silicon to make **P-type** material?',
      choices: ['Boron (3 valence electrons)', 'Phosphorus (5 valence electrons)', 'Germanium (4 valence electrons)', 'Copper'], answer: 0,
      explain: 'P-type needs an **acceptor**: an atom with only three valence electrons, which leaves a bond one electron short — a hole. Boron is the standard choice. Phosphorus is a donor (N-type); germanium has four electrons and changes nothing.' } },

    { type: 'text', md:
      '## Two ways carriers move: drift and diffusion\n\n' +
      '**Drift.** Put a voltage across the crystal and the electric field pushes the carriers: free electrons drift toward the positive terminal, holes toward the negative terminal. They travel in opposite directions, but because they have opposite charges **both add to the current** in the same direction. This is the familiar kind of current you know from resistors.\n\n' +
      '**Diffusion.** Carriers also move with *no* field at all, simply because they wander randomly. If one region holds many more carriers than its neighbor, more of them wander out than wander in, so there is a net flow from the crowded region to the sparse one — like a drop of ink spreading through water. Diffusion current is what happens the moment P-type and N-type material touch, and it is the starting point of the next lesson, [the PN junction and the diode](#lesson-pn-junction-diode).' },
    { type: 'sim', id: 'silicon-lattice', params: { mode: 'pure', temp: 420, field: true }, title: 'Drift in an electric field',
      caption: 'With the voltage applied, free electrons drift toward the + plate and holes toward the − plate. Notice the holes move by electrons hopping the other way, bond to bond.' },
    { type: 'check', question: { type: 'mcq',
      q: 'A voltage is applied across a bar of silicon with the **positive** terminal on the right. Which way do the holes drift, and which way does the conventional current they carry flow?',
      choices: ['Holes drift right; their current flows right', 'Holes drift right; their current flows left', 'Holes drift left; their current flows right', 'Holes drift left; their current flows left'], answer: 3, fixedOrder: true,
      explain: 'Holes act as positive charges, so they drift toward the **negative** terminal, to the left. Conventional current is the direction positive charge moves, so their current flows to the left as well. The free electrons drift the other way, to the right, but because their charge is negative that is *also* a current to the left: the two add, they do not cancel.' } },

    { type: 'keypoints', items: [
      'Conduction needs free charges: metals have about one per atom, insulators almost none, semiconductors a small number that we can control.',
      'Silicon and germanium have four valence electrons; in the crystal each atom shares them in four covalent bonds.',
      'Heat breaks bonds and creates **electron–hole pairs**; a hole is a missing bond electron and acts as a positive carrier.',
      'Intrinsic (pure) material: $n = p = n_i$. Semiconductor resistance **falls** as temperature rises.',
      'Donors (5 valence electrons) make **N-type**: majority carriers are electrons. Acceptors (3) make **P-type**: majority carriers are holes.',
      'Doped material stays neutral; the fixed ions balance the carriers. Minority carriers obey $n \\cdot p = n_i^2$.',
      'Drift is carrier motion driven by an electric field; diffusion is motion from high to low concentration.',
    ] },
  ],
  quiz: [
    { type: 'mcq', q: 'How many valence electrons does a silicon atom have?',
      choices: ['1', '3', '4', '5'], answer: 2, fixedOrder: true,
      explain: 'Silicon (like germanium and carbon) has **four** valence electrons, which is why each atom forms four covalent bonds in the crystal.' },
    { type: 'tf', q: 'N-type silicon carries a net negative charge because it has extra free electrons.',
      answer: false,
      explain: 'Each donor that frees an electron becomes a fixed positive ion, so the material stays **neutral**. “N” only says that electrons are the majority carriers.' },
    { type: 'multi', q: 'Which of these elements act as **donors** in silicon? (Select all that apply.)',
      choices: ['Phosphorus', 'Arsenic', 'Boron', 'Antimony', 'Gallium'], answer: [0, 1, 3],
      explain: 'Donors have five valence electrons: phosphorus, arsenic and antimony. Boron and gallium have three and are acceptors.' },
    { type: 'mcq', q: 'What happens to the resistance of a piece of pure silicon as it warms up?',
      choices: ['It increases, like a metal', 'It decreases', 'It stays the same', 'It becomes infinite'], answer: 1,
      explain: 'More thermal energy breaks more bonds, so there are more electron–hole pairs to carry current. The resistance **decreases** — a negative temperature coefficient.' },
    { type: 'match', q: 'Match each term with its description.',
      pairs: [
        ['Hole', 'A missing electron in a bond that acts as a positive carrier'],
        ['Donor', 'An impurity atom that gives up a free electron'],
        ['Acceptor', 'An impurity atom that creates a hole'],
        ['Recombination', 'A free electron falling back into a hole'],
      ],
      explain: 'Holes and free electrons are the carriers; donors and acceptors are the impurities that supply them; recombination removes a pair.' },
    { type: 'order', q: 'Put these materials in order from **lowest** to **highest** resistivity.',
      items: ['Copper', 'Heavily doped silicon', 'Pure silicon', 'Glass'],
      explain: 'Copper is a metal (≈10⁻⁸ Ω·m). Doping makes silicon a fair conductor, pure silicon is poor (≈10³ Ω·m) and glass is an insulator (≈10¹² Ω·m).' },
    { type: 'numeric', q: 'Silicon is doped with $N_A = 1 \\times 10^{16}$ boron atoms per cm³. With $n_i = 1 \\times 10^{10}$ per cm³, what is the density of free electrons (per cm³)?',
      answer: 1e4, unit: '', tolerance: 0.05,
      calc: 'sq(1e10)/1e16',
      explain: 'Boron makes P-type, so $p \\approx N_A = 10^{16}$. Then $n = n_i^2/p = 10^{20}/10^{16} = $ **10⁴ per cm³** — the electrons are now the minority carriers.' },
    { type: 'mcq', q: 'In N-type silicon, the **minority** carriers are…',
      choices: ['free electrons', 'holes', 'donor ions', 'acceptor ions'], answer: 1,
      explain: 'The donors supply lots of free electrons (majority). A few holes still come from thermal pair generation — those are the minority carriers. Ions are fixed and do not carry current.' },
    { type: 'tf', q: 'Diffusion current needs an applied electric field.',
      answer: false,
      explain: 'Diffusion is driven by a **difference in concentration**: carriers spread from where they are crowded to where they are sparse, with or without a field. Drift is the field-driven kind.' },
    { type: 'gen', exercise: 'minority-carriers' },
  ],
});
