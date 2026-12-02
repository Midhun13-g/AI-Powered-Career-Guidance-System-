package com.careerguidance.config;

import com.careerguidance.constant.AssessmentStatus;
import com.careerguidance.entity.Assessment;
import com.careerguidance.entity.AssessmentItem;
import com.careerguidance.entity.AssessmentItemOption;
import com.careerguidance.entity.User;
import com.careerguidance.repository.AssessmentRepository;
import com.careerguidance.repository.UserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Seeds a starter catalog of published MCQ assessments across many subjects
 * (Node.js, TypeScript, Java, Python, SQL, DevOps, Microservices, React,
 * Data Science, DSA, Aptitude, Communication, Personality).
 * Idempotent: each seed is skipped if an assessment with the same title already exists.
 */
@Component
@Order(3)
public class AssessmentDataInitializer implements ApplicationRunner {

    private final AssessmentRepository assessments;
    private final UserRepository users;

    public AssessmentDataInitializer(AssessmentRepository assessments, UserRepository users) {
        this.assessments = assessments;
        this.users = users;
    }

    @Override
    public void run(ApplicationArguments args) {
        User admin = users.findByEmail("admin@careerai.com").orElse(null);
        for (Seed seed : SEEDS) {
            if (assessments.existsByTitle(seed.title())) continue;
            assessments.save(build(seed, admin));
        }
    }

    private Assessment build(Seed seed, User admin) {
        Assessment assessment = new Assessment();
        assessment.setTitle(seed.title());
        assessment.setDescription(seed.description());
        assessment.setCategory(seed.category());
        assessment.setDifficulty(seed.difficulty());
        assessment.setDurationMinutes(seed.minutes());
        assessment.setMaximumAttempts(3);
        assessment.setPassingPercentage(60.0);
        assessment.setNegativeMarking(false);
        assessment.setNegativeValue(0.0);
        assessment.setShuffleQuestions(false);
        assessment.setShuffleOptions(false);
        assessment.setStatus(AssessmentStatus.PUBLISHED);
        assessment.setInstructions("Answer every question. Each correct answer scores one mark and 60% is required to pass. You have "
                + seed.minutes() + " minutes.");
        assessment.setCreatedBy(admin);

        int order = 0;
        for (String[] q : seed.questions()) {
            // q = {question, correctOption, wrong1, wrong2, wrong3}
            AssessmentItem item = new AssessmentItem();
            item.setAssessment(assessment);
            item.setQuestionText(q[0]);
            item.setDifficulty(seed.difficulty());
            item.setDisplayOrder(order++);
            item.setMarks(1.0);
            item.setNegativeMarks(0.0);

            List<String> options = new ArrayList<>(List.of(q[1], q[2], q[3], q[4]));
            Collections.rotate(options, q[0].length() % 4); // vary the correct position deterministically
            int optionOrder = 0;
            for (String text : options) {
                AssessmentItemOption option = new AssessmentItemOption();
                option.setItem(item);
                option.setOptionText(text);
                option.setIsCorrect(text.equals(q[1]));
                option.setDisplayOrder(optionOrder++);
                item.getOptions().add(option);
            }
            assessment.getItems().add(item);
        }
        assessment.setTotalQuestions(assessment.getItems().size());
        return assessment;
    }

    private record Seed(String title, String description, String category, String difficulty, int minutes, String[][] questions) {}

    private static final List<Seed> SEEDS = List.of(
        new Seed("Node.js & Express Fundamentals",
                "Event loop, modules, npm and Express routing for backend JavaScript.",
                "Node.js", "MEDIUM", 20, new String[][] {
            {"Which built-in module is used to create a web server in Node.js without frameworks?", "http", "fs", "path", "os"},
            {"What does npm stand for?", "Node Package Manager", "Node Program Manager", "Network Protocol Manager", "New Project Manager"},
            {"Which Express method defines a route that responds to GET requests?", "app.get()", "app.fetch()", "app.receive()", "app.routeGet()"},
            {"What does calling next() inside Express middleware do?", "Passes control to the next middleware", "Ends the response cycle", "Restarts the server", "Retries the request"},
            {"Which object in an Express handler carries request data such as query parameters?", "req", "res", "app", "next"},
        }),
        new Seed("TypeScript Essentials",
                "Static typing, interfaces, and the TypeScript toolchain for safer JavaScript.",
                "TypeScript", "MEDIUM", 20, new String[][] {
            {"What does TypeScript primarily add to JavaScript?", "Static typing", "Garbage collection", "Native multithreading", "Binary compilation"},
            {"Which file extension is used for TypeScript source files?", ".ts", ".tsc", ".type", ".tsx-only"},
            {"Which construct defines a custom object shape in TypeScript?", "interface", "struct", "typedef-block", "module-class"},
            {"In a type like name?: string, what does the ? indicate?", "The property is optional", "The property is private", "The property is readonly", "The property is a function"},
            {"Which command compiles TypeScript to JavaScript?", "tsc", "tsrun", "node-compile", "npm start-ts"},
        }),
        new Seed("Java Programming Deep Dive",
                "Core OOP concepts, collections, and JVM fundamentals.",
                "Java", "MEDIUM", 25, new String[][] {
            {"Which keyword is used to inherit from a class in Java?", "extends", "implements", "inherits", "super"},
            {"What does JVM stand for?", "Java Virtual Machine", "Java Verified Module", "Just-in Virtual Memory", "Java Variable Machine"},
            {"What is the default value of an uninitialized int instance field?", "0", "null", "-1", "undefined"},
            {"Which collection guarantees unique elements?", "HashSet", "ArrayList", "LinkedList", "Stack"},
            {"Which keyword prevents a method from being overridden?", "final", "static", "abstract", "volatile"},
        }),
        new Seed("Python Programming Core",
                "Syntax, built-in data types, and everyday Python tooling.",
                "Python", "EASY", 20, new String[][] {
            {"Which keyword defines a function in Python?", "def", "function", "fn", "define"},
            {"Which built-in type stores key-value pairs?", "dict", "list", "tuple", "set"},
            {"What does len(\"hello\") return?", "5", "4", "6", "It raises an error"},
            {"Which command installs a package with pip?", "pip install", "npm install", "python get", "pip add"},
            {"Which symbol starts a single-line comment in Python?", "#", "//", "/*", "--"},
        }),
        new Seed("SQL & PostgreSQL Essentials",
                "Queries, joins, keys, and aggregate functions for relational databases.",
                "SQL", "MEDIUM", 25, new String[][] {
            {"Which clause filters individual rows before grouping?", "WHERE", "HAVING", "GROUP BY", "ORDER BY"},
            {"Which SQL statement retrieves data from a table?", "SELECT", "GET", "FETCH", "READ"},
            {"Which constraint links a column to the primary key of another table?", "FOREIGN KEY", "UNIQUE", "CHECK", "DEFAULT"},
            {"Which aggregate function counts rows?", "COUNT()", "TOTAL()", "ROWS()", "SIZE()"},
            {"Which keyword removes duplicate rows from a result set?", "DISTINCT", "NODUP", "FILTER", "SINGLE"},
        }),
        new Seed("Docker & Kubernetes Basics",
                "Containers, images, and core Kubernetes objects for deployment.",
                "DevOps", "MEDIUM", 25, new String[][] {
            {"What is a Docker image?", "A read-only template used to create containers", "A running process", "A virtual machine hypervisor", "A network protocol"},
            {"Which file defines the build steps for a Docker image?", "Dockerfile", "docker.yml", "compose.json", "image.config"},
            {"Which command builds an image from a Dockerfile?", "docker build", "docker run", "docker make", "docker compile"},
            {"In Kubernetes, what is the smallest deployable unit?", "Pod", "Container", "Node", "Cluster"},
            {"Which Kubernetes object exposes pods to network traffic?", "Service", "ConfigMap", "Secret", "Volume"},
        }),
        new Seed("Microservices Architecture (Spring Boot)",
                "Service decomposition, Spring Boot REST, and distributed-system patterns.",
                "Microservices", "HARD", 30, new String[][] {
            {"What is a key benefit of microservices over a monolith?", "Services can be deployed independently", "A single shared database for all features", "All code lives in one process", "No need for testing"},
            {"Which Spring Boot starter is used to build REST web services?", "spring-boot-starter-web", "spring-boot-starter-jdbc", "spring-boot-starter-mail", "spring-boot-starter-test"},
            {"Which annotation marks a class as a REST controller?", "@RestController", "@WebController", "@RestServlet", "@HttpService"},
            {"Which pattern provides a single entry point that routes requests to services?", "API Gateway", "Singleton", "Observer", "Builder"},
            {"Which technology is commonly used for service discovery in Spring Cloud?", "Eureka", "Hibernate", "JUnit", "Maven"},
        }),
        new Seed("React & Modern Frontend",
                "Components, hooks, and JSX for building interactive UIs.",
                "React", "MEDIUM", 20, new String[][] {
            {"Which hook manages local component state in React?", "useState", "useFetch", "useStore", "useReducer-Only"},
            {"What does JSX stand for?", "JavaScript XML", "Java Syntax Extension", "JSON Exchange", "JavaScript YAML"},
            {"Which hook handles side effects like data fetching?", "useEffect", "useState", "useMemo", "useRef"},
            {"What are props used for in React?", "Passing data from parent to child components", "Storing global application state", "Mutating the DOM directly", "Defining routes"},
            {"Which command scaffolds a Vite React project?", "npm create vite@latest", "npm react-new", "node create-react", "npx react init"},
        }),
        new Seed("Data Science with Python",
                "pandas, NumPy, and statistical thinking for analyzing datasets.",
                "Data Science", "MEDIUM", 25, new String[][] {
            {"Which library provides the DataFrame structure?", "pandas", "numpy", "matplotlib", "requests"},
            {"Which library is the classic toolkit for machine learning in Python?", "scikit-learn", "flask", "django", "pillow"},
            {"What does EDA stand for?", "Exploratory Data Analysis", "Extra Data Array", "Extended Dataset Access", "Evaluation of Derived Analytics"},
            {"Which chart best shows the distribution of a numeric variable?", "Histogram", "Pie chart", "Table", "Word cloud"},
            {"What is NumPy's core object?", "ndarray", "DataFrame", "Series", "Matrix2D"},
        }),
        new Seed("Data Structures & Algorithms",
                "Complexity analysis and classic data structures for technical interviews.",
                "Computer Science", "MEDIUM", 25, new String[][] {
            {"What is the time complexity of binary search on a sorted array?", "O(log n)", "O(n)", "O(n log n)", "O(1)"},
            {"Which data structure works on the FIFO principle?", "Queue", "Stack", "Tree", "Graph"},
            {"Which structure stores key-value pairs using hashing?", "HashMap", "Array", "Heap", "LinkedList"},
            {"What is the worst-case time complexity of quicksort?", "O(n squared)", "O(n log n)", "O(n)", "O(log n)"},
            {"Which binary-tree traversal visits nodes in left-root-right order?", "Inorder", "Preorder", "Postorder", "Level order"},
        }),
        new Seed("Quantitative Aptitude Challenge",
                "Numbers, percentages, averages, and speed math for placements.",
                "Aptitude", "MEDIUM", 25, new String[][] {
            {"What comes next: 2, 6, 12, 20, ...?", "30", "24", "28", "32"},
            {"What is 15% of 200?", "30", "25", "35", "20"},
            {"A train covers 60 km in 45 minutes. What is its speed?", "80 km/h", "60 km/h", "75 km/h", "90 km/h"},
            {"What is the average of 4, 8, 12, and 16?", "10", "9", "11", "12"},
            {"If 3x = 27, what is x?", "9", "6", "8", "12"},
        }),
        new Seed("Logical Reasoning & Problem Solving",
                "Deduction, sequences, and pattern puzzles to sharpen reasoning.",
                "Aptitude", "MEDIUM", 20, new String[][] {
            {"All roses are flowers. Some flowers fade quickly. What follows?", "Some roses may fade quickly", "No roses fade quickly", "All roses fade quickly", "Roses never fade"},
            {"Which is the odd one out: 3, 5, 7, 9, 11?", "9", "3", "5", "11"},
            {"Find the missing letter: A, C, E, G, ...?", "I", "H", "J", "K"},
            {"If CAT is coded as 3-1-20 (C=3, A=1, T=20), how is DOG coded?", "4-15-7", "3-12-0", "4-15-5", "4-17-7"},
            {"What is the angle between the clock hands at 3:00?", "90 degrees", "60 degrees", "120 degrees", "180 degrees"},
        }),
        new Seed("Professional Communication Skills",
                "Email etiquette, listening, and teamwork communication for the workplace.",
                "Communication", "EASY", 15, new String[][] {
            {"What is the best way to open a professional email?", "A clear, polite greeting stating your purpose", "A long personal story", "An all-caps demand", "No greeting at all"},
            {"What does active listening involve?", "Fully concentrating and responding thoughtfully", "Waiting for your turn to talk", "Interrupting with solutions fast", "Multitasking while the other speaks"},
            {"What is the healthiest first step in a team conflict?", "Discussing issues openly to find common ground", "Escalating to managers immediately", "Ignoring it silently", "Complaining publicly"},
            {"Which feedback is most useful to a teammate?", "Specific and actionable suggestions", "Vague criticism", "Sarcasm", "Silence"},
            {"What body language is ideal in an interview?", "Open posture with attentive eye contact", "Crossed arms", "Avoiding eye contact", "Constant slouching"},
        }),
        new Seed("Personality & Work Style Profile",
                "Self-awareness, growth mindset, and workplace behavior inventory.",
                "Personality", "EASY", 15, new String[][] {
            {"When facing a tight deadline, the best approach is to?", "Prioritize tasks and communicate progress", "Panic silently", "Work with no plan", "Quietly miss the deadline"},
            {"The best response to constructive criticism is to?", "Thank them and reflect on the feedback", "Dismiss it", "Argue back", "Get defensive"},
            {"A growth mindset means believing abilities can?", "Improve with effort", "Never change", "Only be fixed at birth", "Only matter in exams"},
            {"Which habit builds the most trust in a team?", "Consistent follow-through on commitments", "Overpromising results", "Blaming others", "Withholding information"},
            {"Ambiguity at work is best handled by?", "Asking clarifying questions and iterating", "Guessing once and stopping", "Waiting idle", "Refusing the task"},
        })
    );
}
