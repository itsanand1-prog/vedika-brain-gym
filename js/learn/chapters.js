// Learning chapters: a short explanation, key points and worked examples for
// each SOF Class 3-4 topic, followed by practice from the same topic.
// All text is original and is shown as plain text.
export const CHAPTERS = [
  /* ------------------------------------------------ IMO: Logical Reasoning --- */
  {
    id: 'lr-patterns', paper: 'IMO', group: 'Logical Reasoning', icon: '🔢', title: 'Patterns and series', topics: ['IMO.LR.patterns', 'NSO.LR.patterns'],
    intro: 'A pattern follows a rule. Find the rule from the first few terms, check it on every term, then use it once more.',
    points: [
      'Look at the change from each term to the next: is it the same jump every time?',
      'If the jumps are not equal, look at the jumps themselves: they may grow by the same amount (2, 4, 6…).',
      'Some patterns multiply: each term is 2 times or 3 times the one before.',
      'Picture patterns often turn a quarter turn (90°) or flip at each step.',
    ],
    examples: [
      { q: 'What comes next? 5, 9, 13, 17, ?', steps: ['Jumps: 9 − 5 = 4, 13 − 9 = 4, 17 − 13 = 4.', 'The rule is "add 4".', '17 + 4 = 21.'], ans: '21' },
      { q: 'What comes next? 2, 3, 5, 8, 12, ?', steps: ['Jumps: 1, 2, 3, 4. The jump grows by 1 each time.', 'Next jump is 5.', '12 + 5 = 17.'], ans: '17' },
    ],
  },
  {
    id: 'lr-alphabet', paper: 'IMO', group: 'Logical Reasoning', icon: '🔤', title: 'Alphabet test', topics: ['IMO.LR.alphabet', 'NSO.LR.alphabet'],
    intro: 'Know each letter\'s place: A is 1, M is 13, Z is 26. Then counting forward or back is easy.',
    points: [
      'Remember the markers: E = 5, J = 10, O = 15, T = 20, Y = 25.',
      '"To the right of" means count forward (towards Z); "to the left of" means count back (towards A).',
      'Opposite letters add to 27: A–Z (1 + 26), B–Y, M–N.',
    ],
    examples: [
      { q: 'Which letter is 4th to the right of K?', steps: ['K is letter 11.', '11 + 4 = 15.', 'Letter 15 is O.'], ans: 'O' },
      { q: 'What is the opposite letter of D?', steps: ['D is letter 4.', '27 − 4 = 23.', 'Letter 23 is W.'], ans: 'W' },
    ],
  },
  {
    id: 'lr-coding', paper: 'IMO', group: 'Logical Reasoning', icon: '🔐', title: 'Coding and decoding', topics: ['IMO.LR.coding', 'NSO.LR.coding'],
    intro: 'A code changes letters by a fixed rule. Find the rule from the example, then apply it letter by letter.',
    points: [
      'Compare each letter with its coded letter: how many places did it move, and which way?',
      'Some codes write the word backwards, or use numbers for letters (A = 1, B = 2).',
      'Always check the rule on every letter of the example before using it.',
    ],
    examples: [
      { q: 'If PEN is coded as QFO, how is CAT coded?', steps: ['P → Q, E → F, N → O: each letter moves 1 forward.', 'C → D, A → B, T → U.'], ans: 'DBU' },
      { q: 'If A = 1, B = 2, C = 3, what is the code for BAD?', steps: ['B = 2, A = 1, D = 4.'], ans: '2 1 4' },
    ],
  },
  {
    id: 'lr-ranking', paper: 'IMO', group: 'Logical Reasoning', icon: '🏁', title: 'Ranking and order', topics: ['IMO.LR.ranking', 'NSO.LR.ranking'],
    intro: 'Ranking questions ask for a position in a row or a list. Draw the row and count.',
    points: [
      'Total in a row = position from left + position from right − 1 (the person is counted twice).',
      'Position from right = total − position from left + 1.',
      'For "taller than" or "faster than" clues, write names in order on a line.',
    ],
    examples: [
      { q: 'Riya is 6th from the left and 9th from the right. How many are in the row?', steps: ['6 + 9 = 15 counts Riya twice.', '15 − 1 = 14.'], ans: '14' },
      { q: 'A is taller than B; C is shorter than B. Who is tallest?', steps: ['A > B and B > C.', 'So A > B > C.'], ans: 'A' },
    ],
  },
  {
    id: 'lr-mirror', paper: 'IMO', group: 'Logical Reasoning', icon: '🪞', title: 'Mirror and water images', topics: ['IMO.LR.mirror', 'NSO.LR.mirror'],
    intro: 'A mirror on the side swaps left and right. Water below a picture swaps top and bottom.',
    points: [
      'Mirror image (mirror on the right): the right side of the picture becomes the left side; top stays top.',
      'Water image: the top becomes the bottom; left stays left.',
      'Letters like A, H, I, M, O, T, U, V, W, X, Y look the same in a side mirror.',
      'Check one small detail (a tail, a dot) and see where it moves.',
    ],
    examples: [
      { q: 'In a mirror on the right, which way does the letter "b" look?', steps: ['The round part of b is on the right.', 'A side mirror moves it to the left.', 'It looks like "d".'], ans: 'd' },
      { q: 'In a water image, which way does the letter "M" look?', steps: ['Water swaps top and bottom.', 'The points of M now face down.', 'It looks like "W".'], ans: 'W' },
    ],
  },
  {
    id: 'lr-embedded', paper: 'IMO', group: 'Logical Reasoning', icon: '🧩', title: 'Embedded (hidden) figures', topics: ['IMO.LR.embedded', 'NSO.LR.embedded'],
    intro: 'The small figure is hidden inside a bigger one, the same size and the same way up.',
    points: [
      'Start with the most unusual part of the small figure: a sharp corner or a long line.',
      'Find that part in each big figure, then check every other line.',
      'A turned or flipped copy does not count.',
    ],
    examples: [
      { q: 'An "L" shape is hidden in a picture. Does an upside-down "L" count?', steps: ['The question asks for the same way up.', 'An upside-down L is turned.'], ans: 'No' },
      { q: 'How do you check quickly?', steps: ['Trace the small figure with your finger.', 'Lay it over each answer, line by line.'], ans: 'Trace and match' },
    ],
  },
  {
    id: 'lr-shapes', paper: 'IMO', group: 'Logical Reasoning', icon: '🔺', title: 'Shapes, solids and counting figures', topics: ['IMO.LR.shapes'],
    intro: 'Count figures in a careful order so that none is missed or counted twice.',
    points: [
      'Count small shapes first, then shapes made of 2 parts, then 3 parts, and so on.',
      'Squares in an n by n grid: 1×1 + 2×2 + … + n×n. A 3 by 3 grid has 9 + 4 + 1 = 14.',
      'A cube has 6 faces, 12 edges and 8 corners. A cuboid has the same numbers.',
      'A sphere has no flat face; a cylinder has 2; a cone has 1.',
    ],
    examples: [
      { q: 'How many squares are in a 2 by 2 grid?', steps: ['Small squares: 4.', 'Big square (the whole grid): 1.', '4 + 1 = 5.'], ans: '5' },
      { q: 'A triangle has one line from the top corner to the base. How many triangles?', steps: ['Two small triangles.', 'One big triangle.', '2 + 1 = 3.'], ans: '3' },
    ],
  },
  {
    id: 'lr-direction', paper: 'IMO', group: 'Logical Reasoning', icon: '🧭', title: 'Direction sense', topics: ['IMO.LR.direction', 'NSO.LR.direction'],
    intro: 'Draw a small compass: North up, South down, East right, West left. Follow each turn on paper.',
    points: [
      'Turning right goes clockwise: North → East → South → West.',
      'Turning left goes the other way: North → West → South → East.',
      'Two right turns (or two left turns) make you face the opposite way.',
    ],
    examples: [
      { q: 'Kabir faces East and turns left. Which way is he facing?', steps: ['Left from East goes anticlockwise.', 'East → North.'], ans: 'North' },
      { q: 'Facing North, you turn right, then right again. Which way now?', steps: ['North → East (first right).', 'East → South (second right).'], ans: 'South' },
    ],
  },
  {
    id: 'lr-combinations', paper: 'IMO', group: 'Logical Reasoning', icon: '👕', title: 'Possible combinations', topics: ['IMO.LR.combinations', 'NSO.LR.combinations'],
    intro: 'When you choose one thing from each group, multiply the number of choices.',
    points: [
      '3 shirts and 2 shorts make 3 × 2 = 6 outfits.',
      'Add a third group (2 caps) and multiply again: 6 × 2 = 12.',
      'Making a list in order helps you check small answers.',
    ],
    examples: [
      { q: '4 flavours of ice cream and 2 kinds of cone. How many choices?', steps: ['Each flavour goes with each cone.', '4 × 2 = 8.'], ans: '8' },
      { q: 'How many 2-digit numbers can you make with 1 and 2 if digits can repeat?', steps: ['First digit: 2 choices. Second digit: 2 choices.', '2 × 2 = 4: 11, 12, 21, 22.'], ans: '4' },
    ],
  },
  {
    id: 'lr-analogy', paper: 'IMO', group: 'Logical Reasoning', icon: '🔗', title: 'Analogy and classification', topics: ['IMO.LR.analogy', 'IMO.LR.grouping', 'IMO.LR.temperature'],
    intro: 'An analogy keeps the same link: "Bird is to nest as bee is to hive". Classification finds the odd one out.',
    points: [
      'Say the link in a sentence: "A bird lives in a nest." Then use the same sentence for the second pair.',
      'Number analogies often use ×, +, or "number times itself".',
      'Odd one out: find what three have in common; the fourth breaks it.',
    ],
    examples: [
      { q: 'Fish : Water :: Bird : ?', steps: ['A fish moves through water.', 'A bird moves through air.'], ans: 'Air' },
      { q: 'Odd one out: 4, 9, 16, 20', steps: ['4 = 2×2, 9 = 3×3, 16 = 4×4.', '20 is not a number times itself.'], ans: '20' },
    ],
  },
  {
    id: 'lr-clockcal', paper: 'IMO', group: 'Logical Reasoning', icon: '📅', title: 'Clock and calendar', topics: ['IMO.LR.clockcal', 'NSO.LR.clockcal'],
    intro: 'Days repeat every 7. To jump many days, take away full weeks first.',
    points: [
      'Days after: divide the number of days by 7; only the remainder moves the weekday.',
      '30 days: April, June, September, November. February has 28 (29 in a leap year). The rest have 31.',
      'On a clock the short hand shows hours; the long hand shows minutes (each number = 5 minutes).',
    ],
    examples: [
      { q: 'Today is Monday. What day is it after 16 days?', steps: ['16 = 2 weeks + 2 days.', 'Two days after Monday is Wednesday.'], ans: 'Wednesday' },
      { q: 'The long hand is on 9 and the short hand is just before 4. What time is it?', steps: ['Long hand on 9: 45 minutes.', 'Short hand has not reached 4: hour is 3.'], ans: '3:45' },
    ],
  },

  /* ---------------------------------------------- IMO: Mathematical Reasoning --- */
  {
    id: 'mr-numerals', paper: 'IMO', group: 'Mathematical Reasoning', icon: '🔟', title: 'Numerals, place value and Roman numerals', topics: ['IMO.MR.numerals'],
    intro: 'Each digit has a face value (the digit itself) and a place value (digit × its place).',
    points: [
      'Places from the right: ones, tens, hundreds, thousands, ten thousands.',
      'In 47,305 the place value of 7 is 7,000; its face value is 7.',
      'Roman numerals: I = 1, V = 5, X = 10, L = 50. A smaller numeral before a bigger one is subtracted: IV = 4, IX = 9, XL = 40.',
    ],
    examples: [
      { q: 'Place value of 6 in 36,214?', steps: ['6 is in the thousands place.', '6 × 1,000 = 6,000.'], ans: '6,000' },
      { q: 'Write 29 in Roman numerals.', steps: ['29 = 20 + 9.', '20 = XX, 9 = IX.'], ans: 'XXIX' },
    ],
  },
  {
    id: 'mr-numbersense', paper: 'IMO', group: 'Mathematical Reasoning', icon: '⚖️', title: 'Comparing, ordering and rounding', topics: ['IMO.MR.numbersense'],
    intro: 'Compare numbers from the left. Round by looking at the next digit to the right.',
    points: [
      'More digits means a bigger whole number. Same number of digits: compare from the left.',
      'Rounding to the nearest 10/100/1000: look at the digit after that place. 5 or more rounds up.',
      'Successor = number + 1; predecessor = number − 1.',
    ],
    examples: [
      { q: 'Round 4,768 to the nearest hundred.', steps: ['Hundreds digit is 7; the next digit is 6.', '6 is 5 or more, so round up.'], ans: '4,800' },
      { q: 'Which is greater: 38,912 or 38,921?', steps: ['3, 8 and 9 match.', 'Next: 1 vs 2. 2 is bigger.'], ans: '38,921' },
    ],
  },
  {
    id: 'mr-operations', paper: 'IMO', group: 'Mathematical Reasoning', icon: '➕', title: 'Addition, subtraction, multiplication, division', topics: ['IMO.MR.operations', 'IMO.EM.operations'],
    intro: 'Work column by column from the ones place. Check your answer with the opposite operation.',
    points: [
      'Carry in addition when a column makes 10 or more; borrow in subtraction when the top digit is smaller.',
      'To multiply by a 2-digit number, multiply by the ones and by the tens separately, then add.',
      'Division: dividend = divisor × quotient + remainder, and the remainder is always smaller than the divisor.',
    ],
    examples: [
      { q: '234 × 12 = ?', steps: ['234 × 2 = 468.', '234 × 10 = 2,340.', '468 + 2,340 = 2,808.'], ans: '2,808' },
      { q: '125 ÷ 4 = ? (quotient and remainder)', steps: ['4 × 31 = 124.', '125 − 124 = 1.'], ans: 'Quotient 31, remainder 1' },
    ],
  },
  {
    id: 'mr-factors', paper: 'IMO', group: 'Mathematical Reasoning', icon: '✖️', title: 'Factors and multiples', topics: ['IMO.MR.factors'],
    intro: 'A factor divides a number exactly. A multiple is the number times 1, 2, 3, …',
    points: [
      'Factors of 12: 1, 2, 3, 4, 6, 12.',
      'Multiples of 4: 4, 8, 12, 16, …',
      'The smallest common multiple of two numbers is the first number in both lists.',
    ],
    examples: [
      { q: 'Is 7 a factor of 42?', steps: ['42 ÷ 7 = 6 with nothing left over.'], ans: 'Yes' },
      { q: 'Smallest common multiple of 4 and 6?', steps: ['Multiples of 4: 4, 8, 12.', 'Multiples of 6: 6, 12.', '12 is in both.'], ans: '12' },
    ],
  },
  {
    id: 'mr-fractions', paper: 'IMO', group: 'Mathematical Reasoning', icon: '🍕', title: 'Fractions', topics: ['IMO.MR.fractions', 'IMO.EM.fractions'],
    intro: 'A fraction shows equal parts of a whole: the bottom number is how many parts, the top is how many we take.',
    points: [
      'To find 3/4 of 20: divide by 4 (5), then multiply by 3 (15).',
      'Equal fractions: multiply top and bottom by the same number: 1/2 = 2/4 = 3/6.',
      'Same bottoms: bigger top is bigger. Same tops: bigger bottom is smaller.',
      'Add fractions with the same bottom by adding the tops: 2/7 + 3/7 = 5/7.',
    ],
    examples: [
      { q: 'What is 2/5 of 35?', steps: ['35 ÷ 5 = 7.', '7 × 2 = 14.'], ans: '14' },
      { q: 'Which is bigger: 1/3 or 1/5?', steps: ['Same tops.', 'Cutting into 3 parts gives bigger pieces than 5 parts.'], ans: '1/3' },
    ],
  },
  {
    id: 'mr-measure', paper: 'IMO', group: 'Mathematical Reasoning', icon: '📏', title: 'Length, weight and capacity', topics: ['IMO.MR.conversions', 'IMO.MR.weight', 'IMO.MR.capacity', 'IMO.EM.length', 'IMO.EM.weight', 'IMO.EM.capacity'],
    intro: 'Change everything to the smaller unit first, work it out, then change back.',
    points: [
      '1 km = 1,000 m; 1 m = 100 cm; 1 cm = 10 mm.',
      '1 kg = 1,000 g; 1 L = 1,000 mL.',
      'To change big units to small, multiply; small to big, divide.',
    ],
    examples: [
      { q: '3 kg 250 g = ? g', steps: ['3 kg = 3,000 g.', '3,000 + 250 = 3,250.'], ans: '3,250 g' },
      { q: '5 m 20 cm − 2 m 70 cm = ?', steps: ['520 cm − 270 cm = 250 cm.', '250 cm = 2 m 50 cm.'], ans: '2 m 50 cm' },
    ],
  },
  {
    id: 'mr-time', paper: 'IMO', group: 'Mathematical Reasoning', icon: '⏰', title: 'Time', topics: ['IMO.MR.time', 'IMO.EM.time'],
    intro: 'Add hours and minutes separately; 60 minutes make 1 hour.',
    points: [
      '1 hour = 60 minutes; 1 day = 24 hours.',
      '24-hour clock: after 12 noon, subtract 12 to get pm time (15:30 = 3:30 pm).',
      'To find how long, count to the next full hour, then the hours, then the minutes left.',
    ],
    examples: [
      { q: 'A class starts at 10:40 am and lasts 50 minutes. When does it end?', steps: ['10:40 + 20 minutes = 11:00.', '30 minutes more: 11:30.'], ans: '11:30 am' },
      { q: 'How long is it from 9:15 am to 1:45 pm?', steps: ['9:15 to 1:15 = 4 hours.', '1:15 to 1:45 = 30 minutes.'], ans: '4 h 30 min' },
    ],
  },
  {
    id: 'mr-money', paper: 'IMO', group: 'Mathematical Reasoning', icon: '💰', title: 'Money', topics: ['IMO.MR.money', 'IMO.EM.money'],
    intro: '₹1 = 100 paise. Work in paise for exact answers, then write rupees with two decimal places.',
    points: [
      '₹12.50 = 1,250 paise.',
      'Total cost = number of items × price of one.',
      'Change = money given − total cost.',
    ],
    examples: [
      { q: '3 pens cost ₹15.50 each. Total?', steps: ['1,550 paise × 3 = 4,650 paise.', '4,650 paise = ₹46.50.'], ans: '₹46.50' },
      { q: 'You pay ₹100 for a ₹62.75 book. Change?', steps: ['10,000 − 6,275 = 3,725 paise.'], ans: '₹37.25' },
    ],
  },
  {
    id: 'mr-perimeter', paper: 'IMO', group: 'Mathematical Reasoning', icon: '🟩', title: 'Perimeter and geometry', topics: ['IMO.MR.perimeter', 'IMO.MR.geometry', 'IMO.EM.perimeter', 'IMO.EM.geometry'],
    intro: 'Perimeter is the distance all the way around a shape.',
    points: [
      'Rectangle: 2 × (length + width). Square: 4 × side.',
      'For an L-shape with right angles, the missing sides add up to the opposite long sides.',
      'Solids: cube 6 faces, 12 edges, 8 corners; triangular prism 5 faces, 9 edges, 6 corners.',
    ],
    examples: [
      { q: 'Rectangle 9 cm by 4 cm. Perimeter?', steps: ['9 + 4 = 13.', '2 × 13 = 26.'], ans: '26 cm' },
      { q: 'A square has perimeter 36 cm. Side?', steps: ['36 ÷ 4 = 9.'], ans: '9 cm' },
    ],
  },
  {
    id: 'mr-symmetry', paper: 'IMO', group: 'Mathematical Reasoning', icon: '🦋', title: 'Symmetry', topics: ['IMO.MR.symmetry'],
    intro: 'A line of symmetry folds a shape into two halves that match exactly.',
    points: [
      'Square: 4 lines. Rectangle: 2. Equilateral triangle: 3. Regular hexagon: 6.',
      'A circle has very many lines of symmetry.',
      'A scalene triangle (all sides different) has none.',
    ],
    examples: [
      { q: 'How many lines of symmetry does the letter H have?', steps: ['A vertical fold matches left and right.', 'A horizontal fold matches top and bottom.'], ans: '2' },
      { q: 'Does the letter F have a line of symmetry?', steps: ['No fold makes the halves match.'], ans: 'No' },
    ],
  },
  {
    id: 'mr-data', paper: 'IMO', group: 'Mathematical Reasoning', icon: '📊', title: 'Data handling', topics: ['IMO.MR.data', 'IMO.EM.data'],
    intro: 'Read the key first: in a pictograph one symbol may stand for 2, 5 or 10 things.',
    points: [
      'Pictograph: number of symbols × value of one symbol.',
      'Bar graph: read the top of each bar against the scale on the side.',
      '"How many more" means subtract; "altogether" means add.',
    ],
    examples: [
      { q: 'Each ⭐ = 5 children. Cricket has 6 stars. How many children?', steps: ['6 × 5 = 30.'], ans: '30' },
      { q: 'Bars show 25 and 40. How many more in the second?', steps: ['40 − 25 = 15.'], ans: '15' },
    ],
  },
  {
    id: 'ach-imo', paper: 'IMO', group: 'Achievers', icon: '🏆', title: 'Achievers: multi-step problems', topics: ['IMO.ACH.multistep'],
    intro: 'Achievers questions need two or three steps. Write each step on its own line.',
    points: [
      'Read the question twice and underline what is asked.',
      'Work backwards when you know the end result ("I think of a number…").',
      'Check the answer by putting it back into the story.',
    ],
    examples: [
      { q: 'A number × 4, then + 9, gives 45. What is the number?', steps: ['Undo + 9: 45 − 9 = 36.', 'Undo × 4: 36 ÷ 4 = 9.', 'Check: 9 × 4 + 9 = 45.'], ans: '9' },
      { q: 'Sum of two numbers is 30; one is 6 more than the other. Bigger number?', steps: ['(30 + 6) ÷ 2 = 18.', 'Check: 18 + 12 = 30 and 18 − 12 = 6.'], ans: '18' },
    ],
  },

  /* ------------------------------------------------------------ NSO: Science --- */
  {
    id: 'sci-plants', paper: 'NSO', group: 'Science', icon: '🌱', title: 'Plants', topics: ['NSO.SCI.plants', 'NSO.ACH.plants'],
    intro: 'Plants make their own food in their leaves using sunlight, water and carbon dioxide.',
    points: [
      'Roots hold the plant and take in water and minerals; the stem carries water up and food down.',
      'Leaves have chlorophyll (green) and tiny pores called stomata for gases.',
      'Plants are herbs, shrubs, trees, climbers (weak stems, use support) and creepers (spread on the ground).',
      'Seeds spread by wind (cotton), water (coconut), animals (xanthium) and by bursting (pea pods).',
    ],
    examples: [
      { q: 'Why does a plant kept in a dark room turn pale?', steps: ['Leaves need sunlight to make food and chlorophyll.', 'Without light, the plant cannot make enough food.'], ans: 'No sunlight, so little food and chlorophyll' },
      { q: 'We eat which part of a carrot?', steps: ['A carrot stores food underground in a thick root.'], ans: 'Root' },
    ],
  },
  {
    id: 'sci-animals', paper: 'NSO', group: 'Science', icon: '🐘', title: 'Animals', topics: ['NSO.SCI.animals', 'NSO.ACH.animals'],
    intro: 'Animals differ in what they eat, how they breathe, how they move and where they live.',
    points: [
      'Herbivores eat plants (cow), carnivores eat animals (lion), omnivores eat both (bear, crow).',
      'Fish breathe with gills, earthworms through moist skin, mammals with lungs (even whales).',
      'Mammals give birth to young ones; birds, most reptiles, frogs and insects lay eggs.',
      'Insects have six legs; spiders have eight and are not insects.',
    ],
    examples: [
      { q: 'A dolphin lives in water. How does it breathe?', steps: ['A dolphin is a mammal.', 'It comes up to breathe air with lungs through a blowhole.'], ans: 'With lungs' },
      { q: 'Is a frog a reptile or an amphibian?', steps: ['Frogs live on land and in water and have moist skin.'], ans: 'Amphibian' },
    ],
  },
  {
    id: 'sci-birds', paper: 'NSO', group: 'Science', icon: '🐦', title: 'Birds', topics: ['NSO.SCI.birds'],
    intro: 'Birds\' beaks, feet and nests suit the food they eat and the place they live.',
    points: [
      'Beaks: hooked to tear meat (eagle), long thin to sip nectar (sunbird), strong pointed to drill wood (woodpecker).',
      'Feet: webbed for swimming (duck), sharp talons to catch prey (eagle), for perching (sparrow).',
      'The weaver bird weaves a hanging nest; the koel lays eggs in a crow\'s nest.',
    ],
    examples: [
      { q: 'Why does a duck have webbed feet?', steps: ['The skin between its toes pushes water like a paddle.'], ans: 'To swim' },
      { q: 'Which bird cannot fly but runs very fast?', steps: ['It is the largest bird and too heavy to fly.'], ans: 'Ostrich' },
    ],
  },
  {
    id: 'sci-food', paper: 'NSO', group: 'Science', icon: '🍎', title: 'Food and digestion', topics: ['NSO.SCI.food', 'NSO.ACH.food'],
    intro: 'Food gives energy, helps us grow and keeps us healthy. Digestion breaks food into tiny parts the body can use.',
    points: [
      'Carbohydrates and fats give energy; proteins build the body; vitamins and minerals protect it.',
      'Vitamin C (amla, oranges) prevents scurvy; vitamin D (sunlight) keeps bones strong.',
      'Digestion: mouth → food pipe → stomach → small intestine (absorbs food) → large intestine.',
      'Teeth: incisors cut, canines tear, molars grind. Children have 20 milk teeth.',
    ],
    examples: [
      { q: 'Which food group should a child eat more of to grow?', steps: ['Body-building foods are proteins: pulses, milk, eggs.'], ans: 'Proteins' },
      { q: 'Where is most food absorbed into the blood?', steps: ['The small intestine is long and folded.'], ans: 'Small intestine' },
    ],
  },
  {
    id: 'sci-needs', paper: 'NSO', group: 'Science', icon: '🏠', title: 'Housing and clothing', topics: ['NSO.SCI.needs'],
    intro: 'People build houses and wear clothes that suit the weather where they live.',
    points: [
      'Sloping roofs for heavy rain and snow; stilt houses where there are floods; igloos of snow in icy lands.',
      'Cotton is cool for summer; wool keeps us warm in winter; raincoats keep us dry.',
      'Fibres from plants: cotton, jute. From animals: wool (sheep), silk (silkworm). Man-made: nylon.',
    ],
    examples: [
      { q: 'Why are houses in Assam often built on stilts?', steps: ['The area floods in heavy rain.', 'Stilts keep the house above the water.'], ans: 'To stay above flood water' },
      { q: 'Which fibre comes from a cocoon?', steps: ['Silkworms spin cocoons of silk thread.'], ans: 'Silk' },
    ],
  },
  {
    id: 'sci-matter', paper: 'NSO', group: 'Science', icon: '🧊', title: 'Matter and materials', topics: ['NSO.SCI.matter', 'NSO.ACH.matter'],
    intro: 'Everything is made of matter: solids, liquids and gases. Heating and cooling change one into another.',
    points: [
      'Melting: solid → liquid. Evaporation: liquid → gas. Condensation: gas → liquid. Freezing: liquid → solid.',
      'Soluble things dissolve in water (sugar, salt); insoluble ones do not (sand, chalk).',
      'Separate: filtration (sand from water), magnet (iron filings), evaporation (salt from salt water).',
      'Magnets attract iron, nickel and cobalt.',
    ],
    examples: [
      { q: 'How can you get salt back from salt water?', steps: ['Heat the water until it evaporates.', 'The salt is left behind.'], ans: 'Evaporation' },
      { q: 'Why do water drops form outside a cold glass?', steps: ['Water vapour in the air cools on the glass.', 'It turns into liquid: condensation.'], ans: 'Condensation' },
    ],
  },
  {
    id: 'sci-force', paper: 'NSO', group: 'Science', icon: '⚙️', title: 'Force, work and energy', topics: ['NSO.SCI.force', 'NSO.ACH.force'],
    intro: 'A force is a push or a pull. Forces start, stop or change the direction or shape of things.',
    points: [
      'Gravity pulls things towards the Earth.',
      'Friction slows things down; rough surfaces have more friction. Rollers and oil reduce it.',
      'Simple machines: lever (seesaw), pulley (flagpole), inclined plane (ramp), wheel and axle.',
      'Moving things have energy of motion; the Sun is our main natural source of light and heat.',
    ],
    examples: [
      { q: 'Why is it hard to walk on a wet, soapy floor?', steps: ['Soap makes the floor smooth.', 'Less friction means our feet slip.'], ans: 'Less friction' },
      { q: 'Which simple machine is a ramp?', steps: ['A sloping surface used to move loads up.'], ans: 'Inclined plane' },
    ],
  },
  {
    id: 'sci-environment', paper: 'NSO', group: 'Science', icon: '🌍', title: 'Our environment, water and air', topics: ['NSO.SCI.environment', 'NSO.SCI.water', 'NSO.SCI.air', 'NSO.ACH.environment'],
    intro: 'Living things depend on each other and on clean air, water and soil.',
    points: [
      'Food chain: plant (producer) → plant-eater → meat-eater. Remove one link and the others change.',
      'Air pollution comes from smoke; water pollution from waste in rivers.',
      'The 3 Rs: Reduce, Reuse, Recycle. Peels rot (biodegradable); plastic does not.',
      'Most of Earth\'s water is salty ocean water; boiling makes drinking water safer.',
    ],
    examples: [
      { q: 'In grass → deer → tiger, what happens to grass if deer disappear?', steps: ['Nothing eats the grass.', 'The grass grows more.'], ans: 'Grass increases' },
      { q: 'Using an old jar as a pen stand is which R?', steps: ['Using a thing again.'], ans: 'Reuse' },
    ],
  },
  {
    id: 'sci-earth', paper: 'NSO', group: 'Science', icon: '🪐', title: 'Earth and universe', topics: ['NSO.SCI.earth', 'NSO.ACH.earth'],
    intro: 'The Earth spins on its axis and travels around the Sun. The Moon travels around the Earth.',
    points: [
      'One spin of the Earth takes a day and causes day and night.',
      'One trip around the Sun takes about 365 days: a year.',
      'The Sun is a star; the Moon shines by reflecting sunlight.',
      'Mars is the Red Planet; Jupiter is the largest planet.',
    ],
    examples: [
      { q: 'Why is it night in America when it is day in India?', steps: ['The Earth spins.', 'India faces the Sun while America faces away.'], ans: 'They are on opposite sides' },
      { q: 'Is the Moon a star?', steps: ['It has no light of its own.'], ans: 'No, it reflects sunlight' },
    ],
  },
  {
    id: 'sci-body', paper: 'NSO', group: 'Science', icon: '🫀', title: 'Human body and safety', topics: ['NSO.SCI.body', 'NSO.SCI.transport'],
    intro: 'Organs work together to keep us alive; safety rules keep us from harm.',
    points: [
      'Heart pumps blood; lungs take in air; the skull protects the brain; ribs protect heart and lungs.',
      'Sense organs: eyes, ears, nose, tongue, skin.',
      'Road safety: red means stop, cross at the zebra crossing, walk on the footpath.',
    ],
    examples: [
      { q: 'Which bones protect the heart?', steps: ['The rib cage surrounds the heart and lungs.'], ans: 'Ribs' },
      { q: 'The signal shows yellow. What should a car do?', steps: ['Yellow means get ready to stop.'], ans: 'Slow down and get ready to stop' },
    ],
  },
  {
    id: 'sci-lightsound', paper: 'NSO', group: 'Science', icon: '💡', title: 'Light and sound', topics: ['NSO.SCI.lightsound'],
    intro: 'Light travels in straight lines; sound is made by vibrations.',
    points: [
      'A shadow forms when an object blocks light.',
      'Things that give their own light: the Sun, a bulb, a candle, a glow-worm. The Moon and mirrors only reflect.',
      'Sound needs something to travel through: air, water or solids.',
    ],
    examples: [
      { q: 'Why is your shadow longest in the evening?', steps: ['The Sun is low in the sky.', 'Light comes from the side and stretches the shadow.'], ans: 'The Sun is low' },
      { q: 'What makes the sound of a drum?', steps: ['The drum skin vibrates when hit.'], ans: 'Vibration' },
    ],
  },
  {
    id: 'lr-nso', paper: 'NSO', group: 'Logical Reasoning', icon: '🧠', title: 'NSO Logical Reasoning', topics: ['NSO.LR.patterns', 'NSO.LR.alphabet', 'NSO.LR.coding', 'NSO.LR.ranking', 'NSO.LR.direction', 'NSO.LR.mirror', 'NSO.LR.embedded', 'NSO.LR.combinations', 'NSO.LR.clockcal'],
    intro: 'The NSO paper has 5 reasoning questions. They use the same skills as the IMO reasoning chapters.',
    points: [
      'Revise these IMO chapters: Patterns, Alphabet test, Coding, Ranking, Direction, Mirror images, Hidden figures.',
      'Draw small diagrams: a row of names, a compass, a number line.',
      'Check each answer choice against the rule before choosing.',
    ],
    examples: [
      { q: 'If 2 → 4 and 5 → 10, what does 7 become?', steps: ['Each number is doubled.', '7 × 2 = 14.'], ans: '14' },
      { q: 'Which letter comes 3rd after P?', steps: ['P is 16.', '16 + 3 = 19, which is S.'], ans: 'S' },
    ],
  },
];

export const chapterById = (id) => CHAPTERS.find((c) => c.id === id);
