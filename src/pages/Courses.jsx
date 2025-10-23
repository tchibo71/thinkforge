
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
        title: "Metalogic: Foundations and Limits of Formal Systems",
        description: "A comprehensive university-level course on metalogic - the study of facts about and properties of logical systems. Learn to distinguish syntactic from semantic features, master truth-functional completeness, and explore soundness, completeness, compactness, and undecidability of First-Order Logic.",
        price: 249,
        is_premium: true,
        total_lessons: 40,
        free_lessons: 5
      });

      const sampleLessons = [
        {
          title: "Introduction to Metalogic",
          content: `# Introduction to Metalogic

## What is Metalogic?

**Metalogic** is the study of facts about and properties of logical systems as a whole. Unlike learning to use a particular logic system (such as constructing proofs), metalogic examines:

- The scope and limits of formal theorizing
- What is and is not possible to accomplish with a formal system
- What can and cannot be determined by purely formal processing
- What can be modeled formally

## The Central Distinction: Syntax vs. Semantics

One of the most fundamental concepts in metalogic is the distinction between:

### Syntactic Features
The **syntax** of a formal system concerns:
- The symbols and strings of symbols in the language
- Rules for forming well-formed formulas (wffs)
- Rules for deriving formulas from other formulas (proof rules)
- Purely structural/mechanical aspects

**Example**: In propositional logic, "P ∧ Q" is syntactically well-formed, while "∧ P Q" is not.

### Semantic Features
The **semantics** of a formal system concerns:
- What the symbols mean or represent
- Truth conditions for formulas
- Interpretations and models
- The relationship between formulas and what they're about

**Example**: Under an interpretation where P = "It is raining" and Q = "It is cold", "P ∧ Q" means "It is raining and it is cold."

## Why Study Metalogic?

Understanding metalogic allows us to answer crucial questions:

1. **Completeness**: Can every truth expressible in the language be proven?
2. **Soundness**: Does every provable formula correspond to a truth?
3. **Decidability**: Is there an algorithm to determine if any formula is provable?
4. **Expressive Completeness**: Can we express everything we want with a given set of operators?
5. **Compactness**: What's the relationship between infinite and finite satisfiability?

## The Remarkable Alignment

In certain formal systems, syntactic and semantic features line up exactly:
- Everything that's semantically true can be syntactically proven (completeness)
- Everything that's syntactically provable is semantically true (soundness)

We will prove this alignment for First-Order Logic in this course.

## Course Overview

We will cover:
1. Mathematical preliminaries (sets, functions, relations)
2. Formal language syntax
3. Interpretations and models
4. Truth-functional expressive completeness
5. Soundness of First-Order Logic
6. Completeness of First-Order Logic
7. Compactness theorem
8. Undecidability results

## Philosophy and Logic

As a Philosophy course, you will need to:
- **Master concepts**: Understand and explain key distinctions
- **Learn techniques**: Solve problems and construct proofs
- **Think critically**: Evaluate arguments about logical systems
- **Synthesize**: Connect metalogical results to broader philosophical questions`,
          exercises: [
            {
              question: "Explain the difference between syntax and semantics in your own words. Give an example of each.",
              answer: "Syntax concerns the form and structure of expressions (how they're written), while semantics concerns meaning and truth conditions (what they represent). Example: Syntactically, 'P → Q' is well-formed. Semantically, if P means 'It rains' and Q means 'Streets are wet', then 'P → Q' means 'If it rains, then streets are wet'.",
              explanation: "This distinction is fundamental to metalogic. Syntax is about symbols and rules; semantics is about meaning and truth."
            },
            {
              question: "What does it mean for a formal system to be 'complete'?",
              answer: "A formal system is complete if every semantic truth (formula that is true under all interpretations) can be syntactically proven within the system.",
              explanation: "Completeness bridges the gap between semantic truth and syntactic proof - it means our proof system can capture all the truths."
            },
            {
              question: "Why is the study of metalogic important for understanding the limits of formal systems?",
              answer: "Metalogic reveals what is and isn't possible with formal systems - what can be proven, what can be expressed, what can be decided algorithmically. This shows us both the power and limitations of formal reasoning.",
              explanation: "Understanding metalogic helps us know when formal methods will work and when they won't, preventing us from attempting the impossible."
            }
          ],
          is_free: true
        },
        {
          title: "Mathematical Preliminaries: Sets",
          content: `# Mathematical Preliminaries: Sets

## Why Mathematical Foundations?

Metalogic requires precise mathematical reasoning. We need to establish a foundation of mathematical concepts that we'll use throughout the course.

## Set Theory Basics

### What is a Set?

A **set** is a collection of distinct objects, considered as a whole. The objects in a set are called its **elements** or **members**.

**Notation**:
- x ∈ A means "x is an element of set A"
- x ∉ A means "x is not an element of set A"

### Ways to Specify Sets

**1. Roster Notation** (listing elements):
- A = {1, 2, 3, 4, 5}
- B = {red, blue, green}

**2. Set-Builder Notation** (defining by property):
- A = {x | x is a natural number less than 6}
- B = {x | x is a primary color}
- C = {x ∈ ℕ | x is even}

## Important Sets

- **ℕ** = {0, 1, 2, 3, ...} (natural numbers)
- **ℤ** = {..., -2, -1, 0, 1, 2, ...} (integers)
- **ℚ** = {p/q | p, q ∈ ℤ, q ≠ 0} (rational numbers)
- **ℝ** = real numbers
- **∅** = { } (empty set)

## Set Relations

### Subset
A ⊆ B means every element of A is also in B.

**Examples**:
- {1, 2} ⊆ {1, 2, 3, 4}
- ℕ ⊆ ℤ ⊆ ℚ ⊆ ℝ

### Proper Subset
A ⊂ B means A ⊆ B but A ≠ B.

### Equality
A = B means A ⊆ B and B ⊆ A (they have exactly the same elements).

## Set Operations

### Union
A ∪ B = {x | x ∈ A or x ∈ B}

**Example**: {1, 2, 3} ∪ {3, 4, 5} = {1, 2, 3, 4, 5}

### Intersection
A ∩ B = {x | x ∈ A and x ∈ B}

**Example**: {1, 2, 3} ∩ {3, 4, 5} = {3}

### Difference
A - B = {x | x ∈ A and x ∉ B}

**Example**: {1, 2, 3} - {3, 4, 5} = {1, 2}

### Complement
If we're working within a universe U, then:
Ā = U - A = {x ∈ U | x ∉ A}

### Cartesian Product
A × B = {(a, b) | a ∈ A and b ∈ B}

**Example**: {1, 2} × {a, b} = {(1,a), (1,b), (2,a), (2,b)}

## Power Set

The **power set** of A, written P(A) or 2^A, is the set of all subsets of A.

**Example**: If A = {1, 2}, then
P(A) = {∅, {1}, {2}, {1, 2}}

**Important Property**: If |A| = n, then |P(A)| = 2^n

## Cardinality

The **cardinality** of a set A, written |A|, is the number of elements in A.

**Examples**:
- |{1, 2, 3}| = 3
- |∅| = 0
- |ℕ| = ℵ₀ (infinite, but countable)

## Why This Matters for Metalogic

In metalogic, we use sets to define:
- **Languages**: Sets of symbols and formulas
- **Interpretations**: Functions from symbols to objects in a domain (a set)
- **Models**: Structures consisting of a domain set and interpretations
- **Proofs**: Finite sequences (which can be treated as sets) of formulas`,
          exercises: [
            {
              question: "Let A = {1, 2, 3} and B = {2, 3, 4, 5}. Find: (a) A ∪ B, (b) A ∩ B, (c) A - B, (d) B - A",
              answer: "(a) A ∪ B = {1, 2, 3, 4, 5}, (b) A ∩ B = {2, 3}, (c) A - B = {1}, (d) B - A = {4, 5}",
              explanation: "Union combines all elements; intersection finds common elements; difference removes elements of the second set from the first."
            },
            {
              question: "Find the power set of A = {a, b, c}. What is its cardinality?",
              answer: "P(A) = {∅, {a}, {b}, {c}, {a,b}, {a,c}, {b,c}, {a,b,c}}. |P(A)| = 8 = 2³",
              explanation: "The power set contains all possible subsets, including the empty set and the set itself. Since |A| = 3, |P(A)| = 2³ = 8."
            },
            {
              question: "Express in set-builder notation: the set of all even natural numbers.",
              answer: "{n ∈ ℕ | n is even} or {2k | k ∈ ℕ} or {n ∈ ℕ | ∃k ∈ ℕ (n = 2k)}",
              explanation: "Set-builder notation precisely defines sets by specifying the properties that elements must satisfy."
            }
          ],
          is_free: true
        },
        {
          title: "Functions and Relations",
          content: `# Functions and Relations

## Relations

A **relation** R from set A to set B is a subset of the Cartesian product A × B.

We write:
- a R b to mean (a, b) ∈ R
- "a is related to b by R"

### Example Relations

1. **"Less than" on ℕ**: R = {(a, b) | a < b}
   - 2 R 5 (because 2 < 5)
   - 5 R 2 is false

2. **"Divides" on ℤ**: R = {(a, b) | a divides b}
   - 3 R 12 (because 3 divides 12)
   - 4 R 10 is false

3. **"Parent of"**: R = {(p, c) | p is a parent of c}

## Properties of Relations

A relation R on a set A (i.e., R ⊆ A × A) can have these properties:

### Reflexive
∀x ∈ A: x R x

**Example**: "≤" is reflexive (every number ≤ itself)

### Symmetric
∀x, y ∈ A: if x R y, then y R x

**Example**: "is married to" is symmetric

### Antisymmetric
∀x, y ∈ A: if x R y and y R x, then x = y

**Example**: "≤" is antisymmetric

### Transitive
∀x, y, z ∈ A: if x R y and y R z, then x R z

**Example**: "<" is transitive

## Special Types of Relations

### Equivalence Relation
A relation that is reflexive, symmetric, and transitive.

**Examples**:
- Equality (=)
- "has the same birthday as"
- "is congruent to (mod n)"

### Partial Order
A relation that is reflexive, antisymmetric, and transitive.

**Examples**:
- ≤ on numbers
- ⊆ on sets
- "divides" on natural numbers

## Functions

A **function** f from A to B (written f: A → B) is a special relation where:
- Every element of A is related to exactly one element of B
- f ⊆ A × B
- For each a ∈ A, there exists exactly one b ∈ B such that (a, b) ∈ f

We write f(a) = b instead of (a, b) ∈ f.

### Function Terminology

- **Domain**: The set A (all inputs)
- **Codomain**: The set B (possible outputs)
- **Range**: {b ∈ B | ∃a ∈ A: f(a) = b} (actual outputs)

### Types of Functions

**Injective (One-to-One)**
∀x, y ∈ A: if f(x) = f(y), then x = y

Different inputs → different outputs

**Surjective (Onto)**
∀b ∈ B: ∃a ∈ A such that f(a) = b

Every element of codomain is hit

**Bijective**
Both injective and surjective (one-to-one correspondence)

## Composition of Functions

If f: A → B and g: B → C, then (g ∘ f): A → C is defined by:
(g ∘ f)(x) = g(f(x))

**Example**:
- f(x) = x + 2
- g(x) = 3x
- (g ∘ f)(x) = g(x + 2) = 3(x + 2) = 3x + 6

## Why Functions Matter in Metalogic

Functions are crucial for:

1. **Interpretations**: Assigning meanings to symbols
   - I: {P, Q, R, ...} → {true, false}

2. **Variable Assignments**: Assigning values to variables
   - v: {x, y, z, ...} → Domain

3. **Valuation Functions**: Computing truth values
   - V: {formulas} → {true, false}

4. **Encodings**: Representing formulas as numbers (for undecidability proofs)
   - g: {formulas} → ℕ

## Sequences

A **sequence** is a function from ℕ (or a subset) to some set.

**Notation**: ⟨a₀, a₁, a₂, ...⟩ or (aₙ)

**Examples**:
- ⟨2, 4, 6, 8, 10⟩ (finite sequence)
- ⟨1, 2, 3, 4, ...⟩ (infinite sequence of natural numbers)

Sequences are important for representing:
- Formulas (sequences of symbols)
- Proofs (sequences of formulas)
- Infinite structures`,
          exercises: [
            {
              question: "Is the relation R = {(1,1), (2,2), (3,3), (1,2), (2,3), (1,3)} on {1, 2, 3} transitive? Is it reflexive?",
              answer: "Yes, it is transitive: (1,2) and (2,3) are in R, and (1,3) is in R. Yes, it is reflexive: (1,1), (2,2), and (3,3) are all in R.",
              explanation: "Check transitivity by finding all pairs (x,y) and (y,z) and verifying (x,z) is present. Check reflexivity by verifying (x,x) for all x."
            },
            {
              question: "Let f(x) = 2x + 1 and g(x) = x². Find (f ∘ g)(x) and (g ∘ f)(x).",
              answer: "(f ∘ g)(x) = f(g(x)) = f(x²) = 2x² + 1. (g ∘ f)(x) = g(f(x)) = g(2x + 1) = (2x + 1)² = 4x² + 4x + 1.",
              explanation: "Function composition applies the inner function first, then the outer. Note that composition is not commutative: f ∘ g ≠ g ∘ f."
            },
            {
              question: "Is the function f: ℕ → ℕ defined by f(n) = 2n injective? Surjective? Bijective?",
              answer: "Injective: Yes (if 2m = 2n, then m = n). Surjective: No (odd numbers are not in the range). Bijective: No (not surjective).",
              explanation: "This function is one-to-one but not onto. Every even number is hit exactly once, but no odd numbers are hit."
            }
          ],
          is_free: true
        },
        {
          title: "Formal Language Syntax",
          content: `# Formal Language Syntax

## What is a Formal Language?

A **formal language** is a precisely defined set of strings constructed from a specified alphabet according to explicit formation rules.

Unlike natural languages (English, Spanish, etc.), formal languages have:
- **Precise syntax**: Exact rules for what counts as well-formed
- **No ambiguity**: Each string has exactly one structural reading
- **Decidable well-formedness**: Algorithm to check if a string is well-formed

## Components of Propositional Logic Syntax

### 1. The Alphabet

**Propositional Variables (Sentence Letters)**:
- P, Q, R, S, P₁, P₂, P₃, ... (infinitely many)
- Represent atomic propositions

**Logical Connectives**:
- ¬ (negation, "not")
- ∧ (conjunction, "and")
- ∨ (disjunction, "or")
- → (conditional, "if...then")
- ↔ (biconditional, "if and only if")

**Parentheses**:
- ( and )
- Used for grouping

### 2. Formation Rules

A string is a **well-formed formula (wff)** if and only if it can be generated by these rules:

**Base Case**:
- Every propositional variable is a wff
- (P, Q, R are wffs)

**Recursive Cases**:
- If φ is a wff, then (¬φ) is a wff
- If φ and ψ are wffs, then:
  - (φ ∧ ψ) is a wff
  - (φ ∨ ψ) is a wff
  - (φ → ψ) is a wff
  - (φ ↔ ψ) is a wff

**Nothing Else**:
- Only strings generated by these rules are wffs

### Examples

**Well-Formed**:
- P
- (¬Q)
- (P ∧ Q)
- ((P ∧ Q) → R)
- (¬(P ∨ (Q ∧ R)))

**Not Well-Formed**:
- ∧ P Q (operator in wrong position)
- P ∧ (connective requires two arguments)
- (P Q) (missing connective)
- P ∧ Q ∨ R (ambiguous without parentheses)

## Parsing Trees

We can represent the structure of a wff with a **parsing tree** (or formation tree).

**Example**: ((P ∧ Q) → R)

\`\`\`
        →
       / \\
      ∧   R
     / \\
    P   Q
\`\`\`

This shows:
- R is atomic
- (P ∧ Q) is formed by conjoining P and Q
- The whole formula is formed by making a conditional from (P ∧ Q) to R

## Structural Induction

Since wffs are defined recursively, we can prove properties of ALL wffs using **structural induction**:

**Base Case**: Prove the property holds for all atomic formulas

**Inductive Step**: Assume the property holds for wffs φ and ψ (inductive hypothesis), then prove it holds for:
- (¬φ)
- (φ ∧ ψ), (φ ∨ ψ), (φ → ψ), (φ ↔ ψ)

**Conclusion**: The property holds for all wffs

### Example Proof

**Theorem**: Every wff has an equal number of left and right parentheses.

**Proof**:

*Base Case*: Propositional variables P, Q, R, ... have 0 left parentheses and 0 right parentheses. ✓

*Inductive Step*:

Assume φ and ψ have equal numbers of left and right parentheses (IH).

- For (¬φ): Adds 1 left and 1 right parenthesis to φ. Still equal. ✓
- For (φ ∧ ψ): Adds 1 left and 1 right to the total from φ and ψ. Still equal. ✓
- Similarly for ∨, →, ↔. ✓

**Conclusion**: All wffs have equal numbers of left and right parentheses. ∎

## Unique Readability

**Theorem**: Every wff has a unique parsing tree.

This means there's no ambiguity in how to parse a wff - it has exactly one structure.

This is why we need parentheses: without them, "P ∧ Q ∨ R" could mean either ((P ∧ Q) ∨ R) or (P ∧ (Q ∨ R)).

## Conventions

To reduce parentheses, we often use conventions:

1. **Outermost parentheses**: Can be omitted
   - Write: P ∧ Q instead of (P ∧ Q)

2. **Precedence**: ¬ binds tightest, then ∧ and ∨, then →, then ↔
   - ¬P ∧ Q means (¬P) ∧ Q, not ¬(P ∧ Q)
   - P ∧ Q → R means (P ∧ Q) → R

3. **Association**: Same connectives associate to the right
   - P → Q → R means P → (Q → R)

These are just abbreviations - the fully parenthesized version is the "real" formula.

## Why Syntax Matters

Understanding formal syntax is crucial because:

1. **Clarity**: We need to know exactly what counts as a formula
2. **Proofs about formulas**: We can prove properties of ALL formulas using structural induction
3. **Syntax vs. Semantics**: This purely syntactic definition is separate from meaning
4. **Decidability**: There's an algorithm to check if a string is well-formed`,
          exercises: [
            {
              question: "Which of the following are well-formed formulas? (a) (P ∧ Q), (b) ∧PQ, (c) ((¬P) ∨ (Q → R)), (d) (P →)",
              answer: "(a) Yes - conjunction of two propositional variables. (c) Yes - disjunction of ¬P and Q→R. (b) No - connective in wrong position. (d) No - conditional needs two arguments.",
              explanation: "Check each against the formation rules. Each wff must be built from atomic formulas using the connectives properly."
            },
            {
              question: "Draw the parsing tree for: ((P ∨ Q) ∧ (¬R))",
              answer: "Root is ∧, left child is ∨ with children P and Q, right child is ¬ with child R.",
              explanation: "The main connective is ∧ (determines the root), connecting (P ∨ Q) and (¬R)."
            },
            {
              question: "Using our conventions, write ((((¬P) ∧ Q) → R) ∧ S) in abbreviated form.",
              answer: "¬P ∧ Q → R ∧ S",
              explanation: "Remove outer parentheses. Use precedence: ¬ tightest, then ∧, then →. So ¬P ∧ Q groups as (¬P) ∧ Q, and ¬P ∧ Q → R groups as (¬P ∧ Q) → R."
            }
          ],
          is_free: true
        },
        {
          title: "Truth, Interpretations, and Models",
          content: `# Truth, Interpretations, and Models

## From Syntax to Semantics

We've defined the **syntax** of propositional logic - which strings are well-formed. Now we turn to **semantics** - what these formulas mean and when they're true.

## Interpretations

An **interpretation** (or truth assignment) is a function:

I: {propositional variables} → {T, F}

An interpretation assigns a truth value (true or false) to each propositional variable.

### Example Interpretation

I₁(P) = T
I₁(Q) = F  
I₁(R) = T

This says: In interpretation I₁, P is true, Q is false, and R is true.

## Truth Valuation Function

Given an interpretation I, we extend it to a **truth valuation function** V_I that assigns truth values to ALL wffs.

The truth value of a complex formula depends on:
1. The truth values of its components (given by I)
2. The truth tables for the logical connectives

### Truth Tables for Connectives

**Negation**: ¬φ
| φ | ¬φ |
|---|---|
| T | F |
| F | T |

**Conjunction**: φ ∧ ψ
| φ | ψ | φ ∧ ψ |
|---|---|-------|
| T | T |   T   |
| T | F |   F   |
| F | T |   F   |
| F | F |   F   |

**Disjunction**: φ ∨ ψ
| φ | ψ | φ ∨ ψ |
|---|---|-------|
| T | T |   T   |
| T | F |   T   |
| F | T |   T   |
| F | F |   F   |

**Conditional**: φ → ψ
| φ | ψ | φ → ψ |
|---|---|-------|
| T | T |   T   |
| T | F |   F   |
| F | T |   T   |
| F | F |   T   |

**Biconditional**: φ ↔ ψ
| φ | ψ | φ ↔ ψ |
|---|---|-------|
| T | T |   T   |
| T | F |   F   |
| F | T |   F   |
| F | F |   T   |

### Computing Truth Values

**Definition**: V_I(φ) is defined recursively:

**Base Case**:
- If φ is a propositional variable P, then V_I(φ) = I(P)

**Recursive Cases**:
- V_I(¬φ) = T iff V_I(φ) = F
- V_I(φ ∧ ψ) = T iff V_I(φ) = T and V_I(ψ) = T
- V_I(φ ∨ ψ) = T iff V_I(φ) = T or V_I(ψ) = T (or both)
- V_I(φ → ψ) = T iff V_I(φ) = F or V_I(ψ) = T
- V_I(φ ↔ ψ) = T iff V_I(φ) = V_I(ψ)

### Example Computation

Given I(P) = T, I(Q) = F, I(R) = T

Find V_I((P ∧ Q) → R)

1. V_I(P) = T (from I)
2. V_I(Q) = F (from I)
3. V_I(P ∧ Q) = T ∧ F = F
4. V_I(R) = T (from I)
5. V_I((P ∧ Q) → R) = F → T = T

Therefore, (P ∧ Q) → R is **true** under interpretation I.

## Semantic Concepts

### Satisfiability

A formula φ is **satisfiable** if there exists some interpretation I such that V_I(φ) = T.

**Example**: P ∧ Q is satisfiable (true when both P and Q are true)

### Tautology

A formula φ is a **tautology** (or **valid**) if V_I(φ) = T for ALL interpretations I.

**Notation**: ⊨ φ

**Examples**:
- P ∨ ¬P (law of excluded middle)
- P → P
- (P → Q) ↔ (¬Q → ¬P)

### Contradiction

A formula φ is a **contradiction** (or **unsatisfiable**) if V_I(φ) = F for ALL interpretations I.

**Examples**:
- P ∧ ¬P
- (P ∨ Q) ∧ ¬P ∧ ¬Q

### Contingency

A formula is **contingent** if it's neither a tautology nor a contradiction - it's true under some interpretations and false under others.

**Example**: P ∧ Q

## Logical Consequence

φ is a **logical consequence** of a set of formulas Γ (written Γ ⊨ φ) if:

For every interpretation I, if V_I(γ) = T for all γ ∈ Γ, then V_I(φ) = T.

In other words: φ is true whenever all formulas in Γ are true.

### Example

{P, P → Q} ⊨ Q

This says: Q is a logical consequence of P and P → Q.

Proof: Suppose I is an interpretation where V_I(P) = T and V_I(P → Q) = T.

From V_I(P → Q) = T and V_I(P) = T, we must have V_I(Q) = T (otherwise the conditional would be false).

Therefore, whenever P and P → Q are both true, Q must also be true. ∎

## Logical Equivalence

Formulas φ and ψ are **logically equivalent** (written φ ≡ ψ or φ ⊨⊢ ψ) if:

V_I(φ) = V_I(ψ) for all interpretations I.

**Examples**:
- φ → ψ ≡ ¬φ ∨ ψ
- ¬(φ ∧ ψ) ≡ ¬φ ∨ ¬ψ (De Morgan's law)
- φ ↔ ψ ≡ (φ → ψ) ∧ (ψ → φ)

## Models

When V_I(φ) = T, we say I is a **model** of φ, written I ⊨ φ.

More generally:
- I ⊨ φ means "I makes φ true" or "φ is true in I" or "I satisfies φ"
- I ⊨ Γ means I ⊨ γ for all γ ∈ Γ

## The Semantic Method

To determine if something is a tautology, contradiction, or to check logical consequence, we can use **truth tables** that systematically check all interpretations.

### Example: Is (P → Q) → (¬Q → ¬P) a tautology?

| P | Q | P→Q | ¬Q | ¬P | ¬Q→¬P | (P→Q)→(¬Q→¬P) |
|---|---|-----|----|----|-------|---------------|
| T | T |  T  | F  | F  |   T   |       T       |
| T | F |  F  | T  | F  |   F   |       T       |
| F | T |  T  | F  | T  |   T   |       T       |
| F | F |  T  | T  | T  |   T   |       T       |

Since the final column is all T, yes, it's a tautology! ⊨ (P → Q) → (¬Q → ¬P)`,
          exercises: [
            {
              question: "Given I(P) = T, I(Q) = T, I(R) = F, compute V_I(¬P ∨ (Q → R)).",
              answer: "V_I(¬P) = F, V_I(Q) = T, V_I(R) = F, so V_I(Q → R) = T → F = F. Therefore V_I(¬P ∨ (Q → R)) = F ∨ F = F.",
              explanation: "Work from the atomic formulas up through the structure. The main connective is ∨, connecting ¬P (false) and Q → R (false)."
            },
            {
              question: "Is P → (Q → P) a tautology? Prove your answer.",
              answer: "Yes. Case 1: If P is true, then Q → P is true (true consequent), so P → (Q → P) is true. Case 2: If P is false, then P → (Q → P) is true (false antecedent). Therefore it's true in all cases.",
              explanation: "We can prove it's a tautology either by case analysis or by truth table. This particular formula says 'if P, then (if Q then P)' - a valid principle."
            },
            {
              question: "Show that {P ∨ Q, ¬P} ⊨ Q.",
              answer: "Suppose I ⊨ P ∨ Q and I ⊨ ¬P. Then V_I(P ∨ Q) = T and V_I(¬P) = T. Since V_I(¬P) = T, we have V_I(P) = F. Since V_I(P ∨ Q) = T and V_I(P) = F, we must have V_I(Q) = T. Therefore Q is a logical consequence.",
              explanation: "This is disjunctive syllogism: if P or Q is true, and P is false, then Q must be true."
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
                <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Metalogic: Foundations and Limits</h1>
                <p className="text-slate-600">Explore the properties and limits of formal logical systems</p>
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
              <h2 className="text-2xl font-bold text-slate-900 mb-3">No Metalogic Course Available</h2>
              <p className="text-slate-600 text-lg mb-6">
                Create a comprehensive metalogic course covering the foundations and limits of formal systems.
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
                      Create Metalogic Course (5 Lessons)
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
