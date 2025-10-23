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
        title: "Advanced Metalogic and Formal Systems",
        description: "A comprehensive course on basic metalogic with mathematical preliminaries. Study the scope and limits of formal theorizing, the syntax and semantics of formal languages, and major results including soundness, completeness, compactness, and undecidability of First-Order Logic.",
        price: 199,
        is_premium: true,
        total_lessons: 40,
        free_lessons: 5
      });

      // Create 5 sample lessons
      const sampleLessons = [
        {
          title: "Introduction to Metalogic",
          content: `# Introduction to Metalogic

## What is Metalogic?

Metalogic is the study of facts about and properties of logical systems as a whole. Unlike learning to use a particular logic system (e.g., to construct proofs within that system), metalogic examines the scope and limits of formal theorizing itself.

### Metalogic vs Object Logic

- **Object Logic**: Working within a logical system (constructing proofs, deriving conclusions)
- **Metalogic**: Studying properties of the logical system itself (what the system can and cannot do)

**Example:**
- Object Logic: Proving "P → Q, P ⊢ Q" (modus ponens) within a system
- Metalogic: Proving that the logical system is complete (every valid formula is provable)

## The Scope and Limits of Formal Systems

Metalogical facts determine:
- What can be determined by purely formal processing
- What can be modeled formally
- The limitations of formal systems
- Relationships between different formal systems

### Key Questions in Metalogic

1. **Consistency**: Can we derive a contradiction in the system?
2. **Completeness**: Can we prove every truth expressible in the system?
3. **Decidability**: Is there an algorithm to determine if any formula is provable?
4. **Expressiveness**: What can and cannot be expressed in the formal language?

## Syntax vs Semantics: The Central Distinction

One of the central issues in metalogic is the distinction between:

### Syntactic Features
- The formal symbols and rules for manipulating them
- Proof systems and derivations
- What can be proven using formal rules
- Notation: ⊢ (turnstile) for "provable"

### Semantic Features
- The meaning or interpretation of symbols
- Truth conditions
- What is actually true in interpretations
- Notation: ⊨ (double turnstile) for "semantically entails"

**The Remarkable Fact**: In certain formal systems, these features line up exactly! We will prove this alignment for First-Order Logic.

## Course Roadmap

Throughout this course, we will cover:

1. **Mathematical Preliminaries**: Set theory, functions, relations, induction
2. **Formal Language Syntax**: How to construct well-formed formulas
3. **Interpretations and Models**: Giving meaning to formal symbols
4. **Expressive Completeness**: Which logical operators are sufficient
5. **Soundness**: If it's provable, it must be true
6. **Completeness**: If it's true, it must be provable
7. **Compactness**: A set of formulas has a model iff every finite subset does
8. **Undecidability**: Some questions cannot be algorithmically decided

## Why Study Metalogic?

### Philosophical Significance
- Understanding the limits of formal reasoning
- Gödel's incompleteness theorems show fundamental limits
- Insight into the nature of mathematical truth

### Practical Applications
- Computer science: automated theorem proving
- Artificial intelligence: knowledge representation
- Mathematics: foundations of mathematics
- Linguistics: formal semantics

## Learning Approach

This course requires:
- **Conceptual Understanding**: Grasp key distinctions and concepts
- **Technical Skill**: Master techniques for problems and proofs
- **Philosophical Reflection**: Consider implications of metalogical results

Each lesson will combine:
- Clear explanations of concepts
- Worked examples
- Practice exercises
- Proofs and proof techniques`,
          exercises: [
            {
              question: "Explain the difference between object logic and metalogic. Give an example of each.",
              answer: "Object logic involves working within a logical system, such as using modus ponens to derive Q from P→Q and P. Metalogic involves studying properties of the logical system itself, such as proving that the system is sound (everything provable is true) or complete (everything true is provable).",
              explanation: "This distinction is fundamental to understanding metalogic. Object logic is first-order reasoning; metalogic is reasoning about reasoning."
            },
            {
              question: "What is the difference between syntactic and semantic features of a formal system?",
              answer: "Syntactic features concern the formal symbols and rules for manipulating them (what can be proven using formal rules, denoted ⊢). Semantic features concern the meaning or interpretation of symbols (what is actually true in interpretations, denoted ⊨). The remarkable fact is that in certain systems like First-Order Logic, these align: a formula is provable if and only if it's semantically valid.",
              explanation: "Understanding this syntax-semantics distinction is crucial for appreciating major metalogical results like soundness and completeness theorems."
            },
            {
              question: "Why is the study of metalogic philosophically significant?",
              answer: "Metalogic reveals the fundamental limits of formal reasoning. Results like Gödel's incompleteness theorems show that no consistent formal system can prove all truths about arithmetic. This has profound implications for understanding the nature of mathematical truth, the limits of computation, and the scope of formal methods in philosophy and science.",
              explanation: "Metalogic doesn't just tell us how to use logic—it tells us what logic can and cannot accomplish in principle."
            }
          ],
          is_free: true
        },
        {
          title: "Mathematical Preliminaries: Sets and Functions",
          content: `# Mathematical Preliminaries: Sets and Functions

## Set Theory Basics

### What is a Set?

A **set** is a collection of objects (called elements or members). Sets are fundamental to mathematical logic and metalogic.

**Notation:**
- Capital letters for sets: A, B, C
- ∈ means "is an element of": x ∈ A means "x is in set A"
- ∉ means "is not an element of": x ∉ A means "x is not in set A"

### Ways to Specify Sets

**1. Roster Notation (listing elements):**
- A = {1, 2, 3, 4, 5}
- B = {red, blue, green}

**2. Set-Builder Notation (describing properties):**
- A = {x | x is a natural number and x < 6}
- B = {x | x is a primary color}

### Important Sets

- **ℕ** (Natural numbers): {0, 1, 2, 3, ...}
- **ℤ** (Integers): {..., -2, -1, 0, 1, 2, ...}
- **ℚ** (Rational numbers): All fractions
- **ℝ** (Real numbers): All points on the number line
- **∅** (Empty set): The set with no elements

## Set Operations

### Basic Operations

**1. Union (∪)**: All elements in either set
- A ∪ B = {x | x ∈ A or x ∈ B}
- Example: {1,2,3} ∪ {3,4,5} = {1,2,3,4,5}

**2. Intersection (∩)**: Elements in both sets
- A ∩ B = {x | x ∈ A and x ∈ B}
- Example: {1,2,3} ∩ {3,4,5} = {3}

**3. Difference (−)**: Elements in first set but not second
- A − B = {x | x ∈ A and x ∉ B}
- Example: {1,2,3} − {3,4,5} = {1,2}

**4. Complement (A̅ or A^c)**: Elements not in the set
- A̅ = {x | x ∉ A}
- (Relative to a universal set U)

### Subset Relation

**Definition**: A ⊆ B means every element of A is also in B

- A ⊆ B iff (∀x)(x ∈ A → x ∈ B)
- **Proper subset**: A ⊂ B means A ⊆ B and A ≠ B

**Examples:**
- {1,2} ⊆ {1,2,3,4}
- ∅ ⊆ A for any set A
- A ⊆ A for any set A

## Functions

### Definition

A **function** f from set A to set B (written f: A → B) is a rule that assigns to each element of A exactly one element of B.

- **Domain**: Set A (input values)
- **Codomain**: Set B (possible output values)
- **Range**: Actual output values {f(x) | x ∈ A}

### Types of Functions

**1. Injective (One-to-One)**
- Different inputs give different outputs
- If f(x₁) = f(x₂), then x₁ = x₂
- Example: f(x) = 2x on real numbers

**2. Surjective (Onto)**
- Every element of codomain is hit
- For all y ∈ B, there exists x ∈ A such that f(x) = y
- Example: f(x) = x² from ℝ to ℝ⁺

**3. Bijective (One-to-One Correspondence)**
- Both injective and surjective
- Perfect pairing between domain and codomain
- Example: f(x) = x on any set to itself

## Cardinality

**Definition**: The cardinality of a set is its "size" or number of elements.

### Finite Sets
- |{1,2,3}| = 3
- |∅| = 0

### Infinite Sets
- |ℕ| = ℵ₀ (aleph-null, countably infinite)
- |ℝ| = c (the continuum, uncountably infinite)

**Key Fact**: Two sets have the same cardinality if there exists a bijection between them.

## Cartesian Product

**Definition**: A × B = {(a,b) | a ∈ A and b ∈ B}

The set of all ordered pairs with first element from A and second from B.

**Example:**
- {1,2} × {a,b} = {(1,a), (1,b), (2,a), (2,b)}
- |A × B| = |A| × |B|

## Relations

A **binary relation** R from A to B is a subset of A × B.

We write aRb to mean (a,b) ∈ R.

**Examples:**
- "Less than" on numbers: < ⊆ ℝ × ℝ
- "Parent of" on people
- "Divides" on integers

### Properties of Relations (on a single set A)

**1. Reflexive**: ∀x ∈ A, xRx
- Example: ≤ (every number is ≤ itself)

**2. Symmetric**: ∀x,y ∈ A, if xRy then yRx
- Example: "is sibling of"

**3. Transitive**: ∀x,y,z ∈ A, if xRy and yRz then xRz
- Example: < (if x < y and y < z, then x < z)

**4. Antisymmetric**: ∀x,y ∈ A, if xRy and yRx then x = y
- Example: ≤

## Why This Matters for Metalogic

These mathematical tools are essential for:

1. **Formal Languages**: Sets of symbols, sets of formulas
2. **Interpretations**: Functions from symbols to meanings
3. **Models**: Relations on domains
4. **Cardinality**: Countable vs uncountable sets of formulas
5. **Induction Proofs**: Based on well-founded relations

In the next lessons, we'll use these tools to precisely define formal languages and their properties.`,
          exercises: [
            {
              question: "Let A = {1, 2, 3, 4} and B = {3, 4, 5, 6}. Find A ∪ B, A ∩ B, and A − B.",
              answer: "A ∪ B = {1, 2, 3, 4, 5, 6}, A ∩ B = {3, 4}, A − B = {1, 2}",
              explanation: "Union takes all elements from both sets, intersection takes only common elements, and difference takes elements in A but not in B."
            },
            {
              question: "Is the function f(x) = x² from ℝ to ℝ injective? Surjective? Explain.",
              answer: "Not injective because f(2) = f(-2) = 4 (different inputs give same output). Not surjective because negative numbers are never output (range is only non-negative reals). Therefore, not bijective.",
              explanation: "However, if we restrict the domain to non-negative reals and codomain to non-negative reals, it becomes bijective."
            },
            {
              question: "Give an example of a relation on the set of people that is reflexive and symmetric but not transitive.",
              answer: "The relation 'shares at least one parent with' is reflexive (everyone shares parents with themselves) and symmetric (if A shares a parent with B, then B shares a parent with A), but not transitive (A and B might share mother, B and C might share father, but A and C might share no parents).",
              explanation: "This shows that relations can have some properties without having all properties. An equivalence relation must be reflexive, symmetric, AND transitive."
            }
          ],
          is_free: true
        },
        {
          title: "Mathematical Induction and Recursive Definitions",
          content: `# Mathematical Induction and Recursive Definitions

## Principle of Mathematical Induction

Mathematical induction is a fundamental proof technique for establishing properties that hold for all natural numbers.

### The Structure of Induction Proofs

To prove that P(n) holds for all natural numbers n ≥ n₀:

**1. Base Case**: Prove P(n₀) is true
**2. Inductive Step**: Prove that if P(k) is true (inductive hypothesis), then P(k+1) is true
**3. Conclusion**: By the principle of induction, P(n) holds for all n ≥ n₀

### Why Induction Works

Think of dominoes:
- The base case knocks over the first domino
- The inductive step ensures each domino knocks over the next
- Therefore, all dominoes fall

**Formal Justification**: Based on the well-ordering principle of natural numbers—every non-empty set of natural numbers has a least element.

## Standard Induction Examples

### Example 1: Sum of First n Natural Numbers

**Claim**: For all n ≥ 1, 1 + 2 + 3 + ... + n = n(n+1)/2

**Proof**:

*Base Case* (n = 1):
- LHS = 1
- RHS = 1(1+1)/2 = 1
- Base case holds ✓

*Inductive Step*: Assume P(k) holds, i.e., 1 + 2 + ... + k = k(k+1)/2

We must prove P(k+1): 1 + 2 + ... + k + (k+1) = (k+1)(k+2)/2

Starting from LHS:
1 + 2 + ... + k + (k+1)
= [k(k+1)/2] + (k+1)          [by inductive hypothesis]
= k(k+1)/2 + 2(k+1)/2
= [k(k+1) + 2(k+1)]/2
= (k+1)(k+2)/2                [factoring]
= RHS ✓

*Conclusion*: By mathematical induction, the formula holds for all n ≥ 1. ∎

### Example 2: Divisibility

**Claim**: For all n ≥ 1, 7^n − 1 is divisible by 6

**Proof**:

*Base Case* (n = 1):
- 7¹ − 1 = 6, which is divisible by 6 ✓

*Inductive Step*: Assume 7^k − 1 is divisible by 6

This means 7^k − 1 = 6m for some integer m, so 7^k = 6m + 1

We must show 7^(k+1) − 1 is divisible by 6:

7^(k+1) − 1 = 7·7^k − 1
            = 7(6m + 1) − 1      [substituting 7^k = 6m + 1]
            = 42m + 7 − 1
            = 42m + 6
            = 6(7m + 1)

Since this is 6 times an integer, 7^(k+1) − 1 is divisible by 6 ✓

*Conclusion*: By induction, 7^n − 1 is divisible by 6 for all n ≥ 1. ∎

## Strong Induction

Sometimes we need to assume P holds for ALL values less than k, not just k.

### Strong Induction Principle

To prove P(n) for all n ≥ n₀:

**1. Base Case(s)**: Prove P(n₀), P(n₀+1), ... (may need multiple)
**2. Strong Inductive Step**: Assume P(j) holds for all n₀ ≤ j ≤ k, prove P(k+1)
**3. Conclusion**: By strong induction, P(n) holds for all n ≥ n₀

### Example: Fundamental Theorem of Arithmetic

**Claim**: Every integer n ≥ 2 can be written as a product of prime numbers

**Proof**:

*Base Case* (n = 2):
- 2 is prime, so it's a product of primes (itself) ✓

*Strong Inductive Step*: Assume every integer from 2 to k can be written as a product of primes.

Consider k+1:
- **Case 1**: k+1 is prime → it's already a product of primes ✓
- **Case 2**: k+1 is composite → k+1 = a·b where 2 ≤ a, b ≤ k
  - By strong inductive hypothesis, both a and b are products of primes
  - Therefore k+1 = a·b is a product of primes ✓

*Conclusion*: By strong induction, every integer ≥ 2 is a product of primes. ∎

## Recursive Definitions

Induction and recursion are closely related. We can define objects recursively and prove properties about them inductively.

### Recursive Definition Structure

**1. Base Case**: Define the object for the simplest case(s)
**2. Recursive Case**: Define complex objects in terms of simpler ones

### Example 1: Factorial

**Definition**:
- Base: 0! = 1
- Recursive: n! = n · (n−1)! for n ≥ 1

This gives us: 3! = 3 · 2! = 3 · 2 · 1! = 3 · 2 · 1 · 0! = 3 · 2 · 1 · 1 = 6

### Example 2: Fibonacci Numbers

**Definition**:
- Base: F(0) = 0, F(1) = 1
- Recursive: F(n) = F(n−1) + F(n−2) for n ≥ 2

This gives us: 0, 1, 1, 2, 3, 5, 8, 13, 21, ...

## Structural Induction

For recursively defined structures, we use **structural induction**:

**1. Base Case**: Prove property holds for base objects
**2. Inductive Step**: Assume property holds for simpler structures, prove it for composite structure

This will be crucial when we define formal languages recursively!

### Example: Length of Strings

Let Σ = {a, b} be an alphabet. Define strings recursively:
- Base: ε (empty string) is a string
- Recursive: If w is a string and x ∈ Σ, then wx is a string

Define length |w|:
- Base: |ε| = 0
- Recursive: |wx| = |w| + 1

**Claim**: For any strings v and w, |vw| = |v| + |w|

**Proof** by structural induction on w:
- Base: |vε| = |v| = |v| + 0 = |v| + |ε| ✓
- Inductive: Assume |vy| = |v| + |y| for some string y
  - Consider |v(yx)| where x ∈ Σ
  - |v(yx)| = |(vy)x| = |vy| + 1 = (|v| + |y|) + 1 = |v| + (|y| + 1) = |v| + |yx| ✓

## Why This Matters for Metalogic

Induction and recursion are essential for:

1. **Defining Formal Languages**: Formulas are defined recursively
2. **Proving Properties**: Structural induction on formula complexity
3. **Building Proofs**: Proof trees are recursive structures
4. **Counting**: Cardinality of infinite sets of formulas

In the next lesson, we'll use these techniques to precisely define the syntax of propositional logic.`,
          exercises: [
            {
              question: "Use mathematical induction to prove that for all n ≥ 1, 1² + 2² + 3² + ... + n² = n(n+1)(2n+1)/6",
              answer: "Base case (n=1): 1² = 1 and 1(2)(3)/6 = 1 ✓. Inductive step: Assume formula holds for k. Then 1² + ... + k² + (k+1)² = k(k+1)(2k+1)/6 + (k+1)² = (k+1)[k(2k+1) + 6(k+1)]/6 = (k+1)[2k² + k + 6k + 6]/6 = (k+1)[2k² + 7k + 6]/6 = (k+1)(k+2)(2k+3)/6 = (k+1)((k+1)+1)(2(k+1)+1)/6 ✓",
              explanation: "The key is to factor out (k+1) after adding (k+1)² to both sides, then simplify to get the formula with k+1 substituted for k."
            },
            {
              question: "Define the set of binary strings recursively, then use structural induction to prove every binary string has length equal to the number of 0s and 1s it contains.",
              answer: "Definition: (Base) ε is a binary string; (Recursive) if w is a binary string and b ∈ {0,1}, then wb is a binary string. Proof: Base case: |ε| = 0 = number of 0s and 1s in ε ✓. Inductive step: Assume |w| equals number of 0s and 1s in w. Then |wb| = |w| + 1, and wb contains one more digit than w, so the count increases by 1. Therefore |wb| = (count in w) + 1 = |w| + 1 ✓",
              explanation: "This demonstrates how structural induction mirrors the recursive definition, proving properties by following the structure of how objects are built."
            },
            {
              question: "Explain when you would use strong induction instead of regular induction. Give an example.",
              answer: "Use strong induction when proving P(k+1) requires assuming P holds for multiple previous values, not just P(k). Example: Proving every amount ≥12 cents can be made with 4-cent and 5-cent stamps requires knowing results for both k-3 (using a 4-cent) and k-4 (using a 5-cent), so we need the strong inductive hypothesis that all values from 12 to k can be made.",
              explanation: "Strong induction is necessary when the recursive structure of a problem or definition references multiple previous cases, not just the immediately preceding one."
            }
          ],
          is_free: true
        },
        {
          title: "Syntax of Propositional Logic",
          content: `# Syntax of Propositional Logic

## What is Syntax?

**Syntax** concerns the formal structure of expressions—the rules for forming well-formed formulas (wffs)—without regard to their meaning.

Think of syntax as grammar: it tells us which strings of symbols are "grammatical" (well-formed) in our formal language.

### Syntax vs Semantics

- **Syntax**: Form, structure, what strings are allowed
- **Semantics**: Meaning, truth, interpretation

This distinction is central to metalogic!

## The Alphabet of Propositional Logic

Our formal language is built from these symbols:

### 1. Propositional Variables (or Atoms)
- Typically: p, q, r, s, p₁, p₂, p₃, ...
- Represent simple propositions like "It is raining" or "2 + 2 = 4"
- Denote the set of all propositional variables as **Prop**

### 2. Logical Connectives
- ¬ (negation, "not")
- ∧ (conjunction, "and")
- ∨ (disjunction, "or")
- → (conditional, "if...then")
- ↔ (biconditional, "if and only if")

### 3. Parentheses
- ( and )
- Used for grouping to avoid ambiguity

## Recursive Definition of Formulas

We define the set of **well-formed formulas** (wffs) of propositional logic recursively:

### Base Case
Every propositional variable is a wff:
- If p ∈ Prop, then p is a wff

### Recursive Cases
If φ and ψ are wffs, then so are:
1. (¬φ)
2. (φ ∧ ψ)
3. (φ ∨ ψ)
4. (φ → ψ)
5. (φ → ψ)

### Nothing Else
Only strings generated by the above rules are wffs.

**Notation**: We write **Form** for the set of all wffs.

## Examples

### Well-Formed Formulas
✓ p
✓ (¬q)
✓ (p ∧ q)
✓ ((p → q) ∧ (q → r))
✓ (¬(p ∨ (¬q)))

### NOT Well-Formed
✗ ∧pq (connective before arguments)
✗ (p ∧) (missing second argument)
✗ p ∧ q ∨ r (ambiguous without parentheses)
✗ (p ∧ ∧ q) (connective applied to connective)

## Parsing and Parse Trees

For any wff, we can construct a **parse tree** showing how it was built:

### Example: ((p ∧ q) → r)

```
       →
      / \
     ∧   r
    / \
   p   q
```

This shows the formula was constructed by:
1. Starting with atoms p, q, r
2. Forming (p ∧ q)
3. Forming ((p ∧ q) → r)

### Unique Readability

**Theorem**: Every wff has a unique parse tree.

This means:
- No ambiguity in how to "read" a formula
- Every formula has a unique main connective (the root of its parse tree)
- Parentheses completely determine structure

## Conventions to Reduce Parentheses

To make formulas more readable, we adopt conventions:

### 1. Outermost Parentheses
We drop the outermost parentheses:
- Write: p ∧ q instead of (p ∧ q)
- Write: p → q → r instead of (p → (q → r))

### 2. Precedence Hierarchy
When parentheses are omitted, apply connectives in this order:
1. ¬ (highest precedence, binds tightest)
2. ∧, ∨
3. →
4. ↔ (lowest precedence)

**Examples:**
- ¬p ∧ q means (¬p) ∧ q, not ¬(p ∧ q)
- p ∨ q → r means (p ∨ q) → r, not p ∨ (q → r)
- p → q → r means p → (q → r) (→ associates right)

### 3. Association
- → and ↔ associate to the right
- ∧ and ∨ associate to the left

**Always use parentheses when in doubt!** Formal proofs require full parenthesization.

## Subformulas

### Definition
A **subformula** of φ is any formula that appears in the parse tree of φ.

**Formally** (recursive definition):
- Every formula φ is a subformula of itself
- If (¬ψ) is a subformula of φ, then ψ is a subformula of φ
- If (ψ ⊙ χ) is a subformula of φ (where ⊙ is ∧, ∨, →, or ↔), then ψ and χ are subformulas of φ

### Example
Subformulas of ((p → q) ∧ ¬r):
1. ((p → q) ∧ ¬r) [the whole formula]
2. (p → q)
3. (¬r)
4. p
5. q
6. r

## Complexity Measures

We can measure the "complexity" of a formula in different ways:

### 1. Number of Connectives
**Definition**: c(φ) = number of logical connectives in φ

**Recursive definition:**
- c(p) = 0 for any propositional variable p
- c(¬φ) = c(φ) + 1
- c(φ ⊙ ψ) = c(φ) + c(ψ) + 1 (where ⊙ is any binary connective)

**Example**: c((p → q) ∧ ¬r) = c(p→q) + c(¬r) + 1 = 1 + 1 + 1 = 3

### 2. Formula Length
**Definition**: len(φ) = total number of symbols (variables, connectives, parentheses)

### 3. Formula Depth
**Definition**: depth(φ) = maximum nesting of connectives

This equals the height of the parse tree.

## Substitution

### Definition
φ[ψ/p] means "substitute ψ for every occurrence of p in φ"

**Examples:**
- (p ∧ q)[r ∨ s/p] = ((r ∨ s) ∧ q)
- (p → p)[q ∧ r/p] = ((q ∧ r) → (q ∧ r))

**Important**: Substitution must replace ALL occurrences consistently.

## Induction on Formula Complexity

Many properties of formulas are proved by **structural induction** on formula complexity.

### Proof Template

To prove "All wffs have property P":

*Base Case*: Prove P holds for all propositional variables

*Inductive Step*: Assume P holds for formulas φ and ψ
- Prove P holds for ¬φ
- Prove P holds for φ ∧ ψ
- Prove P holds for φ ∨ ψ
- Prove P holds for φ → ψ
- Prove P holds for φ ↔ ψ

*Conclusion*: By structural induction, P holds for all wffs

### Example Proof

**Claim**: Every wff has an equal number of left and right parentheses.

**Proof** by structural induction:

*Base Case*: Propositional variables p have 0 left and 0 right parentheses ✓

*Inductive Step*: Assume φ and ψ each have equal numbers of left and right parentheses.
- (¬φ): Adds 1 left and 1 right parenthesis to φ, so still equal ✓
- (φ ∧ ψ): Adds 1 left and 1 right to the combination of φ and ψ, which already have equal numbers, so still equal ✓
- Same reasoning for ∨, →, ↔ ✓

*Conclusion*: All wffs have equal numbers of parentheses. ∎

## Summary

We've precisely defined:
- The alphabet of propositional logic
- Which strings are well-formed formulas (syntax)
- How to parse formulas uniquely
- Structural properties of formulas

**Key Insight**: Syntax is purely formal—we haven't mentioned truth or meaning yet! That's semantics, which we'll cover next.

In the next lesson, we'll give these syntactic objects meaning through interpretations and models.`,
          exercises: [
            {
              question: "Which of the following are well-formed formulas? For those that aren't, explain why. (a) ((p ∧ q) → r)  (b) (p → q →)  (c) ¬(p ∧ ¬q)  (d) p ∧ ∨ q",
              answer: "(a) WFF ✓ - properly formed conditional. (b) NOT WFF - missing second argument for second →. (c) WFF ✓ - negation of a conjunction. (d) NOT WFF - ∨ missing first argument, connectives can't be adjacent.",
              explanation: "A formula is well-formed only if it follows the recursive definition: atoms are WFFs, and new WFFs are formed by properly applying connectives to existing WFFs."
            },
            {
              question: "Draw the parse tree for ((p ∨ q) → (r ∧ s)) and list all its subformulas.",
              answer: "Parse tree has → at root, with (p ∨ q) as left subtree and (r ∧ s) as right subtree. Subformulas: ((p ∨ q) → (r ∧ s)), (p ∨ q), (r ∧ s), p, q, r, s.",
              explanation: "The parse tree shows the main connective (→) at the root, with its two arguments as subtrees. Subformulas are all formulas appearing in the tree."
            },
            {
              question: "Use structural induction to prove that every wff has at least as many propositional variables as connectives.",
              answer: "Base case: Propositional variables have 1 variable and 0 connectives, so 1 ≥ 0 ✓. Inductive step: Assume φ has vars(φ) ≥ conn(φ) and ψ has vars(ψ) ≥ conn(ψ). For ¬φ: vars(¬φ) = vars(φ) ≥ conn(φ) = conn(¬φ) - 1, so vars(¬φ) ≥ conn(¬φ) - 1, thus vars(¬φ) + 1 > conn(¬φ), giving vars(¬φ) ≥ conn(¬φ) ✓. For φ ∧ ψ: vars(φ ∧ ψ) = vars(φ) + vars(ψ) ≥ conn(φ) + conn(ψ) = conn(φ ∧ ψ) - 1, so vars(φ ∧ ψ) ≥ conn(φ ∧ ψ) ✓",
              explanation: "Structural induction follows the recursive definition of formulas. We prove the base case for atoms, then show the property is preserved by each connective operation."
            }
          ],
          is_free: true
        },
        {
          title: "Semantics: Interpretations and Models",
          content: `# Semantics: Interpretations and Models

## From Syntax to Semantics

We've defined the **syntax** of propositional logic—which strings are well-formed formulas. Now we give these formulas **meaning** by assigning truth values to them.

### The Semantic Question
Given a formula φ, when is φ **true**?

The answer depends on what the propositional variables mean!

## Truth Valuations

### Definition
A **truth valuation** (or **interpretation**) v is a function:

v: Prop → {T, F}

That assigns a truth value (True or False) to each propositional variable.

**Example:**
```
v(p) = T
v(q) = F
v(r) = T
```

This valuation says "p is true, q is false, r is true" in this particular interpretation.

## Extending Valuations to Formulas

Given a valuation v, we extend it to a function v̄ that assigns truth values to ALL formulas:

v̄: Form → {T, F}

### Recursive Definition of v̄

**Base Case:**
- v̄(p) = v(p) for any propositional variable p

**Recursive Cases** (using truth tables):

1. **Negation:**
   - v̄(¬φ) = T if v̄(φ) = F
   - v̄(¬φ) = F if v̄(φ) = T

2. **Conjunction:**
   - v̄(φ ∧ ψ) = T if v̄(φ) = T and v̄(ψ) = T
   - v̄(φ ∧ ψ) = F otherwise

3. **Disjunction:**
   - v̄(φ ∨ ψ) = T if v̄(φ) = T or v̄(ψ) = T (or both)
   - v̄(φ ∨ ψ) = F if both v̄(φ) = F and v̄(ψ) = F

4. **Conditional:**
   - v̄(φ → ψ) = F if v̄(φ) = T and v̄(ψ) = F
   - v̄(φ → ψ) = T otherwise

5. **Biconditional:**
   - v̄(φ ↔ ψ) = T if v̄(φ) = v̄(ψ)
   - v̄(φ ↔ ψ) = F if v̄(φ) ≠ v̄(ψ)

### Truth Tables Review

| φ | ψ | ¬φ | φ∧ψ | φ∨ψ | φ→ψ | φ↔ψ |
|---|---|----|----|----|----|-----|
| T | T | F  | T  | T  | T  | T   |
| T | F | F  | F  | T  | F  | F   |
| F | T | T  | F  | T  | T  | F   |
| F | F | T  | F  | F  | T  | T   |

## Computing Truth Values: Examples

### Example 1
Let v(p) = T, v(q) = F, v(r) = T

Compute v̄((p ∧ q) → r):

```
v̄((p ∧ q) → r)
= v̄(p ∧ q) → v̄(r)           [by definition of →]
= (v̄(p) ∧ v̄(q)) → v̄(r)      [by definition of ∧]
= (T ∧ F) → T                [substituting values]
= F → T                      [T ∧ F = F]
= T                          [F → anything = T]
```

Therefore v̄((p ∧ q) → r) = T

### Example 2
Same valuation: v(p) = T, v(q) = F, v(r) = T

Compute v̄(¬(p → q) ∨ r):

```
v̄(¬(p → q) ∨ r)
= v̄(¬(p → q)) ∨ v̄(r)
= ¬v̄(p → q) ∨ T
= ¬(v̄(p) → v̄(q)) ∨ T
= ¬(T → F) ∨ T
= ¬F ∨ T
= T ∨ T
= T
```

## Satisfiability and Validity

### Models and Satisfaction

**Definition**: A valuation v **satisfies** formula φ (written v ⊨ φ) if v̄(φ) = T.

We say "v is a **model** of φ" or "φ is **true under** v".

**Example:**
If v(p) = T and v(q) = T, then:
- v ⊨ p ∧ q ✓
- v ⊭ p → ¬q ✗

### Satisfiability

**Definition**: A formula φ is **satisfiable** if there exists some valuation v such that v ⊨ φ.

**Examples:**
- p ∧ q is satisfiable (set both to T)
- p ∧ ¬p is **unsatisfiable** (no valuation makes it true)

### Validity (Tautology)

**Definition**: A formula φ is **valid** (or a **tautology**) if v ⊨ φ for ALL valuations v.

Written: ⊨ φ (read: "φ is valid")

**Examples:**
- ⊨ p ∨ ¬p (law of excluded middle)
- ⊨ (p → q) ↔ (¬q → ¬p) (contrapositive equivalence)
- ⊭ p ∧ q (true in some valuations, false in others)

### Contradiction

**Definition**: A formula φ is a **contradiction** if v ⊭ φ for ALL valuations v (no model).

**Example:** p ∧ ¬p is a contradiction

### Contingency

**Definition**: A formula is **contingent** if it is satisfiable but not valid (true in some models, false in others).

**Example:** p ∧ q is contingent

## Semantic Entailment

### Definition
A set of formulas Γ **semantically entails** formula φ (written Γ ⊨ φ) if:

Every valuation that satisfies all formulas in Γ also satisfies φ.

**Formally:** For all v, if v ⊨ ψ for all ψ ∈ Γ, then v ⊨ φ.

### Examples

**1.** {p, p → q} ⊨ q (modus ponens)
- Any valuation making p and p→q both true must make q true

**2.** {p → q, q → r} ⊨ p → r (hypothetical syllogism)
- If p→q and q→r are both true, then p→r must be true

**3.** {p ∨ q, ¬p} ⊨ q (disjunctive syllogism)

### Testing Semantic Entailment

**Method 1**: Truth table
- Check all rows where all formulas in Γ are true
- In those rows, φ must also be true

**Method 2**: Satisfiability
- Γ ⊨ φ iff Γ ∪ {¬φ} is unsatisfiable
- (There's no model of Γ that makes φ false)

## Logical Equivalence

### Definition
Formulas φ and ψ are **logically equivalent** (written φ ≡ ψ or φ ⊨⊨ ψ) if:

For all valuations v, v̄(φ) = v̄(ψ)

**Equivalently:** φ ⊨ ψ and ψ ⊨ φ

**Equivalently:** ⊨ φ ↔ ψ

### Important Equivalences

**De Morgan's Laws:**
- ¬(φ ∧ ψ) ≡ ¬φ ∨ ¬ψ
- ¬(φ ∨ ψ) ≡ ¬φ ∧ ¬ψ

**Conditional Equivalences:**
- φ → ψ ≡ ¬φ ∨ ψ
- φ → ψ ≡ ¬ψ → ¬φ (contrapositive)

**Double Negation:**
- ¬¬φ ≡ φ

**Commutativity:**
- φ ∧ ψ ≡ ψ ∧ φ
- φ ∨ ψ ≡ ψ ∨ φ

**Associativity:**
- (φ ∧ ψ) ∧ χ ≡ φ ∧ (ψ ∧ χ)
- (φ ∨ ψ) ∨ χ ≡ φ ∨ (ψ ∨ χ)

**Distributivity:**
- φ ∧ (ψ ∨ χ) ≡ (φ ∧ ψ) ∨ (φ ∧ χ)
- φ ∨ (ψ ∧ χ) ≡ (φ ∨ ψ) ∧ (φ ∨ χ)

## The Fundamental Semantic Property

**Theorem** (Well-definedness of v̄): For any valuation v and formula φ, there is a unique truth value v̄(φ).

**Proof Sketch:** By structural induction on φ:
- Base: v̄(p) = v(p) is well-defined by definition of v
- Inductive: If v̄(φ) and v̄(ψ) are well-defined, then v̄(φ ⊙ ψ) is well-defined by the truth table for ⊙

This theorem justifies our entire semantic framework!

## Summary: Syntax vs Semantics

| Syntax | Semantics |
|--------|-----------|
| Form (structure) | Meaning (truth) |
| Formulas (strings) | Truth values |
| Concatenation | Truth tables |
| Subformula | Valuation |
| Nothing | Satisfiability, validity |
| ⊢ (provability, later) | ⊨ (semantic entailment) |

**Key Insight:** We've now defined BOTH what formulas are (syntax) AND what they mean (semantics).

The next major question: How do syntax and semantics relate? This leads to soundness and completeness theorems!`,
          exercises: [
            {
              question: "Let v(p) = F, v(q) = T, v(r) = F. Compute v̄((p → q) ∧ (q → r)).",
              answer: "v̄((p → q) ∧ (q → r)) = v̄(p → q) ∧ v̄(q → r) = (v̄(p) → v̄(q)) ∧ (v̄(q) → v̄(r)) = (F → T) ∧ (T → F) = T ∧ F = F",
              explanation: "We evaluate from the inside out, using the truth tables for → and ∧. Note that F → T = T (a conditional with false antecedent is true), but T → F = F (only false case for conditionals)."
            },
            {
              question: "Determine whether {p ∨ q, ¬p, ¬q} ⊨ r. Explain your reasoning.",
              answer: "No. The set {p ∨ q, ¬p, ¬q} is unsatisfiable (contradictory). If p ∨ q is true, then at least one of p or q must be true, but ¬p and ¬q say both are false. Since there's no model of the premises, the entailment technically holds vacuously (⊨ is satisfied trivially), but more accurately: from a contradiction, anything follows (ex falso quodlibet). However, if asking 'does r necessarily follow', the answer is yes by the principle that contradictions entail everything.",
              explanation: "An important principle: from an unsatisfiable set, every formula follows vacuously, because there are no models to check. This is related to the principle ex contradictione quodlibet."
            },
            {
              question: "Use truth tables to prove that (p → q) ∧ (p → r) ≡ p → (q ∧ r).",
              answer: "Both formulas have the same truth value in all rows: TTTTFFFF for all eight possible combinations of p, q, r. Specifically, both are false only when p=T and at least one of q or r is false. Therefore they are logically equivalent.",
              explanation: "Logical equivalence means having identical truth tables. This particular equivalence shows that a conjunction of conditionals with the same antecedent is equivalent to a single conditional with a conjunctive consequent—a useful transformation in logical reasoning."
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
                <h1 className="text-3xl md:text-4xl font-bold text-slate-900">University Logic Course</h1>
                <p className="text-slate-600">Master formal logic and critical reasoning</p>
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
                Create the comprehensive metalogic course with 5 free lessons covering mathematical preliminaries, syntax, and semantics.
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
                      Create Sample Course (5 Lessons)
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