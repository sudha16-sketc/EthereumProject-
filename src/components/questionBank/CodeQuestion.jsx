import { useState, useEffect } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { vscodeDark } from "@uiw/codemirror-theme-vscode";

import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";

import axios from "axios";

export default function CodeQuestion({ question, onSubmit, selectedLanguage }) {
  const [code, setCode] = useState("// write your code here");
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);

  // Load correct CodeMirror language extension
  const getEditorLang = () => {
    switch (selectedLanguage) {
      case "javascript":
        return javascript();
      case "python3":
        return python();
      case "java":
        return java();
      case "c":
      case "cpp":
        return cpp();
      default:
        return javascript();
    }
  };

  // Judge0 language IDs
  const languageId = (lang) => {
    switch (lang) {
      case "javascript":
        return 63;
      case "python3":
        return 71;
      case "c":
        return 50;
      case "cpp":
        return 54;
      case "java":
        return 62;
      default:
        return 63;
    }
  };

  const handleRun = async () => {
    setRunning(true);
    setOutput("");

    try {
      const payload = {
        language_id: languageId(selectedLanguage),
        source_code: code,
        stdin: question.input || "",
      };

      const response = await axios.post(
        "https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=true",
        payload,
        {
          headers: {
            "X-RapidAPI-Key": "dc0a59c5cemsh100dfca5de59b7ap14cdefjsn9b8e622d6cfe",
            "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com",
            "Content-Type": "application/json",
          },
        }
      );

      const result = response.data;

      setOutput(result.stdout || result.compile_output || result.stderr || "");

      onSubmit(question.test(result.stdout));
    } catch (err) {
      setOutput("Error: " + err.message);
      onSubmit(false);
    }

    setRunning(false);
  };

  return (
    <div className="absolute bottom-4 left-4 bg-black/70 text-white p-4 rounded-lg w-96 z-50">
      <h6 className="text-xl font-bold mb-2">{question.q}</h6>

      {/* Display locked language */}
      <p className="text-sm text-gray-300 mb-2">
        Language: <span className="font-semibold text-white">{selectedLanguage.toUpperCase()}</span>
      </p>

      <CodeMirror
        value={code}
        height="200px"
        onChange={(value) => setCode(value)}
        extensions={[getEditorLang()]}
        theme={vscodeDark}
      />

      <button
        onClick={handleRun}
        disabled={running}
        className="mt-2 p-2 bg-green-600 hover:bg-green-700 rounded"
      >
        {running ? "Running..." : "Run Code"}
      </button>

      {output && <pre className="mt-2 text-sm">{output}</pre>}
    </div>
  );
}
