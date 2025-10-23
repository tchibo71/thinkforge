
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
- Object Logic: Proving "P implies Q, P therefore Q" (modus ponens) within a system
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
- Notation: turnstile for "provable"

### Semantic Features
- The meaning or interpretation of symbols
- Truth conditions
- What is actually true in interpretations
- Notation: double turnstile for "semantically entails"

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
              answer: "Object logic involves working within a logical system, such as using modus ponens to derive Q from P implies Q and P. Metalogic involves studying properties of the logical system itself, such as proving that the system is sound (everything provable is true) or complete (everything true is provable).",
              explanation: "This distinction is fundamental to understanding metalogic. Object logic is first-order reasoning; metalogic is reasoning about reasoning."
            },
            {
              question: "What is the difference between syntactic and semantic features of a formal system?",
              answer: "Syntactic features concern the formal symbols and rules for manipulating them (what can be proven using formal rules). Semantic features concern the meaning or interpretation of symbols (what is actually true in interpretations). The remarkable fact is that in certain systems like First-Order Logic, these align: a formula is provable if and only if it's semantically valid.",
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
- The symbol for "is an element of": x is in A means "x is in set A"
- The symbol for "is not an element of": x is not in A

### Ways to Specify Sets

**1. Roster Notation (listing elements):**
- A = {1, 2, 3, 4, 5}
- B = {red, blue, green}

**2. Set-Builder Notation (describing properties):**
- A = {x | x is a natural number and x < 6}
- B = {x | x is a primary color}

### Important Sets

- **Natural numbers**: {0, 1, 2, 3, ...}
- **Integers**: {..., -2, -1, 0, 1, 2, ...}
- **Rational numbers**: All fractions
- **Real numbers**: All points on the number line
- **Empty set**: The set with no elements

## Set Operations

### Basic Operations

**1. Union**: All elements in either set
- A union B contains x if x is in A or x is in B
- Example: {1,2,3} union {3,4,5} = {1,2,3,4,5}

**2. Intersection**: Elements in both sets
- A intersect B contains x if x is in A and x is in B
- Example: {1,2,3} intersect {3,4,5} = {3}

**3. Difference**: Elements in first set but not second
- A minus B contains x if x is in A and x is not in B
- Example: {1,2,3} minus {3,4,5} = {1,2}

**4. Complement**: Elements not in the set
- Complement of A contains x if x is not in A
- (Relative to a universal set U)

### Subset Relation

**Definition**: A is a subset of B means every element of A is also in B

- A is a subset of B iff for all x, if x is in A then x is in B
- **Proper subset**: A is a proper subset of B means A is a subset of B and A is not equal to B

**Examples:**
- {1,2} is a subset of {1,2,3,4}
- Empty set is a subset of any set A
- A is a subset of A for any set A

## Functions

### Definition

A **function** f from set A to set B (written f: A to B) is a rule that assigns to each element of A exactly one element of B.

- **Domain**: Set A (input values)
- **Codomain**: Set B (possible output values)
- **Range**: Actual output values

### Types of Functions

**1. Injective (One-to-One)**
- Different inputs give different outputs
- If f(x1) = f(x2), then x1 = x2
- Example: f(x) = 2x on real numbers

**2. Surjective (Onto)**
- Every element of codomain is hit
- For all y in B, there exists x in A such that f(x) = y
- Example: f(x) = x squared from reals to positive reals

**3. Bijective (One-to-One Correspondence)**
- Both injective and surjective
- Perfect pairing between domain and codomain
- Example: f(x) = x on any set to itself

## Cardinality

**Definition**: The cardinality of a set is its "size" or number of elements.

### Finite Sets
- Size of {1,2,3} is 3
- Size of empty set is 0

### Infinite Sets
- Natural numbers are countably infinite
- Real numbers are uncountably infinite

**Key Fact**: Two sets have the same cardinality if there exists a bijection between them.

## Cartesian Product

**Definition**: A cross B is the set of all ordered pairs with first element from A and second from B.

**Example:**
- {1,2} cross {a,b} = {(1,a), (1,b), (2,a), (2,b)}
- Size of A cross B equals size of A times size of B

## Relations

A **binary relation** R from A to B is a subset of A cross B.

We write aRb to mean the pair (a,b) is in R.

**Examples:**
- "Less than" on numbers
- "Parent of" on people
- "Divides" on integers

### Properties of Relations (on a single set A)

**1. Reflexive**: For all x in A, xRx
- Example: less than or equal (every number is less than or equal to itself)

**2. Symmetric**: For all x,y in A, if xRy then yRx
- Example: "is sibling of"

**3. Transitive**: For all x,y,z in A, if xRy and yRz then xRz
- Example: less than (if x < y and y < z, then x < z)

**4. Antisymmetric**: For all x,y in A, if xRy and yRx then x = y
- Example: less than or equal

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
              question: "Let A = {1, 2, 3, 4} and B = {3, 4, 5, 6}. Find A union B, A intersect B, and A minus B.",
              answer: "A union B = {1, 2, 3, 4, 5, 6}, A intersect B = {3, 4}, A minus B = {1, 2}",
              explanation: "Union takes all elements from both sets, intersection takes only common elements, and difference takes elements in A but not in B."
            },
            {
              question: "Is the function f(x) = x squared from reals to reals injective? Surjective? Explain.",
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
          title: "Mathematical Induction",
          content: `# Mathematical Induction and Recursive Definitions

## Principle of Mathematical Induction

Mathematical induction is a fundamental proof technique for establishing properties that hold for all natural numbers.

### The Structure of Induction Proofs

To prove that P(n) holds for all natural numbers n greater than or equal to n0:

**1. Base Case**: Prove P(n0) is true
**2. Inductive Step**: Prove that if P(k) is true (inductive hypothesis), then P(k+1) is true
**3. Conclusion**: By the principle of induction, P(n) holds for all n greater than or equal to n0

### Why Induction Works

Think of dominoes:
- The base case knocks over the first domino
- The inductive step ensures each domino knocks over the next
- Therefore, all dominoes fall

**Formal Justification**: Based on the well-ordering principle of natural numbers—every non-empty set of natural numbers has a least element.

## Standard Induction Examples

### Example 1: Sum of First n Natural Numbers

**Claim**: For all n greater than or equal to 1, 1 + 2 + 3 + ... + n = n(n+1)/2

**Proof**:

*Base Case* (n = 1):
- LHS = 1
- RHS = 1(1+1)/2 = 1
- Base case holds

*Inductive Step*: Assume P(k) holds, i.e., 1 + 2 + ... + k = k(k+1)/2

We must prove P(k+1): 1 + 2 + ... + k + (k+1) = (k+1)(k+2)/2

Starting from LHS:
1 + 2 + ... + k + (k+1)
= [k(k+1)/2] + (k+1) [by inductive hypothesis]
= k(k+1)/2 + 2(k+1)/2
= [k(k+1) + 2(k+1)]/2
= (k+1)(k+2)/2 [factoring]
= RHS

*Conclusion*: By mathematical induction, the formula holds for all n greater than or equal to 1.

### Example 2: Divisibility

**Claim**: For all n greater than or equal to 1, 7 to the power n minus 1 is divisible by 6

**Proof**:

*Base Case* (n = 1):
- 7 to the power 1 minus 1 = 6, which is divisible by 6

*Inductive Step*: Assume 7 to the power k minus 1 is divisible by 6

This means 7 to the power k minus 1 = 6m for some integer m, so 7 to the power k = 6m + 1

We must show 7 to the power (k+1) minus 1 is divisible by 6:

7 to the power (k+1) minus 1 = 7 times 7 to the power k minus 1
= 7(6m + 1) minus 1 [substituting 7 to the power k = 6m + 1]
= 42m + 7 minus 1
= 42m + 6
= 6(7m + 1)

Since this is 6 times an integer, 7 to the power (k+1) minus 1 is divisible by 6

*Conclusion*: By induction, 7 to the power n minus 1 is divisible by 6 for all n greater than or equal to 1.

## Strong Induction

Sometimes we need to assume P holds for ALL values less than k, not just k.

### Strong Induction Principle

To prove P(n) for all n greater than or equal to n0:

**1. Base Case(s)**: Prove P(n0), P(n0+1), ... (may need multiple)
**2. Strong Inductive Step**: Assume P(j) holds for all j from n0 to k, prove P(k+1)
**3. Conclusion**: By strong induction, P(n) holds for all n greater than or equal to n0

### Example: Fundamental Theorem of Arithmetic

**Claim**: Every integer n greater than or equal to 2 can be written as a product of prime numbers

**Proof**:

*Base Case* (n = 2):
- 2 is prime, so it's a product of primes (itself)

*Strong Inductive Step*: Assume every integer from 2 to k can be written as a product of primes.

Consider k+1:
- **Case 1**: k+1 is prime, then it's already a product of primes
- **Case 2**: k+1 is composite, then k+1 = a times b where 2 is less than or equal to a, b is less than or equal to k
  - By strong inductive hypothesis, both a and b are products of primes
  - Therefore k+1 = a times b is a product of primes

*Conclusion*: By strong induction, every integer greater than or equal to 2 is a product of primes.

## Recursive Definitions

Induction and recursion are closely related. We can define objects recursively and prove properties about them inductively.

### Recursive Definition Structure

**1. Base Case**: Define the object for the simplest case(s)
**2. Recursive Case**: Define complex objects in terms of simpler ones

### Example 1: Factorial

**Definition**:
- Base: 0! = 1
- Recursive: n! = n times (n minus 1)! for n greater than or equal to 1

This gives us: 3! = 3 times 2! = 3 times 2 times 1! = 3 times 2 times 1 times 0! = 3 times 2 times 1 times 1 = 6

### Example 2: Fibonacci Numbers

**Definition**:
- Base: F(0) = 0, F(1) = 1
- Recursive: F(n) = F(n minus 1) + F(n minus 2) for n greater than or equal to 2

This gives us: 0, 1, 1, 2, 3, 5, 8, 13, 21, ...

## Why This Matters for Metalogic

Induction and recursion are essential for:

1. **Defining Formal Languages**: Formulas are defined recursively
2. **Proving Properties**: Structural induction on formula complexity
3. **Building Proofs**: Proof trees are recursive structures
4. **Counting**: Cardinality of infinite sets of formulas

In the next lesson, we'll use these techniques to precisely define the syntax of propositional logic.`,
          exercises: [
            {
              question: "Use mathematical induction to prove that for all n greater than or equal to 1, the sum 1 squared + 2 squared + 3 squared + ... + n squared = n(n+1)(2n+1)/6",
              answer: "Base case (n=1): 1 squared = 1 and 1(2)(3)/6 = 1. Inductive step: Assume formula holds for k. Then the sum up to k squared + (k+1) squared = k(k+1)(2k+1)/6 + (k+1) squared. Factor out (k+1) and simplify to get (k+1)((k+1)+1)(2(k+1)+1)/6.",
              explanation: "The key is to factor out (k+1) after adding (k+1) squared to both sides, then simplify to get the formula with k+1 substituted for k."
            },
            {
              question: "Explain when you would use strong induction instead of regular induction. Give an example.",
              answer: "Use strong induction when proving P(k+1) requires assuming P holds for multiple previous values, not just P(k). Example: Proving every amount greater than or equal to 12 cents can be made with 4-cent and 5-cent stamps requires knowing results for both k-3 (using a 4-cent) and k-4 (using a 5-cent).",
              explanation: "Strong induction is necessary when the recursive structure of a problem references multiple previous cases, not just the immediately preceding one."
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
- Typically: p, q, r, s, p1, p2, p3, ...
- Represent simple propositions like "It is raining" or "2 + 2 = 4"
- Denote the set of all propositional variables as **Prop**

### 2. Logical Connectives
- Negation (not)
- Conjunction (and)
- Disjunction (or)
- Conditional (if...then)
- Biconditional (if and only if)

### 3. Parentheses
- ( and )
- Used for grouping to avoid ambiguity

## Recursive Definition of Formulas

We define the set of **well-formed formulas** (wffs) of propositional logic recursively:

### Base Case
Every propositional variable is a wff:
- If p is in Prop, then p is a wff

### Recursive Cases
If phi and psi are wffs, then so are:
1. (not phi)
2. (phi and psi)
3. (phi or psi)
4. (phi implies psi)
5. (phi iff psi)

### Nothing Else
Only strings generated by the above rules are wffs.

**Notation**: We write **Form** for the set of all wffs.

## Examples

### Well-Formed Formulas
- p
- (not q)
- (p and q)
- ((p implies q) and (q implies r))
- (not(p or (not q)))

### NOT Well-Formed
- "and pq" (connective before arguments)
- "(p and)" (missing second argument)
- "p and q or r" (ambiguous without parentheses)
- "(p and and q)" (connective applied to connective)

## Parsing and Parse Trees

For any wff, we can construct a **parse tree** showing how it was built:

### Example: ((p and q) implies r)

\`\`\`
       implies
      / \
     and   r
    / \
   p   q
\`\`\`

This shows the formula was constructed by:
1. Starting with atoms p, q, r
2. Forming (p and q)
3. Forming ((p and q) implies r)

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
- Write: "p and q" instead of "(p and q)"
- Write: p implies q implies r instead of (p implies (q implies r))

### 2. Precedence Hierarchy
When parentheses are omitted, apply connectives in this order:
1. not (highest precedence, binds tightest)
2. and, or
3. implies
4. iff (lowest precedence)

**Examples:**
- "not p and q" means "(not p) and q", not "not(p and q)"
- "p or q implies r" means "(p or q) implies r", not "p or (q implies r)"
- "p implies q implies r" means "p implies (q implies r)" (implies associates right)

### 3. Association
- implies and iff associate to the right
- and and or associate to the left

**Always use parentheses when in doubt!** Formal proofs require full parenthesization.

## Subformulas

### Definition
A **subformula** of phi is any formula that appears in the parse tree of phi.

**Formally** (recursive definition):
- Every formula phi is a subformula of itself
- If (not psi) is a subformula of phi, then psi is a subformula of phi
- If (psi op chi) is a subformula of phi (where op is and, or, implies, or iff), then psi and chi are subformulas of phi

### Example
Subformulas of ((p implies q) and not r):
1. ((p implies q) and not r) [the whole formula]
2. (p implies q)
3. (not r)
4. p
5. q
6. r

## Complexity Measures

We can measure the "complexity" of a formula in different ways:

### 1. Number of Connectives
**Definition**: c(phi) = number of logical connectives in phi

**Recursive definition:**
- c(p) = 0 for any propositional variable p
- c(not phi) = c(phi) + 1
- c(phi op psi) = c(phi) + c(psi) + 1 (where op is any binary connective)

**Example**: c((p implies q) and not r) = c(p implies q) + c(not r) + 1 = 1 + 1 + 1 = 3

### 2. Formula Length
**Definition**: len(phi) = total number of symbols (variables, connectives, parentheses)

### 3. Formula Depth
**Definition**: depth(phi) = maximum nesting of connectives

This equals the height of the parse tree.

## Substitution

### Definition
phi[psi/p] means "substitute psi for every occurrence of p in phi"

**Examples:**
- (p and q)[r or s/p] = ((r or s) and q)
- (p implies p)[q and r/p] = ((q and r) implies (q and r))

**Important**: Substitution must replace ALL occurrences consistently.

## Induction on Formula Complexity

Many properties of formulas are proved by **structural induction** on formula complexity.

### Proof Template

To prove "All wffs have property P":

*Base Case*: Prove P holds for all propositional variables

*Inductive Step*: Assume P holds for formulas phi and psi
- Prove P holds for not phi
- Prove P holds for phi and psi
- Prove P holds for phi or psi
- Prove P holds for phi implies psi
- Prove P holds for phi iff psi

*Conclusion*: By structural induction, P holds for all wffs

### Example Proof

**Claim**: Every wff has an equal number of left and right parentheses.

**Proof** by structural induction:

*Base Case*: Propositional variables p have 0 left and 0 right parentheses

*Inductive Step*: Assume phi and psi each have equal numbers of left and right parentheses.
- (not phi): Adds 1 left and 1 right parenthesis to phi, so still equal
- (phi and psi): Adds 1 left and 1 right to the combination of phi and psi, which already have equal numbers, so still equal
- Same reasoning for or, implies, iff

*Conclusion*: All wffs have equal numbers of parentheses.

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
              question: "Which of the following are well-formed formulas? For those that aren't, explain why. (a) ((p and q) implies r)  (b) (p implies q implies)  (c) not(p and not q)  (d) p and or q",
              answer: "(a) WFF - properly formed conditional. (b) NOT WFF - missing second argument for second implies. (c) WFF - negation of a conjunction. (d) NOT WFF - or missing first argument, connectives can't be adjacent.",
              explanation: "A formula is well-formed only if it follows the recursive definition: atoms are WFFs, and new WFFs are formed by properly applying connectives to existing WFFs."
            },
            {
              question: "Draw the parse tree for ((p or q) implies (r and s)) and list all its subformulas.",
              answer: "Parse tree has implies at root, with (p or q) as left subtree and (r and s) as right subtree. Subformulas: ((p or q) implies (r and s)), (p or q), (r and s), p, q, r, s.",
              explanation: "The parse tree shows the main connective (implies) at the root, with its two arguments as subtrees. Subformulas are all formulas appearing in the tree."
            },
            {
              question: "Use structural induction to prove that every wff has at least as many propositional variables as connectives.",
              answer: "Base case: Propositional variables have 1 variable and 0 connectives, so 1 >= 0. Inductive step: Assume phi has vars(phi) >= conn(phi) and psi has vars(psi) >= conn(psi). For not phi: vars(not phi) = vars(phi) >= conn(phi) = conn(not phi) - 1, so vars(not phi) >= conn(not phi) - 1, thus vars(not phi) + 1 > conn(not phi), giving vars(not phi) >= conn(not phi). For phi and psi: vars(phi and psi) = vars(phi) + vars(psi) >= conn(phi) + conn(psi) = conn(phi and psi) - 1, so vars(phi and psi) >= conn(phi and psi)",
              explanation: "Structural induction follows the recursive definition of formulas. We prove the base case for atoms, then show the property is preserved by each connective operation."
            }
          ],
          is_free: true
        },
        {
          title: "Semantics and Truth",
          content: `# Semantics: Interpretations and Models

## From Syntax to Semantics

We've defined the **syntax** of propositional logic—which strings are well-formed formulas. Now we give these formulas **meaning** by assigning truth values to them.

### The Semantic Question
Given a formula phi, when is phi **true**?

The answer depends on what the propositional variables mean!

## Truth Valuations

### Definition
A **truth valuation** (or **interpretation**) v is a function:

v: Prop goes to {T, F}

That assigns a truth value (True or False) to each propositional variable.

**Example:**
v(p) = T
v(q) = F
v(r) = T

This valuation says "p is true, q is false, r is true" in this particular interpretation.

## Extending Valuations to Formulas

Given a valuation v, we extend it to a function v-bar that assigns truth values to ALL formulas:

v-bar: Form goes to {T, F}

### Recursive Definition of v-bar

**Base Case:**
- v-bar(p) = v(p) for any propositional variable p

**Recursive Cases** (using truth tables):

1. **Negation:**
   - v-bar(not phi) = T if v-bar(phi) = F
   - v-bar(not phi) = F if v-bar(phi) = T

2. **Conjunction:**
   - v-bar(phi and psi) = T if v-bar(phi) = T and v-bar(psi) = T
   - v-bar(phi and psi) = F otherwise

3. **Disjunction:**
   - v-bar(phi or psi) = T if v-bar(phi) = T or v-bar(psi) = T (or both)
   - v-bar(phi or psi) = F if both v-bar(phi) = F and v-bar(psi) = F

4. **Conditional:**
   - v-bar(phi implies psi) = F if v-bar(phi) = T and v-bar(psi) = F
   - v-bar(phi implies psi) = T otherwise

5. **Biconditional:**
   - v-bar(phi iff psi) = T if v-bar(phi) = v-bar(psi)
   - v-bar(phi iff psi) = F if v-bar(phi) is not equal to v-bar(psi)

## Satisfiability and Validity

### Models and Satisfaction

**Definition**: A valuation v **satisfies** formula phi (written v models phi) if v-bar(phi) = T.

We say "v is a **model** of phi" or "phi is **true under** v".

### Satisfiability

**Definition**: A formula phi is **satisfiable** if there exists some valuation v such that v models phi.

**Examples:**
- "p and q" is satisfiable (set both to T)
- "p and not p" is **unsatisfiable** (no valuation makes it true)

### Validity (Tautology)

**Definition**: A formula phi is **valid** (or a **tautology**) if v models phi for ALL valuations v.

**Examples:**
- "p or not p" is valid (law of excluded middle)
- "(p implies q) iff (not q implies not p)" is valid (contrapositive equivalence)
- "p and q" is not valid (true in some valuations, false in others)

### Contradiction

**Definition**: A formula phi is a **contradiction** if no valuation satisfies phi (no model).

**Example:** "p and not p" is a contradiction

### Contingency

**Definition**: A formula is **contingent** if it is satisfiable but not valid (true in some models, false in others).

**Example:** "p and q" is contingent

## Semantic Entailment

### Definition
A set of formulas Gamma **semantically entails** formula phi (written Gamma models phi) if:

Every valuation that satisfies all formulas in Gamma also satisfies phi.

**Formally:** For all v, if v models psi for all psi in Gamma, then v models phi.

### Examples

**1.** {p, p implies q} models q (modus ponens)
- Any valuation making p and p implies q both true must make q true

**2.** {p implies q, q implies r} models p implies r (hypothetical syllogism)

**3.** {p or q, not p} models q (disjunctive syllogism)

## Logical Equivalence

### Definition
Formulas phi and psi are **logically equivalent** (written phi equivalent psi) if:

For all valuations v, v-bar(phi) = v-bar(psi)

**Equivalently:** phi models psi and psi models phi

**Equivalently:** The biconditional "phi iff psi" is valid

### Important Equivalences

**De Morgan's Laws:**
- not(phi and psi) equivalent not phi or not psi
- not(phi or psi) equivalent not phi and not psi

**Conditional Equivalences:**
- phi implies psi equivalent not phi or psi
- phi implies psi equivalent not psi implies not phi (contrapositive)

**Double Negation:**
- not not phi equivalent phi

**Commutativity:**
- phi and psi equivalent psi and phi
- phi or psi equivalent psi or phi

**Associativity:**
- (phi and psi) and chi equivalent phi and (psi and chi)
- (phi or psi) or chi equivalent phi or (psi or chi)

**Distributivity:**
- phi and (psi or chi) equivalent (phi and psi) or (phi and chi)
- phi or (psi and chi) equivalent (phi or psi) and (phi or chi)

## Summary: Syntax vs Semantics

| Syntax | Semantics |
|--------|-----------|
| Form (structure) | Meaning (truth) |
| Formulas (strings) | Truth values |
| Concatenation | Truth tables |
| Subformula | Valuation |
| Nothing | Satisfiability, validity |

**Key Insight:** We've now defined BOTH what formulas are (syntax) AND what they mean (semantics).

The next major question: How do syntax and semantics relate? This leads to soundness and completeness theorems!`,
          exercises: [
            {
              question: "Let v(p) = F, v(q) = T, v(r) = F. Compute v-bar((p implies q) and (q implies r)).",
              answer: "v-bar((p implies q) and (q implies r)) = v-bar(p implies q) and v-bar(q implies r) = (F implies T) and (T implies F) = T and F = F",
              explanation: "We evaluate from the inside out. F implies T = T (a conditional with false antecedent is true), but T implies F = F (only false case for conditionals)."
            },
            {
              question: "Determine whether {p or q, not p, not q} models r. Explain your reasoning.",
              answer: "No. The set {p or q, not p, not q} is unsatisfiable (contradictory). If p or q is true, then at least one of p or q must be true, but not p and not q say both are false. Since there's no model of the premises, the entailment technically holds vacuously (models is satisfied trivially), but more accurately: from a contradiction, anything follows (ex falso quodlibet). However, if asking 'does r necessarily follow', the answer is yes by the principle that contradictions entail everything.",
              explanation: "An important principle: from an unsatisfiable set, every formula follows vacuously, because there are no models to check. This is related to the principle ex contradictione quodlibet."
            },
            {
              question: "Use truth tables to prove that (p implies q) and (p implies r) is equivalent to p implies (q and r).",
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
