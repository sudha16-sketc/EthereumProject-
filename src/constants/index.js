import { Scene } from "three";
import Hero1 from "../components/Hero1.jsx";
import HeroModel2 from "../components/Hero2.jsx";





const navLinks = [
      {
        name: "Home",
        link: "#hero",
    },
    {
        name: "About",
        link: "#about",
    },
  
    {
        name: "Games",
        link: "#Games",
    },
    
];
const initialCharacters = [
  {
    id: 1,
    name: "cybro2_0",
    Component: Hero1,
    path: "/models/hero1/cybro2_0.glb",
    model: "/models/hero1/cybro2_0.glb",
    unlocked: true,
    rank: 1,
    health: 100,
    strength: 10,
  },
  {
    id: 2,
    name: "speedo",
    Component: HeroModel2,
    path: "/models/hero1/cybro2_1.glb",
    model: "/models/hero1/cybro2_1.glb",
    unlocked: false,
    rank: 0,
    health: 100,
    strength: 0,
  }
  
];

const langList = [
  {
   
    data_id:"l001",
    langName:"C",
    data_doc:"http://devdocs.io/c/"
  },
  {
    data_id:"l002",
    langName:"Python",
    data_doc:"http://devdocs.io/c/"
   
  },
  {
    data_id:"l003",
    langName:"JavaScript",
    data_doc:"http://devdocs.io/c/"
    
  },
  
];

const QUESTION_BANK = {
  JavaScript: [
    {
      question: "Which keyword is used to declare a constant variable in JavaScript?",
      options: ["var", "let", "const", "static"],
      correct: "const",
      difficulty: "easy",
    },
    {
      question: "What is the output of: console.log(typeof NaN)?",
      options: ["number", "undefined", "NaN", "object"],
      correct: "number",
      difficulty: "easy",
    },
    {
      question: "Which of the following is NOT a primitive data type in JavaScript?",
      options: ["String", "Number", "Object", "Boolean"],
      correct: "Object",
      difficulty: "medium",
    },
    {
      question: "What does the `this` keyword refer to in a regular function (non-arrow)?",
      options: [
        "Global object",
        "Current function",
        "Object that owns the function",
        "Parent scope",
      ],
      correct: "Object that owns the function",
      difficulty: "medium",
    },
    {
      question: "What will `console.log(0 == '0')` and `console.log(0 === '0')` output?",
      options: ["true true", "true false", "false true", "false false"],
      correct: "true false",
      difficulty: "hard",
    },
    {
      question: "Which method converts JSON data into a JavaScript object?",
      options: ["JSON.parse()", "JSON.stringify()", "JSON.convert()", "parse.JSON()"],
      correct: "JSON.parse()",
      difficulty: "hard",
    },
    // === PRACTICAL QUESTIONS ===
    {
      question: `Fill in the missing line to complete the JavaScript function:
      
function add(a, b) {
  // missing line
}
console.log(add(5, 3)); // Expected output: 8`,
      options: [
        "return a + b;",
        "console.log(a + b);",
        "a + b;",
        "let sum = a + b;",
      ],
      correct: "return a + b;",
      difficulty: "medium",
    },
    {
      question: `Complete the missing line in this async function:
      
async function fetchData() {
  // missing line
  const data = await response.json();
  console.log(data);
}`,
      options: [
        "const response = await fetch('https://api.example.com/data');",
        "let response = fetch('https://api.example.com/data');",
        "fetch('https://api.example.com/data');",
        "await response = fetch('https://api.example.com/data');",
      ],
      correct: "const response = await fetch('https://api.example.com/data');",
      difficulty: "hard",
    },
  ],

  Python: [
    {
      question: "Which keyword is used to define a function in Python?",
      options: ["def", "function", "lambda", "fun"],
      correct: "def",
      difficulty: "easy",
    },
    {
      question: "Which of the following data types is immutable in Python?",
      options: ["List", "Dictionary", "Tuple", "Set"],
      correct: "Tuple",
      difficulty: "easy",
    },
    {
      question: "What is the output of: type([])?",
      options: ["list", "tuple", "dict", "set"],
      correct: "list",
      difficulty: "medium",
    },
    {
      question: "What is the purpose of the 'self' parameter in class methods?",
      options: [
        "It refers to the parent class",
        "It refers to the instance of the class",
        "It stores global variables",
        "It is used for static methods",
      ],
      correct: "It refers to the instance of the class",
      difficulty: "medium",
    },
    {
      question: "Which of the following creates a generator in Python?",
      options: [
        "Using yield in a function",
        "Using return in a function",
        "Using list comprehension",
        "Using lambda function",
      ],
      correct: "Using yield in a function",
      difficulty: "hard",
    },
    {
      question: "What will be the output of: print('Hello' * 3)?",
      options: ["HelloHelloHello", "Hello3", "3Hello", "Error"],
      correct: "HelloHelloHello",
      difficulty: "hard",
    },
    // === PRACTICAL QUESTIONS ===
    {
      question: `Fill in the missing line in this Python function:
      
def greet(name):
    # missing line

greet("Alice")  # Expected: Hello, Alice!`,
      options: [
        `print(f"Hello, {name}!")`,
        `return "Hello" + name`,
        `print("Hello" + name)`,
        `return f"Hello, {name}!"`,
      ],
      correct: `print(f"Hello, {name}!")`,
      difficulty: "medium",
    },
    {
      question: `Complete the missing line in this file handling block:
      
with open("data.txt", "r") as file:
    # missing line`,
      options: [
        `content = file.read()`,
        `read(file)`,
        `print(file)`,
        `open(file)`,
      ],
      correct: `content = file.read()`,
      difficulty: "hard",
    },
  ],

  C: [
    {
      question: "Which symbol is used to terminate a statement in C?",
      options: [";", ":", ".", ","],
      correct: ";",
      difficulty: "easy",
    },
    {
      question: "Which of the following is the correct syntax to declare a pointer?",
      options: ["int *ptr;", "int ptr;", "pointer int ptr;", "ptr int;"],
      correct: "int *ptr;",
      difficulty: "easy",
    },
    {
      question: "What is the output of sizeof(char) on most systems?",
      options: ["1 byte", "2 bytes", "4 bytes", "8 bytes"],
      correct: "1 byte",
      difficulty: "medium",
    },
    {
      question: "What is a dangling pointer?",
      options: [
        "Pointer not initialized",
        "Pointer pointing to freed memory",
        "Pointer pointing to stack memory",
        "Pointer pointing to constant",
      ],
      correct: "Pointer pointing to freed memory",
      difficulty: "medium",
    },
    {
      question: "What is the output of: printf('%d', 5/2); ?",
      options: ["2.5", "2", "3", "Error"],
      correct: "2",
      difficulty: "hard",
    },
    {
      question: "Which keyword is used to define a macro in C?",
      options: ["#macro", "#define", "#include", "#def"],
      correct: "#define",
      difficulty: "hard",
    },
    // === PRACTICAL QUESTIONS ===
    {
      question: `Fill in the missing line in this C function:
      
#include <stdio.h>
int main() {
    int a = 5, b = 3;
    // missing line
    return 0;
}`,
      options: [
        "printf(\"%d\", a + b);",
        "print(a + b);",
        "cout << a + b;",
        "echo a + b;",
      ],
      correct: "printf(\"%d\", a + b);",
      difficulty: "medium",
    },
    {
      question: `Complete the missing line in this pointer example:
      
#include <stdio.h>
int main() {
    int num = 10;
    int *ptr;
    // missing line
    printf("%d", *ptr);
    return 0;
}`,
      options: [
        "ptr = &num;",
        "*ptr = num;",
        "&ptr = num;",
        "ptr == num;",
      ],
      correct: "ptr = &num;",
      difficulty: "hard",
    },
  ],
};


const levels = [
  {
    words: [
      "react",
      "javascript",
      "frontend",
      "component",
      "state",
      "props",
      "useEffect",
      "router",
    ],
    villain: "Level 1 Villain – Bugling Beginner",
  },
  {
    words: [
      "solidity",
      "ethereum",
      "smartcontract",
      "metamask",
      "bytecode",
      "gas",
      "block",
      "transaction",
    ],
    villain: "Level 2 Villain – Gas Guzzler",
  },
  {
    words: [
      "blockchain",
      "backend",
      "nodejs",
      "api",
      "express",
      "database",
      "prisma",
      "migration",
    ],
    villain: "Level 3 Villain – Backend Bandit",
  },
  {
    words: [
      "web3",
      "wallet",
      "ethersjs",
      "decentralization",
      "rpc",
      "sepolia",
      "contract",
      "mint",
    ],
    villain: "Level 3 Villain – Backend Bandit",
  },
  {
    words: [
      "ipfs",
      "nft",
      "token",
      "minting",
      "metadata",
      "marketplace",
      "ownership",
      "transfer",
    ],
    villain: "Level 3 Villain – Backend Bandit",
  },
  {
    words: [
      "staking",
      "governance",
      "dao",
      "proposal",
      "voting",
      "liquidity",
      "reward",
      "tokenomics",
    ],
    villain: "Level 3 Villain – Backend Bandit",
  },
  {
    words: [
      "scalability",
      "layer2",
      "polygon",
      "optimism",
      "rollup",
      "bridge",
      "crosschain",
      "interoperability",
    ],
    villain: "Level 3 Villain – Backend Bandit",
  },
];


export {
    navLinks,
    initialCharacters,
    langList,
    QUESTION_BANK,
    levels,
}