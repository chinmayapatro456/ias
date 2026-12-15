/* ==========================================================================
   Math — formula & concept reference for CSAT Paper II (quantitative aptitude)
   Plain browser global, no build step: window.MATH_DATA

   Shape
     topics[]            one per subject group, in the order they are rendered
       id                anchor + chip id (also the #hash in the URL)
       title             section heading
       eyebrow           the mono label above the heading
       blurb             one line saying what the group covers
       formulas[]
         name            the formula's name
         formula         the statement, as HTML (sup/sub allowed, no scripts)
         note            when to use it, or the trap it guards against
         example
           q             the worked example's question
           steps[]       one string per step, plain text
           answer        the final answer, set in the answer slot

   Every worked example was checked by script against the arithmetic it
   states; see CHANGELOG.md. Nothing here is CSAT-official — it is a revision
   sheet, and the CSAT page holds the actual question bank.
   ========================================================================== */

window.MATH_DATA = {
  updated: "15 Dec 2026",

  topics: [
    /* ------------------------------------------------------------------ */
    {
      id: "number-system",
      title: "Number system",
      eyebrow: "Divisibility · factors · HCF–LCM · remainders",
      blurb: "The rules that let you rule out three options in ten seconds.",
      formulas: [
        {
          name: "Divisibility tests",
          formula:
            "2 → last digit even · 3 → digit sum ÷ 3 · 4 → last 2 digits ÷ 4 · 5 → ends 0 or 5 · " +
            "6 → ÷ 2 and ÷ 3 · 8 → last 3 digits ÷ 8 · 9 → digit sum ÷ 9 · " +
            "11 → (alternate digits) − (the rest) ÷ 11",
          note: "Test the smaller divisors first: 2 and 5 by eye, then 3 and 9 by digit sum, then 11. A number divisible by 9 is always divisible by 3, never the reverse.",
          example: {
            q: "Is 2,64,528 divisible by 3, 8, 9 and 11?",
            steps: [
              "Digit sum = 2 + 6 + 4 + 5 + 2 + 8 = 27 → divisible by 3 and by 9.",
              "Last three digits 528; 528 ÷ 8 = 66 → divisible by 8.",
              "Alternate sums: 8 + 5 + 4 = 17 and 2 + 6 + 2 = 10; difference 7 → not divisible by 11."
            ],
            answer: "By 3, 8 and 9 — not by 11."
          }
        },
        {
          name: "Number of divisors",
          formula:
            "If N = p<sup>a</sup> · q<sup>b</sup> · r<sup>c</sup>, then d(N) = (a + 1)(b + 1)(c + 1)",
          note: "Prime-factorise first, then add one to each exponent and multiply. The same count answers 'in how many ways can N be written as a product of two factors' — halve it, rounding up if N is a perfect square.",
          example: {
            q: "How many factors does 360 have?",
            steps: [
              "360 = 2<sup>3</sup> · 3<sup>2</sup> · 5<sup>1</sup>.",
              "d(360) = (3 + 1)(2 + 1)(1 + 1) = 4 × 3 × 2."
            ],
            answer: "24 factors"
          }
        },
        {
          name: "Sum of divisors",
          formula:
            "σ(N) = (p<sup>a+1</sup> − 1)/(p − 1) × (q<sup>b+1</sup> − 1)/(q − 1) × …",
          note: "One geometric series per prime factor. For 360 the three series are 1+2+4+8 = 15, 1+3+9 = 13 and 1+5 = 6.",
          example: {
            q: "Find the sum of all factors of 360.",
            steps: [
              "360 = 2<sup>3</sup> · 3<sup>2</sup> · 5.",
              "(2<sup>4</sup> − 1)/(2 − 1) = 15; (3<sup>3</sup> − 1)/(3 − 1) = 13; (5<sup>2</sup> − 1)/(5 − 1) = 6.",
              "σ = 15 × 13 × 6."
            ],
            answer: "1,170"
          }
        },
        {
          name: "HCF, LCM and the product rule",
          formula: "HCF(a, b) × LCM(a, b) = a × b",
          note: "True for two numbers only — never extend it to three. It converts a 'product of two numbers' question into one division.",
          example: {
            q: "Two numbers are 24 and 36. Verify the rule.",
            steps: ["HCF = 12 and LCM = 72.", "12 × 72 = 864 and 24 × 36 = 864."],
            answer: "864 = 864, so the rule holds"
          }
        },
        {
          name: "HCF and LCM of fractions",
          formula:
            "HCF = HCF(numerators) / LCM(denominators) · LCM = LCM(numerators) / HCF(denominators)",
          note: "Convert every fraction to its lowest terms before applying — a common fraction in the list breaks the answer.",
          example: {
            q: "Find the HCF and LCM of 2/3, 8/9 and 64/81.",
            steps: [
              "HCF(2, 8, 64) = 2 and LCM(3, 9, 81) = 81 → HCF = 2/81.",
              "LCM(2, 8, 64) = 64 and HCF(3, 9, 81) = 3 → LCM = 64/3."
            ],
            answer: "HCF = 2/81, LCM = 64/3"
          }
        },
        {
          name: "Remainder of a power (cyclicity)",
          formula: "a<sup>n</sup> mod m — reduce a mod m, then follow the cycle of its powers",
          note: "Powers of a number modulo m repeat in a cycle of at most 4. Divide the exponent by the cycle length; the remainder picks the term. Remainder 0 means the last term of the cycle.",
          example: {
            q: "What is the remainder when 7<sup>84</sup> is divided by 5?",
            steps: [
              "7 ≡ 2 (mod 5), so work with 2<sup>84</sup>.",
              "Powers of 2 mod 5: 2, 4, 3, 1 — a cycle of 4.",
              "84 ÷ 4 leaves remainder 0 → take the last term of the cycle, 1."
            ],
            answer: "1"
          }
        },
        {
          name: "Unit digit of a power",
          formula:
            "2, 3, 7, 8 → cycle of 4 · 4, 9 → cycle of 2 · 0, 1, 5, 6 → always themselves",
          note: "Write the last digit's power cycle, divide the exponent by the cycle length, and count off the remainder. A remainder of 0 is the last member of the cycle.",
          example: {
            q: "Find the unit digit of 3<sup>2026</sup>.",
            steps: [
              "Powers of 3 end in 3, 9, 7, 1 — a cycle of 4.",
              "2026 = 4 × 506 + 2 → the second member of the cycle."
            ],
            answer: "9"
          }
        },
        {
          name: "Trailing zeros in n!",
          formula:
            "zeros = ⌊n/5⌋ + ⌊n/25⌋ + ⌊n/125⌋ + …",
          note: "Count the fives, not the tens: every multiple of 25 brings an extra 5. For a product of several factorials, add the counts.",
          example: {
            q: "How many zeros end 100!?",
            steps: ["⌊100/5⌋ = 20.", "⌊100/25⌋ = 4.", "⌊100/125⌋ = 0."],
            answer: "24 zeros"
          }
        },
        {
          name: "Multiplying numbers near a base",
          formula: "(B − a)(B − b) = B<sup>2</sup> − B(a + b) + ab",
          note: "For 90s and 100s this beats long multiplication. Watch the signs when one number is above the base and the other below.",
          example: {
            q: "Multiply 97 × 96 without a calculator.",
            steps: [
              "Base B = 100, so a = 3 and b = 4.",
              "100<sup>2</sup> − 100(3 + 4) + 3 × 4 = 10,000 − 700 + 12."
            ],
            answer: "9,312"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "percentage",
      title: "Percentages",
      eyebrow: "Fraction table · successive change · growth",
      blurb: "One fraction table removes most of the arithmetic in a percentage question.",
      formulas: [
        {
          name: "Fraction to percent",
          formula:
            "1/2 = 50% · 1/3 = 33⅓% · 1/4 = 25% · 1/5 = 20% · 1/6 = 16⅔% · 1/7 = 14²⁄₇% · " +
            "1/8 = 12.5% · 1/9 = 11⅑% · 1/11 = 9¹⁄₁₁% · 1/12 = 8⅓% · 1/16 = 6.25%",
          note: "Read the table backwards for 'x% of N': 16⅔% of anything is one-sixth of it. Most CSAT percentage questions are this table plus one multiplication.",
          example: {
            q: "Find 16⅔% of 4,860.",
            steps: ["16⅔% = 1/6.", "4,860 ÷ 6."],
            answer: "810"
          }
        },
        {
          name: "Percentage change",
          formula: "change % = (new − old) / old × 100",
          note: "The denominator is always the original value — the single most common error in this topic is dividing by the new value.",
          example: {
            q: "A price rises from 240 to 300, then falls back to 240. Give both changes.",
            steps: [
              "Rise: (300 − 240)/240 × 100 = 25%.",
              "Fall: (300 − 240)/300 × 100 = 20%."
            ],
            answer: "+25%, then −20%"
          }
        },
        {
          name: "Successive percentage change",
          formula: "net % = a + b + (ab/100)",
          note: "Works for any two changes in a row, with signs: a rise is positive, a fall negative. Chain it for three or more changes, two at a time.",
          example: {
            q: "A value rises 20%, then 10%. What is the net change?",
            steps: [
              "20 + 10 + (20 × 10)/100 = 20 + 10 + 2.",
              "Check: 100 → 120 → 132."
            ],
            answer: "+32%"
          }
        },
        {
          name: "Same percent up and down",
          formula: "net % = −a<sup>2</sup>/100",
          note: "A rise of a% followed by a fall of a% never returns to the start — it always ends lower. Memorise the pairs: 10 → 1%, 20 → 4%, 25 → 6.25%, 50 → 25%.",
          example: {
            q: "A salary is raised 25% and then cut 25%. Net effect?",
            steps: ["Net = −(25<sup>2</sup>)/100 = −6.25%.", "Check: 100 → 125 → 93.75."],
            answer: "A net fall of 6.25%"
          }
        },
        {
          name: "Price up, spending unchanged",
          formula: "cut in consumption = 100r / (100 + r) %",
          note: "If the price rises r%, consumption must fall by less than r% — the classic trap where the obvious answer is offered as an option.",
          example: {
            q: "Sugar rises 25%. By what percent must a household cut use to keep spending the same?",
            steps: ["100 × 25 / (100 + 25) = 2,500/125.", "Check: 100 kg at ₹100 = ₹10,000; 80 kg at ₹125 = ₹10,000."],
            answer: "20%"
          }
        },
        {
          name: "A is x% more than B",
          formula: "B is 100x / (100 + x) % less than A",
          note: "The 'more' and 'less' percentages are never equal, because they are measured from different bases.",
          example: {
            q: "A is 25% more than B. B is how much less than A?",
            steps: ["Take B = 100, so A = 125.", "(125 − 100)/125 × 100 = 20%."],
            answer: "20% less"
          }
        },
        {
          name: "Compound growth and depreciation",
          formula: "final = P(1 ± r/100)<sup>n</sup>",
          note: "Use the plus sign for growth, the minus for depreciation. For a population that grows at different rates in different years, multiply the separate factors.",
          example: {
            q: "₹12,000 grows at 8% a year for 2 years. Final amount?",
            steps: ["1.08<sup>2</sup> = 1.1664.", "12,000 × 1.1664."],
            answer: "₹13,996.80"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "ratio",
      title: "Ratio & proportion",
      eyebrow: "Combining ratios · proportionals · partnership",
      blurb: "Most ratio questions are one chain of equalities and one division.",
      formulas: [
        {
          name: "Proportion",
          formula: "a : b = c : d ⟺ ad = bc",
          note: "Cross-multiply to test a proportion, or to solve for one unknown in four terms.",
          example: {
            q: "Is 15 : 20 in proportion with 21 : 28?",
            steps: ["15 × 28 = 420.", "20 × 21 = 420."],
            answer: "Yes — both sides give 420"
          }
        },
        {
          name: "Combining two ratios",
          formula: "a : b and b : c → a : b : c (match the shared middle term)",
          note: "Make the middle term equal in both ratios by cross-multiplying, then read the three terms straight off.",
          example: {
            q: "If a : b = 3 : 4 and b : c = 6 : 7, find a : b : c.",
            steps: [
              "Multiply the first by 6 and the second by 4: a : b = 18 : 24, b : c = 24 : 28.",
              "The middle term now matches."
            ],
            answer: "18 : 24 : 28, i.e. 9 : 12 : 14"
          }
        },
        {
          name: "Dividing a sum in a ratio",
          formula: "share of a = total × a / (a + b + c)",
          note: "Add the ratio terms for the denominator, find one part, then multiply. For a 'difference between two shares' question, one part is enough.",
          example: {
            q: "Divide ₹4,680 in the ratio 2 : 3 : 4.",
            steps: ["2 + 3 + 4 = 9 parts.", "One part = 4,680 ÷ 9 = 520.", "Shares: 2 × 520, 3 × 520, 4 × 520."],
            answer: "₹1,040 : ₹1,560 : ₹2,080"
          }
        },
        {
          name: "Mean and third proportional",
          formula: "mean proportional of a and b = √(ab) · third proportional to a, b = b<sup>2</sup>/a",
          note: "Mean proportional means a : x = x : b. Third proportional means a : b = b : x — the answer is always larger than b.",
          example: {
            q: "Find the mean proportional of 4 and 25, and the third proportional to 4 and 10.",
            steps: ["√(4 × 25) = √100.", "Third: 4 : 10 = 10 : x → x = 100/4."],
            answer: "10 and 25"
          }
        },
        {
          name: "Partnership profit",
          formula: "profit ratio = (capital × time) of each partner",
          note: "Multiply money by months before forming the ratio. Withdrawals and fresh investments split the period into parts that must be added separately.",
          example: {
            q: "A invests ₹20,000 for 12 months; B invests ₹30,000 for 8 months. Split a ₹9,000 profit.",
            steps: [
              "A: 20,000 × 12 = 2,40,000. B: 30,000 × 8 = 2,40,000.",
              "Ratio 1 : 1, so each takes half."
            ],
            answer: "₹4,500 each"
          }
        },
        {
          name: "Duplicate and compound ratio",
          formula: "duplicate of a : b = a<sup>2</sup> : b<sup>2</sup> · compound of a : b and c : d = ac : bd",
          note: "'Sub-duplicate' is the square root of each term; 'sub-triplicate' the cube root. Compound ratios simply multiply term by term.",
          example: {
            q: "Find the compound ratio of 2 : 3 and 4 : 5.",
            steps: ["Multiply the antecedents: 2 × 4 = 8.", "Multiply the consequents: 3 × 5 = 15."],
            answer: "8 : 15"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "average",
      title: "Averages, mixtures & alligation",
      eyebrow: "Weighted means · replacement · two-rate averages",
      blurb: "Alligation turns a mixture question into a one-line ratio.",
      formulas: [
        {
          name: "Average",
          formula: "average = sum of values / number of values",
          note: "Rearrange it: sum = average × count. Almost every average question is solved by holding the total, not the average.",
          example: {
            q: "The average of the first 20 natural numbers is what?",
            steps: ["Sum = 20 × 21/2 = 210.", "210 ÷ 20."],
            answer: "10.5"
          }
        },
        {
          name: "A member joins or is replaced",
          formula: "new member's value = old average ± (change in average × new count)",
          note: "Use a plus when the average rises, a minus when it falls. For a replacement, add the departing member's value first.",
          example: {
            q: "The average age of 11 players rises by 1 year when a 20-year-old is replaced. Age of the newcomer?",
            steps: ["Total rise = 11 × 1 = 11 years.", "Newcomer = 20 + 11."],
            answer: "31 years"
          }
        },
        {
          name: "Weighted average",
          formula: "average = (n<sub>1</sub>x<sub>1</sub> + n<sub>2</sub>x<sub>2</sub>) / (n<sub>1</sub> + n<sub>2</sub>)",
          note: "Never average two group averages directly — weight them by the number of items in each group.",
          example: {
            q: "Class A: 30 students averaging 72. Class B: 20 students averaging 82. Combined average?",
            steps: ["30 × 72 = 2,160; 20 × 82 = 1,640.", "Total 3,800 over 50 students."],
            answer: "76"
          }
        },
        {
          name: "Rule of alligation",
          formula: "quantity of cheaper : quantity of dearer = (dearer − mean) : (mean − cheaper)",
          note: "Subtract diagonally, not straight across. Works for prices, speeds, concentrations and scores alike.",
          example: {
            q: "In what ratio must ₹30/kg and ₹45/kg rice be mixed to sell the mixture at ₹36/kg?",
            steps: ["(45 − 36) = 9.", "(36 − 30) = 6.", "Ratio 9 : 6."],
            answer: "3 : 2"
          }
        },
        {
          name: "Average speed for equal distances",
          formula: "average speed = 2xy / (x + y)",
          note: "The harmonic mean, always less than the plain average of the two speeds. If the distances differ, go back to total distance ÷ total time.",
          example: {
            q: "A car does 60 km/h out and 40 km/h back over the same road. Average speed?",
            steps: ["2 × 60 × 40 / (60 + 40) = 4,800/100.", "Check: 120 km each way takes 2 + 3 = 5 hours; 240/5 = 48."],
            answer: "48 km/h"
          }
        },
        {
          name: "Repeated replacement",
          formula: "remaining pure = initial × (1 − k/V)<sup>n</sup>",
          note: "k is the quantity drawn out each time and V the vessel's capacity. The same formula gives the remaining milk when water is topped up each time.",
          example: {
            q: "A 40-litre can of milk has 4 litres drawn and replaced with water, twice. Milk left?",
            steps: ["(1 − 4/40) = 0.9.", "40 × 0.9<sup>2</sup> = 40 × 0.81."],
            answer: "32.4 litres"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "profit-loss",
      title: "Profit, loss & discount",
      eyebrow: "CP–SP–MP chains · successive discounts · false weight",
      blurb: "Fix one base value — usually 100 — and the whole chain collapses.",
      formulas: [
        {
          name: "Profit and loss percent",
          formula: "profit % = (SP − CP)/CP × 100 · SP = CP(100 + p)/100",
          note: "Both profit and loss percent are measured on cost price unless the question says otherwise. Discount, in contrast, is always on the marked price.",
          example: {
            q: "An article bought for ₹600 sells for ₹750. Profit percent?",
            steps: ["Profit = 150.", "150/600 × 100."],
            answer: "25%"
          }
        },
        {
          name: "Discount",
          formula: "SP = MP(100 − d)/100",
          note: "Discount never tells you the profit — you need the cost price as well. Two of the three (CP, MP, profit) fix the third.",
          example: {
            q: "An article marked ₹800 is sold at 15% discount. Selling price?",
            steps: ["Discount = 800 × 0.15 = 120.", "800 − 120."],
            answer: "₹680"
          }
        },
        {
          name: "Successive discounts",
          formula: "single equivalent discount = a + b − (ab/100)",
          note: "Two 10% discounts are 19%, not 20%. The minus sign is what separates this from successive percentage increase.",
          example: {
            q: "A shop offers 20% then 10% off. Equivalent single discount?",
            steps: ["20 + 10 − (20 × 10)/100 = 30 − 2.", "Check: 100 → 80 → 72."],
            answer: "28%"
          }
        },
        {
          name: "Marked price, discount, profit",
          formula: "MP × (100 − d)/100 = CP × (100 + p)/100",
          note: "The bridge is the selling price. Write both sides equal to SP and the unknown drops out in one step.",
          example: {
            q: "After a 20% discount a trader makes 25% profit. If MP is ₹500, find CP.",
            steps: ["SP = 500 × 0.8 = 400.", "CP = 400/1.25."],
            answer: "₹320"
          }
        },
        {
          name: "Same SP, equal and opposite percentages",
          formula: "net loss % = x<sup>2</sup>/100",
          note: "Two articles sold at the same price, one at x% profit and one at x% loss, always give a net loss — never break-even.",
          example: {
            q: "Two articles each sell for ₹990, one at 10% profit and one at 10% loss. Net result?",
            steps: ["Loss = 10<sup>2</sup>/100 = 1%.", "Total SP ₹1,980; total CP = 900 + 1,100 = ₹2,000."],
            answer: "1% loss (₹20)"
          }
        },
        {
          name: "False weight",
          formula: "gain % = error / (true value − error) × 100",
          note: "Error = true weight − weight given. Selling 900 g as a kilogram is an error of 100 g on a true value of 1,000 g, but the gain is measured against the 900 g actually given.",
          example: {
            q: "A shopkeeper sells 900 g as 1 kg at cost price. Gain percent?",
            steps: ["Error = 100 g; goods actually given = 900 g.", "100/900 × 100."],
            answer: "11⅑%"
          }
        },
        {
          name: "Dishonest dealer with a discount",
          formula: "profit % = [(100 − d) × true / given] − 100",
          note: "Combine both tricks in one line: the discount shrinks the receipt, the short weight inflates the goods handed over.",
          example: {
            q: "A dealer gives 10% discount and uses an 800 g weight for 1 kg. Profit percent?",
            steps: ["(100 − 10) × (1,000/800) = 90 × 1.25 = 112.5.", "112.5 − 100."],
            answer: "12.5%"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "interest",
      title: "Simple & compound interest",
      eyebrow: "SI · CI · the two-year gap",
      blurb: "The CI − SI difference is asked more often than either interest alone.",
      formulas: [
        {
          name: "Simple interest",
          formula: "SI = P × R × T / 100",
          note: "Interest is earned on the original principal only, so the yearly amount never changes.",
          example: {
            q: "SI on ₹8,000 at 10% for 2 years.",
            steps: ["8,000 × 10 × 2 / 100."],
            answer: "₹1,600"
          }
        },
        {
          name: "Compound interest",
          formula: "CI = P[(1 + r/100)<sup>n</sup> − 1]",
          note: "Amount first, then subtract the principal — the bracket already removes it. For half-yearly compounding halve the rate and double the periods.",
          example: {
            q: "CI on ₹8,000 at 10% for 2 years.",
            steps: ["1.1<sup>2</sup> = 1.21.", "8,000 × 0.21."],
            answer: "₹1,680"
          }
        },
        {
          name: "CI − SI, two years",
          formula: "difference = P(r/100)<sup>2</sup>",
          note: "The gap is the interest on the first year's interest. It gives you the rate in one line when P and the difference are known.",
          example: {
            q: "Difference between CI and SI on ₹8,000 at 10% for 2 years.",
            steps: ["8,000 × (0.1)<sup>2</sup> = 8,000 × 0.01.", "Check: 1,680 − 1,600 = 80."],
            answer: "₹80"
          }
        },
        {
          name: "CI − SI, three years",
          formula: "difference = P(r/100)<sup>2</sup>(3 + r/100)",
          note: "The bracketed factor is 3 + r/100 — not 3. Only needed when the question names three years.",
          example: {
            q: "Difference on ₹8,000 at 10% for 3 years.",
            steps: ["8,000 × 0.01 × 3.1 = 80 × 3.1.", "Check: CI 2,648 − SI 2,400 = 248."],
            answer: "₹248"
          }
        },
        {
          name: "Half-yearly and quarterly",
          formula: "half-yearly: r → r/2, n → 2n · quarterly: r → r/4, n → 4n",
          note: "More frequent compounding always yields slightly more. The nominal rate stays the same; the effective rate rises.",
          example: {
            q: "CI on ₹10,000 at 10% p.a. for 1 year, compounded half-yearly.",
            steps: ["Rate 5%, periods 2.", "1.05<sup>2</sup> = 1.1025 → 10,000 × 0.1025."],
            answer: "₹1,025"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "speed",
      title: "Time, speed & distance",
      eyebrow: "Unit conversion · trains · boats · relative speed",
      blurb: "Convert to one unit system before touching the numbers.",
      formulas: [
        {
          name: "The basic relation",
          formula: "distance = speed × time · 1 km/h = 5/18 m/s · 1 m/s = 18/5 km/h",
          note: "Train questions are almost always in metres and seconds, so convert the speed first: multiply km/h by 5/18.",
          example: {
            q: "Convert 54 km/h to m/s.",
            steps: ["54 × 5/18."],
            answer: "15 m/s"
          }
        },
        {
          name: "Speed and time are inversely proportional",
          formula: "speed ratio a : b ⟹ time ratio b : a (same distance)",
          note: "A 25% speed increase cuts the time by 20%, not 25% — the reciprocal is where marks are lost.",
          example: {
            q: "A car raises its speed by 25%. By what percent does the travel time fall?",
            steps: ["Speeds 5 : 4 → times 4 : 5.", "Fall = 1/5 × 100."],
            answer: "20%"
          }
        },
        {
          name: "Relative speed",
          formula: "opposite directions: s<sub>1</sub> + s<sub>2</sub> · same direction: s<sub>1</sub> − s<sub>2</sub>",
          note: "Add when they approach or separate, subtract when one chases the other. The difference is the closing speed for a chase.",
          example: {
            q: "Two trains, 100 m and 150 m long, run at 40 and 50 km/h in opposite directions. Time to clear each other?",
            steps: ["Combined length 250 m; combined speed 90 km/h = 25 m/s.", "250 ÷ 25."],
            answer: "10 seconds"
          }
        },
        {
          name: "Trains past a pole or a platform",
          formula: "pole: t = L/s · platform: t = (L + P)/s",
          note: "A pole has no length, so the train covers only its own length. A platform adds its length to the train's.",
          example: {
            q: "A 120 m train at 54 km/h passes a pole, then a 180 m platform. Times?",
            steps: ["54 km/h = 15 m/s.", "Pole: 120 ÷ 15 = 8 s.", "Platform: 300 ÷ 15."],
            answer: "8 seconds, then 20 seconds"
          }
        },
        {
          name: "Boats and streams",
          formula: "downstream = u + v · upstream = u − v · u = (down + up)/2 · v = (down − up)/2",
          note: "u is the boat in still water, v the current. Time is still distance ÷ speed, so a round trip uses the two different speeds.",
          example: {
            q: "A boat does 12 km/h in still water and the stream runs 3 km/h. Speeds and round-trip time for 30 km each way?",
            steps: ["Down 15 km/h, up 9 km/h.", "30/15 + 30/9 = 2 + 3⅓."],
            answer: "15 and 9 km/h; 5 h 20 min"
          }
        },
        {
          name: "Late and early arrivals",
          formula: "distance = (s<sub>1</sub>s<sub>2</sub> / (s<sub>1</sub> − s<sub>2</sub>)) × time difference",
          note: "Both speeds must cover the same distance. If the question gives 'late by 10 minutes at 40 km/h, early by 10 minutes at 60 km/h', the time difference is 20 minutes, in hours.",
          example: {
            q: "At 40 km/h a man is 10 minutes late; at 60 km/h he is 10 minutes early. Find the distance.",
            steps: ["Time difference = 20 min = 1/3 h.", "(40 × 60/20) × 1/3 = 120 × 1/3."],
            answer: "40 km"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "work",
      title: "Time & work, pipes",
      eyebrow: "Rates · MDH · fill and empty",
      blurb: "Convert every worker into a rate, then add the rates.",
      formulas: [
        {
          name: "Work rate",
          formula: "A alone in x days → rate 1/x · A and B together: xy/(x + y) days",
          note: "Adding days is always wrong; adding rates is always right. The product-over-sum form is worth memorising.",
          example: {
            q: "A finishes a job in 12 days, B in 18. Together?",
            steps: ["12 × 18 / (12 + 18) = 216/30."],
            answer: "7.2 days (7 days 4.8 hours)"
          }
        },
        {
          name: "Finding the second worker",
          formula: "1/B = 1/(A + B) − 1/A",
          note: "Work in rates throughout, and invert only at the very end. A negative answer means the other pipe is emptying, not filling.",
          example: {
            q: "A alone takes 20 days; A and B together take 12. How long does B alone take?",
            steps: ["1/12 − 1/20 = (5 − 3)/60 = 2/60.", "Invert 1/30."],
            answer: "30 days"
          }
        },
        {
          name: "Efficiency",
          formula: "efficiency ∝ 1/time taken",
          note: "'Twice as efficient' means half the time, not double the work in the same time. Convert the words to a time ratio before solving.",
          example: {
            q: "A is twice as efficient as B and together they finish in 8 days. Time for A alone?",
            steps: ["Time ratio A : B = 1 : 2 → rates 2 : 1.", "Together rate = 3 parts = 1/8, so A's rate = 2/24 = 1/12."],
            answer: "12 days"
          }
        },
        {
          name: "Men, days and hours (MDH)",
          formula: "M<sub>1</sub>D<sub>1</sub>H<sub>1</sub>/W<sub>1</sub> = M<sub>2</sub>D<sub>2</sub>H<sub>2</sub>/W<sub>2</sub>",
          note: "Keep only the terms that appear; drop hours or work when the question does not mention them. W is the amount of work, in the same unit on both sides.",
          example: {
            q: "12 men build a wall in 8 days. How long will 16 men take?",
            steps: ["12 × 8 = 16 × D.", "D = 96/16."],
            answer: "6 days"
          }
        },
        {
          name: "Pipes and cisterns",
          formula: "net rate = Σ filling rates − Σ emptying rates",
          note: "Give emptying pipes a negative sign. If the net rate comes out negative, the tank is draining and will never fill.",
          example: {
            q: "A pipe fills a tank in 6 h; a drain empties it in 9 h. Both open — when does it fill?",
            steps: ["1/6 − 1/9 = (3 − 2)/18 = 1/18."],
            answer: "18 hours"
          }
        },
        {
          name: "Work done over n days",
          formula: "work done = n × rate · work left = 1 − n × rate",
          note: "For alternating-day problems, take a two-day block as one unit and handle the leftover day separately.",
          example: {
            q: "A does 1/15 of a job a day. After 6 days, what is left?",
            steps: ["Done = 6/15 = 2/5.", "Left = 1 − 2/5."],
            answer: "3/5 of the job"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "combinatorics",
      title: "Permutation, combination & probability",
      eyebrow: "nPr · nCr · arrangements · dice and coins",
      blurb: "Ask whether order matters before choosing the formula.",
      formulas: [
        {
          name: "Permutation",
          formula: "nPr = n! / (n − r)!",
          note: "Use when the order matters — seating, ranking, forming numbers. P is always larger than C for the same n and r.",
          example: {
            q: "In how many ways can 3 of 8 people be seated in 3 numbered chairs?",
            steps: ["8P3 = 8 × 7 × 6."],
            answer: "336 ways"
          }
        },
        {
          name: "Combination",
          formula: "nCr = n! / [r!(n − r)!] · nCr = nC(n − r)",
          note: "Use when order does not matter — committees, selections, handshakes. The symmetry nCr = nC(n−r) saves work when r is close to n.",
          example: {
            q: "How many 3-member committees can be formed from 8 people?",
            steps: ["8C3 = (8 × 7 × 6)/(3 × 2 × 1) = 336/6."],
            answer: "56 committees"
          }
        },
        {
          name: "Arrangements with repeated letters",
          formula: "n! / (p! q! r! …)",
          note: "Divide by the factorial of each letter's count. Letters that appear once contribute 1! and change nothing.",
          example: {
            q: "How many distinct arrangements does COMMITTEE have?",
            steps: ["9 letters: M twice, T twice, E twice.", "9!/(2!2!2!) = 3,62,880/8."],
            answer: "45,360"
          }
        },
        {
          name: "Circular arrangements",
          formula: "(n − 1)! clockwise · (n − 1)!/2 if the necklace can be flipped",
          note: "Fix one person to kill the rotation. Add a division by 2 only when mirror images count as the same — garlands and necklaces, not dinner tables.",
          example: {
            q: "In how many ways can 6 people sit around a round table?",
            steps: ["(6 − 1)! = 5!"],
            answer: "120 ways"
          }
        },
        {
          name: "Handshakes and diagonals",
          formula: "handshakes = nC2 · diagonals of an n-gon = nC2 − n",
          note: "Every pair shakes once, so it is a combination. Subtract the n sides from all pairs to leave the diagonals.",
          example: {
            q: "Handshakes among 10 people; diagonals of a regular octagon.",
            steps: ["10C2 = 45.", "8C2 − 8 = 28 − 8."],
            answer: "45 handshakes; 20 diagonals"
          }
        },
        {
          name: "Probability",
          formula: "P(E) = favourable outcomes / total outcomes · P(not E) = 1 − P(E)",
          note: "Count the total space once and carefully — 36 for two dice, 2<sup>n</sup> for n coins. The complement is faster whenever the question says 'at least one'.",
          example: {
            q: "Probability of a sum of 9 with two dice?",
            steps: ["Favourable: (3,6), (4,5), (5,4), (6,3) → 4 outcomes.", "Total 36 → 4/36."],
            answer: "1/9"
          }
        },
        {
          name: "Addition and multiplication rules",
          formula: "P(A ∪ B) = P(A) + P(B) − P(A ∩ B) · independent: P(A ∩ B) = P(A) × P(B)",
          note: "Subtract the overlap for 'or' unless the events are mutually exclusive. Multiply only for independent events — coin tosses, separate draws with replacement.",
          example: {
            q: "Probability of exactly 2 heads in 3 tosses of a fair coin?",
            steps: ["Total 2<sup>3</sup> = 8 outcomes.", "Exactly 2 heads: HHT, HTH, THH → 3."],
            answer: "3/8"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "progression",
      title: "Progressions & series",
      eyebrow: "AP · GP · sums of powers",
      blurb: "Spot the constant difference or the constant ratio, then apply one line.",
      formulas: [
        {
          name: "AP — nth term",
          formula: "a<sub>n</sub> = a + (n − 1)d",
          note: "d is the constant difference. Number of terms in a list: n = (last − first)/d + 1.",
          example: {
            q: "20th term of 7, 11, 15, …",
            steps: ["a = 7, d = 4.", "7 + 19 × 4."],
            answer: "83"
          }
        },
        {
          name: "AP — sum",
          formula: "S<sub>n</sub> = n/2 [2a + (n − 1)d] = n/2 (first + last)",
          note: "The second form is quicker whenever the last term is known. The average of an AP is the average of its first and last terms.",
          example: {
            q: "Sum of the first 20 terms of 7, 11, 15, …",
            steps: ["20th term = 83.", "20/2 × (7 + 83) = 10 × 90."],
            answer: "900"
          }
        },
        {
          name: "GP — nth term",
          formula: "a<sub>n</sub> = a r<sup>n − 1</sup>",
          note: "r is the constant ratio, found by dividing any term by the one before. A ratio between −1 and 1 makes the series shrink towards zero.",
          example: {
            q: "8th term of 3, 6, 12, …",
            steps: ["a = 3, r = 2.", "3 × 2<sup>7</sup> = 3 × 128."],
            answer: "384"
          }
        },
        {
          name: "GP — sum and infinite sum",
          formula: "S<sub>n</sub> = a(r<sup>n</sup> − 1)/(r − 1), r ≠ 1 · S<sub>∞</sub> = a/(1 − r), |r| < 1",
          note: "The infinite sum exists only when |r| < 1. For a repeating decimal, take a as the first block and r as 10 raised to minus the block length.",
          example: {
            q: "Sum of 3 + 6 + 12 + … to 8 terms, and of 1 + 1/3 + 1/9 + …",
            steps: ["S<sub>8</sub> = 3(2<sup>8</sup> − 1)/(2 − 1) = 3 × 255.", "S<sub>∞</sub> = 1/(1 − 1/3) = 1 ÷ (2/3)."],
            answer: "765 and 3/2"
          }
        },
        {
          name: "Sums of powers",
          formula:
            "Σn = n(n + 1)/2 · Σn<sup>2</sup> = n(n + 1)(2n + 1)/6 · Σn<sup>3</sup> = [n(n + 1)/2]<sup>2</sup>",
          note: "The sum of the first n cubes is the square of the sum of the first n numbers — a quick check when the numbers look wrong.",
          example: {
            q: "Sum of the squares of the first 10 natural numbers.",
            steps: ["10 × 11 × 21/6 = 2,310/6."],
            answer: "385"
          }
        },
        {
          name: "Sum of an arithmetic list of odd or even numbers",
          formula: "first n odd numbers sum to n<sup>2</sup> · first n even numbers sum to n(n + 1)",
          note: "A shortcut inside a shortcut: if the question asks for the sum of the first 15 odd numbers, it is 225 with no series written out.",
          example: {
            q: "Sum of the first 15 odd numbers, and of the first 10 even numbers.",
            steps: ["15<sup>2</sup> = 225.", "10 × 11 = 110."],
            answer: "225 and 110"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "geometry",
      title: "Geometry",
      eyebrow: "Angles · triangles · circles · sectors",
      blurb: "The theorems that turn a diagram into one equation.",
      formulas: [
        {
          name: "Angle facts",
          formula:
            "triangle = 180° · exterior angle = sum of the two interior opposites · " +
            "polygon interior sum = (n − 2) × 180° · each interior angle of a regular n-gon = (n − 2)180°/n",
          note: "Exterior angles of any convex polygon add to 360°, which is often the faster route to a regular polygon's angle.",
          example: {
            q: "Interior angle sum of an octagon, and one angle of a regular octagon.",
            steps: ["(8 − 2) × 180 = 1,080.", "1,080/8."],
            answer: "1,080° and 135°"
          }
        },
        {
          name: "Angles on parallel lines",
          formula: "corresponding angles equal · alternate angles equal · co-interior angles add to 180°",
          note: "Draw the transversal, mark the equal angles, and read the relation the question actually needs. Co-interior is the only supplementary pair.",
          example: {
            q: "Two parallel lines cut by a transversal; one co-interior angle is 65°. The other?",
            steps: ["Co-interior angles are supplementary.", "180 − 65."],
            answer: "115°"
          }
        },
        {
          name: "Area of a triangle",
          formula:
            "A = ½ × base × height · Heron: A = √[s(s − a)(s − b)(s − c)], s = (a + b + c)/2 · " +
            "equilateral: A = (√3/4)a<sup>2</sup>, height = (√3/2)a",
          note: "Use Heron when all three sides are given and no height is. The equilateral formulas are worth knowing cold — CSAT uses them often.",
          example: {
            q: "Area of a triangle with sides 13, 14 and 15 cm.",
            steps: ["s = 42/2 = 21.", "√(21 × 8 × 7 × 6) = √7,056."],
            answer: "84 cm²"
          }
        },
        {
          name: "Pythagoras and triplets",
          formula: "a<sup>2</sup> + b<sup>2</sup> = c<sup>2</sup> · triplets: (3,4,5) (5,12,13) (8,15,17) (7,24,25) (9,40,41)",
          note: "Any multiple of a triplet is a triplet. Recognising one saves the square roots entirely.",
          example: {
            q: "A ladder 25 m long leans on a wall with its foot 7 m out. How high does it reach?",
            steps: ["25<sup>2</sup> − 7<sup>2</sup> = 625 − 49 = 576.", "√576."],
            answer: "24 m"
          }
        },
        {
          name: "Similar triangles",
          formula: "sides in ratio k : 1 ⟹ areas in ratio k<sup>2</sup> : 1, volumes k<sup>3</sup> : 1",
          note: "The area ratio is the square of the side ratio — the most-tested single fact in this topic. A basic-proportionality-theorem diagram splits the sides in the same ratio.",
          example: {
            q: "Two similar triangles have sides in the ratio 3 : 5. Ratio of their areas?",
            steps: ["Areas scale as the square of the sides.", "3<sup>2</sup> : 5<sup>2</sup>."],
            answer: "9 : 25"
          }
        },
        {
          name: "Circle theorems",
          formula:
            "perpendicular from centre bisects a chord · tangent ⟂ radius · tangents from an external point are equal · " +
            "angle in a semicircle = 90° · cyclic quadrilateral: opposite angles add to 180°",
          note: "For a chord of length c at distance d from the centre: (c/2)<sup>2</sup> + d<sup>2</sup> = r<sup>2</sup>. The alternate segment theorem handles the angle between a tangent and a chord.",
          example: {
            q: "A chord of 16 cm in a circle of radius 10 cm. Distance of the chord from the centre?",
            steps: ["Half-chord = 8.", "√(10<sup>2</sup> − 8<sup>2</sup>) = √36."],
            answer: "6 cm"
          }
        },
        {
          name: "Sector, arc and segment",
          formula:
            "arc = (θ/360) × 2πr · sector area = (θ/360) × πr<sup>2</sup> · segment = sector − triangle",
          note: "θ is in degrees. The sector is a fraction of the whole circle, and the same fraction applies to both the arc and the area.",
          example: {
            q: "Arc length and area of a 90° sector of a circle with r = 7 cm.",
            steps: ["(90/360) × 2 × 22/7 × 7 = 11.", "(1/4) × 22/7 × 49 = 154/4."],
            answer: "11 cm and 38.5 cm²"
          }
        },
        {
          name: "Inradius, circumradius and the centroid",
          formula: "r = A/s · R = abc/(4A) · centroid divides each median in 2 : 1",
          note: "s is the semi-perimeter. The centroid is always twice as far from the vertex as from the midpoint of the opposite side.",
          example: {
            q: "Inradius of the 13–14–15 triangle, whose area is 84 cm².",
            steps: ["s = 21.", "r = 84/21."],
            answer: "4 cm"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "mensuration",
      title: "Mensuration",
      eyebrow: "2D areas · solids · surface area and volume",
      blurb: "Perimeter is a line, area a square, volume a cube — check the units before you answer.",
      formulas: [
        {
          name: "Plane figures",
          formula:
            "rectangle lb · square a<sup>2</sup> · parallelogram bh · rhombus ½d<sub>1</sub>d<sub>2</sub> · " +
            "trapezium ½(a + b)h · circle πr<sup>2</sup>, circumference 2πr",
          note: "In a rhombus the diagonals bisect at right angles, so each side is √[(d<sub>1</sub>/2)<sup>2</sup> + (d<sub>2</sub>/2)<sup>2</sup>]. Take π = 22/7 when the radius is a multiple of 7.",
          example: {
            q: "Area of a rhombus with diagonals 16 cm and 12 cm, and its side.",
            steps: ["½ × 16 × 12 = 96.", "Side = √(8<sup>2</sup> + 6<sup>2</sup>) = √100."],
            answer: "96 cm²; side 10 cm"
          }
        },
        {
          name: "Cube and cuboid",
          formula:
            "cube: TSA 6a<sup>2</sup>, volume a<sup>3</sup>, diagonal a√3 · " +
            "cuboid: TSA 2(lb + bh + hl), volume lbh, diagonal √(l<sup>2</sup> + b<sup>2</sup> + h<sup>2</sup>)",
          note: "TSA includes the top and bottom; LSA (four walls) does not. Painting a room's walls means LSA plus the ceiling, and minus the doors.",
          example: {
            q: "For a cuboid 12 × 9 × 8 cm, find the volume, total surface area and diagonal.",
            steps: ["V = 12 × 9 × 8 = 864.", "TSA = 2(108 + 72 + 96) = 2 × 276.", "Diagonal = √(144 + 81 + 64) = √289."],
            answer: "864 cm³, 552 cm², 17 cm"
          }
        },
        {
          name: "Cylinder",
          formula: "volume πr<sup>2</sup>h · CSA 2πrh · TSA 2πr(r + h)",
          note: "A pipe or a well is CSA only — no lids. A closed drum is TSA. Read which one the question describes before computing.",
          example: {
            q: "Cylinder of radius 7 cm and height 10 cm: volume, CSA and TSA.",
            steps: ["V = 22/7 × 49 × 10 = 1,540.", "CSA = 2 × 22/7 × 7 × 10 = 440.", "TSA = 440 + 2 × 154 = 748."],
            answer: "1,540 cm³, 440 cm², 748 cm²"
          }
        },
        {
          name: "Cone",
          formula: "l = √(r<sup>2</sup> + h<sup>2</sup>) · volume ⅓πr<sup>2</sup>h · CSA πrl · TSA πr(r + l)",
          note: "l is the slant height, never the vertical height. A cone is exactly one-third of the cylinder with the same base and height.",
          example: {
            q: "Cone with r = 7 cm and h = 24 cm: slant height, volume, CSA.",
            steps: ["l = √(49 + 576) = √625 = 25.", "V = ⅓ × 22/7 × 49 × 24 = 1,232.", "CSA = 22/7 × 7 × 25 = 550."],
            answer: "25 cm, 1,232 cm³, 550 cm²"
          }
        },
        {
          name: "Sphere and hemisphere",
          formula: "sphere: area 4πr<sup>2</sup>, volume (4/3)πr<sup>3</sup> · hemisphere: TSA 3πr<sup>2</sup>, volume (2/3)πr<sup>3</sup>",
          note: "A hemisphere's TSA adds the flat circular face to the curved one: 2πr<sup>2</sup> + πr<sup>2</sup> = 3πr<sup>2</sup>.",
          example: {
            q: "Surface area and volume of a sphere of radius 21 cm.",
            steps: ["4 × 22/7 × 441 = 5,544.", "(4/3) × 22/7 × 9,261 = 38,808."],
            answer: "5,544 cm² and 38,808 cm³"
          }
        },
        {
          name: "Prism and pyramid",
          formula: "prism: volume = base area × h · pyramid: volume = ⅓ × base area × h",
          note: "For a prism the volume rule holds whatever the base — triangle, hexagon, anything. A pyramid is always one-third of the prism on the same base.",
          example: {
            q: "Volume of a triangular prism with base area 30 cm² and height 12 cm, and of a pyramid on the same base.",
            steps: ["Prism: 30 × 12.", "Pyramid: ⅓ × 30 × 12."],
            answer: "360 cm³ and 120 cm³"
          }
        },
        {
          name: "Frustum of a cone",
          formula:
            "volume = ⅓πh(r<sub>1</sub><sup>2</sup> + r<sub>1</sub>r<sub>2</sub> + r<sub>2</sub><sup>2</sup>) · " +
            "CSA = πl(r<sub>1</sub> + r<sub>2</sub>), l = √[h<sup>2</sup> + (r<sub>1</sub> − r<sub>2</sub>)<sup>2</sup>]",
          note: "A bucket or a glass tumbler is a frustum. Setting r<sub>2</sub> = 0 collapses the formula back to a cone — a useful check.",
          example: {
            q: "A bucket has radii 21 cm and 14 cm and height 30 cm. Its volume?",
            steps: ["r<sub>1</sub><sup>2</sup> + r<sub>1</sub>r<sub>2</sub> + r<sub>2</sub><sup>2</sup> = 441 + 294 + 196 = 931.", "⅓ × 22/7 × 30 × 931 = 220 × 133."],
            answer: "29,260 cm³ (about 29.3 litres)"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "data",
      title: "Data interpretation & statistics",
      eyebrow: "Averages · pie angles · growth rates",
      blurb: "In a DI set, read the units and the base year before doing any arithmetic.",
      formulas: [
        {
          name: "Mean, median, mode",
          formula:
            "mean = sum/count · median = middle value of the sorted list (mean of the two middles if the count is even) · " +
            "mode = the most frequent value",
          note: "Sort before finding the median — the commonest error in this topic. A single outlier moves the mean far more than the median.",
          example: {
            q: "Find the median of 4, 9, 2, 7, 12, 5, 8, 15.",
            steps: ["Sorted: 2, 4, 5, 7, 8, 9, 12, 15.", "Eight values, so average the 4th and 5th: (7 + 8)/2."],
            answer: "7.5"
          }
        },
        {
          name: "Pie chart angles",
          formula: "angle = (value / total) × 360° · value = (angle/360) × total",
          note: "Convert the percentages straight to degrees: 25% is 90°, 12.5% is 45°, 5% is 18°, 1% is 3.6°. No need to find the total at all.",
          example: {
            q: "In a ₹72,000 budget, a 12.5% head appears as what angle, and how many rupees?",
            steps: ["12.5% × 360 = 45°.", "12.5% of 72,000 = 9,000."],
            answer: "45° and ₹9,000"
          }
        },
        {
          name: "Percentage change between two years",
          formula: "change % = (new − old)/old × 100 · percentage points = new% − old%",
          note: "A share that moves from 20% to 25% has risen 5 percentage points but 25 percent. CSAT sets this trap deliberately.",
          example: {
            q: "Exports go from 250 to 400 crore. Percent rise?",
            steps: ["Change = 150.", "150/250 × 100."],
            answer: "60%"
          }
        },
        {
          name: "Growth over several years",
          formula: "total growth = (final/initial − 1) × 100 · per-year (CAGR) = [(final/initial)<sup>1/n</sup> − 1] × 100",
          note: "For equal yearly rates use the CAGR form. When the options are far apart, the total growth divided by n is a good enough estimate.",
          example: {
            q: "A value grows from 1,000 to 1,331 in 3 years. Find the yearly rate.",
            steps: ["1,331/1,000 = 1.331.", "∛1.331 = 1.1."],
            answer: "10% a year"
          }
        },
        {
          name: "Ratio between two rows",
          formula: "compare by dividing, then scale both sides to the smaller figure",
          note: "In a table question, take the smaller value to 1 rather than hunting for a common factor. Expressing a ratio as 'x times' is often the fastest elimination.",
          example: {
            q: "State A spends 480 crore, state B 320 crore. Ratio and how many times?",
            steps: ["480/320 = 1.5.", "So A is 1.5 times B, i.e. 3 : 2."],
            answer: "3 : 2, A spending 1.5 times B"
          }
        },
        {
          name: "Weighted average from a table",
          formula: "overall average = Σ(group average × group size) / Σ(group size)",
          note: "Never average the printed averages. Multiply back by the counts, add, then divide by the total count.",
          example: {
            q: "Three districts with literacy 60% (population 2 lakh), 70% (3 lakh) and 80% (5 lakh). Overall literacy?",
            steps: ["60×2 + 70×3 + 80×5 = 120 + 210 + 400 = 730.", "730/10 lakh."],
            answer: "73%"
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ */
    {
      id: "clocks",
      title: "Clocks & calendars",
      eyebrow: "Hand angles · odd days · leap years",
      blurb: "Two formulas and one counting rule cover almost every question here.",
      formulas: [
        {
          name: "Angle between the hands",
          formula: "angle = |30H − 5.5M|",
          note: "H is the hour (use the printed hour, not a fractional one) and M the minutes. If the result is over 180°, subtract it from 360° to get the smaller angle.",
          example: {
            q: "Angle between the hands at 3:40.",
            steps: ["|30 × 3 − 5.5 × 40| = |90 − 220| = 130.", "130 < 180, so this is the smaller angle."],
            answer: "130°"
          }
        },
        {
          name: "Coincidence, opposition, right angles",
          formula:
            "hands coincide every 65 5/11 min (11 times in 12 h) · opposite every 65 5/11 min (11 times in 12 h) · " +
            "at right angles twice every 65 5/11 min (22 times a day)",
          note: "The hands do not meet once an hour because the hour hand keeps moving. Over 12 hours that loses one meeting, which is why the count is 11 and not 12.",
          example: {
            q: "How many times do the hands of a clock coincide in a day?",
            steps: ["11 times in 12 hours.", "× 2 for 24 hours."],
            answer: "22 times"
          }
        },
        {
          name: "Clock gaining or losing time",
          formula: "gain/loss per day = (minutes gained per true hour − 60) × 24",
          note: "A clock that gains 5 minutes a day shows 24 h 5 min when 24 true hours pass. To find when it next shows the right time, divide the gap into 12 hours.",
          example: {
            q: "A clock gains 5 minutes a day. In how many days will it again show the correct time?",
            steps: ["It must gain 12 hours = 720 minutes.", "720 ÷ 5."],
            answer: "144 days"
          }
        },
        {
          name: "Odd days",
          formula:
            "ordinary year = 1 odd day · leap year = 2 · 100 years = 5 · 200 years = 3 · 300 years = 1 · 400 years = 0",
          note: "Add the odd days of the years before the date, plus the day of the year within it, then take the remainder on division by 7. 0 is Sunday, 1 Monday, and so on.",
          example: {
            q: "What day of the week was 15 August 1947?",
            steps: ["1946 years = 4 × 400 + 3 × 100 + 46 years.", "Odd days: 0 + 3 + (46 years = 11 leap + 35 ordinary → 11×2 + 35 = 57 → 1) = 4.", "Days in 1947 up to 15 August: 31+28+31+30+31+30+31+15 = 227 → 3 odd days.", "Total 4 + 3 = 7 → 0 odd days."],
            answer: "Friday"
          }
        },
        {
          name: "Leap years",
          formula: "divisible by 4, except centuries — a century is a leap year only if divisible by 400",
          note: "1900 is not a leap year, 2000 is. February in a leap year has 29 days, which is where the second odd day comes from.",
          example: {
            q: "Which of 1700, 1800, 1900 and 2000 are leap years?",
            steps: ["All four are centuries, so test by 400.", "Only 2000 ÷ 400 = 5 exactly."],
            answer: "Only 2000"
          }
        }
      ]
    }
  ]
};
