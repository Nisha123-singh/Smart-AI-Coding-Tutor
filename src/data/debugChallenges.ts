import type { LanguageId } from '../types';

export interface DebugChallenge {
  id: string;
  number: string;
  title: string;
  language: LanguageId;
  difficulty: 'Easy' | 'Medium';
  goal: string;
  buggyCode: string;
}

export const DEBUG_CHALLENGES: DebugChallenge[] = [
  {
    id: 'dbg-java-bounds',
    number: '01',
    title: 'Java Array Loop Off-by-One',
    language: 'java',
    difficulty: 'Easy',
    goal: 'Fix the loop bound and missing semicolon so the array sum prints cleanly.',
    buggyCode: `public class Main {
    public static void main(String[] args) {
        int[] nums = {10, 20, 30};
        int sum = 0;
        for (int i = 0; i <= nums.length; i++) {
            sum += nums[i]
        }
        System.out.println("Sum is: " + sum);
    }
}`,
  },
  {
    id: 'dbg-py-syntax',
    number: '02',
    title: 'Python Average Even Numbers',
    language: 'python',
    difficulty: 'Easy',
    goal: 'Fix the missing colon, equality operator (= vs ==), and empty-count zero division guard.',
    buggyCode: `def average_even(numbers):
    total = 0
    count = 0
    for n in numbers
        if n % 2 = 0:
            total += n
            count += 1
    return total / count

print(average_even([1, 3, 5]))`,
  },
  {
    id: 'dbg-cpp-assign',
    number: '03',
    title: 'C++ Condition & Semicolon Bug',
    language: 'cpp',
    difficulty: 'Easy',
    goal: 'Fix the assignment inside if() (= vs ==) and the missing semicolon after endl.',
    buggyCode: `#include <iostream>
using namespace std;

int main() {
    int a = 5, b = 10;
    if (a = b) {
        cout << "a and b are equal" << endl
    }
    return 0;
}`,
  },
  {
    id: 'dbg-sql-groupby',
    number: '04',
    title: 'SQL Missing GROUP BY',
    language: 'sql',
    difficulty: 'Medium',
    goal: 'Add the required GROUP BY clause so department counts aggregate properly.',
    buggyCode: `SELECT department, COUNT(*) AS staff_count
FROM employees
WHERE salary > 50000
ORDER BY COUNT(*) DESC;`,
  },
  {
    id: 'dbg-java-static',
    number: '05',
    title: 'Java Static Method & Return Type',
    language: 'java',
    difficulty: 'Medium',
    goal: 'Add the missing static modifier and return type on multiply() so main() can call it.',
    buggyCode: `public class Main {
    multiply(int a, int b) {
        return a * b;
    }

    public static void main(String[] args) {
        int ans = multiply(6, 7);
        System.out.println("Result: " + ans);
    }
}`,
  },
];
