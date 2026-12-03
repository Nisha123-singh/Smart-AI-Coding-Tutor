import type { LanguageId } from '../types';

export interface PlaygroundSample {
  id: string;
  language: LanguageId;
  title: string;
  description: string;
  code: string;
  stdin: string;
}

export const PLAYGROUND_SAMPLES: PlaygroundSample[] = [
  // Java (Primary Language)
  {
    id: 'java-hello',
    language: 'java',
    title: 'Hello & Conditionals',
    description: 'Variables, string concatenation, and an if-else score check.',
    code: `public class Main {
    public static void main(String[] args) {
        String student = "Alex";
        int score = 95;

        System.out.println("Welcome to Java, " + student + "!");
        if (score >= 90) {
            System.out.println("Status: Great progress!");
        }
    }
}`,
    stdin: '',
  },
  {
    id: 'java-scanner',
    language: 'java',
    title: 'Custom Input with Scanner',
    description: 'Reads a student name and two numbers from Custom Input (stdin).',
    code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String name = sc.nextLine();
        int a = sc.nextInt();
        int b = sc.nextInt();

        System.out.println("Hello, " + name + "!");
        System.out.println("Sum = " + (a + b));
    }
}`,
    stdin: `Maya
14
28`,
  },
  {
    id: 'java-loops',
    language: 'java',
    title: 'Multiplication Table Loop',
    description: 'Generates a formatted table using a for loop.',
    code: `public class Main {
    public static void main(String[] args) {
        int n = 5;
        System.out.println("Table of " + n + ":");
        for (int i = 1; i <= 5; i++) {
            System.out.println(n + " x " + i + " = " + (n * i));
        }
    }
}`,
    stdin: '',
  },
  {
    id: 'java-arrays',
    language: 'java',
    title: 'Array Sum & Maximum',
    description: 'Finds the total and largest score in an integer array.',
    code: `public class Main {
    public static void main(String[] args) {
        int[] scores = {78, 92, 85, 99, 88};
        int sum = 0;
        int max = scores[0];

        for (int s : scores) {
            sum += s;
            if (s > max) max = s;
        }

        System.out.println("Total: " + sum);
        System.out.println("Highest Score: " + max);
    }
}`,
    stdin: '',
  },

  // Python
  {
    id: 'py-hello',
    language: 'python',
    title: 'Variables & Loop',
    description: 'Prints a greeting and loops through learning steps.',
    code: `name = "Alex"
lessons_completed = 3

print(f"Hello, {name}!")
print("Next goal: finish loops.")

for step in range(1, lessons_completed + 1):
    print(f"Step {step} complete")`,
    stdin: '',
  },
  {
    id: 'py-input',
    language: 'python',
    title: 'Interactive input() Sum',
    description: 'Reads lines from Custom Input (stdin) and computes their average.',
    code: `student = input().strip()
marks = list(map(int, input().split()))

avg = sum(marks) / len(marks)
print(f"Student: {student}")
print(f"Marks: {marks}")
print(f"Average: {avg:.2f}")`,
    stdin: `Aarav
85 90 95`,
  },
  {
    id: 'py-fibonacci',
    language: 'python',
    title: 'Fibonacci Sequence',
    description: 'Generates the first 8 Fibonacci numbers using a function.',
    code: `def fibonacci(n):
    seq = []
    a, b = 0, 1
    for _ in range(n):
        seq.append(a)
        a, b = b, a + b
    return seq

print("Fibonacci(8):", fibonacci(8))`,
    stdin: '',
  },

  // C++
  {
    id: 'cpp-hello',
    language: 'cpp',
    title: 'C++ Loop & Output',
    description: 'Displays practice reps using std::cout and a for loop.',
    code: `#include <iostream>
#include <string>

int main() {
    std::string topic = "Variables";
    int count = 3;

    std::cout << "Learning C++: " << topic << std::endl;
    for (int i = 1; i <= count; i++) {
        std::cout << "Practice rep " << i << std::endl;
    }
    return 0;
}`,
    stdin: '',
  },
  {
    id: 'cpp-input',
    language: 'cpp',
    title: 'Custom Input with std::cin',
    description: 'Reads N numbers from stdin and calculates their sum.',
    code: `#include <iostream>

int main() {
    int n;
    if (!(std::cin >> n)) return 0;

    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        std::cin >> x;
        sum += x;
    }
    std::cout << "Sum of " << n << " numbers = " << sum << std::endl;
    return 0;
}`,
    stdin: `4
10 20 30 40`,
  },

  // SQL
  {
    id: 'sql-learners',
    language: 'sql',
    title: 'Create & Query Table',
    description: 'Creates a learners table, inserts rows, and filters high scores.',
    code: `CREATE TABLE learners (
    id INT PRIMARY KEY,
    name TEXT,
    language TEXT,
    score INT
);

INSERT INTO learners VALUES
(1, 'Maya', 'Python', 92),
(2, 'Liam', 'Java', 85),
(3, 'Noah', 'SQL', 96);

SELECT name, language, score
FROM learners
WHERE score >= 85
ORDER BY score DESC;`,
    stdin: '',
  },
  {
    id: 'sql-groupby',
    language: 'sql',
    title: 'GROUP BY & Averages',
    description: 'Summarizes average score and count per programming track.',
    code: `CREATE TABLE scores (
    student TEXT,
    track TEXT,
    points INT
);

INSERT INTO scores VALUES
('Maya', 'Java', 92),
('Rohan', 'Java', 88),
('Liam', 'Python', 95),
('Sara', 'SQL', 90);

SELECT track, COUNT(*) AS students, ROUND(AVG(points), 1) AS avg_points
FROM scores
GROUP BY track
ORDER BY avg_points DESC;`,
    stdin: '',
  },
];
