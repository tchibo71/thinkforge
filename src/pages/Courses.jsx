import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { GraduationCap, Lock, Unlock, CheckCircle, Sparkles, Loader2, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import GenerateCourseDialog from "../components/GenerateCourseDialog";

export default function Courses() {
  const [user, setUser] = useState(null);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  const { data: courses = [], isLoading: coursesLoading } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const allCourses = await base44.entities.Course.list();
      return allCourses;
    },
    initialData: [],
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const { data: lessons = [] } = useQuery({
    queryKey: ['lessons'],
    queryFn: () => base44.entities.Lesson.list(),
    initialData: [],
  });

  const { data: lessonProgress = [] } = useQuery({
    queryKey: ['lessonProgress', user?.email],
    queryFn: () => user ? base44.entities.LessonProgress.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const createSampleCourse = async () => {
    setIsCreatingCourse(true);
    try {
      const course = await base44.entities.Course.create({
        title: "Introduction to Symbolic Logic",
        description: "Master categorical logic, propositional logic, and predicate logic. Learn to clarify argument structure, translate natural language into formal symbols, use truth tables, apply inference rules, and evaluate deductive reasoning.",
        price: 149,
        is_premium: true,
        total_lessons: 40,
        free_lessons: 5
      });

      const sampleLessons = [
        {
          title: "Introduction to Logic and Arguments",
          content: `# Introduction to Logic and Arguments

## What is Logic?

**Logic** is the study of correct reasoning. It provides us with tools to:
- Distinguish good arguments from bad ones
- Clarify the structure of reasoning
- Evaluate whether conclusions follow from premises
- Think more clearly and systematically

## Symbolic Logic

**Symbolic logic** studies reasoning using formal languages. Instead of working only with natural language (like English), we translate arguments into symbols to:
- Remove ambiguity
- Make logical structure explicit
- Apply precise rules of inference
- Determine validity with certainty

### Example

**Natural Language:**
"If it rains, the streets get wet. It's raining. Therefore, the streets are wet."

**Symbolic Form:**
- P: It rains
- Q: The streets get wet
- Argument: P → Q, P ∴ Q

## Arguments: Basic Structure

An **argument** consists of:
1. **Premises**: Statements offered as evidence or reasons
2. **Conclusion**: The statement the premises are supposed to support

### Example 1

**Premise 1:** All mammals are warm-blooded.
**Premise 2:** All whales are mammals.
**Conclusion:** Therefore, all whales are warm-blooded.

### Example 2

**Premise 1:** If John studies, he will pass.
**Premise 2:** John studies.
**Conclusion:** Therefore, John will pass.

## Deductive vs Inductive Arguments

### Deductive Arguments
- Conclusion is meant to follow **necessarily** from premises
- If premises are true, conclusion **must** be true
- We evaluate whether arguments are **valid** or **invalid**

**Example:** All dogs are mammals. Fido is a dog. Therefore, Fido is a mammal.

### Inductive Arguments
- Conclusion is meant to follow **probably** from premises
- Even if premises are true, conclusion **might** be false
- We evaluate whether arguments are **strong** or **weak**

**Example:** The sun has risen every day for billions of years. Therefore, the sun will rise tomorrow.

**This course focuses on deductive logic.**

## Validity and Soundness

### Validity
An argument is **valid** if:
- It is impossible for the premises to be true and the conclusion false
- The conclusion follows necessarily from the premises

**Key Point:** Validity is about the **logical structure**, not whether premises are actually true.

### Invalid Arguments
An argument is **invalid** if:
- It's possible for premises to be true but conclusion false

**Example of Invalid Argument:**
- Premise: If it rains, the streets are wet.
- Premise: The streets are wet.
- Conclusion: Therefore, it rained.

(The streets could be wet for other reasons!)

### Soundness
An argument is **sound** if:
1. It is valid (correct logical structure)
2. All premises are actually true

**Sound = Valid + True Premises**

## The Three Systems We'll Study

### 1. Categorical Logic
- Deals with relationships among classes, sets, or categories
- Uses quantifiers: "all," "some," "no"
- Analyzes arguments like: "All A are B, All B are C, Therefore all A are C"

### 2. Propositional Logic
- Analyzes logical operators: "and," "or," "not," "if...then"
- Uses truth tables to test validity
- Applies inference rules to construct proofs

### 3. Predicate Logic
- Extends propositional logic
- Represents "some" and "all" symbolically
- Combines categorical and propositional tools
- Most powerful system we'll study

## Why Study Logic?

### Practical Benefits
- **Critical Thinking**: Identify fallacies and weak reasoning
- **Clear Communication**: Express ideas precisely
- **Problem Solving**: Break down complex problems systematically
- **Professional Skills**: Essential for law, computer science, philosophy, mathematics

### Academic Applications
- **Philosophy**: Analyze philosophical arguments
- **Mathematics**: Construct rigorous proofs
- **Computer Science**: Programming and artificial intelligence
- **Law**: Legal reasoning and argumentation

## Course Approach

In this course, you will:
1. **Learn concepts**: Understand key logical terms and distinctions
2. **Practice translation**: Convert English arguments to symbols
3. **Master techniques**: Apply rules and methods systematically
4. **Evaluate arguments**: Determine validity and construct proofs

Each lesson includes:
- Clear explanations with examples
- Practice exercises
- AI tutor support for questions
- Progressive skill building`,
          exercises: [
            {
              question: "Identify the premises and conclusion in this argument: 'Since all mammals breathe air, and dolphins are mammals, it follows that dolphins breathe air.'",
              answer: "Premise 1: All mammals breathe air. Premise 2: Dolphins are mammals. Conclusion: Dolphins breathe air.",
              explanation: "The word 'since' introduces premises, and 'it follows that' signals the conclusion. The argument has a clear deductive structure."
            },
            {
              question: "Is this argument valid or invalid? 'If Maria studies hard, she will pass. Maria passed. Therefore, she studied hard.'",
              answer: "Invalid. Maria could have passed for other reasons (natural talent, easy test, luck). Just because the conclusion is true doesn't mean it follows necessarily from the premises.",
              explanation: "This commits the fallacy of affirming the consequent. The conditional only tells us what happens IF she studies, not that studying is the ONLY way to pass."
            },
            {
              question: "Explain the difference between validity and soundness.",
              answer: "Validity is about logical structure - whether the conclusion follows necessarily from premises. Soundness requires both valid structure AND true premises. An argument can be valid but unsound (correct structure, false premises) or invalid but have true premises and conclusion.",
              explanation: "Validity is about the 'if the premises were true...' relationship. Soundness is about that relationship PLUS the premises actually being true."
            }
          ],
          is_free: true
        },
        {
          title: "Categorical Logic: Standard Form",
          content: `# Categorical Logic: Standard Form

## What is Categorical Logic?

**Categorical logic** analyzes arguments based on relationships among classes, sets, or categories of things.

### Key Features
- Uses **quantifiers**: all, some, no
- Deals with **categorical statements** about groups
- Focuses on **class membership** and **class relationships**

## The Four Standard Forms

Every categorical statement has one of four standard forms, labeled A, E, I, O:

### A Statement (Universal Affirmative)
**Form:** All S are P

**Meaning:** Every member of class S is also a member of class P

**Examples:**
- All dogs are mammals
- All students in this class are logic learners
- All triangles are three-sided figures

### E Statement (Universal Negative)
**Form:** No S are P

**Meaning:** No member of class S is a member of class P

**Examples:**
- No fish are mammals
- No prime numbers greater than 2 are even
- No circles are squares

### I Statement (Particular Affirmative)
**Form:** Some S are P

**Meaning:** At least one member of class S is also a member of class P

**Examples:**
- Some dogs are brown
- Some students are athletes
- Some numbers are prime

**Important:** "Some" means "at least one" (possibly all)

### O Statement (Particular Negative)
**Form:** Some S are not P

**Meaning:** At least one member of class S is not a member of class P

**Examples:**
- Some dogs are not brown
- Some students are not athletes
- Some numbers are not prime

## Standard Form Components

Every categorical statement has:

### 1. Quantifier
- Universal: "All" or "No"
- Particular: "Some"

### 2. Subject Term (S)
- The class we're making a claim about
- Always comes first in standard form

### 3. Copula
- The linking verb "are" or "are not"
- Connects subject and predicate

### 4. Predicate Term (P)
- The class we're relating the subject to
- Always comes second in standard form

## Quality and Quantity

### Quality
- **Affirmative**: Asserts class membership (A and I)
- **Negative**: Denies class membership (E and O)

### Quantity
- **Universal**: Makes claim about entire class (A and E)
- **Particular**: Makes claim about part of class (I and O)

## Translation to Standard Form

Natural language is often messy. We must translate statements into standard form:

### Example 1
**Natural:** "Every student passed"
**Standard Form:** All students are people who passed (A statement)

### Example 2
**Natural:** "Not all politicians are honest"
**Standard Form:** Some politicians are not honest people (O statement)

### Example 3
**Natural:** "There are no unicorns"
**Standard Form:** No unicorns are existing things (E statement)

### Example 4
**Natural:** "Cats are animals"
**Standard Form:** All cats are animals (A statement)

## Common Translation Patterns

### "Every," "Each," "Any" → All
- Every dog → All dogs
- Each student → All students
- Any mammal → All mammals

### "Not any," "None" → No
- Not any fish → No fish
- None of the students → No students

### "There are," "There exists" → Some
- There are brown dogs → Some dogs are brown
- There exists a prime number → Some numbers are prime

### "Not all," "Not every" → Some...not
- Not all dogs → Some dogs are not
- Not every student → Some students are not

## Translating Complex Statements

### With "Only"
**Pattern:** "Only P are S" → All S are P

**Example:** "Only mammals nurse their young"
**Translation:** All things that nurse their young are mammals

### With "The Only"
**Pattern:** "The only P are S" → All P are S

**Example:** "The only passing grades are A, B, and C"
**Translation:** All passing grades are grades in {A, B, C}

### With "Except," "Unless"
**Pattern:** "All S except T are P" → All S that are not T are P

**Example:** "All students except seniors must take the exam"
**Translation:** All students who are not seniors are people who must take the exam

## Distribution

A term is **distributed** if the statement makes a claim about every member of that class.

### Distribution Rules:
- **A statements:** S is distributed, P is not
  - "All dogs are mammals" - we're talking about ALL dogs, but not necessarily ALL mammals

- **E statements:** Both S and P are distributed
  - "No fish are mammals" - we're talking about ALL fish and ALL mammals

- **I statements:** Neither S nor P is distributed
  - "Some dogs are brown" - only some dogs, only some brown things

- **O statements:** P is distributed, S is not
  - "Some dogs are not brown" - only some dogs, but ALL brown things (excluded)

## Why Standard Form Matters

Converting to standard form allows us to:
1. Remove ambiguity from natural language
2. Make logical relationships explicit
3. Apply systematic rules to test validity
4. Compare and evaluate arguments precisely

In the next lesson, we'll learn how to visualize these relationships using Venn diagrams and test categorical syllogisms for validity.`,
          exercises: [
            {
              question: "Translate to standard form and identify the type (A, E, I, or O): 'Every rose is a flower.'",
              answer: "All roses are flowers. Type: A statement (Universal Affirmative)",
              explanation: "The word 'every' signals a universal quantifier 'all.' We're affirming that the entire class of roses is included in the class of flowers."
            },
            {
              question: "Translate to standard form: 'Only citizens can vote.'",
              answer: "All people who can vote are citizens. Type: A statement",
              explanation: "The word 'only' reverses the order. 'Only P are S' becomes 'All S are P.' We're saying that everyone in the voting class must be in the citizen class."
            },
            {
              question: "Which terms are distributed in this statement: 'No politicians are honest people'?",
              answer: "Both terms are distributed. In E statements (No S are P), we make claims about ALL members of both the subject class (politicians) and the predicate class (honest people).",
              explanation: "When we say NO politicians are honest, we're excluding ALL politicians from ALL honest people - making claims about both entire classes."
            },
            {
              question: "Translate to standard form: 'Not every student passed the exam.'",
              answer: "Some students are not people who passed the exam. Type: O statement",
              explanation: "'Not every' or 'not all' translates to 'some...not' (O statement). We're saying at least one student is excluded from the class of exam passers."
            }
          ],
          is_free: true
        },
        {
          title: "Venn Diagrams and Categorical Syllogisms",
          content: `# Venn Diagrams and Categorical Syllogisms

## Venn Diagrams for Categorical Statements

**Venn diagrams** are visual tools that represent relationships between classes using overlapping circles.

### Basic Setup
- Each class is represented by a circle
- Overlapping regions show potential class intersections
- We use shading and X marks to represent statements

## Representing the Four Forms

### A Statement: All S are P
- Shade the region of S that does NOT overlap with P
- This shows: everything in S must also be in P

**Example:** All dogs are mammals
- Shade the part of the dog circle outside the mammal circle
- This shows there are no dogs outside the mammal class

### E Statement: No S are P
- Shade the overlapping region between S and P
- This shows: nothing can be both S and P

**Example:** No fish are mammals
- Shade the intersection of fish and mammal circles
- This shows there's nothing in both classes

### I Statement: Some S are P
- Place an X in the overlapping region
- This shows: at least one thing is both S and P

**Example:** Some students are athletes
- Place X where student and athlete circles overlap
- This shows at least one thing is in both classes

### O Statement: Some S are not P
- Place an X in the region of S that does NOT overlap with P
- This shows: at least one S exists outside P

**Example:** Some students are not athletes
- Place X in student circle outside athlete circle
- This shows at least one student is not an athlete

## Categorical Syllogisms

A **categorical syllogism** is an argument with:
- Exactly **three terms** (called S, P, and M)
- Exactly **two premises**
- Exactly **one conclusion**
- All statements in standard categorical form

### The Three Terms

**Major Term (P):** The predicate of the conclusion
**Minor Term (S):** The subject of the conclusion
**Middle Term (M):** Appears in both premises but NOT in the conclusion

### Standard Syllogism Form

**Major Premise:** Contains P and M
**Minor Premise:** Contains S and M
**Conclusion:** Contains S and P (in form "S...P")

### Example Syllogism

All mammals are warm-blooded. (Major Premise: M-P)
All whales are mammals. (Minor Premise: S-M)
Therefore, all whales are warm-blooded. (Conclusion: S-P)

- S = whales (minor term)
- P = warm-blooded things (major term)
- M = mammals (middle term)

## Testing Validity with Venn Diagrams

To test a syllogism's validity using Venn diagrams:

### Step 1: Draw three overlapping circles
- Label them S, P, and M
- This creates 8 regions

### Step 2: Diagram the premises
- Diagram universal statements (A and E) first
- Then particular statements (I and O)
- Shade for universals, place X for particulars

### Step 3: Check if the conclusion is shown
- Look at the diagram with only the premises drawn
- If the conclusion is already visible, the argument is VALID
- If the conclusion is not shown, the argument is INVALID

### Example: Valid Syllogism

**Premises:**
All M are P
All S are M

**Procedure:**
1. Shade the part of M outside P (first premise)
2. Shade the part of S outside M (second premise)
3. Result: The part of S outside P is shaded

**Conclusion visible:** All S are P ✓ VALID

### Example: Invalid Syllogism

**Premises:**
All P are M
All M are S

**Procedure:**
1. Shade the part of P outside M
2. Shade the part of M outside S
3. Result: We can't determine the relationship between S and P

**Conclusion not shown:** INVALID

## Rules for Valid Syllogisms

A syllogism is valid if and only if it satisfies ALL these rules:

### Rule 1: Middle Term Distribution
The middle term must be distributed in at least one premise.

**Why:** The middle term connects S and P. If it's never distributed, we're not making a claim about the entire middle class, so we can't guarantee a connection.

### Rule 2: Distributed Terms in Conclusion
If a term is distributed in the conclusion, it must be distributed in its premise.

**Why:** We can't make a claim about an entire class in the conclusion unless we made that claim in a premise.

### Rule 3: Negative Premises
From two negative premises, no valid conclusion follows.

**Why:** Two negative premises only tell us what classes DON'T overlap, but don't establish any positive connection.

### Rule 4: Negative Premise and Conclusion
If one premise is negative, the conclusion must be negative.

**Why:** A negative premise breaks the connection between S and P through M. You can't get a positive conclusion from a broken connection.

### Rule 5: Particular Premises
From two particular premises, no valid conclusion follows.

**Why:** Particular premises only tell us about "some" members, which isn't enough to establish a definite conclusion.

### Rule 6: Particular Premise and Conclusion
If one premise is particular, the conclusion must be particular.

**Why:** A particular premise limits what we can conclude. We can't make a universal claim from partial information.

## Common Valid Forms

### Barbara (AAA-1)
All M are P
All S are M
∴ All S are P

### Celarent (EAE-1)
No M are P
All S are M
∴ No S are P

### Darii (AII-1)
All M are P
Some S are M
∴ Some S are P

### Ferio (EIO-1)
No M are P
Some S are M
∴ Some S are not P

## Why Categorical Logic Matters

Categorical logic teaches us to:
- Recognize class relationships in everyday reasoning
- Identify middle terms that connect ideas
- Spot invalid reasoning patterns
- Translate complex arguments into testable forms

This foundation prepares us for propositional and predicate logic, where we'll develop even more powerful analytical tools.`,
          exercises: [
            {
              question: "Draw a Venn diagram for 'No reptiles are mammals' and explain what you shaded.",
              answer: "Draw two overlapping circles labeled 'Reptiles' and 'Mammals.' Shade the overlapping region between them. This shows that nothing can be both a reptile and a mammal - the intersection is empty.",
              explanation: "E statements (No S are P) require shading the overlap to show the two classes are mutually exclusive."
            },
            {
              question: "Identify S, P, and M in this syllogism: 'All cats are felines. All felines are carnivores. Therefore, all cats are carnivores.'",
              answer: "S = cats (subject of conclusion), P = carnivores (predicate of conclusion), M = felines (appears in both premises, not in conclusion)",
              explanation: "The minor term (S) and major term (P) appear in the conclusion. The middle term (M) connects them in the premises but doesn't appear in the conclusion."
            },
            {
              question: "Is this syllogism valid? 'All dogs are mammals. Some pets are dogs. Therefore, some pets are mammals.'",
              answer: "Valid (Darii form: AII-1). The middle term 'dogs' is distributed in the first premise. When diagrammed: shade dogs outside mammals, place X in the overlap of pets and dogs. The X must be in the overlap of pets and mammals, showing the conclusion.",
              explanation: "This follows the Darii pattern and satisfies all validity rules. The middle term is properly distributed, and the particular conclusion follows from the particular premise."
            },
            {
              question: "Why is this syllogism invalid? 'All P are M. All M are S. Therefore, All P are S.'",
              answer: "Invalid due to Rule 2 (undistributed major term). In the conclusion 'All P are S,' the term S is distributed. But S was not distributed in its premise 'All M are S' (where S is the predicate of an A statement). We can't make a universal claim about S in the conclusion when we didn't make that claim in the premise.",
              explanation: "This is the fallacy of the illicit major. Just because all M are S doesn't mean all S are M, so we can't conclude that all P are S."
            }
          ],
          is_free: true
        },
        {
          title: "Introduction to Propositional Logic",
          content: `# Introduction to Propositional Logic

## From Categories to Propositions

While categorical logic analyzes relationships between classes, **propositional logic** (also called sentential logic) analyzes relationships between entire propositions or statements.

### Key Difference
- **Categorical:** Looks inside statements at subjects and predicates
- **Propositional:** Treats entire statements as single units

## Simple vs Compound Statements

### Simple Statements (Atomic)
Statements that cannot be broken down into smaller statements

**Examples:**
- It is raining
- Sarah is a student
- 2 + 2 = 4
- The cat is on the mat

### Compound Statements (Molecular)
Statements built from simpler statements using logical operators

**Examples:**
- It is raining AND the streets are wet
- Either John passed OR he will retake the course
- IF you study hard, THEN you will succeed
- It is NOT snowing

## The Five Logical Operators

### 1. Negation (NOT)
**Symbol:** ¬ or ~
**Example:** "It is not raining"
**Form:** ¬P

**Truth Condition:** True when P is false; false when P is true

### 2. Conjunction (AND)
**Symbol:** ∧ or &
**Example:** "It is raining AND it is cold"
**Form:** P ∧ Q

**Truth Condition:** True only when BOTH P and Q are true

### 3. Disjunction (OR)
**Symbol:** ∨
**Example:** "I will study OR I will fail"
**Form:** P ∨ Q

**Truth Condition:** True when AT LEAST ONE of P or Q is true (inclusive OR)

### 4. Conditional (IF...THEN)
**Symbol:** → or ⊃
**Example:** "IF it rains, THEN the streets will be wet"
**Form:** P → Q

**Components:**
- **Antecedent:** The "if" part (P)
- **Consequent:** The "then" part (Q)

**Truth Condition:** False only when P is true and Q is false

### 5. Biconditional (IF AND ONLY IF)
**Symbol:** ↔ or ≡
**Example:** "I will pass IF AND ONLY IF I study"
**Form:** P ↔ Q

**Truth Condition:** True when P and Q have the SAME truth value

## Translation from English to Symbols

### Step 1: Identify Simple Statements
Assign a capital letter to each distinct simple statement

**Example:** "If it rains, the game will be cancelled"
- P: It rains
- Q: The game will be cancelled

### Step 2: Identify Logical Operators
Determine which operators connect the simple statements

### Step 3: Use Parentheses
Group operations properly to avoid ambiguity

### Common Translation Patterns

#### Negation Indicators
- "not," "it is false that," "it is not the case that"
- **Example:** "It is not true that Sarah passed" → ¬P

#### Conjunction Indicators
- "and," "but," "although," "however," "moreover," "also"
- **Example:** "John is tall but Mary is short" → P ∧ Q

#### Disjunction Indicators  
- "or," "unless," "either...or"
- **Example:** "Either we leave now or we'll be late" → P ∨ Q

#### Conditional Indicators
- "if...then," "only if," "provided that," "given that," "implies"
- **Example:** "You will succeed if you work hard" → P → Q

**Note:** "Only if" reverses order!
- "You pass only if you study" → P → Q (P = you pass, Q = you study)

#### Biconditional Indicators
- "if and only if," "just in case," "exactly when," "necessary and sufficient"
- **Example:** "I am happy if and only if you are happy" → P ↔ Q

## Complex Translations

### Example 1: Multiple Operators
**English:** "If it rains and the game is outdoors, then the game will be cancelled"

**Translation:**
- P: It rains
- Q: The game is outdoors
- R: The game will be cancelled
- Form: (P ∧ Q) → R

### Example 2: Negation of Compounds
**English:** "It is not the case that both John and Mary attended"

**Translation:**
- P: John attended
- Q: Mary attended
- Form: ¬(P ∧ Q)

**Note:** This is DIFFERENT from "Neither John nor Mary attended": ¬P ∧ ¬Q

### Example 3: "Unless"
**English:** "We will go unless it rains"

**Translation:** "Unless" means "if not"
- P: We will go
- Q: It rains
- Form: ¬Q → P or equivalently P ∨ Q

## Operator Precedence

When operators appear without parentheses, apply them in this order:

1. **¬** (Negation) - highest precedence
2. **∧** (Conjunction)
3. **∨** (Disjunction)
4. **→** (Conditional)
5. **↔** (Biconditional) - lowest precedence

**Example:** P → Q ∨ R means P → (Q ∨ R), not (P → Q) ∨ R

**Best Practice:** When in doubt, use parentheses to make your meaning clear!

## Why Propositional Logic?

Propositional logic allows us to:
1. **Formalize arguments** from natural language
2. **Test validity** using truth tables
3. **Construct proofs** using inference rules
4. **Analyze complex reasoning** systematically
5. **Remove ambiguity** from everyday arguments

### Applications
- **Mathematics:** Formalizing mathematical reasoning
- **Computer Science:** Logic gates, programming, AI
- **Philosophy:** Analyzing philosophical arguments
- **Law:** Legal reasoning and precedent
- **Linguistics:** Meaning and inference in natural language

## Moving Forward

Now that we can translate English into propositional logic, we're ready to:
- Use **truth tables** to determine when statements are true
- Test **validity** of propositional arguments
- Learn **inference rules** to construct formal proofs
- Master **logical equivalences** to simplify expressions

In the next lesson, we'll explore truth tables - a powerful tool for analyzing the truth conditions of compound statements.`,
          exercises: [
            {
              question: "Translate to symbolic form: 'If Sarah studies and attends class, then she will pass.'",
              answer: "(P ∧ Q) → R, where P = Sarah studies, Q = Sarah attends class, R = Sarah will pass",
              explanation: "The 'if' clause contains a conjunction ('and'), which must be grouped with parentheses. The whole conjunction is the antecedent of the conditional."
            },
            {
              question: "Translate: 'You will succeed only if you work hard.' (Careful with 'only if'!)",
              answer: "P → Q, where P = You will succeed, Q = You work hard",
              explanation: "'Only if' introduces the consequent (necessary condition). 'You succeed only if you work hard' means working hard is necessary for success, so if you succeed, you must have worked hard."
            },
            {
              question: "What is the difference between ¬(P ∧ Q) and ¬P ∧ ¬Q?",
              answer: "¬(P ∧ Q) means 'It is not the case that both P and Q are true' (at least one is false). ¬P ∧ ¬Q means 'Both P is false AND Q is false' (neither is true). The first is true when at least one is false; the second requires both to be false.",
              explanation: "This is a common mistake! The negation of 'both' is not 'neither' - it's 'not both' (which allows one or both to be false)."
            },
            {
              question: "Translate: 'Neither John nor Mary passed the exam.'",
              answer: "¬P ∧ ¬Q, where P = John passed, Q = Mary passed. Alternative form: ¬(P ∨ Q)",
              explanation: "'Neither...nor' means both are false. This can be written as 'not P and not Q' or as 'not (P or Q)' by De Morgan's Law."
            }
          ],
          is_free: true
        },
        {
          title: "Truth Tables and Validity Testing",
          content: `# Truth Tables and Validity Testing

## What is a Truth Table?

A **truth table** is a systematic method for displaying all possible truth values of compound statements based on the truth values of their components.

### Purpose
- Show precisely when a statement is true or false
- Test logical relationships between statements
- Determine validity of arguments
- Verify logical equivalences

## Truth Tables for Simple Operators

### Negation (¬P)

| P | ¬P |
|---|-----|
| T | F   |
| F | T   |

**Rule:** Opposite of P

### Conjunction (P ∧ Q)

| P | Q | P ∧ Q |
|---|---|-------|
| T | T | T     |
| T | F | F     |
| F | T | F     |
| F | F | F     |

**Rule:** True only when BOTH are true

### Disjunction (P ∨ Q)

| P | Q | P ∨ Q |
|---|---|-------|
| T | T | T     |
| T | F | T     |
| F | T | T     |
| F | F | F     |

**Rule:** False only when BOTH are false

### Conditional (P → Q)

| P | Q | P → Q |
|---|---|-------|
| T | T | T     |
| T | F | F     |
| F | T | T     |
| F | F | T     |

**Rule:** False only when antecedent is true and consequent is false

**Key Insight:** A conditional with a false antecedent is automatically true (vacuously true)

### Biconditional (P ↔ Q)

| P | Q | P ↔ Q |
|---|---|-------|
| T | T | T     |
| T | F | F     |
| F | T | F     |
| F | F | T     |

**Rule:** True when both sides have the SAME truth value

## Building Truth Tables for Complex Statements

### Step 1: Determine the number of rows
- Count the number of distinct simple statements (n)
- Number of rows = 2^n
- 2 statements → 4 rows
- 3 statements → 8 rows
- 4 statements → 16 rows

### Step 2: List all possible combinations
- First variable: Alternate T and F every 2^(n-1) rows
- Second variable: Alternate every 2^(n-2) rows
- Continue pattern for each variable

### Step 3: Build up from simple to complex
- Start with the simplest sub-expressions
- Work outward to more complex expressions
- The final column is your answer

### Example: (P ∧ Q) → R

| P | Q | R | P ∧ Q | (P ∧ Q) → R |
|---|---|---|-------|-------------|
| T | T | T | T     | T           |
| T | T | F | T     | F           |
| T | F | T | F     | T           |
| T | F | F | F     | T           |
| F | T | T | F     | T           |
| F | T | F | F     | T           |
| F | F | T | F     | T           |
| F | F | F | F     | T           |

## Types of Statements

### Tautology
A statement that is **always true** (true in every row)

**Example:** P ∨ ¬P (Law of Excluded Middle)

| P | ¬P | P ∨ ¬P |
|---|-----|--------|
| T | F   | T      |
| F | T   | T      |

### Contradiction
A statement that is **always false** (false in every row)

**Example:** P ∧ ¬P (Law of Non-Contradiction)

| P | ¬P | P ∧ ¬P |
|---|-----|--------|
| T | F   | F      |
| F | T   | F      |

### Contingent
A statement that is **sometimes true, sometimes false**

**Example:** P ∧ Q

## Testing Argument Validity

An argument is **valid** if:
- Whenever all premises are true, the conclusion must be true
- There is NO row where all premises are true and conclusion is false

### Method
1. Construct a truth table with columns for each premise and the conclusion
2. Find rows where ALL premises are true
3. Check if the conclusion is true in those rows
4. If conclusion is true in all such rows → VALID
5. If conclusion is false in any such row → INVALID

### Example: Valid Argument

**Argument:**
- Premise 1: P → Q
- Premise 2: P
- Conclusion: Q

| P | Q | P → Q | P | Q |
|---|---|-------|---|---|
| T | T | T     | T | T | ← All premises true, conclusion true ✓
| T | F | F     | T | F | ← Not all premises true (skip)
| F | T | T     | F | T | ← Not all premises true (skip)
| F | F | T     | F | F | ← Not all premises true (skip)

**Result:** VALID (Modus Ponens)

### Example: Invalid Argument

**Argument:**
- Premise 1: P → Q
- Premise 2: Q
- Conclusion: P

| P | Q | P → Q | Q | P |
|---|---|-------|---|---|
| T | T | T     | T | T | ← All premises true, conclusion true
| T | F | F     | F | T | ← Not all premises true (skip)
| F | T | T     | T | F | ← All premises true, conclusion FALSE ✗
| F | F | T     | F | F | ← Not all premises true (skip)

**Result:** INVALID (Affirming the Consequent)

## Important Valid Argument Forms

### Modus Ponens
P → Q, P ∴ Q

### Modus Tollens
P → Q, ¬Q ∴ ¬P

### Hypothetical Syllogism
P → Q, Q → R ∴ P → R

### Disjunctive Syllogism
P ∨ Q, ¬P ∴ Q

### Constructive Dilemma
(P → Q) ∧ (R → S), P ∨ R ∴ Q ∨ S

## Common Invalid Forms (Fallacies)

### Affirming the Consequent
P → Q, Q ∴ P (INVALID)

### Denying the Antecedent
P → Q, ¬P ∴ ¬Q (INVALID)

## Logical Equivalence

Two statements are **logically equivalent** if they have identical truth values in every row of their truth tables.

### De Morgan's Laws
1. ¬(P ∧ Q) ≡ ¬P ∨ ¬Q
2. ¬(P ∨ Q) ≡ ¬P ∧ ¬Q

### Conditional Equivalences
1. P → Q ≡ ¬P ∨ Q
2. P → Q ≡ ¬Q → ¬P (Contrapositive)

### Double Negation
¬¬P ≡ P

## Practical Tips

### For Large Truth Tables
- Work systematically, one column at a time
- Double-check your work
- Look for patterns to simplify

### For Validity Testing
- Only check rows where ALL premises are true
- One counterexample (premises true, conclusion false) proves invalidity
- If no counterexample exists, argument is valid

### For Logical Equivalence
- Build truth tables for both statements
- Compare final columns
- If identical in every row, statements are equivalent

## Why Truth Tables Matter

Truth tables are:
- **Mechanical:** Follow clear, systematic rules
- **Decisive:** Give definitive answers about validity
- **Complete:** Show all possible scenarios
- **Foundational:** Basis for computer logic and circuit design

However, they become impractical for many variables (16 statements = 65,536 rows!). 

This is why we also learn proof methods in the next lessons - more efficient for complex arguments.`,
          exercises: [
            {
              question: "Complete this truth table for ¬P → Q. Is it a tautology, contradiction, or contingent?",
              answer: "T,T,T | T,F,F | F,T,T | F,F,T. It is contingent (true in 3 rows, false in 1 row).",
              explanation: "When P=F, ¬P=T. Then ¬P → Q has the same truth values as T → Q. When P=T, ¬P=F, making the conditional vacuously true regardless of Q."
            },
            {
              question: "Test validity: P ∨ Q, ¬P ∴ Q",
              answer: "VALID (Disjunctive Syllogism). When both premises are true (P∨Q is true AND ¬P is true), then P must be false. For P∨Q to be true when P is false, Q must be true. Therefore, conclusion is guaranteed.",
              explanation: "In the truth table, the only row where both premises are true is when P=F and Q=T. In that row, the conclusion Q is also true."
            },
            {
              question: "Are these statements logically equivalent: P → Q and ¬Q → ¬P? Explain.",
              answer: "YES, they are logically equivalent (Contrapositive). Both are false only when P is true and Q is false. In all other cases, both are true. This can be verified with a truth table showing identical columns.",
              explanation: "The contrapositive is always equivalent to the original conditional. This is one of the most useful logical equivalences in mathematics and logic."
            },
            {
              question: "Explain why 'If P then Q, and Q is true, therefore P is true' is INVALID.",
              answer: "This is the fallacy of affirming the consequent. The conditional P → Q only tells us what happens when P is true - it guarantees Q. But Q could be true for other reasons besides P. Example: 'If it rains (P), the street is wet (Q). The street is wet (Q). Therefore it rained (P)' - invalid because the street could be wet from a sprinkler.",
              explanation: "In the truth table, when P=F and Q=T, both premises are true but conclusion is false. This single counterexample proves invalidity."
            }
          ],
          is_free: true
        }
      ];

      for (let i = 0; i < sampleLessons.length; i++) {
        await base44.entities.Lesson.create({
          course_id: course.id,
          lesson_number: i + 1,
          ...sampleLessons[i]
        });
      }

      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['lessons'] });
    } catch (error) {
      console.error("Error creating sample course:", error);
    }
    setIsCreatingCourse(false);
  };

  const deleteAllCourses = async () => {
    if (!window.confirm('Delete ALL courses and lessons? This cannot be undone!')) return;

    setIsDeleting(true);
    try {
      for (const lesson of lessons) {
        await base44.entities.Lesson.delete(lesson.id);
      }

      for (const course of courses) {
        await base44.entities.Course.delete(course.id);
      }

      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['lessons'] });
    } catch (error) {
      console.error("Error deleting courses:", error);
    }
    setIsDeleting(false);
  };

  const hasAccess = (courseId) => {
    return subscriptions.some(sub => sub.course_id === courseId && sub.is_active);
  };

  const getCourseProgress = (courseId) => {
    const courseLessons = lessons.filter(l => l.course_id === courseId);
    const completed = courseLessons.filter(l =>
      lessonProgress.some(p => p.lesson_id === l.id && p.completed)
    ).length;
    return {
      completed,
      total: courseLessons.length,
      percentage: courseLessons.length > 0 ? (completed / courseLessons.length) * 100 : 0
    };
  };

  if (coursesLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-indigo-600 mx-auto mb-4" />
          <p className="text-lg text-slate-600">Loading courses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Logic Course</h1>
                <p className="text-slate-600">Master categorical, propositional, and predicate logic</p>
              </div>
            </div>
            {user?.role === 'admin' && (
              <div className="flex gap-2">
                <Button
                  onClick={deleteAllCourses}
                  disabled={isDeleting}
                  variant="destructive"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete All
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => setShowGenerateDialog(true)}
                  className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Build Course
                </Button>
              </div>
            )}
          </div>
        </motion.div>

        {courses.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course, index) => {
              const progress = getCourseProgress(course.id);
              const userHasAccess = hasAccess(course.id);
              const courseLessons = lessons.filter(l => l.course_id === course.id).sort((a, b) => a.lesson_number - b.lesson_number);

              return (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-xl transition-all duration-300 border-2 hover:border-indigo-300 bg-white/80 backdrop-blur-sm">
                    <CardHeader>
                      <div className="flex items-start justify-between mb-3">
                        <Badge className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
                          {courseLessons.length} Lessons
                        </Badge>
                        {userHasAccess ? (
                          <Badge className="bg-green-100 text-green-700 border-green-200">
                            <Unlock className="w-3 h-3 mr-1" />
                            Full Access
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700 border-amber-200">
                            <Lock className="w-3 h-3 mr-1" />
                            {course.free_lessons} Free
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-xl">{course.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm text-slate-600 line-clamp-3">
                        {course.description}
                      </p>

                      {userHasAccess && progress.total > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-600">Progress</span>
                            <span className="font-semibold">{progress.completed}/{progress.total}</span>
                          </div>
                          <Progress value={progress.percentage} className="h-2" />
                        </div>
                      )}

                      <div className="pt-4 border-t flex items-center justify-between">
                        <div>
                          {userHasAccess ? (
                            <p className="text-sm text-green-600 font-medium flex items-center gap-1">
                              <CheckCircle className="w-4 h-4" />
                              Enrolled
                            </p>
                          ) : (
                            <div>
                              <p className="text-2xl font-bold text-indigo-600">${course.price}</p>
                              <p className="text-xs text-slate-500">One-time payment</p>
                            </div>
                          )}
                        </div>
                        <Link to={createPageUrl(`CourseView?courseId=${course.id}`)}>
                          <Button className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white">
                            {userHasAccess ? 'Continue' : 'View Course'}
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-xl p-12 max-w-2xl mx-auto">
              <GraduationCap className="w-20 h-20 mx-auto text-indigo-300 mb-6" />
              <h2 className="text-2xl font-bold text-slate-900 mb-3">No Logic Course Available</h2>
              <p className="text-slate-600 text-lg mb-6">
                Create the comprehensive symbolic logic course with 5 free lessons covering categorical logic, propositional logic basics, Venn diagrams, and truth tables.
              </p>
              <div className="flex gap-3 justify-center">
                <Button
                  onClick={createSampleCourse}
                  disabled={isCreatingCourse}
                  size="lg"
                  className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
                >
                  {isCreatingCourse ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Create Logic Course
                    </>
                  )}
                </Button>
                {user?.role === 'admin' && (
                  <Button
                    onClick={() => setShowGenerateDialog(true)}
                    size="lg"
                    className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
                  >
                    <Sparkles className="w-5 h-5 mr-2" />
                    Generate Full Course (40 Lessons)
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {showGenerateDialog && (
          <GenerateCourseDialog onClose={() => setShowGenerateDialog(false)} />
        )}
      </div>
    </div>
  );
}