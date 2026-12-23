// Treasure puzzles: prize problems that unlock as sessions are completed
// (one after the 1st session, then one every 2 sessions). Correct answer first
// in `opts`; the screen shuffles them. All original.
export const PUZZLES = [
  { id: 'p01', title: 'The secret number', q: 'I am a number. Add 7 to me, then double the answer. You get 30. What number am I?', opts: ['8', '11', '23', '4'], hint: 'Undo the steps backwards: what was the number before doubling?', sol: 'Before doubling it was 30 ÷ 2 = 15. Before adding 7 it was 15 − 7 = 8.' },
  { id: 'p02', title: 'Farm legs', q: 'A farm has hens and cows. There are 10 heads and 28 legs. How many cows are there?', opts: ['4', '6', '5', '3'], hint: 'If all 10 were hens, how many legs would there be?', sol: '10 hens would have 20 legs. There are 8 more legs; each cow adds 2 extra legs, so 8 ÷ 2 = 4 cows. Check: 4 × 4 + 6 × 2 = 16 + 12 = 28.' },
  { id: 'p03', title: 'Magic square', q: 'The numbers 1 to 9 are placed in a 3 by 3 square so that every row, column and diagonal adds to 15. Which number must be in the centre?', opts: ['5', '9', '1', '6'], hint: 'The centre number is in 4 lines at once. Which number is in the middle of 1 to 9?', sol: 'The centre is 5. Pairs on opposite sides of the centre must add to 10 (1 + 9, 2 + 8, 3 + 7, 4 + 6), and 5 + 10 = 15.' },
  { id: 'p04', title: 'Handshakes', q: 'Five friends meet. Each friend shakes hands once with every other friend. How many handshakes are there?', opts: ['10', '20', '25', '5'], hint: 'The first friend shakes 4 hands. How many new handshakes does the second friend make?', sol: '4 + 3 + 2 + 1 = 10 handshakes.' },
  { id: 'p05', title: 'The slow snail', q: 'A snail climbs a 10 m wall. Each day it climbs up 3 m, and each night it slides down 2 m. On which day does it reach the top?', opts: ['Day 8', 'Day 10', 'Day 7', 'Day 9'], hint: 'Each full day and night it gains only 1 m. But on the last day it does not slide back.', sol: 'After 7 days and nights it is at 7 m. On day 8 it climbs 3 m to reach 10 m, the top.' },
  { id: 'p06', title: 'Ages', q: 'Asha is 4 years older than Ravi. In 3 years, their ages will add up to 30. How old is Ravi now?', opts: ['10', '12', '8', '13'], hint: 'In 3 years both are 3 years older, so their ages now add up to 30 − 6.', sol: 'Now the ages add up to 30 − 6 = 24. Asha is 4 more, so Ravi is (24 − 4) ÷ 2 = 10 and Asha is 14.' },
  { id: 'p07', title: 'Coin purse', q: 'Riya has 8 coins. Each coin is either ₹2 or ₹5. Together they make ₹28. How many ₹5 coins does Riya have?', opts: ['4', '3', '5', '2'], hint: 'If all 8 were ₹2 coins, how much money would that be?', sol: '8 × ₹2 = ₹16. Each ₹5 coin adds ₹3 more. ₹28 − ₹16 = ₹12, and 12 ÷ 3 = 4. Check: 4 × 5 + 4 × 2 = 28.' },
  { id: 'p08', title: 'Rabbit numbers', q: 'What comes next? 1, 1, 2, 3, 5, 8, 13, ?', opts: ['21', '18', '20', '26'], hint: 'Look at the two numbers just before each number.', sol: 'Each number is the sum of the two before it: 8 + 13 = 21.' },
  { id: 'p09', title: 'Clock chimes', q: 'A clock strikes once at 1 o\'clock, twice at 2 o\'clock, and so on up to 12 times at 12 o\'clock. How many strikes is that from 1 o\'clock to 12 o\'clock?', opts: ['78', '66', '72', '144'], hint: 'Pair the numbers: 1 + 12, 2 + 11, …', sol: '1 + 12 = 13, 2 + 11 = 13, and so on: 6 pairs of 13 = 78.' },
  { id: 'p10', title: 'Yesterday', q: 'The day after tomorrow is Friday. What day was yesterday?', opts: ['Tuesday', 'Wednesday', 'Monday', 'Thursday'], hint: 'First find today.', sol: 'If the day after tomorrow is Friday, today is Wednesday. So yesterday was Tuesday.' },
  { id: 'p11', title: 'Fruit balance', q: '3 apples weigh the same as 2 oranges. 4 oranges weigh 600 g. How much does one apple weigh?', opts: ['100 g', '150 g', '200 g', '75 g'], hint: 'Find the weight of one orange first.', sol: 'One orange is 600 ÷ 4 = 150 g. Two oranges are 300 g, which equals 3 apples, so one apple is 100 g.' },
  { id: 'p12', title: 'Digit sum', q: 'What is the largest 3-digit number whose digits add up to 10?', opts: ['910', '901', '730', '820'], hint: 'Make the hundreds digit as big as you can.', sol: 'The hundreds digit can be 9, leaving 1 for the other two digits. 910 is larger than 901.' },
  { id: 'p13', title: 'Ribbon cuts', q: 'A ribbon is cut into 6 equal pieces. How many cuts are needed?', opts: ['5', '6', '7', '3'], hint: 'Try it with 2 pieces first.', sol: '2 pieces need 1 cut, 3 pieces need 2 cuts: always one fewer cut than pieces. 6 pieces need 5 cuts.' },
  { id: 'p14', title: 'Seating row', q: 'Four friends sit in a row. Diya is at the left end. Arjun sits between Diya and Kabir. Meera sits to the right of Kabir. Who is at the right end?', opts: ['Meera', 'Kabir', 'Arjun', 'Diya'], hint: 'Draw four chairs and fill them from the left.', sol: 'From the left: Diya, Arjun, Kabir, Meera. Meera is at the right end.' },
  { id: 'p15', title: 'Page digits', q: 'A book has pages numbered 1 to 50. How many times is the digit 3 printed?', opts: ['15', '14', '13', '16'], hint: 'Count 3s in the ones place, then in the tens place.', sol: 'Ones place: 3, 13, 23, 33, 43 (5 times). Tens place: 30 to 39 (10 times). Total 15.' },
];

/** Puzzle i (0-based) unlocks after 2i + 1 completed sessions. */
export const unlockAt = (i) => 2 * i + 1;

/** Detective grids: logic-grid treasure puzzles (fixed seeds, so each one is the
 * same puzzle every time). Grid g unlocks after 2g + 2 completed sessions, in
 * between the puzzles above. */
export const GRIDS = [
  { id: 'g01', level: 2, seed: 101 }, { id: 'g02', level: 3, seed: 202 }, { id: 'g03', level: 4, seed: 303 },
  { id: 'g04', level: 4, seed: 404 }, { id: 'g05', level: 5, seed: 505 }, { id: 'g06', level: 5, seed: 606 },
  { id: 'g07', level: 6, seed: 707 }, { id: 'g08', level: 6, seed: 808 }, { id: 'g09', level: 7, seed: 909 },
  { id: 'g10', level: 7, seed: 1010 },
].map((g, i) => ({ ...g, title: `Detective grid ${i + 1}` }));
export const gridUnlockAt = (i) => 2 * i + 2;

/** Number and strategy challenges: fixed Mini Sudokus and Stone Take-away games
 * against a careful bird. Challenge c unlocks after 4c + 3 completed sessions. */
export const SPECIALS = [
  { id: 's01', kind: 'sudoku', level: 2, seed: 11 }, { id: 't01', kind: 'takeaway', level: 3, seed: 21 },
  { id: 's02', kind: 'sudoku', level: 3, seed: 12 }, { id: 't02', kind: 'takeaway', level: 4, seed: 22 },
  { id: 's03', kind: 'sudoku', level: 4, seed: 13 }, { id: 's04', kind: 'sudoku', level: 5, seed: 14 },
  { id: 't03', kind: 'takeaway', level: 5, seed: 23 }, { id: 's05', kind: 'sudoku', level: 5, seed: 15 },
  { id: 't04', kind: 'takeaway', level: 6, seed: 24 }, { id: 's06', kind: 'sudoku', level: 6, seed: 16 },
].map((c) => ({ ...c, title: c.kind === 'sudoku' ? `Sudoku ${c.id.slice(1) * 1}` : `Beat the bird ${c.id.slice(1) * 1}` }));
export const specialUnlockAt = (i) => 4 * i + 3;
