---
title: EOB
date: 2026-12-06
description: A plan
tags:
  - planning
  - useful
---

# CS Mastery: Quest Queue

A dependency-aware checklist for computer science depth, GATE coverage, job readiness, AI literacy, and making things. Clear objectives when you can demonstrate the skill, not when you finish watching a course. GATE is a coverage map, not the whole game.

## Win condition

- [ ] Explain core CS ideas in your own words, with a diagram, example, and limitation.
- [ ] Solve unfamiliar problems by reasoning, testing, and revising your approach.
- [ ] Build systems, investigate their failures, and document what you learned.
- [ ] Maintain useful notes, a strong project portfolio, and evidence of real engineering work.
- [ ] Be ready to interview for a role matching your demonstrated scope, with a path to grow into senior ownership.
- [ ] Understand AI tools and models well enough to use them critically, and complete one evaluated agent workflow.
- [ ] Keep a playful project lane open for interests such as game development.

## Dependency map

These are useful unlocks, not rigid prerequisites. Follow a branch when its earlier concepts are solid.

- Programming -> data structures and algorithms -> interview coding
- Discrete maths and probability -> algorithms, theory of computation, and ML foundations
- Digital logic -> computer architecture
- Programming and basic architecture -> operating systems and concurrency
- Databases plus concurrency -> reliable backend services
- Operating systems plus networks -> distributed systems and platform engineering
- Object-oriented programming -> low-level design and machine coding
- Reliable backend service -> agentic incident investigator
- Linear algebra, calculus, probability, and basic programming -> deeper machine learning

## Save-game setup

- [ ] Create a version-controlled notes repository and a separate projects repository.
- [ ] Use Java as your primary interview and backend project language, building on your BNY internship experience. Use Spring Boot for service projects. Keep C as a separate GATE and systems-learning objective.
- [ ] Practise shell, Git, debugging, testing, and profiling with [MIT Missing Semester](https://missing.csail.mit.edu/) and the [Pro Git book](https://git-scm.com/book/en/v2).
- [ ] Create a master syllabus map, an error log, and a project decision log.
- [ ] Use the current [official GATE CS syllabus](https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf) and [General Aptitude syllabus](https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/GA_GATE2027_Syllabus.pdf). Replace them when the official GATE 2028 syllabi are published.
- [ ] Bookmark the [official GATE question paper archive](https://gate2027.iitm.ac.in/download) and map older questions to the current syllabus before treating them as in-scope.

## Core CS quests

### Programming, C, OOP, and software craft

- [ ] Write programs with clear modules, interfaces, error handling, and tests.
- [ ] Learn C for GATE: pointers, arrays and pointer relationships, recursion, scope and lifetime, parameter passing, and common undefined or unsafe behavior.
- [ ] Implement arrays, linked lists, stacks, queues, trees, heaps, hash tables, and graph representations in your interview language.
- [ ] Explain abstraction, encapsulation, polymorphism, composition, coupling, cohesion, ownership or garbage collection, and when a design pattern adds unnecessary complexity.
- [ ] Use a debugger, unit tests, Git branches, code review, and a profiler on real code.
- [ ] Refactor a working program without changing its behavior, then show how tests establish that.
- [ ] Use [C Programming: A Modern Approach by K. N. King](https://wwnorton.co.uk/books/9780393979503-c-programming) as the main C text and [Modern C by Jens Gustedt](https://www.manning.com/books/modern-c-third-edition) as a modern-standard reference. Use *Java Concurrency in Practice* (Goetz et al.) as the deeper Java concurrency reference, [Refactoring.Guru](https://refactoring.guru/design-patterns) for design patterns, and [Google Engineering Practices](https://google.github.io/eng-practices/) for review habits.

**Clear condition:** pass the aligned C and data-structure PYQs at the GATE quest threshold; trace C pointer and array behavior on unseen code; implement and test core structures; explain one refactor and its tests.

### Java and Spring Boot

- [ ] Strengthen Java fluency: classes and interfaces, generics, collections, exceptions, streams, immutability, and object lifetime.
- [ ] Understand the JVM at a useful engineering level: compilation and bytecode, heap and stack, garbage collection, profiling, and common memory or performance failures.
- [ ] Learn Java concurrency: executors, futures, synchronization, concurrent collections, race conditions, deadlocks, and safe sharing.
- [ ] Build Spring Boot services with controllers, request and response models, validation, dependency injection, service boundaries, persistence, and consistent error handling.
- [ ] Understand transactions and SQL underneath Spring Data or an ORM. Inspect generated queries, indexes, and N+1 behavior rather than treating persistence as magic.
- [ ] Add unit, slice, and integration tests; understand what each test proves.
- [ ] Learn configuration, profiles, logging, metrics, health checks, security basics, and production debugging.
- [ ] Use [dev.java](https://dev.java/learn/) for current Java language learning, the [Spring Boot getting-started guide](https://spring.io/guides/gs/spring-boot) for a first service, and the [Spring Boot testing reference](https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html) for testing patterns.

**Clear condition:** build a tested endpoint that writes and reads database state, trace a request through controller, service, persistence, and SQL, and diagnose a deliberately introduced failure.

### Engineering mathematics

- [ ] Cover discrete maths: logic, sets, relations, functions, partial orders, lattices, monoids, groups, graphs, counting, recurrence relations, and generating functions.
- [ ] Cover linear algebra: matrices, determinants, systems of linear equations, eigenvalues and eigenvectors, and LU decomposition.
- [ ] Cover calculus: limits, continuity, differentiability, maxima and minima, mean value theorem, and integration.
- [ ] Cover probability and statistics: random variables, uniform, normal, exponential, Poisson and binomial distributions, mean, median, mode, standard deviation, conditional probability, and Bayes' theorem.
- [ ] Use [MIT 6.042J Mathematics for Computer Science](https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-fall-2010/) for discrete maths and [TrevTutor](https://www.youtube.com/@TrevTutor) for alternate explanations. Use [MIT 18.06 Linear Algebra](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/) with [3Blue1Brown's Essence of Linear Algebra](https://www.3blue1brown.com/topics/linear-algebra) for visual intuition. Use [MIT 18.01 Single Variable Calculus](https://ocw.mit.edu/courses/18-01-single-variable-calculus-fall-2006/) or [Khan Academy Calculus 1](https://www.khanacademy.org/math/calculus-1) for calculus practice.

**Clear condition:** complete a closed-book assessment covering every listed sub-area and explain the reasoning behind errors.

### Digital logic and computer architecture

- [ ] Simplify Boolean functions algebraically, with Karnaugh maps, and with the tabular method.
- [ ] Design combinational and sequential circuits.
- [ ] Work with number representation and fixed- and floating-point arithmetic.
- [ ] Explain instruction sets, addressing modes, ALUs, hardwired and microprogrammed control, memory interfacing, memory hierarchy, cache mapping, interrupts, DMA, pipelining, and pipeline hazards.
- [ ] Build or simulate gates, an ALU, memory, an assembler, or a simple CPU with [Nand2Tetris](https://www.nand2tetris.org/).
- [ ] Use [NPTEL Computer Organization and Architecture](https://onlinecourses.nptel.ac.in/noc22_cs75/preview) as another explanation and for additional exercises.

**Clear condition:** design a small circuit from a specification and trace an instruction through the datapath, explaining where memory and pipeline behavior affect it.

### Data structures and algorithms

- [ ] Analyse worst-case time and space complexity and state assumptions.
- [ ] Learn searching, sorting, hashing, recursion, divide and conquer, greedy algorithms, dynamic programming, graph traversals, minimum spanning trees, and shortest paths.
- [ ] Explain correctness using an invariant, induction, or exchange argument where useful.
- [ ] Solve interview problems by stating a baseline, improving it, testing edge cases, and analysing complexity.
- [ ] Solve at least 150 carefully selected problems, re-solve at least 50 from memory, and record the insight behind each correction. Treat the count as a practice target, not a hiring cutoff.
- [ ] Use [MIT 6.006](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/) for concepts and [NeetCode 150](https://neetcode.io/practice) as an interview problem index.

**Clear condition:** complete the relevant 6.006 exercises and explain and test selected interview solutions without memorized code. The GATE PYQ benchmark is tracked in the GATE quest.

### Theory of computation and compilers

- [ ] Build and compare regular expressions, finite automata, context-free grammars, and pushdown automata.
- [ ] Explain regular and context-free languages, the pumping lemma, Turing machines, and undecidability.
- [ ] Build a lexer, parser, syntax tree, and interpreter for a small language.
- [ ] Add syntax-directed translation, a runtime environment, and an intermediate representation.
- [ ] Implement a local optimization pass and a data-flow analysis, such as constant propagation or liveness; understand common subexpression elimination.
- [ ] Use [MIT 18.404J Theory of Computation](https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/) or [Stanford CS103](https://web.stanford.edu/class/cs103/) for theory.
- [ ] Use [Stanford CS143](https://web.stanford.edu/class/cs143/) for compiler design and [Crafting Interpreters](https://craftinginterpreters.com/) for implementation.

**Clear condition:** demonstrate a small language pipeline through intermediate code and one working optimization, and explain the analyses. The GATE PYQ benchmark is tracked in the GATE quest.

### Operating systems and concurrency

- [ ] Explain system calls, processes, threads, inter-process communication, CPU and I/O scheduling, address spaces, memory management, virtual memory, and file systems.
- [ ] Understand locks, semaphores, condition variables, atomic operations, race conditions, deadlock, starvation, safety, and liveness.
- [ ] Implement a bounded queue and dining philosophers with multiple synchronization strategies. Compare correctness and observable behavior.
- [ ] Run experiments that make scheduling, memory, or file-system behavior visible.
- [ ] Use [Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/) and [Berkeley CS162](https://cs162.org/).

**Clear condition:** explain a concurrency bug you reproduced and fixed, including the conditions that caused it and why the fix works.

### Databases

- [ ] Model entities and relationships with ER diagrams.
- [ ] Explain the relational model, relational algebra, tuple calculus, SQL, integrity constraints, and normal forms.
- [ ] Understand file organization, indexing, B and B+ trees, transactions, and concurrency control.
- [ ] Use PostgreSQL to inspect query plans and experiment with constraints, indexes, and transaction behavior.
- [ ] Implement a small storage component, such as a page cache, index, or query operator, when ready.
- [ ] Use [CMU 15-445/645](https://15445.courses.cs.cmu.edu/fall2026/) as the main course and [Berkeley CS186](https://cs186berkeley.net/fa24/resources/) as a backup.

**Clear condition:** model a database from requirements, write relational algebra and SQL for representative queries, and explain an indexing or transaction trade-off.

### Computer networks

- [ ] Cover layering, switching, performance metrics, error detection, MAC, Ethernet, distance-vector and link-state routing.
- [ ] Work through IPv4 fragmentation, subnetting and CIDR notation, network address translation, TCP sliding-window flow control and congestion control, socket APIs, DNS, and HTTP.
- [ ] Inspect packet captures with Wireshark and explain the observed exchanges.
- [ ] Write a socket-based client and server; investigate loss, retransmission, latency, and timeouts.
- [ ] Build a simple protocol or reliable transport layer over an unreliable channel.
- [ ] Use [Stanford CS144](https://web.stanford.edu/class/cs144/) and [Kurose and Ross resources](https://gaia.cs.umass.edu/kurose_ross/index.php).

**Clear condition:** pass the checks for selected CS144 labs and explain packet captures for the protocols in the current syllabus.

**Beyond-GATE side objective:** learn ARP, DHCP, and ICMP through packet captures because they are useful Internet protocols. They are not named in the official GATE 2027 CS syllabus, so do not count them as current GATE checklist gaps.

### General Aptitude

- [ ] Cover verbal aptitude: grammar, vocabulary in context, reading comprehension, and narrative sequencing.
- [ ] Cover quantitative aptitude: data interpretation, estimation, ratios, percentages, exponents, logarithms, permutations, combinations, series, mensuration, geometry, elementary statistics, and probability.
- [ ] Cover analytical aptitude: deduction, induction, analogy, numerical relations, and reasoning.
- [ ] Cover spatial aptitude: transformations, rotations, scaling, mirroring, assembling, grouping, folding, cutting, and patterns.
- [ ] Practise the General Aptitude sections in official GATE papers and review errors by category.

**Clear condition:** complete a timed, closed-book mixed assessment drawn from all four aptitude areas and explain why each missed answer was wrong. GA is 15 marks in the official paper pattern, but it should not be assumed easy.

## GATE coverage quest

- [ ] Map every topic in the official CS and General Aptitude syllabi to a note, exercise, or experiment.
- [ ] Study each topic, solve examples without notes, and attempt all topic-wise official PYQs from the latest five available exam years that match the current syllabus.
- [ ] Score at least 70% on the first attempt in each subject's aligned PYQ set.
- [ ] Record why wrong answers looked plausible, correct the reasoning, and re-solve every miss from memory in a separate review pass one week later.
- [ ] Create a compact revision sheet for each area with definitions, equations, assumptions, common traps, and a worked example.
- [ ] If you choose to sit GATE, complete mixed practice sets and full papers under the official exam rules.
- [ ] Add practical topics the exam does not assess, including testing, production debugging, system design, security, and operations.

The official GATE site says the 2027 syllabi were revised. The 2027 CS syllabus explicitly includes linear algebra and calculus, the C programming section, the compiler pipeline and data-flow analysis, database models, and the specific networking topics above. Use the 2027 PDFs as the latest available source and update the checklist when GATE 2028 publishes its own syllabus. The official site lists General Aptitude as 15 marks. ([CS syllabus](https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf), [GA syllabus](https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/GA_GATE2027_Syllabus.pdf), [paper pattern and downloads](https://gate2027.iitm.ac.in/exam_papers_and_syllabus))

## Systems engineering quest chain

- [ ] Build and document APIs, data models, authentication, validation, and error handling.
- [ ] Learn caching, queues, background jobs, retries, idempotency, and rate limiting through implementation.
- [ ] Explain partial failure, consistency, replication, partitioning, ordering, and consensus basics.
- [ ] Containerize an application and add configuration, CI, deployment, logs, metrics, tracing, health checks, and rollback.
- [ ] Threat-model services and practise authorization, input validation, secrets handling, and dependency hygiene.
- [ ] Design systems from requirements, APIs, data models, components, bottlenecks, failure modes, security, monitoring, and cost.
- [ ] For each design, state assumptions and trade-offs. Explain when a simple design is enough.
- [ ] Use the [System Design Primer](https://github.com/donnemartin/system-design-primer), [MIT 6.5840 Distributed Systems](https://pdos.csail.mit.edu/6.824/), [Google SRE books](https://sre.google/books/), and [OWASP Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/).
- [ ] Optional advanced boss: after the systems foundations are solid, complete MIT 6.5840's Raft labs and pass their tests. Keep lab code private and follow the course collaboration and publication rules.

**Clear condition:** design, build, test, deploy, and diagnose a small service, then explain a failure and the evidence that helped you find it. For the optional 6.5840 branch, pass the Raft lab tests and explain leader election, log replication, and recovery.

## Project quest: Reliable Job Queue

**Unlocks:** programming, basic SQL, and basic concurrency.

- [ ] Build the service in Java with Spring Boot. Implement an API to create, inspect, cancel, retry, and list jobs.
- [ ] Persist job state in a relational database.
- [ ] Use idempotency keys to handle duplicate requests.
- [ ] Run multiple workers and explain how work is claimed and acknowledged.
- [ ] Handle timeouts, bounded retries, backoff, and dead-letter jobs.
- [ ] Add migrations, input validation, authentication, and automated tests.
- [ ] Add structured logs, metrics, health checks, and a load test.
- [ ] Deploy locally with containers or on a low-cost host. Document how to shut down and remove paid resources.
- [ ] Investigate worker crashes, duplicate execution, slow queries, overloaded queues, and tenant isolation.
- [ ] Publish a README, architecture diagram, API examples, test instructions, benchmark method, failure-mode table, demo, and design note.

**Clear condition:** another person can run it, inspect its tests and measurements, and understand your design choices.

## AI literacy and learning-with-AI quest chain

- [ ] Explain at a high level how ML models are trained, evaluated, and used for inference.
- [ ] Understand tokens, context windows, embeddings, retrieval, model APIs, tool calling, hallucinations, and why generated output needs verification.
- [ ] Use coding assistants to explore, implement, test, and debug code while independently checking correctness and security.
- [ ] Before asking AI for code, write down your current model, proposed approach, and the part you do not understand.
- [ ] Ask for a hint, explanation, counterexample, or review before asking for a complete implementation.
- [ ] Keep AI-assisted changes small enough to inspect. Read the diff, run tests, and explain each accepted change in your own words.
- [ ] After using AI, close the answer and reconstruct the core idea or implementation from memory. Then debug a changed case without AI help.
- [ ] Ask AI to quiz you on edge cases, invariants, failure modes, and trade-offs. Verify claims against code, tests, and primary documentation.
- [ ] Keep a learning log: what you delegated, what you accepted or rejected, and what you can now do independently.
- [ ] Never paste confidential BNY source code, customer data, logs, or internal documents into an unapproved AI tool. Use only tools permitted for work data.
- [ ] Understand privacy, prompt injection, data leakage, model limitations, evaluation, latency, and cost.
- [ ] Use [Google's Machine Learning Crash Course](https://developers.google.com/machine-learning/crash-course) for broad ML foundations and the [Hugging Face LLM Course](https://huggingface.co/learn/llm-course/chapter1/1) for model concepts.
- [ ] For a from-scratch deep-learning branch, implement neural network components using Seth Weidman's [Deep Learning from Scratch](https://www.oreilly.com/library/view/deep-learning-from/9781492041405/titlepage01.html). This is an intermediate-to-advanced deep-learning book, so treat it as a build-first extension, not a replacement for broader ML and AI literacy.
- [ ] Learn agent tools, state, handoffs, traces, and guardrails from the [Hugging Face Agents Course](https://huggingface.co/learn/agents-course/en/unit1/introduction); use the [OpenAI Agents SDK guides](https://developers.openai.com/api/docs/guides/agents/sdk) as a practical reference.

**Clear condition:** independently reproduce and explain a change you originally learned with AI.

## Required AI project: Agentic Incident Investigator

**Unlocks:** a working backend service, tool calling, and basic model evaluation.

- [ ] Create a synthetic service environment with logs, metrics, runbooks, and incident reports.
- [ ] Give one narrowly scoped agent read-only tools to search logs, inspect metrics, and retrieve runbook passages.
- [ ] Require a diagnosis with evidence and a suggested next step.
- [ ] Require human approval for anything that changes system state.
- [ ] Build a deterministic baseline, such as rules or keyword search, and compare results.
- [ ] Create a labelled evaluation set of at least 30 synthetic incidents, including ordinary, ambiguous, and out-of-scope cases.
- [ ] Measure task success, evidence quality, unsupported claims, tool failures, latency, and cost.
- [ ] Log tool calls and decisions; add timeouts, bounded retries, input validation, and human escalation.
- [ ] Test prompt injection in logs and documents. Treat retrieved content as untrusted input.
- [ ] Publish failures and limitations as well as successful runs.

**Clear condition:** show measured evidence that the workflow helps on defined cases, state where it fails, and explain its safeguards. An agent project is useful evidence for applied AI roles, not a universal requirement for every SWE role. The [reported Naukri analysis](https://indianexpress.com/article/technology/artificial-intelligence/ai-skilled-workers-earn-more-naukri-ai-report-10792686/) found AI skills in 15.4% of tech job descriptions in its dataset; specific postings such as [Amgen's agent systems role](https://careers.amgen.com/en/job/hyderabad/principal-ai-engineer-agentic-systems-and-evaluation-platform/87/94033874304) explicitly ask for agentic architecture and evaluation experience.

## Job-readiness quest chain

### DSA interviews

- [ ] Maintain a collection of solved problems grouped by pattern and concept.
- [ ] Explain each solution, complexity, edge cases, and tests without relying on memorized code.
- [ ] Re-solve selected problems cold and update the error log when reasoning fails.
- [ ] Practise coding while narrating assumptions, alternatives, and trade-offs.

### Low-level design and machine coding

- [ ] Translate a fresh prompt into requirements, use cases, entities, invariants, interfaces, and tests.
- [ ] Apply SOLID principles and composition where they help; explain when they add needless complexity.
- [ ] Practise Strategy, Factory, Observer, State, Decorator, and Builder. Explain Singleton's common pitfalls.
- [ ] Build runnable in-memory code with a driver, dependency injection where useful, and unit tests.
- [ ] Add thread safety where the design naturally has shared mutable state.
- [ ] Absorb a mid-way requirement change without rewriting the core classes.
- [ ] Attempt 8 designs, choosing from parking lot, Splitwise, rate limiter, elevator, task scheduler, vending machine, cache, and notification service.
- [ ] Explain what you chose not to abstract and how tests demonstrate behavior.
- [ ] Check the target employer's interview guide because LLD and machine coding vary by company and team. Amazon's official topics include [object-oriented design](https://www.amazon.jobs/content/en-gb/how-we-hire/interview-prep/software-development-topics); some Indian product interviews also use dedicated machine-coding rounds.

**Clear condition:** pass at least 5 of the 8 designs, including thread-safe implementations for 2. In a timed mock, turn a fresh prompt into runnable, tested code in 90 minutes, then implement one new requirement in 20 minutes without rewriting the core classes. These are interview skill checks, not study deadlines.

### System design interviews

- [ ] Start with requirements and constraints, then define APIs, data model, components, and important trade-offs.
- [ ] Reason about reliability, scale, consistency, security, observability, and cost.
- [ ] Practise systems such as URL shortener, chat, feed, file storage, notification service, rate limiter, and job queue.
- [ ] Explain a design with a clear diagram and adapt it when a requirement changes.

### Behavioral interviews

- [ ] Prepare truthful STAR or STAR-R stories from work, projects, collaboration, and study.
- [ ] Cover ownership, conflict, failure, ambiguity, feedback, prioritization, a difficult technical choice, and a result you can evidence.
- [ ] Include what you learned and what you would change. Protect company and customer confidentiality.
- [ ] Use [Amazon's interview loop guidance](https://www.amazon.jobs/content/en/how-we-hire/interview-loop) and [Microsoft's interview tips](https://careers.microsoft.com/v2/global/en/hiring-tips/interview-tips.html) to understand behavioral formats. STAR-style stories are relevant beyond Amazon, but each employer assesses different values.

### Applications and portfolio

- [ ] Keep a concise CV that connects skills to evidence and outcomes.
- [ ] Maintain a professional profile and project page with clear links, readable READMEs, demos, and contact information.
- [ ] Make projects easy to run and inspect. Remove secrets, credentials, private datasets, and confidential company details.
- [ ] Maintain an application tracker with role, company, level, requirements, referral/contact status, application status, interview notes, compensation structure, and follow-up.
- [ ] For each role, map the posting to evidence you can show and identify gaps honestly.
- [ ] Seek referrals through genuine conversations with alumni, peers, and engineers. Do not send generic mass messages.
- [ ] Compare offers by level and location. Separate base, bonus, joining bonus, equity and vesting, benefits, work expectations, and growth scope.
- [ ] Use [Levels.fyi India](https://www.levels.fyi/leaderboard/Software-Engineer/Software-Engineer/country/India/) as one compensation reference, while checking sample sizes and total-compensation assumptions.

## Role and company reference quest

- [ ] Inspect large product and cloud companies such as Amazon, Microsoft, Google, Adobe, Atlassian, Uber, Intuit, and Walmart Global Tech for backend, storage, cloud, platform, and reliability roles.
- [ ] Inspect financial technology and payments companies such as BNY, JPMorgan Chase, Goldman Sachs, Mastercard, Visa, PayPal, PhonePe, and Razorpay for backend, data, risk, payments, infrastructure, security, and platform roles.
- [ ] Inspect Indian product companies and scale-ups such as Postman, BrowserStack, Freshworks, Meesho, Swiggy, Zepto, Groww, CRED, Druva, and Hasura for product engineering, backend, developer tools, infrastructure, data, and platform roles.
- [ ] Inspect AI and deep-tech companies such as Sarvam AI, Glean, Observe.AI, and Harness for applied AI, model infrastructure, developer tools, networking, or security roles.
- [ ] Compare job descriptions across backend/product SWE, platform/infrastructure, SRE, applied AI, ML engineering, and systems/database/compiler/networking specialization.
- [ ] Build a role matrix from at least 20 current postings across 3 role families. Include recurring skills, level, interview stages, compensation structure, and evidence you can show.

- [ ] Distinguish broad fundamentals from role-specific tooling. Do not chase every keyword.
- [ ] Use company career pages, [Wellfound](https://wellfound.com/), [Y Combinator Work at a Startup](https://www.ycombinator.com/jobs), and [Cutshort](https://cutshort.io/) to inspect current openings.
- [ ] Treat senior titles as scope signals, not just pay labels. Look for evidence requirements such as production ownership, design judgment, reliability, mentoring, and influence. The bar differs by team and employer.
- [ ] Compare compensation at the same level rather than assuming AI, SRE, backend, or platform titles have a fixed pay ranking. Company, level, location, equity, and scope can outweigh the specialty label.

**Clear condition:** the matrix covers at least 20 postings and three distinct role families, with a gap and evidence column for each role.

## Fun side quests

### Game development

- [ ] Build a small playable game using [Godot's getting-started guide](https://docs.godotengine.org/en/stable/getting_started/introduction/index.html) or another engine you enjoy.
- [ ] Implement game state, input, collision, saving, and one performance or debugging investigation.
- [ ] Make the game's art and audio yourself using hand-drawn assets, procedural graphics, recorded sounds, synthesis, or original composition.
- [ ] Submit a playable build to a game jam, such as one listed on [itch.io](https://itch.io/jams).
- [ ] Publish the source code and a short explanation of one technical choice.

### Technical blog

- [ ] Publish technical writing on your existing [indecisid.github.io](https://indecisid.github.io/) site.
- [ ] Explain concepts you have tested, projects you have built, or failures you have investigated.
- [ ] Link claims to sources, distinguish evidence from speculation, and revise posts when you discover an error.

### Other tinkering prompts

- [ ] Build a tiny shell with pipes and redirection.
- [ ] Make a DNS and HTTP visualizer.
- [ ] Implement an LRU cache and measure hit rates across workloads.
- [ ] Build a tiny SQL query engine or file-backed key-value store.
- [ ] Follow a question from a conference talk, paper, production incident, or conversation and reproduce a small piece of it.

## Notes and inventory objectives

- [ ] For each topic, write the problem it solves, a mental model, precise definitions, a worked example, and an implementation or experiment.
- [ ] Record assumptions, failure modes, trade-offs, and linked sources.
- [ ] Add GATE and interview prompts plus recall questions to each topic note.
- [ ] Mark syllabus topics as `unopened`, `learning`, `can explain`, or `needs revisit`.
- [ ] Record each mistake, its cause, the correction, and a retry cue in the error log.
- [ ] Record project decisions, experiments, outcomes, and changes in understanding.
- [ ] Make short notes from your own explanations rather than copied lecture summaries.
- [ ] Treat a topic as cleared when you can explain it, solve a new problem with it, and describe where your understanding stops.

## Achievements

- [ ] **Foundation cleared:** explain and apply core CS topics without memorized scripts.
- [ ] **GATE map cleared:** map all current CS and GA syllabus topics to notes and aligned practice.
- [ ] **Tinkerer cleared:** run and explain experiments in OS, databases, networking, and distributed systems.
- [ ] **Builder cleared:** ship the Reliable Job Queue with tests, observability, and a technical write-up.
- [ ] **AI literate cleared:** explain model limits and evaluate generated output rather than trusting fluency.
- [ ] **Agent builder cleared:** show one bounded workflow, baseline comparison, evaluation, safeguards, and known failures.
- [ ] **Interview ready cleared:** demonstrate DSA, OOP/LLD, system design, CS fundamentals, behavioral stories, and clear communication.
- [ ] **Applicant ready cleared:** maintain a credible CV, profile, project portfolio, and application tracker.
- [ ] **Maker cleared:** complete a game or another personal project because you wanted to make it.
- [ ] **Writer cleared:** publish a technical explanation grounded in something you built or investigated.
- [ ] **Conference ready cleared:** discuss foundational ideas fluently, connect theory to a system, and ask informed questions.

## Completion rule

A concept is cleared when you can explain it, use it on a new problem, and connect it to an experiment or system. A project is cleared when another person can run it, inspect the evidence, and understand your design choices. The queue is complete when those habits and artifacts are part of how you work, not when every resource link has been consumed.
